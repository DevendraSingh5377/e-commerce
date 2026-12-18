import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { getProductById, updateProduct } from "../../services/productService";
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

const EditProduct = () => {
  const { id } = useParams();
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
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const loadProduct = async () => {
      try {
        setLoading(true);
        const data = await getProductById(id);
        const p = data.product;

        setFormData({
          name: p.name || "",
          brand: p.brand || "",
          category: p.category || "Racket",
          description: p.description || "",
          price: p.price ?? "",
          discountPrice: p.discountPrice ?? 0,
          stock: p.stock ?? 0,
          lowStockThreshold: p.lowStockThreshold ?? 5,
        });

        setSpecs({
          weightClass: p.specs?.weightClass || "",
          balance: p.specs?.balance || "",
          flex: p.specs?.flex || "",
          maxTension: p.specs?.maxTension || "",
          material: p.specs?.material || "",
          playerLevel: p.specs?.playerLevel || "",
        });

        setVariants(
          Array.isArray(p.variants)
            ? p.variants.map((v) => ({
                _id: v._id,
                sku: v.sku || "",
                label: v.label || "",
                price: v.price ?? "",
                discountPrice: v.discountPrice ?? 0,
                stock: v.stock ?? 0,
                attributes: {
                  weight: v.attributes?.weight || "",
                  gripSize: v.attributes?.gripSize || "",
                  size: v.attributes?.size || "",
                  color: v.attributes?.color || "",
                  tension: v.attributes?.tension || "",
                },
              }))
            : []
        );
      } catch {
        toast.error("Failed to load product");
      } finally {
        setLoading(false);
      }
    };

    loadProduct();
  }, [id]);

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
      setSaving(true);
      const data = new FormData();

      Object.keys(formData).forEach((key) => {
        data.append(key, formData[key]);
      });

      data.append("specs", JSON.stringify(specs));
      data.append("variants", JSON.stringify(variants));

      if (image) {
        data.append("image", image);
      }

      await updateProduct(id, data);
      toast.success("Product Updated");
      navigate("/admin/products");
    } catch (error) {
      toast.error(error?.response?.data?.message || "Update Failed");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div style={{ padding: "40px" }}>Loading product...</div>;
  }

  return (
    <div className="admin-form-page">
      <h1>Edit Product</h1>

      <form onSubmit={handleSubmit} className="admin-form-grid">
        <div className="admin-form-row">
          <div className="admin-field">
            <label>Product Name</label>
            <input
              name="name"
              value={formData.name}
              onChange={handleChange}
              required
            />
          </div>

          <div className="admin-field">
            <label>Brand</label>
            <input
              name="brand"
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
            rows="4"
            value={formData.description}
            onChange={handleChange}
          />
        </div>

        <div className="admin-form-row">
          <div className="admin-field">
            <label>Base Price</label>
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
            <label>Discount Price</label>
            <input
              type="number"
              name="discountPrice"
              min="0"
              value={formData.discountPrice}
              onChange={handleChange}
            />
          </div>

          <div className="admin-field">
            <label>Stock</label>
            <input
              type="number"
              name="stock"
              min="0"
              value={formData.stock}
              onChange={handleChange}
            />
          </div>

          <div className="admin-field">
            <label>Low Stock Threshold</label>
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
            <h3>Technical Specs</h3>
          </div>
          <div className="admin-form-row">
            <div className="admin-field">
              <label>Weight Class</label>
              <input
                name="weightClass"
                value={specs.weightClass}
                onChange={handleSpecChange}
              />
            </div>
            <div className="admin-field">
              <label>Balance</label>
              <input
                name="balance"
                value={specs.balance}
                onChange={handleSpecChange}
              />
            </div>
            <div className="admin-field">
              <label>Shaft Flex</label>
              <input
                name="flex"
                value={specs.flex}
                onChange={handleSpecChange}
              />
            </div>
            <div className="admin-field">
              <label>Max Tension</label>
              <input
                name="maxTension"
                value={specs.maxTension}
                onChange={handleSpecChange}
              />
            </div>
            <div className="admin-field">
              <label>Material</label>
              <input
                name="material"
                value={specs.material}
                onChange={handleSpecChange}
              />
            </div>
            <div className="admin-field">
              <label>Player Level</label>
              <input
                name="playerLevel"
                value={specs.playerLevel}
                onChange={handleSpecChange}
              />
            </div>
          </div>
        </div>

        <div className="admin-subbox">
          <div className="admin-subbox-head">
            <h3>Product Variants</h3>
            <button
              type="button"
              className="admin-btn-secondary"
              onClick={() => setVariants((prev) => [...prev, emptyVariant()])}
            >
              + Add Variant
            </button>
          </div>

          {variants.map((variant, idx) => (
            <div className="admin-variant-card" key={variant._id || idx}>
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
                    value={variant.attributes.weight}
                    onChange={(e) =>
                      handleVariantAttrChange(idx, "weight", e.target.value)
                    }
                  />
                </div>
                <div className="admin-field">
                  <label>Grip Size</label>
                  <input
                    value={variant.attributes.gripSize}
                    onChange={(e) =>
                      handleVariantAttrChange(idx, "gripSize", e.target.value)
                    }
                  />
                </div>
                <div className="admin-field">
                  <label>Size</label>
                  <input
                    value={variant.attributes.size}
                    onChange={(e) =>
                      handleVariantAttrChange(idx, "size", e.target.value)
                    }
                  />
                </div>
                <div className="admin-field">
                  <label>Color</label>
                  <input
                    value={variant.attributes.color}
                    onChange={(e) =>
                      handleVariantAttrChange(idx, "color", e.target.value)
                    }
                  />
                </div>
                <div className="admin-field">
                  <label>Tension</label>
                  <input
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
          <label>Replace Image (Optional)</label>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => setImage(e.target.files[0])}
          />
        </div>

        <button type="submit" disabled={saving} className="admin-btn-primary">
          {saving ? "Updating..." : "Update Product"}
        </button>
      </form>
    </div>
  );
};

export default EditProduct;
