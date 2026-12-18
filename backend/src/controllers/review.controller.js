const mongoose = require("mongoose");
const Review = require("../models/Review");
const Product = require("../models/Product");
const Order = require("../models/Order");

const recalculateProductRating = async (productId) => {
  const stats = await Review.aggregate([
    { $match: { product: new mongoose.Types.ObjectId(productId) } },
    {
      $group: {
        _id: "$product",
        avgRating: { $avg: "$rating" },
        numReviews: { $sum: 1 },
      },
    },
  ]);

  const product = await Product.findById(productId);
  if (!product) return { averageRating: 0, numReviews: 0 };

  if (stats.length === 0) {
    product.averageRating = 0;
    product.numReviews = 0;
  } else {
    product.averageRating = Number(stats[0].avgRating.toFixed(2));
    product.numReviews = stats[0].numReviews;
  }

  await product.save();
  return {
    averageRating: product.averageRating,
    numReviews: product.numReviews,
  };
};

// ====================================
// Add Review
// ====================================
const addReview = async (req, res) => {
  try {
    const { productId, rating, comment } = req.body;
    const numericRating = Number(rating);

    if (!Number.isFinite(numericRating) || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({
        success: false,
        message: "Rating must be between 1 and 5",
      });
    }

    if (!comment || !String(comment).trim()) {
      return res.status(400).json({
        success: false,
        message: "Review comment is required",
      });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    const hasPurchased = await Order.findOne({
      user: req.user._id,
      orderStatus: "Delivered",
      "items.product": productId,
    });

    if (!hasPurchased) {
      return res.status(403).json({
        success: false,
        message: "You can review only delivered products you have purchased",
      });
    }

    const existingReview = await Review.findOne({
      user: req.user._id,
      product: productId,
    });

    if (existingReview) {
      return res.status(400).json({
        success: false,
        message: "You have already reviewed this product",
      });
    }

    const review = await Review.create({
      user: req.user._id,
      product: productId,
      rating: numericRating,
      comment: String(comment).trim(),
    });

    const summary = await recalculateProductRating(productId);

    res.status(201).json({
      success: true,
      message: "Review added successfully",
      review,
      averageRating: summary.averageRating,
      totalReviews: summary.numReviews,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ====================================
// Check Review Eligibility
// ====================================
const checkReviewEligibility = async (req, res) => {
  try {
    const { productId } = req.params;

    const [hasPurchased, existingReview] = await Promise.all([
      Order.exists({
        user: req.user._id,
        orderStatus: "Delivered",
        "items.product": productId,
      }),
      Review.findOne({
        user: req.user._id,
        product: productId,
      }).lean(),
    ]);

    res.status(200).json({
      success: true,
      hasPurchased: Boolean(hasPurchased),
      hasReviewed: Boolean(existingReview),
      canReview: Boolean(hasPurchased) && !existingReview,
      existingReview: existingReview || null,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ====================================
// Get Reviews for Product (Paginated + Rating Breakdown)
// ====================================
const getProductReviews = async (req, res) => {
  try {
    const { productId } = req.params;
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(30, Math.max(1, parseInt(req.query.limit, 10) || 8));
    const skip = (page - 1) * limit;

    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    const filter = { product: productId };

    const [totalReviews, reviews, distribution] = await Promise.all([
      Review.countDocuments(filter),
      Review.find(filter)
        .populate("user", "name email")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Review.aggregate([
        { $match: { product: new mongoose.Types.ObjectId(productId) } },
        { $group: { _id: "$rating", count: { $sum: 1 } } },
      ]),
    ]);

    const ratingCounts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    for (const row of distribution) {
      if (row._id >= 1 && row._id <= 5) {
        ratingCounts[row._id] = row.count;
      }
    }

    const totalPages = Math.max(1, Math.ceil(totalReviews / limit));

    res.status(200).json({
      success: true,
      currentPage: page,
      totalPages,
      totalReviews,
      count: reviews.length,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
      ratingCounts,
      reviews,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ====================================
// Update Review
// ====================================
const updateReview = async (req, res) => {
  try {
    const { rating, comment } = req.body;

    const review = await Review.findById(req.params.id);
    if (!review) {
      return res.status(404).json({
        success: false,
        message: "Review not found",
      });
    }

    if (review.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You can only update your own review",
      });
    }

    if (rating !== undefined) {
      const numericRating = Number(rating);
      if (!Number.isFinite(numericRating) || numericRating < 1 || numericRating > 5) {
        return res.status(400).json({
          success: false,
          message: "Rating must be between 1 and 5",
        });
      }
      review.rating = numericRating;
    }

    if (comment !== undefined && String(comment).trim()) {
      review.comment = String(comment).trim();
    }

    await review.save();
    const summary = await recalculateProductRating(review.product);

    res.status(200).json({
      success: true,
      message: "Review updated successfully",
      review,
      averageRating: summary.averageRating,
      totalReviews: summary.numReviews,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ====================================
// Delete Review
// ====================================
const deleteReview = async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) {
      return res.status(404).json({
        success: false,
        message: "Review not found",
      });
    }

    if (review.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You can only delete your own review",
      });
    }

    const productId = review.product;
    await review.deleteOne();
    const summary = await recalculateProductRating(productId);

    res.status(200).json({
      success: true,
      message: "Review deleted successfully",
      averageRating: summary.averageRating,
      totalReviews: summary.numReviews,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  addReview,
  checkReviewEligibility,
  getProductReviews,
  updateReview,
  deleteReview,
};
