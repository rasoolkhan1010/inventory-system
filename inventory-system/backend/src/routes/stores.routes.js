const express = require("express");
const router = express.Router();
const authenticate = require("../middleware/auth.middleware");
const { getMarkets, getStores } = require("../controllers/stores.controller");

router.get("/", authenticate, getStores);

module.exports = router;
