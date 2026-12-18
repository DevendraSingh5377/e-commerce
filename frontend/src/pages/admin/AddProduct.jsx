import { useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { createProduct } from "../../services/productService";
import "./AdminForms.css";

const categories = [
  "Racket",
  "Shuttlecock",
  "Shoes",
  "Grip",
  "Bag",
  "String",
  "Accessory",
];

const emptyVariant = () => ({
  sku: "",
  label: "",
  price: "",
  discountPrice: "",
  stock: "",
  attributes: {
    weight: "",
    gripSize: "",
    size: "",
    color: "",
    tension: "",
  },
});

const AddProduct = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    brand: "",
    category: "Racket",
    description: "",
    price: "",
    discountPrice: "",
    stock: "",
    lowStockThreshold: "5",
  });

  const [specs, setSpecs] = useState({
    weightClass: "",
    balance: "",
    flex: "",
    maxTension: "",
    material: "",
    playerLevel: "",
  });

  const [variants, setVariants] = useState([]);
  const [image, setImage] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSpecChange = (e) => {
    setSpecs({ ...specs, [e.target.name]: e.target.value });
  };

  const handleVariantChange = (index, field, value) => {
    setVariants((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item))
    );
  };

  const handleVariantAttrChange = (index, attr, value) => {
    setVariants((prev) =>
      prev.map((item, idx) =>
        idx === index
          ? { ...item, attributes: { ...item.attributes, [attr]: value } }
          : item
      )
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setLoading(true);
      const data = new FormData();

      Object.keys(formData).forEach((key) => {
        data.append(key, formData[key]);
      });

      data.append("specs", JSON.stringify(specs));
      data.append("variants", JSON.stringify(variants));

      if (image) {
        data.append("image", image);
      }

      await createProduct(data);
      toast.success("Product Added Successfully");
      navigate("/admin/products");
    } catch (error) {
      toast.error(error?.response?.data?.message || "Failed to add product");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-form-page">
      <h1>Add Product</h1>

      <form onSubmit={handleSubmit} className="admin-form-grid">
        <div className="admin-form-row">
          <div className="admin-field">
            <label>Product Name</label>
            <input
              type="text"
              name="name"
              placeholder="e.g. Yonex Astrox 100ZZ"
              value={formData.name}
              onChange={handleChange}
              required
            />
          </div>

          <div className="admin-field">
            <label>Brand</label>
            <input
              type="text"
              name="brand"
              placeholder="e.g. Yonex"
              value={formData.brand}
              onChange={handleChange}
              required
            />
          </div>

          <div className="admin-field">
            <label>Category</label>
            <select
              name="category"
              value={formData.category}
              onChange={handleChange}
              required
            >
              {categories.map((cat) => (
                <option value={cat} key={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="admin-field">
          <label>Description</label>
          <textarea
            name="description"
            placeholder="Product description..."
            value={formData.description}
            onChange={handleChange}
            rows="4"
          />
        </div>

        <div className="admin-form-row">
          <div className="admin-field">
            <label>Base Price (INR)</label>
            <input
              type="number"
              name="price"
              min="0"
              value={formData.price}
              onChange={handleChange}
              required
            />
          </div>

          <div className="admin-field">
            <label>Discount Price (0 if none)</label>
            <input
              type="number"
              name="discountPrice"
              min="0"
              value={formData.discountPrice}
              onChange={handleChange}
            />
          </div>

          <div className="admin-field">
            <label>Base Stock {variants.length > 0 ? "(auto-synced from variants)" : ""}</label>
            <input
              type="number"
              name="stock"
              min="0"
              value={formData.stock}
              onChange={handleChange}
              required={variants.length === 0}
            />
          </div>

          <div className="admin-field">
            <label>Low Stock Alert Threshold</label>
            <input
              type="number"
              name="lowStockThreshold"
              min="0"
              value={formData.lowStockThreshold}
              onChange={handleChange}
            />
          </div>
        </div>

        <div className="admin-subbox">
          <div className="admin-subbox-head">
            <h3>Technical Specs (used in Product Details & Comparison)</h3>
          </div>
          <div className="admin-form-row">
            <div className="admin-field">
              <label>Weight Class</label>
              <input
                name="weightClass"
                placeholder="e.g. 4U (83g)"
                value={specs.weightClass}
                onChange={handleSpecChange}
              />
            </div>
            <div className="admin-field">
              <label>Balance</label>
              <input
                name="balance"
                placeholder="e.g. Head Heavy"
                value={specs.balance}
                onChange={handleSpecChange}
              />
            </div>
            <div className="admin-field">
              <label>Shaft Flex</label>
              <input
                name="flex"
                placeholder="e.g. Stiff"
                value={specs.flex}
                onChange={handleSpecChange}
              />
            </div>
            <div className="admin-field">
              <label>Max Tension</label>
              <input
                name="maxTension"
                placeholder="e.g. 28 lbs"
                value={specs.maxTension}
                onChange={handleSpecChange}
              />
            </div>
            <div className="admin-field">
              <label>Material</label>
              <input
                name="material"
                placeholder="e.g. HM Graphite"
                value={specs.material}
                onChange={handleSpecChange}
              />
            </div>
            <div className="admin-field">
              <label>Player Level</label>
              <input
                name="playerLevel"
                placeholder="e.g. Advanced / Pro"
                value={specs.playerLevel}
                onChange={handleSpecChange}
              />
            </div>
          </div>
        </div>

        <div className="admin-subbox">
          <div className="admin-subbox-head">
            <h3>Product Variants (Weight / Grip / Shoe Size / Color)</h3>
            <button
              type="button"
              className="admin-btn-secondary"
              onClick={() => setVariants((prev) => [...prev, emptyVariant()])}
            >
              + Add Variant
            </button>
          </div>

          {variants.length === 0 && (
            <p style={{ margin: 0, color: "#64748b", fontSize: "0.9rem" }}>
              Optional: add variants if this product comes in multiple weights,
              grips, sizes, or colors.
            </p>
          )}

          {variants.map((variant, idx) => (
            <div className="admin-variant-card" key={idx}>
              <div className="admin-variant-top">
                <strong>Variant #{idx + 1}</strong>
                <button
                  type="button"
                  className="admin-btn-danger"
                  onClick={() =>
                    setVariants((prev) => prev.filter((_, i) => i !== idx))
                  }
                >
                  Remove
                </button>
              </div>

              <div className="admin-form-row">
                <div className="admin-field">
                  <label>Label *</label>
                  <input
                    placeholder="e.g. 4U / G5"
                    value={variant.label}
                    onChange={(e) =>
                      handleVariantChange(idx, "label", e.target.value)
                    }
                    required
                  />
                </div>
                <div className="admin-field">
                  <label>SKU</label>
                  <input
                    placeholder="e.g. YNX-100ZZ-4U"
                    value={variant.sku}
                    onChange={(e) =>
                      handleVariantChange(idx, "sku", e.target.value)
                    }
                  />
                </div>
                <div className="admin-field">
                  <label>Price *</label>
                  <input
                    type="number"
                    min="0"
                    value={variant.price}
                    onChange={(e) =>
                      handleVariantChange(idx, "price", e.target.value)
                    }
                    required
                  />
                </div>
                <div className="admin-field">
                  <label>Discount Price</label>
                  <input
                    type="number"
                    min="0"
                    value={variant.discountPrice}
                    onChange={(e) =>
                      handleVariantChange(idx, "discountPrice", e.target.value)
                    }
                  />
                </div>
                <div className="admin-field">
                  <label>Stock *</label>
                  <input
                    type="number"
                    min="0"
                    value={variant.stock}
                    onChange={(e) =>
                      handleVariantChange(idx, "stock", e.target.value)
                    }
                    required
                  />
                </div>
              </div>

              <div className="admin-form-row">
                <div className="admin-field">
                  <label>Weight</label>
                  <input
                    placeholder="3U / 4U"
                    value={variant.attributes.weight}
                    onChange={(e) =>
                      handleVariantAttrChange(idx, "weight", e.target.value)
                    }
                  />
                </div>
                <div className="admin-field">
                  <label>Grip Size</label>
                  <input
                    placeholder="G4 / G5"
                    value={variant.attributes.gripSize}
                    onChange={(e) =>
                      handleVariantAttrChange(idx, "gripSize", e.target.value)
                    }
                  />
                </div>
                <div className="admin-field">
                  <label>Size</label>
                  <input
                    placeholder="UK 9 / M"
                    value={variant.attributes.size}
                    onChange={(e) =>
                      handleVariantAttrChange(idx, "size", e.target.value)
                    }
                  />
                </div>
                <div className="admin-field">
                  <label>Color</label>
                  <input
                    placeholder="Kurenai / Navy"
                    value={variant.attributes.color}
                    onChange={(e) =>
                      handleVariantAttrChange(idx, "color", e.target.value)
                    }
                  />
                </div>
                <div className="admin-field">
                  <label>Tension</label>
                  <input
                    placeholder="24 lbs"
                    value={variant.attributes.tension}
                    onChange={(e) =>
                      handleVariantAttrChange(idx, "tension", e.target.value)
                    }
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="admin-field">
          <label>Product Image</label>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => setImage(e.target.files[0])}
          />
        </div>

        <button type="submit" disabled={loading} className="admin-btn-primary">
          {loading ? "Adding..." : "Add Product"}
        </button>
      </form>
    </div>
  );
};

export default AddProduct;
