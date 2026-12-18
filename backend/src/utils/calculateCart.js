const Coupon = require("../models/Coupon");

const resolveItemPricing = (item) => {
  const product = item.product;
  if (!product) {
    return { basePrice: 0, effectivePrice: 0 };
  }

  let basePrice = Number(product.price) || 0;
  let discountPrice = Number(product.discountPrice) || 0;

  if (item.variantId && Array.isArray(product.variants)) {
    const variant = product.variants.find(
      (v) => v._id.toString() === item.variantId.toString()
    );
    if (variant) {
      basePrice = Number(variant.price) || basePrice;
      discountPrice = Number(variant.discountPrice) || 0;
    }
  }

  const effectivePrice =
    discountPrice > 0 && discountPrice < basePrice ? discountPrice : basePrice;

  return { basePrice, effectivePrice };
};

const calculateCart = async (cart) => {
  let totalPrice = 0;
  let totalDiscount = 0;
  let couponDiscount = 0;

  // Drop items whose underlying product was deleted
  cart.items = cart.items.filter((item) => Boolean(item.product));

  for (const item of cart.items) {
    const { basePrice, effectivePrice } = resolveItemPricing(item);
    totalPrice += basePrice * item.quantity;
    totalDiscount += Math.max(0, basePrice - effectivePrice) * item.quantity;
  }

  const subtotal = Math.max(0, totalPrice - totalDiscount);

  // Apply coupon if available
  if (cart.coupon) {
    const coupon = await Coupon.findById(cart.coupon);

    if (
      coupon &&
      coupon.isActive &&
      new Date(coupon.expiryDate) > new Date() &&
      subtotal >= coupon.minOrderAmount
    ) {
      if (coupon.discountType === "flat") {
        couponDiscount = coupon.discountValue;
      } else {
        couponDiscount = (subtotal * coupon.discountValue) / 100;

        if (coupon.maxDiscount > 0 && couponDiscount > coupon.maxDiscount) {
          couponDiscount = coupon.maxDiscount;
        }
      }
      couponDiscount = Math.min(subtotal, Math.round(couponDiscount));
    } else {
      // Coupon invalid or expired
      cart.coupon = null;
      couponDiscount = 0;
    }
  }

  cart.totalPrice = totalPrice;
  cart.totalDiscount = totalDiscount;
  cart.couponDiscount = couponDiscount;
  cart.finalAmount = Math.max(0, subtotal - couponDiscount);

  return cart;
};

module.exports = calculateCart;
module.exports.resolveItemPricing = resolveItemPricing;
