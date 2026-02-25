const pool = require("../config/db");

const buildFilters = (req) => {
  const { market_id, store_id, date } = req.query;

  let conditions = [];
  let values = [];

  if (date) {
    values.push(date);
    conditions.push(`record_date = $${values.length}`);
  }

  if (req.user.role === "market_manager") {
    values.push(req.user.market_id);
    conditions.push(`market_id = $${values.length}`);
  } else if (market_id) {
    values.push(market_id);
    conditions.push(`market_id = $${values.length}`);
  }

  if (store_id) {
    values.push(store_id);
    conditions.push(`store_id = $${values.length}`);
  }

  const whereClause =
    conditions.length > 0 ? "WHERE " + conditions.join(" AND ") : "";

  return { whereClause, values };
};
exports.getLatestDate = async (req, res) => {
  try {
    let values = [];
    let condition = "";

    // Role restriction
    if (req.user.role === "market_manager") {
      values.push(req.user.market_id);
      condition = `WHERE market_id = $1`;
    }

    const query = `
      SELECT MAX(record_date) AS latest_date
      FROM inventory_data
      ${condition};
    `;

    const result = await pool.query(query, values);

    res.json({ latest_date: result.rows[0].latest_date });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

exports.getInventorySummary = async (req, res) => {
  try {
    const { whereClause, values } = buildFilters(req);

    const query = `
      SELECT
        COALESCE(SUM(in_stock), 0) AS total_in_stock,
        COALESCE(SUM(in_transit), 0) AS total_in_transit
      FROM inventory_data
      ${whereClause};
    `;

    const result = await pool.query(query, values);

    res.json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

exports.getWeeklyTrend = async (req, res) => {
  try {
    const { whereClause, values } = buildFilters(req);

    const query = `
      SELECT
        COALESCE(SUM(w1), 0) AS w1,
        COALESCE(SUM(w2), 0) AS w2,
        COALESCE(SUM(w3), 0) AS w3
      FROM inventory_data
      ${whereClause};
    `;

    const result = await pool.query(query, values);

    res.json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

exports.get30DaysSales = async (req, res) => {
  try {
    const { whereClause, values } = buildFilters(req);

    const query = `
      SELECT
        market_id,
        store_id,
        SUM(days_30) AS total_30_days
      FROM inventory_data
      ${whereClause}
      GROUP BY market_id, store_id
      ORDER BY market_id, store_id;
    `;

    const result = await pool.query(query, values);

    res.json(result.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};
