import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  FaArrowLeft,
  FaBalanceScale,
  FaEdit,
  FaHeart,
  FaMinus,
  FaPlus,
  FaRegHeart,
  FaShoppingCart,
  FaStar,
  FaTrash,
} from "react-icons/fa";
import { getProductById } from "../../services/productService";
import { addToCart } from "../../services/cartService";
import {
  addReview,
  checkReviewEligibility,
  deleteReview,
  getProductReviews,
  updateReview,
} from "../../services/reviewService";
import { useAuth } from "../../context/AuthContext";
import { useWishlist } from "../../context/WishlistContext";
import { useCompare } from "../../context/CompareContext";
import Pagination from "../../components/common/Pagination";
import {
  currency,
  getDiscountPercent,
  getEffectivePrice,
} from "../../utils/formatCurrency";
import "./ProductDetails.css";

const specLabels = [
  { key: "weightClass", label: "Weight Class" },
  { key: "balance", label: "Balance" },
  { key: "flex", label: "Shaft Flex" },
  { key: "maxTension", label: "Max Tension" },
  { key: "material", label: "Material" },
  { key: "playerLevel", label: "Player Level" },
];

const ProductDetails = () => {
  const { id } = useParams();
  const { isLoggedIn, user } = useAuth();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { isInCompare, toggleCompare } = useCompare();

  const [product, setProduct] = useState(null);
  const [selectedVariantId, setSelectedVariantId] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);

  const [reviews, setReviews] = useState([]);
  const [ratingCounts, setRatingCounts] = useState({ 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 });
  const [reviewsPage, setReviewsPage] = useState(1);
  const [reviewsTotalPages, setReviewsTotalPages] = useState(1);
  const [totalReviews, setTotalReviews] = useState(0);
  const [eligibility, setEligibility] = useState({
    hasPurchased: false,
    hasReviewed: false,
    canReview: false,
    existingReview: null,
  });

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [editingReviewId, setEditingReviewId] = useState(null);
  const [submittingReview, setSubmittingReview] = useState(false);

  const fetchAllData = useCallback(
    async (page = 1) => {
      try {
        const [prodRes, revRes, eligRes] = await Promise.all([
          getProductById(id),
          getProductReviews(id, { page, limit: 6 }),
          isLoggedIn ? checkReviewEligibility(id) : Promise.resolve(null),
        ]);

        const prod = prodRes.product;
        setProduct(prod);
        setError("");
        if (Array.isArray(prod?.variants) && prod.variants.length > 0) {
          setSelectedVariantId((prev) => {
            if (prev && prod.variants.some((v) => v._id === prev)) return prev;
            const defaultVar =
              prod.variants.find((v) => v.stock > 0) || prod.variants[0];
            return defaultVar._id;
          });
        } else {
          setSelectedVariantId(null);
        }

        setReviews(revRes.reviews || []);
        setRatingCounts(revRes.ratingCounts || { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 });
        setReviewsPage(revRes.currentPage || 1);
        setReviewsTotalPages(revRes.totalPages || 1);
        setTotalReviews(revRes.totalReviews || 0);

        if (eligRes) {
          setEligibility(eligRes);
        } else {
          setEligibility({
            hasPurchased: false,
            hasReviewed: false,
            canReview: false,
            existingReview: null,
          });
        }
      } catch (err) {
        setError(err?.response?.data?.message || "Failed to load product details.");
      } finally {
        setLoading(false);
      }
    },
    [id, isLoggedIn]
  );

  const loadReviewsPage = async (page) => {
    try {
      const revRes = await getProductReviews(id, { page, limit: 6 });
      setReviews(revRes.reviews || []);
      setRatingCounts(revRes.ratingCounts || { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 });
      setReviewsPage(revRes.currentPage || 1);
      setReviewsTotalPages(revRes.totalPages || 1);
      setTotalReviews(revRes.totalReviews || 0);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    let ignore = false;
    async function init() {
      await Promise.resolve();
      if (!ignore) {
        await fetchAllData(1);
      }
    }
    init();
    return () => {
      ignore = true;
    };
  }, [fetchAllData]);

  const selectedVariant = useMemo(() => {
    if (!product?.variants?.length) return null;
    return (
      product.variants.find((v) => v._id === selectedVariantId) ||
      product.variants[0]
    );
  }, [product, selectedVariantId]);

  const activePrice = selectedVariant ? selectedVariant.price : product?.price || 0;
  const activeDiscountPrice = selectedVariant
    ? selectedVariant.discountPrice
    : product?.discountPrice || 0;
  const effectivePrice = getEffectivePrice(activePrice, activeDiscountPrice);
  const discountPct = getDiscountPercent(activePrice, activeDiscountPrice);
  const activeStock = selectedVariant
    ? selectedVariant.stock
    : product?.stock || 0;
  const lowStockThreshold = product?.lowStockThreshold ?? 5;
  const isLowStock = activeStock > 0 && activeStock <= lowStockThreshold;
  const safeQuantity = Math.max(1, Math.min(quantity, Math.max(1, activeStock)));

  const handleAddToCart = async () => {
    if (!isLoggedIn) {
      toast.error("Please login to add products to your cart.");
      return;
    }

    try {
      setAdding(true);
      const data = await addToCart(
        product._id,
        safeQuantity,
        selectedVariant?._id || null
      );
      toast.success(data.message || "Added to cart");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not add to cart.");
    } finally {
      setAdding(false);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewComment.trim()) {
      toast.error("Please enter your review comment.");
      return;
    }

    try {
      setSubmittingReview(true);
      if (editingReviewId) {
        const data = await updateReview(editingReviewId, {
          rating: reviewRating,
          comment: reviewComment.trim(),
        });
        toast.success(data.message || "Review updated");
        setEditingReviewId(null);
      } else {
        const data = await addReview({
          productId: id,
          rating: reviewRating,
          comment: reviewComment.trim(),
        });
        toast.success(data.message || "Review submitted");
      }
      setReviewComment("");
      setReviewRating(5);
      await fetchAllData(1);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not submit review.");
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleEditReview = (review) => {
    setEditingReviewId(review._id);
    setReviewRating(review.rating);
    setReviewComment(review.comment);
  };

  const handleDeleteReview = async (reviewId) => {
    if (!window.confirm("Delete your review?")) return;

    try {
      const data = await deleteReview(reviewId);
      toast.success(data.message || "Review deleted");
      if (editingReviewId === reviewId) {
        setEditingReviewId(null);
        setReviewComment("");
        setReviewRating(5);
      }
      await fetchAllData(1);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not delete review.");
    }
  };

  if (loading) {
    return <div className="pd-status">Loading product details...</div>;
  }

  if (error || !product) {
    return (
      <div className="pd-status">
        <p>{error || "Product not found."}</p>
        <Link to="/products" className="pd-back-link">
          <FaArrowLeft /> Back to Products
        </Link>
      </div>
    );
  }

  const wishlisted = isWishlisted(product._id);
  const compared = isInCompare(product._id);
  const availableSpecs = specLabels.filter(
    ({ key }) => product.specs && product.specs[key]
  );

  return (
    <section className="product-details-page">
      <Link to="/products" className="pd-back-link">
        <FaArrowLeft /> Back to Products
      </Link>

      <div className="pd-main">
        <div className="pd-image-box">
          {discountPct > 0 && (
            <span className="pd-discount-tag">-{discountPct}% OFF</span>
          )}
          <img
            src={product.image?.url || "/images/nopro.png"}
            alt={product.name}
          />
        </div>

        <div className="pd-info">
          <div className="pd-badges">
            <span className="pd-brand">{product.brand}</span>
            <span className="pd-category">{product.category}</span>
            <span className="pd-rating-pill">
              <FaStar /> {Number(product.averageRating || 0).toFixed(1)} (
              {product.numReviews || 0} reviews)
            </span>
          </div>

          <h1>{product.name}</h1>

          <div className="pd-price-box">
            <strong>{currency(effectivePrice)}</strong>
            {effectivePrice < activePrice && (
              <span className="pd-mrp">{currency(activePrice)}</span>
            )}
          </div>

          <div
            className={`pd-stock-badge ${
              activeStock <= 0 ? "out" : isLowStock ? "low" : "in"
            }`}
          >
            {activeStock <= 0
              ? "Out of Stock"
              : isLowStock
              ? `Low Stock — only ${activeStock} left`
              : `In Stock (${activeStock} available)`}
          </div>

          {product.description && (
            <p className="pd-description">{product.description}</p>
          )}

          {Array.isArray(product.variants) && product.variants.length > 0 && (
            <div className="pd-variants">
              <h3>Select Variant</h3>
              <div className="pd-variant-grid">
                {product.variants.map((variant) => {
                  const isSelected = selectedVariant?._id === variant._id;
                  const varPrice = getEffectivePrice(
                    variant.price,
                    variant.discountPrice
                  );
                  return (
                    <button
                      type="button"
                      key={variant._id}
                      onClick={() => setSelectedVariantId(variant._id)}
                      className={`pd-variant-btn ${isSelected ? "selected" : ""} ${
                        variant.stock <= 0 ? "oos" : ""
                      }`}
                    >
                      <span className="var-label">{variant.label}</span>
                      <span className="var-meta">
                        {currency(varPrice)} ·{" "}
                        {variant.stock > 0 ? `${variant.stock} left` : "Out"}
                      </span>
                    </button>
                  );
                })}
              </div>

              {selectedVariant && (
                <div className="pd-variant-attrs">
                  {selectedVariant.sku && <span>SKU: {selectedVariant.sku}</span>}
                  {selectedVariant.attributes?.weight && (
                    <span>Weight: {selectedVariant.attributes.weight}</span>
                  )}
                  {selectedVariant.attributes?.gripSize && (
                    <span>Grip: {selectedVariant.attributes.gripSize}</span>
                  )}
                  {selectedVariant.attributes?.size && (
                    <span>Size: {selectedVariant.attributes.size}</span>
                  )}
                  {selectedVariant.attributes?.color && (
                    <span>Color: {selectedVariant.attributes.color}</span>
                  )}
                  {selectedVariant.attributes?.tension && (
                    <span>Tension: {selectedVariant.attributes.tension}</span>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="pd-actions">
            <div className="pd-qty">
              <button
                type="button"
                disabled={safeQuantity <= 1 || activeStock <= 0}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              >
                <FaMinus />
              </button>
              <span>{safeQuantity}</span>
              <button
                type="button"
                disabled={safeQuantity >= activeStock || activeStock <= 0}
                onClick={() => setQuantity((q) => Math.min(activeStock, q + 1))}
              >
                <FaPlus />
              </button>
            </div>

            <button
              type="button"
              className="pd-add-btn"
              disabled={activeStock <= 0 || adding}
              onClick={handleAddToCart}
            >
              <FaShoppingCart />
              {adding
                ? "Adding..."
                : activeStock <= 0
                ? "Out of Stock"
                : "Add to Cart"}
            </button>

            <button
              type="button"
              className={`pd-icon-btn ${wishlisted ? "active-wish" : ""}`}
              onClick={() => toggleWishlist(product._id)}
              title={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
            >
              {wishlisted ? <FaHeart /> : <FaRegHeart />}
            </button>

            <button
              type="button"
              className={`pd-icon-btn ${compared ? "active-compare" : ""}`}
              onClick={() => toggleCompare(product)}
              title={compared ? "Remove from compare" : "Add to compare"}
            >
              <FaBalanceScale />
            </button>
          </div>

          {availableSpecs.length > 0 && (
            <div className="pd-specs">
              <h3>Technical Specifications</h3>
              <dl>
                {availableSpecs.map(({ key, label }) => (
                  <div className="pd-spec-row" key={key}>
                    <dt>{label}</dt>
                    <dd>{product.specs[key]}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </div>

      {/* Reviews Section */}
      <div className="pd-reviews-section">
        <div className="pd-reviews-summary">
          <div>
            <h2>Customer Reviews</h2>
            <div className="pd-big-rating">
              <strong>{Number(product.averageRating || 0).toFixed(1)}</strong>
              <div>
                <div className="stars-row">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <FaStar
                      key={star}
                      className={
                        star <= Math.round(product.averageRating || 0)
                          ? "star filled"
                          : "star"
                      }
                    />
                  ))}
                </div>
                <span>Based on {totalReviews} review(s)</span>
              </div>
            </div>
          </div>

          <div className="pd-rating-bars">
            {[5, 4, 3, 2, 1].map((star) => {
              const count = ratingCounts[star] || 0;
              const pct =
                totalReviews > 0 ? Math.round((count / totalReviews) * 100) : 0;
              return (
                <div className="rating-bar-row" key={star}>
                  <span>{star}★</span>
                  <div className="rating-bar-track">
                    <div
                      className="rating-bar-fill"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span>{count}</span>
                </div>
              );
            })}
          </div>
        </div>

        {isLoggedIn && (eligibility.canReview || editingReviewId) && (
          <form className="pd-review-form" onSubmit={handleReviewSubmit}>
            <h3>
              {editingReviewId ? "Edit Your Review" : "Write a Verified Review"}
            </h3>
            <div className="pd-star-picker">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  type="button"
                  key={star}
                  onClick={() => setReviewRating(star)}
                  className={star <= reviewRating ? "star-btn active" : "star-btn"}
                  aria-label={`Rate ${star} stars`}
                >
                  <FaStar />
                </button>
              ))}
              <span>{reviewRating} / 5</span>
            </div>

            <textarea
              rows="3"
              placeholder="Share how this gear performs on court..."
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              required
            />

            <div className="pd-review-form-actions">
              <button type="submit" disabled={submittingReview}>
                {submittingReview
                  ? "Saving..."
                  : editingReviewId
                  ? "Update Review"
                  : "Submit Review"}
              </button>
              {editingReviewId && (
                <button
                  type="button"
                  className="cancel-edit-btn"
                  onClick={() => {
                    setEditingReviewId(null);
                    setReviewComment("");
                    setReviewRating(5);
                  }}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        )}

        {isLoggedIn &&
          !eligibility.canReview &&
          !editingReviewId &&
          !eligibility.hasReviewed && (
            <p className="pd-review-hint">
              Verified buyers whose order has been delivered can write a review
              here.
            </p>
          )}

        {reviews.length === 0 ? (
          <p className="pd-no-reviews">
            No reviews yet. Be the first verified buyer to review!
          </p>
        ) : (
          <div className="pd-reviews-list">
            {reviews.map((review) => {
              const reviewUserId = review.user?._id || review.user;
              const currentUserId = user?.id || user?._id;
              const isOwner =
                isLoggedIn &&
                currentUserId &&
                reviewUserId &&
                reviewUserId.toString() === currentUserId.toString();

              return (
                <article className="pd-review-card" key={review._id}>
                  <div className="pd-review-head">
                    <div>
                      <strong>{review.user?.name || "Verified Player"}</strong>
                      <span className="pd-review-date">
                        {new Date(review.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="pd-review-stars">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <FaStar
                          key={star}
                          className={star <= review.rating ? "star filled" : "star"}
                        />
                      ))}
                    </div>
                  </div>

                  <p>{review.comment}</p>

                  {isOwner && (
                    <div className="pd-review-owner-actions">
                      <button
                        type="button"
                        onClick={() => handleEditReview(review)}
                      >
                        <FaEdit /> Edit
                      </button>
                      <button
                        type="button"
                        className="danger"
                        onClick={() => handleDeleteReview(review._id)}
                      >
                        <FaTrash /> Delete
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}

        <Pagination
          currentPage={reviewsPage}
          totalPages={reviewsTotalPages}
          onPageChange={(page) => loadReviewsPage(page)}
        />
      </div>
    </section>
  );
};

export default ProductDetails;
