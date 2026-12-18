const Wishlist = require("../models/Wishlist");
const Cart = require("../models/Cart");
const Product = require("../models/Product");
const calculateCart = require("../utils/calculateCart");

// ==========================
// Add Product to Wishlist
// ==========================
const addToWishlist = async (req, res) => {
  try {
    const { productId } = req.body;

    let wishlist = await Wishlist.findOne({
      user: req.user._id,
    });

    if (!wishlist) {
      wishlist = await Wishlist.create({
        user: req.user._id,
        products: [],
      });
    }

    const alreadyExists = wishlist.products.some(
      (id) => id.toString() === productId
    );

    if (alreadyExists) {
      return res.status(400).json({
        success: false,
        message: "Product already exists in wishlist",
      });
    }

    wishlist.products.push(productId);
    await wishlist.save();
    await wishlist.populate("products");

    res.status(200).json({
      success: true,
      message: "Product added to wishlist",
      wishlist,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ==========================
// Get My Wishlist
// ==========================
const getWishlist = async (req, res) => {
  try {
    const wishlist = await Wishlist.findOne({
      user: req.user._id,
    }).populate("products");

    if (!wishlist) {
      return res.status(200).json({
        success: true,
        count: 0,
        products: [],
      });
    }

    // Filter out deleted products cleanly
    const activeProducts = wishlist.products.filter(Boolean);

    res.status(200).json({
      success: true,
      count: activeProducts.length,
      products: activeProducts,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ==========================
// Remove Product
// ==========================
const removeFromWishlist = async (req, res) => {
  try {
    const { productId } = req.params;

    const wishlist = await Wishlist.findOne({
      user: req.user._id,
    });

    if (!wishlist) {
      return res.status(404).json({
        success: false,
        message: "Wishlist not found",
      });
    }

    wishlist.products = wishlist.products.filter(
      (id) => id.toString() !== productId
    );

    await wishlist.save();
    await wishlist.populate("products");

    res.status(200).json({
      success: true,
      message: "Product removed from wishlist",
      wishlist,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ==========================
// Move Wishlist Item to Cart
// ==========================
const moveToCart = async (req, res) => {
  try {
    const { productId } = req.params;
    const { variantId = null } = req.body || {};

    const [wishlist, product] = await Promise.all([
      Wishlist.findOne({ user: req.user._id }),
      Product.findById(productId),
    ]);

    if (!wishlist) {
      return res.status(404).json({
        success: false,
        message: "Wishlist not found",
      });
    }

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    const existsInWishlist = wishlist.products.some(
      (id) => id.toString() === productId
    );

    if (!existsInWishlist) {
      return res.status(404).json({
        success: false,
        message: "Product not found in wishlist",
      });
    }

    let selectedVariant = null;
    if (Array.isArray(product.variants) && product.variants.length > 0) {
      selectedVariant = variantId
        ? product.variants.find((v) => v._id.toString() === variantId.toString())
        : product.variants.find((v) => v.stock > 0) || product.variants[0];
    }

    const availableStock = selectedVariant ? selectedVariant.stock : product.stock;
    if (availableStock <= 0) {
      return res.status(400).json({
        success: false,
        message: "Product is currently out of stock",
      });
    }

    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      cart = await Cart.create({
        user: req.user._id,
        items: [],
      });
    }

    const resolvedVariantId = selectedVariant ? selectedVariant._id : null;
    const existingItem = cart.items.find((item) => {
      const itemVar = item.variantId ? item.variantId.toString() : null;
      const targetVar = resolvedVariantId ? resolvedVariantId.toString() : null;
      return item.product.toString() === productId && itemVar === targetVar;
    });

    const nextQty = existingItem ? existingItem.quantity + 1 : 1;
    if (nextQty > availableStock) {
      return res.status(400).json({
        success: false,
        message: `Only ${availableStock} unit(s) available in stock`,
      });
    }

    if (existingItem) {
      existingItem.quantity = nextQty;
    } else {
      cart.items.push({
        product: productId,
        variantId: resolvedVariantId,
        variantLabel: selectedVariant ? selectedVariant.label : "",
        quantity: 1,
      });
    }

    await cart.populate("items.product");
    await calculateCart(cart);
    await cart.save();

    wishlist.products = wishlist.products.filter(
      (id) => id.toString() !== productId
    );
    await wishlist.save();

    res.status(200).json({
      success: true,
      message: "Product moved from wishlist to cart",
      cart,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  addToWishlist,
  getWishlist,
  removeFromWishlist,
  moveToCart,
};
