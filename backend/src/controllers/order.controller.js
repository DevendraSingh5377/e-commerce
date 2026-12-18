const Order = require("../models/Order");
const Cart = require("../models/Cart");
const Address = require("../models/Address");
const calculateCart = require("../utils/calculateCart");
const { resolveItemPricing } = require("../utils/calculateCart");
const {
  reserveOrderStock,
  restoreOrderStock,
} = require("../services/inventory.service");

// POST /api/orders/place
const placeOrder = async (req, res) => {
  let stockReserved = false;
  let orderItems = [];

  try {
    const { addressId, paymentMethod = "COD" } = req.body;

    const cart = await Cart.findOne({ user: req.user._id })
      .populate("items.product")
      .populate("coupon");

    if (!cart || cart.items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Your cart is empty",
      });
    }

    await calculateCart(cart);

    if (cart.items.length === 0) {
      await cart.save();
      return res.status(400).json({
        success: false,
        message: "No valid products remain in your cart",
      });
    }

    // Resolve requested address or default address
    let address = null;
    if (addressId) {
      address = await Address.findOne({
        _id: addressId,
        user: req.user._id,
      });
    }
    if (!address) {
      address = await Address.findOne({
        user: req.user._id,
        isDefault: true,
      });
    }

    if (!address) {
      return res.status(400).json({
        success: false,
        message: "No shipping address found",
      });
    }

    orderItems = cart.items.map((item) => {
      const { basePrice, effectivePrice } = resolveItemPricing(item);
      return {
        product: item.product._id,
        variantId: item.variantId || null,
        variantLabel: item.variantLabel || "",
        name: item.product.name,
        image: item.product.image?.url || "",
        price: basePrice,
        discountPrice: effectivePrice,
        quantity: item.quantity,
      };
    });

    // Atomically validate & deduct stock for every item
    await reserveOrderStock(orderItems, req.user._id);
    stockReserved = true;

    const order = await Order.create({
      user: req.user._id,
      items: orderItems,
      address: address._id,
      totalPrice: cart.totalPrice,
      totalDiscount: cart.totalDiscount,
      couponCode: cart.coupon ? cart.coupon.code : "",
      couponDiscount: cart.couponDiscount,
      finalAmount: cart.finalAmount,
      paymentMethod,
      paymentStatus: "Pending",
    });

    // For COD, clear cart immediately; for ONLINE, payment verify clears cart
    if (paymentMethod === "COD") {
      cart.items = [];
      cart.totalPrice = 0;
      cart.totalDiscount = 0;
      cart.coupon = null;
      cart.couponDiscount = 0;
      cart.finalAmount = 0;
      await cart.save();
    } else {
      await cart.save();
    }

    res.status(201).json({
      success: true,
      message: "Order placed successfully",
      order,
    });
  } catch (error) {
    if (stockReserved && orderItems.length > 0) {
      await restoreOrderStock({ items: orderItems }, "order_cancelled", req.user._id);
    }

    const statusCode = error.message?.startsWith("Insufficient stock") ? 400 : 500;
    res.status(statusCode).json({
      success: false,
      message: error.message,
    });
  }
};

// GET /api/orders/my-orders
const getMyOrders = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const skip = (page - 1) * limit;

    const filter = { user: req.user._id };

    const [totalOrders, orders] = await Promise.all([
      Order.countDocuments(filter),
      Order.find(filter)
        .populate("address")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
    ]);

    const totalPages = Math.max(1, Math.ceil(totalOrders / limit));

    res.status(200).json({
      success: true,
      currentPage: page,
      totalPages,
      totalOrders,
      count: orders.length,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
      orders,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// GET /api/orders/:id
const getOrderById = async (req, res) => {
  try {
    const order = await Order.findOne({
      _id: req.params.id,
      user: req.user._id,
    }).populate("address");

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    res.status(200).json({
      success: true,
      order,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// GET /api/orders/all
const getAllOrders = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const skip = (page - 1) * limit;
    const { status, search } = req.query;

    const filter = {};
    if (status && status.trim()) {
      filter.orderStatus = status.trim();
    }

    // If searching by customer name/email, pre-resolve matching user IDs
    if (search && search.trim()) {
      const User = require("../models/User");
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const matchedUsers = await User.find({
        $or: [
          { name: { $regex: escaped, $options: "i" } },
          { email: { $regex: escaped, $options: "i" } },
        ],
      })
        .select("_id")
        .lean();

      filter.user = { $in: matchedUsers.map((u) => u._id) };
    }

    const [totalOrders, orders] = await Promise.all([
      Order.countDocuments(filter),
      Order.find(filter)
        .populate("user", "name email")
        .populate("address")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
    ]);

    const totalPages = Math.max(1, Math.ceil(totalOrders / limit));

    res.status(200).json({
      success: true,
      currentPage: page,
      totalPages,
      totalOrders,
      count: orders.length,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
      orders,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// PATCH /api/orders/status/:id
const updateOrderStatus = async (req, res) => {
  try {
    const { orderStatus } = req.body;

    const allowedStatus = [
      "Pending",
      "Packed",
      "Shipped",
      "Delivered",
      "Cancelled",
    ];

    if (!allowedStatus.includes(orderStatus)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order status",
      });
    }

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    if (order.orderStatus === "Cancelled" && orderStatus !== "Cancelled") {
      return res.status(400).json({
        success: false,
        message: "Cancelled orders cannot be reopened",
      });
    }

    const wasCancelled = order.orderStatus === "Cancelled";
    order.orderStatus = orderStatus;
    await order.save();

    if (!wasCancelled && orderStatus === "Cancelled") {
      await restoreOrderStock(order, "order_cancelled", req.user._id);
    }

    res.status(200).json({
      success: true,
      message: "Order status updated successfully",
      order,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// DELETE /api/orders/:id
const deleteOrder = async (req, res) => {
  try {
    const order = await Order.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    if (order.paymentStatus === "Paid" || order.orderStatus !== "Pending") {
      return res.status(400).json({
        success: false,
        message: "Only pending unpaid orders can be cancelled/deleted",
      });
    }

    if (order.orderStatus !== "Cancelled") {
      await restoreOrderStock(order, "order_deleted", req.user._id);
    }

    await Order.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: "Order deleted",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  placeOrder,
  getMyOrders,
  getOrderById,
  getAllOrders,
  updateOrderStatus,
  deleteOrder,
};
