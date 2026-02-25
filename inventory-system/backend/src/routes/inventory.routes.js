const express = require("express");
const router = express.Router();
const authenticate = require("../middleware/auth.middleware");
const {
  getInventory,
  getInventoryFilters,
} = require("../controllers/inventory.controller");

router.get("/", authenticate, getInventory);
router.get("/filters", authenticate, getInventoryFilters);
module.exports = router;
