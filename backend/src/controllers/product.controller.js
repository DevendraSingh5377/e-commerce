const mongoose = require("mongoose");
const Product = require("../models/Product");
const InventoryLog = require("../models/InventoryLog");
const imagekit = require("../config/imagekit");
const { adjustProductStock } = require("../services/inventory.service");

const parseJsonField = (value, fallback) => {
  if (value === undefined || value === null || value === "") return fallback;
  if (typeof value === "string") {
    try {
      return JSON.parse(value);
    } catch {
      return fallback;
    }
  }
  return value;
};

const normalizeVariants = (rawVariants) => {
  const parsed = parseJsonField(rawVariants, []);
  if (!Array.isArray(parsed)) return [];

  return parsed
    .filter((v) => v && String(v.label || "").trim() !== "")
    .map((v) => ({
      ...(v._id && mongoose.Types.ObjectId.isValid(v._id) ? { _id: v._id } : {}),
      sku: String(v.sku || "").trim(),
      label: String(v.label).trim(),
      attributes: {
        weight: String(v.attributes?.weight || "").trim(),
        gripSize: String(v.attributes?.gripSize || "").trim(),
        size: String(v.attributes?.size || "").trim(),
        color: String(v.attributes?.color || "").trim(),
        tension: String(v.attributes?.tension || "").trim(),
      },
      price: Math.max(0, Number(v.price) || 0),
      discountPrice: Math.max(0, Number(v.discountPrice) || 0),
      stock: Math.max(0, Number(v.stock) || 0),
    }));
};

const normalizeSpecs = (rawSpecs) => {
  const parsed = parseJsonField(rawSpecs, null);
  if (!parsed || typeof parsed !== "object") return undefined;

  return {
    balance: String(parsed.balance || "").trim(),
    flex: String(parsed.flex || "").trim(),
    maxTension: String(parsed.maxTension || "").trim(),
    material: String(parsed.material || "").trim(),
    weightClass: String(parsed.weightClass || "").trim(),
    playerLevel: String(parsed.playerLevel || "").trim(),
  };
};

