const express = require("express");
const router = express.Router();

const {
  addReview,
  checkReviewEligibility,
  getProductReviews,
  updateReview,
  deleteReview,
} = require("../controllers/review.controller");

const verifyJWT = require("../middleware/auth.middleware");

// User
router.post("/", verifyJWT, addReview);
router.get("/:productId/eligibility", verifyJWT, checkReviewEligibility);

// Public
router.get("/:productId", getProductReviews);

// Update own review
router.put("/:id", verifyJWT, updateReview);

// Delete own review
router.delete("/:id", verifyJWT, deleteReview);

module.exports = router;
