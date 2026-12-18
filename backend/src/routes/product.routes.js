const express = require("express");
const router = express.Router();
const upload = require("../middleware/upload.middleware");
const {
  createProduct,
  getAllProducts,
  compareProducts,
  getProductById,
  updateProduct,
  updateProductStock,
  getProductInventoryLogs,
  deleteProduct,
} = require("../controllers/product.controller");

const verifyJWT = require("../middleware/auth.middleware");
const isAdmin = require("../middleware/admin.middleware");

// Public Routes
router.get("/", getAllProducts);
router.get("/compare", compareProducts);
router.get("/:id", getProductById);

// Admin Routes
router.post(
  "/",
  verifyJWT,
  isAdmin,
  upload.single("image"),
  createProduct
);
router.put(
  "/:id",
  verifyJWT,
  isAdmin,
  upload.single("image"),
  updateProduct
);
router.patch("/:id/stock", verifyJWT, isAdmin, updateProductStock);
router.get("/:id/inventory-logs", verifyJWT, isAdmin, getProductInventoryLogs);
router.delete("/:id", verifyJWT, isAdmin, deleteProduct);

module.exports = router;