// ===============================
// Add Product (Admin)
// ===============================
const createProduct = async (req, res) => {
  try {
    const {
      name,
      brand,
      category,
      description,
      price,
      discountPrice,
      stock,
      lowStockThreshold,
      variants,
      specs,
    } = req.body;

    let imageData = {
      url: "",
      fileId: "",
    };

    if (req.file) {
      const uploadedImage = await imagekit.upload({
        file: req.file.buffer,
        fileName: `${Date.now()}-${req.file.originalname}`,
        folder: "/badminton-store",
      });

      imageData = {
        url: uploadedImage.url,
        fileId: uploadedImage.fileId,
      };
    }

    const normalizedVariants = normalizeVariants(variants);
    const normalizedSpecs = normalizeSpecs(specs);

    const product = await Product.create({
      name,
      brand,
      category,
      description,
      price: Number(price) || 0,
      discountPrice: Number(discountPrice) || 0,
      stock: Number(stock) || 0,
      ...(lowStockThreshold !== undefined
        ? { lowStockThreshold: Math.max(0, Number(lowStockThreshold) || 5) }
        : {}),
      variants: normalizedVariants,
      ...(normalizedSpecs ? { specs: normalizedSpecs } : {}),
      image: imageData,
      createdBy: req.user._id,
    });

    res.status(201).json({
      success: true,
      message: "Product created successfully",
      product,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ===============================
// Get All Products (Paginated + Filtered)
// ===============================
const getAllProducts = async (req, res) => {
  try {
    const {
      search,
      brand,
      category,
      minPrice,
      maxPrice,
      inStock,
      sort,
      page = 1,
      limit = 12,
    } = req.query;

    const filter = {};

    // Search by product name or brand
    if (search && search.trim()) {
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [
        { name: { $regex: escaped, $options: "i" } },
        { brand: { $regex: escaped, $options: "i" } },
      ];
    }

    // Filter by brand
    if (brand && brand.trim()) {
      const escaped = brand.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.brand = {
        $regex: `^${escaped}$`,
        $options: "i",
      };
    }

    // Filter by category
    if (category && category.trim()) {
      const escaped = category.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.category = {
        $regex: `^${escaped}$`,
        $options: "i",
      };
    }

    // Filter by availability
    if (inStock === "true") {
      filter.stock = { $gt: 0 };
    }

    // Filter by effective price range (discountPrice when > 0, else price)
    if (minPrice !== undefined && minPrice !== "" || maxPrice !== undefined && maxPrice !== "") {
      const priceCond = {};
      if (minPrice !== undefined && minPrice !== "") priceCond.$gte = Number(minPrice);
      if (maxPrice !== undefined && maxPrice !== "") priceCond.$lte = Number(maxPrice);

      filter.$and = filter.$and || [];
      filter.$and.push({
        $or: [
          { discountPrice: { $gt: 0, ...priceCond } },
          { discountPrice: 0, price: priceCond },
        ],
      });
    }

    // Sorting
    let sortOption = { createdAt: -1 };
    if (sort === "priceAsc") {
      sortOption = { discountPrice: 1, price: 1 };
    } else if (sort === "priceDesc") {
      sortOption = { discountPrice: -1, price: -1 };
    } else if (sort === "rating") {
      sortOption = { averageRating: -1, numReviews: -1, createdAt: -1 };
    } else if (sort === "latest") {
      sortOption = { createdAt: -1 };
    }

    // Clamped pagination so large payloads cannot stall server/client
    const currentPage = Math.max(1, parseInt(page, 10) || 1);
    const pageSize = Math.min(48, Math.max(1, parseInt(limit, 10) || 12));
    const skip = (currentPage - 1) * pageSize;

    const [totalProducts, products] = await Promise.all([
      Product.countDocuments(filter),
      Product.find(filter)
        .sort(sortOption)
        .skip(skip)
        .limit(pageSize)
        .lean(),
    ]);

    const totalPages = Math.max(1, Math.ceil(totalProducts / pageSize));

    res.status(200).json({
      success: true,
      currentPage,
      totalPages,
      totalProducts,
      count: products.length,
      limit: pageSize,
      hasNextPage: currentPage < totalPages,
      hasPrevPage: currentPage > 1,
      products,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ===============================
// Compare Products (up to 4)
// ===============================
const compareProducts = async (req, res) => {
  try {
    const rawIds = String(req.query.ids || "")
      .split(",")
      .map((id) => id.trim())
      .filter((id) => mongoose.Types.ObjectId.isValid(id))
      .slice(0, 4);

    if (rawIds.length === 0) {
      return res.status(200).json({
        success: true,
        count: 0,
        products: [],
      });
    }

    const docs = await Product.find({ _id: { $in: rawIds } }).lean();
    const byId = new Map(docs.map((doc) => [doc._id.toString(), doc]));
    const products = rawIds.map((id) => byId.get(id)).filter(Boolean);

    res.status(200).json({
      success: true,
      count: products.length,
      products,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ===============================
// Get Single Product
// ===============================
const getProductById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    const product = await Product.findById(req.params.id).lean();

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    res.status(200).json({
      success: true,
      product,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ===============================
// Update Product (Admin)
// ===============================
const updateProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    const {
      name,
      brand,
      category,
      description,
      price,
      discountPrice,
      stock,
      lowStockThreshold,
      variants,
      specs,
    } = req.body;

    // Upload new image if provided
    if (req.file) {
      if (product.image && product.image.fileId) {
        try {
          await imagekit.deleteFile(product.image.fileId);
        } catch (err) {
          console.log("Old image deletion failed:", err.message);
        }
      }

      const uploadedImage = await imagekit.upload({
        file: req.file.buffer,
        fileName: `${Date.now()}-${req.file.originalname}`,
        folder: "/badminton-store",
      });

      product.image = {
        url: uploadedImage.url,
        fileId: uploadedImage.fileId,
      };
    }

    if (name !== undefined) product.name = name;
    if (brand !== undefined) product.brand = brand;
    if (category !== undefined) product.category = category;
    if (description !== undefined) product.description = description;
    if (price !== undefined && price !== "") product.price = Number(price);
    if (discountPrice !== undefined && discountPrice !== "") {
      product.discountPrice = Number(discountPrice);
    }
    if (stock !== undefined && stock !== "") product.stock = Number(stock);
    if (lowStockThreshold !== undefined && lowStockThreshold !== "") {
      product.lowStockThreshold = Math.max(0, Number(lowStockThreshold) || 0);
    }

    if (variants !== undefined) {
      product.variants = normalizeVariants(variants);
    }

    if (specs !== undefined) {
      const normalizedSpecs = normalizeSpecs(specs);
      if (normalizedSpecs) {
        product.specs = normalizedSpecs;
      }
    }

    await product.save();

    res.status(200).json({
      success: true,
      message: "Product updated successfully",
      product,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ===============================
// Update Stock / Restock (Admin)
// ===============================
const updateProductStock = async (req, res) => {
  try {
    const { variantId = null, delta, stock, note = "" } = req.body;
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    let computedDelta = delta !== undefined ? Number(delta) : null;

    if (computedDelta === null && stock !== undefined) {
      const targetStock = Math.max(0, Number(stock));
      if (variantId) {
        const variant = product.variants.find(
          (v) => v._id.toString() === variantId.toString()
        );
        if (!variant) {
          return res.status(404).json({
            success: false,
            message: "Variant not found",
          });
        }
        computedDelta = targetStock - variant.stock;
      } else {
        computedDelta = targetStock - product.stock;
      }
    }

    if (!Number.isFinite(computedDelta) || computedDelta === 0) {
      return res.status(400).json({
        success: false,
        message: "Provide a non-zero stock change or new stock value",
      });
    }

    const result = await adjustProductStock({
      productId: product._id,
      variantId: variantId || null,
      delta: computedDelta,
      reason: computedDelta > 0 ? "admin_restock" : "admin_adjustment",
      note,
      userId: req.user._id,
    });

    const refreshed = await Product.findById(product._id).lean();

    res.status(200).json({
      success: true,
      message: "Inventory updated successfully",
      previousStock: result.previousStock,
      newStock: result.newStock,
      product: refreshed,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// ===============================
// Get Product Inventory Logs (Admin)
// ===============================
const getProductInventoryLogs = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 15));
    const skip = (page - 1) * limit;

    const filter = { product: req.params.id };

    const [totalLogs, logs] = await Promise.all([
      InventoryLog.countDocuments(filter),
      InventoryLog.find(filter)
        .populate("updatedBy", "name email")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
    ]);

    const totalPages = Math.max(1, Math.ceil(totalLogs / limit));

    res.status(200).json({
      success: true,
      currentPage: page,
      totalPages,
      totalLogs,
      logs,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ===============================
// Delete Product (Admin)
// ===============================
const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    if (product.image && product.image.fileId) {
      try {
        await imagekit.deleteFile(product.image.fileId);
      } catch (err) {
        console.log("Image deletion failed:", err.message);
      }
    }

    await product.deleteOne();

    res.status(200).json({
      success: true,
      message: "Product deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  createProduct,
  getAllProducts,
  compareProducts,
  getProductById,
  updateProduct,
  updateProductStock,
  getProductInventoryLogs,
  deleteProduct,
};
