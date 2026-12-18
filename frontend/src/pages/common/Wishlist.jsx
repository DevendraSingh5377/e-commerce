import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FaHeart, FaShoppingCart, FaTrash } from "react-icons/fa";
import {
  getWishlist,
  moveWishlistItemToCart,
  removeFromWishlist,
} from "../../services/wishlistService";
import { useAuth } from "../../context/AuthContext";
import { useWishlist } from "../../context/WishlistContext";
import { currency, getEffectivePrice } from "../../utils/formatCurrency";
import "./StorePages.css";
import toast from "react-hot-toast";

const Wishlist = () => {
  const { isLoggedIn } = useAuth();
  const { refreshWishlist } = useWishlist();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let ignore = false;
    async function initWishlist() {
      if (!isLoggedIn) {
        await Promise.resolve();
        if (!ignore) setLoading(false);
        return;
      }

      try {
        const data = await getWishlist();
        if (!ignore) setProducts(data.products || []);
      } catch (error) {
        if (!ignore) {
          toast.error(
            error?.response?.data?.message || "Failed to load wishlist."
          );
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    }
    initWishlist();
    return () => {
      ignore = true;
    };
  }, [isLoggedIn]);

  const handleRemove = async (productId) => {
    try {
      const data = await removeFromWishlist(productId);
      setProducts(data.wishlist?.products || []);
      await refreshWishlist();
      toast.success(data.message);
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "Could not remove product."
      );
    }
  };

  const handleMoveToCart = async (product) => {
    const firstAvailableVariant = product.variants?.find((v) => v.stock > 0);
    try {
      const data = await moveWishlistItemToCart(
        product._id,
        firstAvailableVariant?._id || null
      );
      toast.success(data.message);
      const updated = await getWishlist();
      setProducts(updated.products || []);
      await refreshWishlist();
    } catch (error) {
      toast.error(error?.response?.data?.message || "Could not move product.");
    }
  };

  if (!isLoggedIn) {
    return (
      <section className="store-empty">
        <FaHeart />
        <h1>Your Wishlist</h1>
        <p>Please login to save and manage your favorite products.</p>
        <Link to="/login">Login</Link>
      </section>
    );
  }

  if (loading) {
    return <div className="store-status">Loading wishlist...</div>;
  }

  return (
    <section className="store-page">
      <div className="store-heading">
        <div>
          <span>Saved Gear</span>
          <h1>Your Wishlist</h1>
        </div>
        <Link to="/products">Browse Products</Link>
      </div>

      {products.length === 0 ? (
        <div className="store-empty">
          <FaHeart />
          <h2>No saved products yet</h2>
          <p>
            Save products you like and move them to cart when you are ready.
          </p>
          <Link to="/products">Explore Products</Link>
        </div>
      ) : (
        <div className="wishlist-grid">
          {products.map((product) => {
            const effPrice = getEffectivePrice(
              product.price,
              product.discountPrice
            );
            const inStock = (product.stock || 0) > 0;

            return (
              <article className="wishlist-card" key={product._id}>
                <Link to={`/products/${product._id}`}>
                  <img
                    src={product.image?.url || "/images/nopro.png"}
                    alt={product.name}
                  />
                </Link>
                <div>
                  <span>{product.brand}</span>
                  <Link
                    to={`/products/${product._id}`}
                    style={{ textDecoration: "none" }}
                  >
                    <h3>{product.name}</h3>
                  </Link>
                  <strong>{currency(effPrice)}</strong>
                  <p
                    style={{
                      margin: "6px 0 0",
                      fontSize: "0.85rem",
                      fontWeight: 700,
                      color: inStock ? "#15803d" : "#dc2626",
                    }}
                  >
                    {inStock ? `${product.stock} in stock` : "Out of stock"}
                  </p>
                </div>
                <div className="wishlist-actions">
                  <button
                    type="button"
                    disabled={!inStock}
                    onClick={() => handleMoveToCart(product)}
                    style={
                      !inStock
                        ? { opacity: 0.5, cursor: "not-allowed" }
                        : undefined
                    }
                  >
                    <FaShoppingCart />
                    {inStock ? "Move to Cart" : "Out of Stock"}
                  </button>
                  <button
                    className="icon-danger"
                    type="button"
                    onClick={() => handleRemove(product._id)}
                    aria-label="Remove from wishlist"
                  >
                    <FaTrash />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};

export default Wishlist;
