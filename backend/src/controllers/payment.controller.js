const Cart = require("../models/Cart");
const crypto = require("crypto");
const razorpay = require("../config/razorpay");
const Order = require("../models/Order");

const constantTimeEqual = (left, right) => {
  const a = Buffer.from(String(left || ""));
  const b = Buffer.from(String(right || ""));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};

const clearCart = async (userId) => {
  const cart = await Cart.findOne({ user: userId });
  if (!cart) return;
  cart.items = [];
  cart.totalPrice = 0;
  cart.totalDiscount = 0;
  cart.coupon = null;
  cart.couponDiscount = 0;
  cart.finalAmount = 0;
  await cart.save();
};

const createRazorpayOrder = async (req, res) => {
  try {
    const { orderId } = req.body;
    if (!orderId) return res.status(400).json({ success: false, message: "Order ID is required" });

    const order = await Order.findOne({ _id: orderId, user: req.user._id });
    if (!order) return res.status(404).json({ success: false, message: "Order not found" });
    if (order.paymentMethod !== "ONLINE" || order.orderStatus === "Cancelled") {
      return res.status(400).json({ success: false, message: "This order cannot be paid online" });
    }
    if (order.paymentStatus === "Paid") {
      return res.status(409).json({ success: false, message: "Order is already paid" });
    }
    if (order.razorpayOrderId) {
      return res.status(200).json({
        success: true,
        razorpayOrder: {
          id: order.razorpayOrderId,
          amount: Math.round(order.finalAmount * 100),
          currency: "INR",
        },
      });
    }

    const razorpayOrder = await razorpay.orders.create({
      amount: Math.round(order.finalAmount * 100),
      currency: "INR",
      receipt: `order_${order._id}`,
    });
    order.razorpayOrderId = razorpayOrder.id;
    await order.save();
    return res.status(200).json({ success: true, razorpayOrder });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const verifyPayment = async (req, res) => {
  try {
    const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
    const order = await Order.findOne({ _id: orderId, user: req.user._id });
    if (!order) return res.status(404).json({ success: false, message: "Order not found" });
    if (order.paymentStatus === "Paid") {
      return res.status(200).json({ success: true, message: "Payment already verified", order });
    }
    if (!process.env.RAZORPAY_KEY_SECRET || order.razorpayOrderId !== razorpay_order_id) {
      return res.status(400).json({ success: false, message: "Payment order does not match" });
    }

    const expected = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");
    if (!constantTimeEqual(expected, razorpay_signature)) {
      return res.status(400).json({ success: false, message: "Payment verification failed" });
    }

    const updated = await Order.findOneAndUpdate(
      { _id: order._id, user: req.user._id, paymentStatus: { $ne: "Paid" } },
      { $set: {
        paymentStatus: "Paid",
        razorpayPaymentId: razorpay_payment_id,
        razorpaySignature: razorpay_signature,
      } },
      { returnDocument: "after" }
    );
    await clearCart(req.user._id);
    return res.status(200).json({
      success: true,
      message: "Payment verified successfully",
      order: updated || await Order.findById(order._id),
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const retryPayment = async (req, res) => {
  try {
    const { orderId } = req.body;
    if (!orderId) return res.status(400).json({ success: false, message: "Order ID is required" });
    const order = await Order.findOne({ _id: orderId, user: req.user._id });
    if (!order) return res.status(404).json({ success: false, message: "Order not found" });
    if (order.paymentStatus === "Paid" || order.orderStatus === "Cancelled") {
      return res.status(400).json({ success: false, message: "This order cannot be paid again" });
    }

    const razorpayOrder = await razorpay.orders.create({
      amount: Math.round(order.finalAmount * 100),
      currency: "INR",
      receipt: `retry_${order._id}_${Date.now()}`,
    });
    order.razorpayOrderId = razorpayOrder.id;
    order.paymentStatus = "Pending";
    await order.save();
    return res.status(200).json({ success: true, message: "Payment retry order created successfully", razorpayOrder });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const paymentWebhook = async (req, res) => {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  const signature = req.get("x-razorpay-signature");
  if (!secret || !Buffer.isBuffer(req.body) || !signature) {
    return res.status(400).json({ success: false, message: "Webhook is not configured or signature is missing" });
  }

  const expected = crypto.createHmac("sha256", secret).update(req.body).digest("hex");
  if (!constantTimeEqual(expected, signature)) {
    return res.status(400).json({ success: false, message: "Invalid webhook signature" });
  }

  try {
    const event = JSON.parse(req.body.toString("utf8"));
    const payment = event.payload?.payment?.entity;
    if (event.event === "payment.captured" && payment?.order_id) {
      const updated = await Order.findOneAndUpdate(
        { razorpayOrderId: payment.order_id, paymentStatus: { $ne: "Paid" } },
        { $set: { paymentStatus: "Paid", razorpayPaymentId: payment.id || "" } },
        { returnDocument: "after" }
      );
      if (updated) await clearCart(updated.user);
    } else if (event.event === "payment.failed" && payment?.order_id) {
      await Order.updateOne(
        { razorpayOrderId: payment.order_id, paymentStatus: { $ne: "Paid" } },
        { $set: { paymentStatus: "Failed" } }
      );
    }
    return res.status(200).json({ success: true, received: true });
  } catch {
    return res.status(400).json({ success: false, message: "Invalid webhook payload" });
  }
};

module.exports = { createRazorpayOrder, verifyPayment, retryPayment, paymentWebhook };
