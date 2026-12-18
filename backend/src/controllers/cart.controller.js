const Cart = require("../models/Cart");
const Product = require("../models/Product");
const calculateCart = require("../utils/calculateCart");

const matchesCartItem = (item, productId, variantId = null) => {
  const itemProductId = (item.product?._id || item.product)?.toString();
  const itemVariantId = item.variantId ? item.variantId.toString() : null;
  const targetVariantId = variantId ? variantId.toString() : null;

  if (item._id && item._id.toString() === productId) {
    return true;
  }

  return itemProductId === productId && itemVariantId === targetVariantId;
};

// POST /api/cart/add
const addToCart = async (req, res) => {
  try {
    const { productId, quantity = 1, variantId = null } = req.body;
    const qty = Math.max(1, Number(quantity) || 1);

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    let selectedVariant = null;
    if (Array.isArray(product.variants) && product.variants.length > 0) {
      if (variantId) {
        selectedVariant = product.variants.find(
          (v) => v._id.toString() === variantId.toString()
        );
        if (!selectedVariant) {
          return res.status(404).json({
            success: false,
            message: "Selected variant not found",
          });
        }
      } else {
        // Default to first in-stock variant (or first variant) if not specified
        selectedVariant =
          product.variants.find((v) => v.stock > 0) || product.variants[0];
      }
    }

    const availableStock = selectedVariant ? selectedVariant.stock : product.stock;
    if (availableStock <= 0) {
      return res.status(400).json({
        success: false,
        message: "This item is currently out of stock",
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
    const existingItem = cart.items.find((item) =>
      matchesCartItem(item, productId, resolvedVariantId)
    );

    const nextQty = existingItem ? existingItem.quantity + qty : qty;
    if (nextQty > availableStock) {
      return res.status(400).json({
        success: false,
        message: `Only ${availableStock} unit(s) available in stock`,
      });
    }

    if (existingItem) {
      existingItem.quantity = nextQty;
      if (selectedVariant) {
        existingItem.variantLabel = selectedVariant.label;
      }
    } else {
      cart.items.push({
        product: productId,
        variantId: resolvedVariantId,
        variantLabel: selectedVariant ? selectedVariant.label : "",
        quantity: qty,
      });
    }

    await cart.populate("items.product");
    await calculateCart(cart);
    await cart.save();

    res.status(200).json({
      success: true,
      message: "Product added to cart",
      cart,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// GET /api/cart
const getCart = async (req, res) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id }).populate({
      path: "items.product",
    });

    if (!cart) {
      return res.status(200).json({
        success: true,
        cart: {
          items: [],
          totalPrice: 0,
          totalDiscount: 0,
          couponDiscount: 0,
          finalAmount: 0,
        },
      });
    }

    await calculateCart(cart);
    await cart.save();

    res.status(200).json({
      success: true,
      cart,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// PUT /api/cart/update/:productId
const updateCartItem = async (req, res) => {
  try {
    const { quantity, variantId = null } = req.body;
    const { productId } = req.params;
    const qty = Number(quantity);

    if (!Number.isFinite(qty) || qty < 1) {
      return res.status(400).json({
        success: false,
        message: "Quantity must be at least 1",
      });
    }

    const cart = await Cart.findOne({ user: req.user._id }).populate("items.product");
    if (!cart) {
      return res.status(404).json({
        success: false,
        message: "Cart not found",
      });
    }

    const item = cart.items.find((entry) =>
      matchesCartItem(entry, productId, variantId)
    );

    if (!item || !item.product) {
      return res.status(404).json({
        success: false,
        message: "Product not found in cart",
      });
    }

    let availableStock = item.product.stock;
    if (item.variantId && Array.isArray(item.product.variants)) {
      const variant = item.product.variants.find(
        (v) => v._id.toString() === item.variantId.toString()
      );
      if (variant) availableStock = variant.stock;
    }

    if (qty > availableStock) {
      return res.status(400).json({
        success: false,
        message: `Only ${availableStock} unit(s) available in stock`,
      });
    }

    item.quantity = qty;
    await calculateCart(cart);
    await cart.save();

    res.status(200).json({
      success: true,
      message: "Cart updated successfully",
      cart,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// DELETE /api/cart/remove/:productId
const removeCartItem = async (req, res) => {
  try {
    const { productId } = req.params;
    const variantId = req.query.variantId || req.body?.variantId || null;

    const cart = await Cart.findOne({ user: req.user._id }).populate("items.product");
    if (!cart) {
      return res.status(404).json({
        success: false,
        message: "Cart not found",
      });
    }

    cart.items = cart.items.filter(
      (item) => !matchesCartItem(item, productId, variantId)
    );

    await calculateCart(cart);
    await cart.save();

    res.status(200).json({
      success: true,
      message: "Item removed from cart",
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
  addToCart,
  getCart,
  updateCartItem,
  removeCartItem,
};
