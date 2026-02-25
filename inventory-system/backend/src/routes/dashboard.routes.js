const express = require("express");
const router = express.Router();

const authenticate = require("../middleware/auth.middleware");

const {
  getInventorySummary,
  getWeeklyTrend,
  get30DaysSales,
  getLatestDate,
} = require("../controllers/dashboard.controller");

router.get("/inventory-summary", authenticate, getInventorySummary);

router.get("/weekly-trend", authenticate, getWeeklyTrend);

router.get("/30days-sales", authenticate, get30DaysSales);

router.get("/latest-date", authenticate, getLatestDate);

module.exports = router;
