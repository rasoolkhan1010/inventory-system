const express = require("express");
const router = express.Router();

// 1. Make sure we are importing the exact function names exported from the controller
const {
  getSuggestions,
  addHistory,
  getHistory,
} = require("../controllers/suggestions.controller");

// 2. Import your authentication middleware (adjust path if necessary)
const authMiddleware = require("../middleware/auth.middleware");

// 3. Define the routes and pass the functions
// Frontend calls: axios.post("/suggestions/get-data")
router.post("/get-data", authMiddleware, getSuggestions);
router.post("/get-history", authMiddleware, getHistory); // <--- Add this line!

// Frontend calls: axios.post("/suggestions/add-history")
router.post("/add-history", authMiddleware, addHistory);

module.exports = router;
