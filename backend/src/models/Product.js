const mongoose = require("mongoose");

const variantSchema = new mongoose.Schema(
  {
    sku: {
      type: String,
      trim: true,
      default: "",
    },
    label: {
      type: String,
      required: [true, "Variant label is required"],
      trim: true,
    },
    attributes: {
      weight: { type: String, trim: true, default: "" },
      gripSize: { type: String, trim: true, default: "" },
      size: { type: String, trim: true, default: "" },
      color: { type: String, trim: true, default: "" },
      tension: { type: String, trim: true, default: "" },
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    discountPrice: {
      type: Number,
      default: 0,
      min: 0,
    },
    stock: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
  },
  { _id: true }
);

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Product name is required"],
      trim: true,
    },

    brand: {
      type: String,
      required: [true, "Brand is required"],
      trim: true,
    },

    category: {
      type: String,
      enum: [
        "Racket",
        "Shuttlecock",
        "Shoes",
        "Grip",
        "Bag",
        "String",
        "Accessory",
      ],
      required: true,
    },

    description: {
      type: String,
      default: "",
    },

    price: {
      type: Number,
      required: true,
      min: 0,
    },

    discountPrice: {
      type: Number,
      default: 0,
      min: 0,
    },

    stock: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },

    lowStockThreshold: {
      type: Number,
      default: 5,
      min: 0,
    },

    variants: {
      type: [variantSchema],
      default: [],
    },

    specs: {
      balance: { type: String, trim: true, default: "" },
      flex: { type: String, trim: true, default: "" },
      maxTension: { type: String, trim: true, default: "" },
      material: { type: String, trim: true, default: "" },
      weightClass: { type: String, trim: true, default: "" },
      playerLevel: { type: String, trim: true, default: "" },
    },

    image: {
      url: {
        type: String,
        default: "",
      },
      fileId: {
        type: String,
        default: "",
      },
    },

    averageRating: {
      type: Number,
      default: 0,
    },

    numReviews: {
      type: Number,
      default: 0,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
  }
);

// Keep parent stock and baseline price synced when variants exist
productSchema.pre("save", async function () {
  if (Array.isArray(this.variants) && this.variants.length > 0) {
    this.stock = this.variants.reduce(
      (sum, variant) => sum + Math.max(0, Number(variant.stock) || 0),
      0
    );

    if (!this.price || this.price <= 0) {
      const prices = this.variants.map((v) => Number(v.price) || 0).filter((p) => p > 0);
      if (prices.length > 0) {
        this.price = Math.min(...prices);
      }
    }
  }
});

// Query & pagination performance indexes
productSchema.index({ category: 1, brand: 1, discountPrice: 1 });
productSchema.index({ createdAt: -1 });
productSchema.index({ averageRating: -1 });
productSchema.index({ stock: 1 });
productSchema.index({ name: "text", brand: "text", description: "text" });

module.exports = mongoose.model("Product", productSchema);
