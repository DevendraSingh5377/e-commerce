const User = require("../models/User");
const Product = require("../models/Product");
const Order = require("../models/Order");
const InventoryLog = require("../models/InventoryLog");

const getDashboardStats = async (req, res) => {
  try {
    const [
      totalUsers,
      totalProducts,
      totalOrders,
      revenueAgg,
      recentOrders,
      lowStockProducts,
      statusAgg,
      topSellingProducts,
      monthlyRevenue,
    ] = await Promise.all([
      User.countDocuments(),
      Product.countDocuments(),
      Order.countDocuments(),
      Order.aggregate([
        { $match: { orderStatus: { $ne: "Cancelled" } } },
        { $group: { _id: null, totalRevenue: { $sum: "$finalAmount" } } },
      ]),
      Order.find()
        .populate("user", "name email")
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
      Product.find({ stock: { $lte: 5 } })
        .select("name brand stock lowStockThreshold discountPrice price")
        .sort({ stock: 1 })
        .limit(8)
        .lean(),
      Order.aggregate([
        { $group: { _id: "$orderStatus", count: { $sum: 1 } } },
      ]),
      Order.aggregate([
        { $unwind: "$items" },
        {
          $group: {
            _id: "$items.product",
            totalSold: { $sum: "$items.quantity" },
          },
        },
        { $sort: { totalSold: -1 } },
        { $limit: 5 },
        {
          $lookup: {
            from: "products",
            localField: "_id",
            foreignField: "_id",
            as: "product",
          },
        },
        { $unwind: "$product" },
        {
          $project: {
            _id: "$product._id",
            name: "$product.name",
            brand: "$product.brand",
            image: "$product.image",
            totalSold: 1,
          },
        },
      ]),
      Order.aggregate([
        { $match: { orderStatus: { $ne: "Cancelled" } } },
        {
          $group: {
            _id: {
              year: { $year: "$createdAt" },
              month: { $month: "$createdAt" },
            },
            revenue: { $sum: "$finalAmount" },
            orders: { $sum: 1 },
          },
        },
        { $sort: { "_id.year": 1, "_id.month": 1 } },
      ]),
    ]);

    const totalRevenue = revenueAgg[0]?.totalRevenue || 0;
    const orderStatusSummary = {
      Pending: 0,
      Packed: 0,
      Shipped: 0,
      Delivered: 0,
      Cancelled: 0,
    };
    for (const entry of statusAgg) {
      if (Object.prototype.hasOwnProperty.call(orderStatusSummary, entry._id)) {
        orderStatusSummary[entry._id] = entry.count;
      }
    }

    res.status(200).json({
      success: true,
      stats: {
        totalUsers,
        totalProducts,
        totalOrders,
        totalRevenue,
      },
      orderStatusSummary,
      lowStockProducts,
      topSellingProducts,
      monthlyRevenue,
      recentOrders,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

const getInventoryOverview = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 15));
    const skip = (page - 1) * limit;

    const [lowStockProducts, totalLogs, logs] = await Promise.all([
      Product.find({ $expr: { $lte: ["$stock", "$lowStockThreshold"] } })
        .select("name brand category stock lowStockThreshold variants image")
        .sort({ stock: 1 })
        .limit(20)
        .lean(),
      InventoryLog.countDocuments(),
      InventoryLog.find()
        .populate("product", "name brand")
        .populate("updatedBy", "name email")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
    ]);

    const totalPages = Math.max(1, Math.ceil(totalLogs / limit));

    res.status(200).json({
      success: true,
      lowStockProducts,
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

module.exports = {
  getDashboardStats,
  getInventoryOverview,
};
