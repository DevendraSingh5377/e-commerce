import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import {
  deleteProduct,
  getAllProducts,
  updateProductStock,
} from "../../services/productService";
import Pagination from "../../components/common/Pagination";
import { currency, getEffectivePrice } from "../../utils/formatCurrency";

const categories = [
  "Racket",
  "Shuttlecock",
  "Shoes",
  "Grip",
  "Bag",
  "String",
  "Accessory",
];

const AdminProducts = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalProducts, setTotalProducts] = useState(0);

  const pageSize = 10;

  const reloadProducts = useCallback(async () => {
    try {
      const data = await getAllProducts({
        page,
        limit: pageSize,
        search,
        category,
      });
      setProducts(data.products || []);
      setTotalPages(data.totalPages || 1);
      setTotalProducts(data.totalProducts || 0);
    } catch {
      toast.error("Failed to load products");
    } finally {
      setLoading(false);
    }
  }, [page, search, category]);

  useEffect(() => {
    let ignore = false;
    async function init() {
      try {
        const data = await getAllProducts({
          page,
          limit: pageSize,
          search,
          category,
        });
        if (!ignore) {
          setProducts(data.products || []);
          setTotalPages(data.totalPages || 1);
          setTotalProducts(data.totalProducts || 0);
        }
      } catch {
        if (!ignore) toast.error("Failed to load products");
      } finally {
        if (!ignore) setLoading(false);
      }
    }
    init();
    return () => {
      ignore = true;
    };
  }, [page, search, category]);

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this product?")) return;

    try {
      await deleteProduct(id);
      toast.success("Product deleted successfully");
      await reloadProducts();
    } catch {
      toast.error("Failed to delete product");
    }
  };

  const handleRestock = async (productId, variantId, delta) => {
    try {
      const data = await updateProductStock(productId, {
        variantId,
        delta,
        note: "Quick admin stock update",
      });
      toast.success(data.message || "Stock updated");
      await reloadProducts();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to update stock");
    }
  };

  return (
    <div style={{ maxWidth: "1200px", margin: "40px auto", padding: "0 16px" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
          marginBottom: "20px",
        }}
      >
        <h1 style={{ margin: 0 }}>Manage Products ({totalProducts})</h1>
        <Link
          to="/admin/add-product"
          style={{
            background: "#16a34a",
            color: "white",
            padding: "10px 18px",
            borderRadius: "8px",
            textDecoration: "none",
            fontWeight: 800,
          }}
        >
          + Add Product
        </Link>
      </div>

      <div
        style={{
          display: "flex",
          gap: "12px",
          flexWrap: "wrap",
          marginBottom: "20px",
        }}
      >
        <input
          type="text"
          placeholder="Search product or brand..."
          value={search}
          onChange={(e) => {
            setPage(1);
            setSearch(e.target.value);
          }}
          style={{
            flex: 1,
            minWidth: "220px",
            padding: "10px 12px",
            border: "1px solid #cbd5e1",
            borderRadius: "8px",
          }}
        />
        <select
          value={category}
          onChange={(e) => {
            setPage(1);
            setCategory(e.target.value);
          }}
          style={{
            padding: "10px 12px",
            border: "1px solid #cbd5e1",
            borderRadius: "8px",
          }}
        >
          <option value="">All Categories</option>
          {categories.map((cat) => (
            <option value={cat} key={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div style={{ padding: "40px" }}>Loading products...</div>
      ) : products.length === 0 ? (
        <p>No products found</p>
      ) : (
        products.map((product) => {
          const isLowStock =
            product.stock > 0 &&
            product.stock <= (product.lowStockThreshold ?? 5);

          return (
            <div
              key={product._id}
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: "20px",
                padding: "16px",
                border: "1px solid #e2e8f0",
                borderRadius: "12px",
                background: "#fff",
                marginBottom: "14px",
              }}
            >
              <img
                loading="lazy"
                src={product.image?.url || "/images/nopro.png"}
                alt={product.name}
                style={{
                  width: "80px",
                  height: "80px",
                  objectFit: "contain",
                  borderRadius: "8px",
                  background: "#f8fafc",
                }}
              />

              <div style={{ flex: 1, minWidth: "220px" }}>
                <h3 style={{ margin: "0 0 6px" }}>{product.name}</h3>
                <p style={{ margin: "2px 0", color: "#475569" }}>
                  Brand: {product.brand} · Category: {product.category}
                </p>
                <p style={{ margin: "2px 0" }}>
                  Price:{" "}
                  <strong>
                    {currency(
                      getEffectivePrice(product.price, product.discountPrice)
                    )}
                  </strong>
                </p>
                <p
                  style={{
                    margin: "4px 0",
                    fontWeight: 800,
                    color:
                      product.stock <= 0
                        ? "#dc2626"
                        : isLowStock
                        ? "#b45309"
                        : "#15803d",
                  }}
                >
                  Total Stock: {product.stock}
                  {product.stock <= 0
                    ? " (Out of Stock)"
                    : isLowStock
                    ? " (Low Stock)"
                    : ""}
                </p>

                {Array.isArray(product.variants) &&
                  product.variants.length > 0 && (
                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: "8px",
                        marginTop: "8px",
                      }}
                    >
                      {product.variants.map((variant) => (
                        <div
                          key={variant._id}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "6px",
                            padding: "4px 8px",
                            borderRadius: "8px",
                            background: "#f8fafc",
                            border: "1px solid #e2e8f0",
                            fontSize: "0.82rem",
                          }}
                        >
                          <span>
                            {variant.label}: <strong>{variant.stock}</strong>
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              handleRestock(product._id, variant._id, 5)
                            }
                            style={{
                              border: 0,
                              borderRadius: "4px",
                              background: "#dcfce7",
                              color: "#166534",
                              padding: "2px 6px",
                              cursor: "pointer",
                              fontWeight: 800,
                            }}
                          >
                            +5
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                {(!product.variants || product.variants.length === 0) && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleRestock(product._id, null, 5)}
                      style={{
                        background: "#dcfce7",
                        color: "#166534",
                        border: "1px solid #bbf7d0",
                        padding: "10px 12px",
                        borderRadius: "8px",
                        cursor: "pointer",
                        fontWeight: 800,
                      }}
                    >
                      +5 Stock
                    </button>
                    <button
                      type="button"
                      disabled={product.stock <= 0}
                      onClick={() => handleRestock(product._id, null, -1)}
                      style={{
                        background: "#fef3c7",
                        color: "#92400e",
                        border: "1px solid #fde68a",
                        padding: "10px 12px",
                        borderRadius: "8px",
                        cursor: "pointer",
                        fontWeight: 800,
                      }}
                    >
                      -1
                    </button>
                  </>
                )}

                <Link
                  to={`/admin/products/edit/${product._id}`}
                  style={{
                    background: "#2563eb",
                    color: "white",
                    padding: "10px 18px",
                    borderRadius: "8px",
                    textDecoration: "none",
                    fontWeight: 800,
                  }}
                >
                  Edit
                </Link>

                <button
                  onClick={() => handleDelete(product._id)}
                  style={{
                    background: "#dc2626",
                    color: "white",
                    border: "none",
                    padding: "10px 18px",
                    borderRadius: "8px",
                    cursor: "pointer",
                    fontWeight: 800,
                  }}
                >
                  Delete
                </button>
              </div>
            </div>
          );
        })
      )}

      <Pagination
        currentPage={page}
        totalPages={totalPages}
        totalItems={totalProducts}
        pageSize={pageSize}
        onPageChange={(next) => setPage(next)}
      />
    </div>
  );
};

export default AdminProducts;
