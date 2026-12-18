import { useEffect, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  FaBalanceScale,
  FaHeart,
  FaRegHeart,
  FaSearch,
  FaShoppingCart,
  FaStar,
} from "react-icons/fa";
import { getAllProducts } from "../../services/productService";
import { addToCart } from "../../services/cartService";
import { useAuth } from "../../context/AuthContext";
import { useWishlist } from "../../context/WishlistContext";
import { useCompare } from "../../context/CompareContext";
import Pagination from "../../components/common/Pagination";
import { queryKeys } from "../../lib/queryKeys";
import {
  currency,
  getDiscountPercent,
  getEffectivePrice,
} from "../../utils/formatCurrency";
import "./Products.css";

const brands = ["Yonex", "Li-Ning", "Victor", "Apacs", "Carlton", "Hundred"];
const categories = [
  "Racket",
  "Shuttlecock",
  "Shoes",
  "Grip",
  "Bag",
  "String",
  "Accessory",
];

const Products = () => {
  const { isLoggedIn } = useAuth();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { isInCompare, toggleCompare } = useCompare();

  const [searchParams, setSearchParams] = useSearchParams();

  const [searchInput, setSearchInput] = useState(
    searchParams.get("search") || ""
  );
  const [searchQuery, setSearchQuery] = useState(
    searchParams.get("search") || ""
  );
  const [brand, setBrand] = useState(searchParams.get("brand") || "");
  const [category, setCategory] = useState(searchParams.get("category") || "");
  const [sort, setSort] = useState(searchParams.get("sort") || "latest");
  const [inStockOnly, setInStockOnly] = useState(
    searchParams.get("inStock") === "true"
  );
  const [currentPage, setCurrentPage] = useState(
    Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1)
  );

  const [addedProductId, setAddedProductId] = useState(null);

  const pageSize = 12;
  const listParams = {
    search: searchQuery,
    brand,
    category,
    sort,
    inStock: inStockOnly ? "true" : undefined,
    page: currentPage,
    limit: pageSize,
  };
  const productsQuery = useQuery({
    queryKey: queryKeys.products.list(listParams),
    queryFn: () => getAllProducts(listParams),
    placeholderData: keepPreviousData,
  });
  const products = productsQuery.data?.products || [];
  const totalPages = productsQuery.data?.totalPages || 1;
  const totalProducts = productsQuery.data?.totalProducts || 0;
  const hasNextPage = Boolean(productsQuery.data?.hasNextPage);
  const hasPrevPage = Boolean(productsQuery.data?.hasPrevPage);
  const loading = productsQuery.isPending;
  const fetching = productsQuery.isFetching && !productsQuery.isPending;
  const error = productsQuery.error
    ? productsQuery.error?.response?.data?.message || "Failed to load products."
    : "";

  // Debounce search input so typing doesn't hammer API on every keystroke
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput !== searchQuery) {
        setCurrentPage(1);
        setSearchQuery(searchInput);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [searchInput, searchQuery]);

  // Keep URL query params in sync
  useEffect(() => {
    const next = {};
    if (searchQuery) next.search = searchQuery;
    if (brand) next.brand = brand;
    if (category) next.category = category;
    if (sort && sort !== "latest") next.sort = sort;
    if (inStockOnly) next.inStock = "true";
    if (currentPage > 1) next.page = String(currentPage);
    setSearchParams(next, { replace: true });
  }, [searchQuery, brand, category, sort, inStockOnly, currentPage, setSearchParams]);

  const handleSearch = (event) => {
    event.preventDefault();
    setCurrentPage(1);
    setSearchQuery(searchInput);
  };

  const handleClearFilters = () => {
    setSearchInput("");
    setSearchQuery("");
    setBrand("");
    setCategory("");
    setSort("latest");
    setInStockOnly(false);
    setCurrentPage(1);
  };

  const handleAddToCart = async (product) => {
    if (!isLoggedIn) {
      toast.error("Please login to add products to your cart.");
      return;
    }

    const firstAvailableVariant = Array.isArray(product.variants) && product.variants.length > 0
      ? product.variants.find((v) => v.stock > 0) || product.variants[0]
      : null;

    try {
      const data = await addToCart(
        product._id,
        1,
        firstAvailableVariant?._id || null
      );
      toast.success(data.message || "Added to cart");
      setAddedProductId(product._id);
      setTimeout(() => setAddedProductId(null), 1800);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not add to cart.");
    }
  };

  const handlePageChange = (page) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const hasActiveFilters =
    Boolean(searchQuery || brand || category || inStockOnly) ||
    sort !== "latest";

  return (
    <section className="products-page">
      <div className="products-hero">
        <span>Shop Gear</span>
        <h1>Find Your Match-Day Equipment</h1>
        <p>
          Browse rackets, shoes, shuttles, bags, strings, and accessories from
          trusted badminton brands.
        </p>
      </div>

      <form className="product-filters" onSubmit={handleSearch}>
        <div className="search-field">
          <FaSearch />
          <input
            type="text"
            placeholder="Search badminton products..."
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
          />
        </div>

        <button type="submit">Search</button>

        <select
          value={brand}
          onChange={(event) => {
            setCurrentPage(1);
            setBrand(event.target.value);
          }}
        >
          <option value="">All Brands</option>
          {brands.map((item) => (
            <option value={item} key={item}>
              {item}
            </option>
          ))}
        </select>

        <select
          value={category}
          onChange={(event) => {
            setCurrentPage(1);
            setCategory(event.target.value);
          }}
        >
          <option value="">All Categories</option>
          {categories.map((item) => (
            <option value={item} key={item}>
              {item}
            </option>
          ))}
        </select>

        <select
          value={sort}
          onChange={(event) => {
            setCurrentPage(1);
            setSort(event.target.value);
          }}
        >
          <option value="latest">Latest</option>
          <option value="rating">Top Rated</option>
          <option value="priceAsc">Price: Low to High</option>
          <option value="priceDesc">Price: High to Low</option>
        </select>
      </form>

      <div className="products-subbar">
        <label className="stock-filter-toggle">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => {
              setCurrentPage(1);
              setInStockOnly(e.target.checked);
            }}
          />
          In-stock only
        </label>

        <div className="products-subbar-right">
          {totalProducts > 0 && (
            <span className="results-badge">
              {totalProducts} product{totalProducts === 1 ? "" : "s"} found
            </span>
          )}
          {hasActiveFilters && (
            <button
              type="button"
              className="clear-filters-btn"
              onClick={handleClearFilters}
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {loading && <div className="products-status">Loading products...</div>}
      {error && <div className="products-error">{error}</div>}

      {!loading && !error && products.length === 0 && (
        <div className="products-status">
          No products found matching your filters.
        </div>
      )}

      {!loading && !error && products.length > 0 && (
        <div className={`products-grid ${fetching ? "is-fetching" : ""}`}>
          {products.map((product) => {
            const effectivePrice = getEffectivePrice(
              product.price,
              product.discountPrice
            );
            const discountPct = getDiscountPercent(
              product.price,
              product.discountPrice
            );
            const wishlisted = isWishlisted(product._id);
            const compared = isInCompare(product._id);
            const lowStockThreshold = product.lowStockThreshold ?? 5;
            const isLowStock =
              product.stock > 0 && product.stock <= lowStockThreshold;
            const variantCount = Array.isArray(product.variants)
              ? product.variants.length
              : 0;

            return (
              <article className="product-card" key={product._id}>
                <div className="product-image">
                  <Link to={`/products/${product._id}`} className="product-img-link">
                    <img
                      loading="lazy"
                      src={product.image?.url || "/images/nopro.png"}
                      alt={product.name}
                    />
                  </Link>

                  {discountPct > 0 && (
                    <span className="discount-badge">-{discountPct}%</span>
                  )}

                  <div className="card-floating-actions">
                    <button
                      type="button"
                      className={wishlisted ? "wish-btn active" : "wish-btn"}
                      aria-label={
                        wishlisted ? "Remove from wishlist" : "Add to wishlist"
                      }
                      onClick={() => toggleWishlist(product._id)}
                    >
                      {wishlisted ? <FaHeart /> : <FaRegHeart />}
                    </button>

                    <button
                      type="button"
                      className={compared ? "compare-btn active" : "compare-btn"}
                      aria-label={
                        compared ? "Remove from compare" : "Add to compare"
                      }
                      title={compared ? "Remove from compare" : "Compare product"}
                      onClick={() => toggleCompare(product)}
                    >
                      <FaBalanceScale />
                    </button>
                  </div>
                </div>

                <div className="product-body">
                  <div className="product-meta">
                    <span>{product.brand}</span>
                    <span>
                      <FaStar />
                      {Number(product.averageRating || 0).toFixed(1)}
                      {product.numReviews > 0 ? ` (${product.numReviews})` : ""}
                    </span>
                  </div>

                  <Link to={`/products/${product._id}`} className="product-title-link">
                    <h2>{product.name}</h2>
                  </Link>

                  <p className="product-cat-line">
                    {product.category}
                    {variantCount > 0 && (
                      <span className="variant-pill">
                        {variantCount} variant{variantCount > 1 ? "s" : ""}
                      </span>
                    )}
                  </p>

                  <div className="price-row">
                    <strong>{currency(effectivePrice)}</strong>
                    {effectivePrice < product.price && (
                      <span>{currency(product.price)}</span>
                    )}
                  </div>

                  <div
                    className={`stock-row ${
                      product.stock <= 0
                        ? "out"
                        : isLowStock
                        ? "low"
                        : "in"
                    }`}
                  >
                    {product.stock <= 0
                      ? "Out of stock"
                      : isLowStock
                      ? `Low stock: only ${product.stock} left`
                      : `${product.stock} in stock`}
                  </div>

                  <div className="card-cta-row">
                    <button
                      type="button"
                      className="add-cart"
                      disabled={product.stock <= 0}
                      onClick={() => handleAddToCart(product)}
                    >
                      <FaShoppingCart />
                      {addedProductId === product._id
                        ? " Added +1"
                        : variantCount > 0
                        ? " Quick Add"
                        : " Add to Cart"}
                    </button>

                    <Link to={`/products/${product._id}`} className="view-details-btn">
                      Details
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={totalProducts}
        pageSize={pageSize}
        hasPrevPage={hasPrevPage}
        hasNextPage={hasNextPage}
        onPageChange={handlePageChange}
      />
    </section>
  );
};

export default Products;
