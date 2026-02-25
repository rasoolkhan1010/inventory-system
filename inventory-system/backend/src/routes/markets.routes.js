const express = require("express");
const router = express.Router();
const authenticate = require("../middleware/auth.middleware");
const { getMarkets } = require("../controllers/markets.controller");

router.get("/", authenticate, getMarkets);

module.exports = router;
