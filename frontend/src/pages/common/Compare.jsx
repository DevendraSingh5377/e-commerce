import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { FaBalanceScale, FaShoppingCart, FaStar, FaTrash } from "react-icons/fa";
import { useCompare } from "../../context/CompareContext";
import { useAuth } from "../../context/AuthContext";
import { compareProducts } from "../../services/productService";
import { addToCart } from "../../services/cartService";
import { currency, getEffectivePrice } from "../../utils/formatCurrency";
import "./Compare.css";

const Compare = () => {
  const { isLoggedIn } = useAuth();
  const { compareItems, removeFromCompare, clearCompare } = useCompare();
  const [freshProducts, setFreshProducts] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (compareItems.length === 0) return;

    let ignore = false;
    const syncFreshProducts = async () => {
      try {
        setLoading(true);
        const ids = compareItems.map((item) => item._id);
        const data = await compareProducts(ids);
        if (!ignore && Array.isArray(data.products)) {
          setFreshProducts(data.products);
        }
      } catch {
        // Fallback to compareItems
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    syncFreshProducts();
    return () => {
      ignore = true;
    };
  }, [compareItems]);

  const products =
    compareItems.length === 0
      ? []
      : freshProducts && freshProducts.length > 0
      ? freshProducts.filter((p) =>
          compareItems.some((item) => item._id === p._id)
        )
      : compareItems;

  const handleAddToCart = async (product) => {
    if (!isLoggedIn) {
      toast.error("Please login to add products to cart.");
      return;
    }
    const firstAvailableVariant = product.variants?.find((v) => v.stock > 0);
    try {
      const data = await addToCart(
        product._id,
        1,
        firstAvailableVariant?._id || null
      );
      toast.success(data.message || "Added to cart");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to add to cart.");
    }
  };

  if (compareItems.length === 0) {
    return (
      <section className="compare-empty">
        <FaBalanceScale />
        <h1>Product Comparison</h1>
        <p>
          Select up to 4 badminton products from the store to compare specs,
          variants, ratings, and prices side by side.
        </p>
        <Link to="/products">Browse Products</Link>
      </section>
    );
  }

  const lowestPrice = Math.min(
    ...products.map((p) => getEffectivePrice(p.price, p.discountPrice))
  );
  const highestRating = Math.max(
    ...products.map((p) => Number(p.averageRating || 0))
  );

  const specRows = [
    { label: "Brand", render: (p) => p.brand || "—" },
    { label: "Category", render: (p) => p.category || "—" },
    {
      label: "Price",
      render: (p) => {
        const eff = getEffectivePrice(p.price, p.discountPrice);
        return (
          <span className={eff === lowestPrice ? "best-highlight" : ""}>
            {currency(eff)}
            {eff === lowestPrice && products.length > 1 ? " (Best Price)" : ""}
          </span>
        );
      },
    },
    {
      label: "Rating",
      render: (p) => {
        const rating = Number(p.averageRating || 0);
        return (
          <span
            className={
              rating > 0 && rating === highestRating ? "best-highlight" : ""
            }
          >
            <FaStar style={{ color: "#f59e0b", marginRight: "4px" }} />
            {rating.toFixed(1)} ({p.numReviews || 0})
          </span>
        );
      },
    },
    {
      label: "Availability",
      render: (p) =>
        p.stock > 0 ? `${p.stock} in stock` : "Out of stock",
    },
    {
      label: "Variants",
      render: (p) =>
        p.variants?.length
          ? p.variants.map((v) => v.label).join(", ")
          : "Standard",
    },
    { label: "Weight Class", render: (p) => p.specs?.weightClass || "—" },
    { label: "Balance", render: (p) => p.specs?.balance || "—" },
    { label: "Shaft Flex", render: (p) => p.specs?.flex || "—" },
    { label: "Max Tension", render: (p) => p.specs?.maxTension || "—" },
    { label: "Material", render: (p) => p.specs?.material || "—" },
    { label: "Player Level", render: (p) => p.specs?.playerLevel || "—" },
  ];

  return (
    <section className="compare-page">
      <div className="compare-header">
        <div>
          <span>Side-by-Side Specs</span>
          <h1>Compare Products ({products.length}/4)</h1>
        </div>
        <div className="compare-header-actions">
          <button type="button" onClick={clearCompare} className="clear-btn">
            Clear All
          </button>
          <Link to="/products" className="browse-btn">
            Add More Products
          </Link>
        </div>
      </div>

      {loading && <p className="compare-loading">Refreshing latest specs...</p>}

      <div className="compare-table-wrap">
        <table className="compare-table">
          <thead>
            <tr>
              <th>Specification</th>
              {products.map((product) => (
                <th key={product._id}>
                  <div className="compare-product-head">
                    <Link to={`/products/${product._id}`}>
                      <img
                        src={product.image?.url || "/images/nopro.png"}
                        alt={product.name}
                      />
                    </Link>
                    <Link
                      to={`/products/${product._id}`}
                      className="compare-product-name"
                    >
                      {product.name}
                    </Link>
                    <div className="compare-head-btns">
                      <button
                        type="button"
                        disabled={product.stock <= 0}
                        onClick={() => handleAddToCart(product)}
                        className="add-btn"
                      >
                        <FaShoppingCart /> Add
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFromCompare(product._id)}
                        className="remove-btn"
                        aria-label={`Remove ${product.name}`}
                      >
                        <FaTrash />
                      </button>
                    </div>
                  </div>
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {specRows.map((row) => (
              <tr key={row.label}>
                <td className="spec-label">{row.label}</td>
                {products.map((product) => (
                  <td key={`${product._id}-${row.label}`}>
                    {row.render(product)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};

export default Compare;
