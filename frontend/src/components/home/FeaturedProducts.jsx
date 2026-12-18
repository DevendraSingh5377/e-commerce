import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getAllProducts } from "../../services/productService";
import { currency, getEffectivePrice } from "../../utils/formatCurrency";

const fallbackProducts = [
  {
    _id: null,
    name: "Yonex Astrox 100ZZ",
    image: {
      url: "https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=600",
    },
    price: 18999,
    discountPrice: 18999,
  },
  {
    _id: null,
    name: "Li-Ning Turbo X90",
    image: {
      url: "https://images.unsplash.com/photo-1612874742237-6526221588e3?w=600",
    },
    price: 9499,
    discountPrice: 9499,
  },
  {
    _id: null,
    name: "Victor Auraspeed 90K II",
    image: {
      url: "https://images.unsplash.com/photo-1546519638-68e109498ffc?w=600",
    },
    price: 15499,
    discountPrice: 15499,
  },
];

const FeaturedProducts = () => {
  const [items, setItems] = useState(fallbackProducts);

  useEffect(() => {
    let ignore = false;
    const loadFeatured = async () => {
      try {
        const data = await getAllProducts({ limit: 3, sort: "rating" });
        if (!ignore && Array.isArray(data.products) && data.products.length > 0) {
          setItems(data.products);
        }
      } catch {
        // Keep fallback picks if backend is unavailable
      }
    };
    loadFeatured();
    return () => {
      ignore = true;
    };
  }, []);

  return (
    <section className="featured-section">
      <div className="featured-header">
        <span>FEATURED COLLECTION</span>
        <h2>Top Picks For Champions</h2>
        <p>
          Carefully selected professional-grade equipment trusted by badminton
          enthusiasts and competitive players.
        </p>
      </div>

      <div className="featured-grid">
        {items.map((item, idx) => {
          const cardContent = (
            <div className="featured-card">
              <img
                loading="lazy"
                src={item.image?.url || "/images/nopro.png"}
                alt={item.name}
              />
              <div className="featured-info">
                <h3>{item.name}</h3>
                <p>
                  {currency(getEffectivePrice(item.price, item.discountPrice))}
                </p>
              </div>
            </div>
          );

          return item._id ? (
            <Link
              key={item._id}
              to={`/products/${item._id}`}
              style={{ textDecoration: "none", color: "inherit" }}
            >
              {cardContent}
            </Link>
          ) : (
            <div key={idx}>{cardContent}</div>
          );
        })}
      </div>

      <div className="featured-btn">
        <Link to="/products">
          <button>Explore Full Collection</button>
        </Link>
      </div>
    </section>
  );
};

export default FeaturedProducts;
