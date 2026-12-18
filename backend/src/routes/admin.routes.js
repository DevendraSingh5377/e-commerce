const express = require("express");
const router = express.Router();

const {
  getDashboardStats,
  getInventoryOverview,
} = require("../controllers/admin.controller");

const verifyJWT = require("../middleware/auth.middleware");
const isAdmin = require("../middleware/admin.middleware");

// Dashboard
router.get("/dashboard", verifyJWT, isAdmin, getDashboardStats);
router.get("/inventory", verifyJWT, isAdmin, getInventoryOverview);

module.exports = router;
