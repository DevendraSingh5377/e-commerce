const Product = require("../models/Product");
const InventoryLog = require("../models/InventoryLog");

/**
 * Sync top-level product.stock from variants sum when variants exist.
 */
const syncParentStockFromVariants = async (productId) => {
  const product = await Product.findById(productId);
  if (!product) return null;

  if (Array.isArray(product.variants) && product.variants.length > 0) {
    product.stock = product.variants.reduce(
      (sum, variant) => sum + Math.max(0, Number(variant.stock) || 0),
      0
    );
    await product.save();
  }

  return product;
};

/**
 * Atomically adjust product or variant stock and write an InventoryLog entry.
 * Uses conditional atomic update so stock cannot go below 0.
 */
const adjustProductStock = async ({
  productId,
  variantId = null,
  delta,
  reason,
  note = "",
  orderId = null,
  userId = null,
}) => {
  const numericDelta = Number(delta);
  if (!Number.isFinite(numericDelta) || numericDelta === 0) {
    throw new Error("Stock adjustment delta must be a non-zero number");
  }

  const absDelta = Math.abs(numericDelta);

  if (variantId) {
    const query = {
      _id: productId,
      variants: {
        $elemMatch: {
          _id: variantId,
          ...(numericDelta < 0 ? { stock: { $gte: absDelta } } : {}),
        },
      },
    };

    const updated = await Product.findOneAndUpdate(
      query,
      { $inc: { "variants.$.stock": numericDelta } },
      { returnDocument: "after" }
    );

    if (!updated) {
      const existing = await Product.findById(productId).select("name variants");
      if (!existing) {
        throw new Error("Product not found");
      }
      const variant = existing.variants.find(
        (v) => v._id.toString() === variantId.toString()
      );
      if (!variant) {
        throw new Error(`Selected variant not found for ${existing.name}`);
      }
      throw new Error(
        `Insufficient stock for ${existing.name} (${variant.label}). Available: ${variant.stock}`
      );
    }

    const updatedVariant = updated.variants.find(
      (v) => v._id.toString() === variantId.toString()
    );
    const newStock = updatedVariant ? updatedVariant.stock : 0;
    const previousStock = newStock - numericDelta;

    await syncParentStockFromVariants(productId);

    await InventoryLog.create({
      product: productId,
      variantId,
      variantLabel: updatedVariant ? updatedVariant.label : "",
      previousStock,
      change: numericDelta,
      newStock,
      reason,
      note,
      order: orderId,
      updatedBy: userId,
    });

    return { product: updated, variant: updatedVariant, previousStock, newStock };
  }

  const query = {
    _id: productId,
    ...(numericDelta < 0 ? { stock: { $gte: absDelta } } : {}),
  };

  const updated = await Product.findOneAndUpdate(
    query,
    { $inc: { stock: numericDelta } },
    { returnDocument: "after" }
  );

  if (!updated) {
    const existing = await Product.findById(productId).select("name stock");
    if (!existing) {
      throw new Error("Product not found");
    }
    throw new Error(
      `Insufficient stock for ${existing.name}. Available: ${existing.stock}`
    );
  }

  const newStock = updated.stock;
  const previousStock = newStock - numericDelta;

  await InventoryLog.create({
    product: productId,
    variantId: null,
    variantLabel: "",
    previousStock,
    change: numericDelta,
    newStock,
    reason,
    note,
    order: orderId,
    updatedBy: userId,
  });

  return { product: updated, variant: null, previousStock, newStock };
};

/**
 * Atomically reserve/decrement stock for all items in an order.
 * Rolls back prior deductions if any subsequent item fails.
 */
const reserveOrderStock = async (items, userId = null, orderId = null) => {
  const reserved = [];

  try {
    for (const item of items) {
      const productId = item.product._id || item.product;
      await adjustProductStock({
        productId,
        variantId: item.variantId || null,
        delta: -Math.abs(Number(item.quantity) || 1),
        reason: "order_placed",
        orderId,
        userId,
      });

      reserved.push({
        productId,
        variantId: item.variantId || null,
        quantity: Math.abs(Number(item.quantity) || 1),
      });
    }
  } catch (error) {
    // Roll back any already-decremented items
    for (const entry of reserved) {
      try {
        await adjustProductStock({
          productId: entry.productId,
          variantId: entry.variantId,
          delta: entry.quantity,
          reason: "order_cancelled",
          note: "Rollback after partial order stock failure",
          orderId,
          userId,
        });
      } catch (rollbackErr) {
        console.error("Stock rollback error:", rollbackErr.message);
      }
    }
    throw error;
  }
};

/**
 * Restore stock for all items of a cancelled/deleted order.
 */
const restoreOrderStock = async (order, reason = "order_cancelled", userId = null) => {
  if (!order || !Array.isArray(order.items)) return;

  for (const item of order.items) {
    if (!item.product) continue;
    try {
      await adjustProductStock({
        productId: item.product._id || item.product,
        variantId: item.variantId || null,
        delta: Math.abs(Number(item.quantity) || 1),
        reason,
        orderId: order._id,
        userId,
      });
    } catch (err) {
      console.error("Stock restore error:", err.message);
    }
  }
};

module.exports = {
  adjustProductStock,
  reserveOrderStock,
  restoreOrderStock,
  syncParentStockFromVariants,
};
