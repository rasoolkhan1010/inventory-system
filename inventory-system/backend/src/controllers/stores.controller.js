const pool = require("../config/db");

exports.getStores = async (req, res) => {
  try {
    const { market_id } = req.query;

    let query = `
      SELECT id, store_name, market_id
      FROM stores
    `;

    let values = [];
    let conditions = [];

    // Role restriction
    if (req.user.role === "market_manager") {
      values.push(req.user.market_id);
      conditions.push(`market_id = $${values.length}`);
    } else if (market_id && !isNaN(market_id)) {
      values.push(parseInt(market_id));
      conditions.push(`market_id = $${values.length}`);
    }

    if (conditions.length > 0) {
      query += " WHERE " + conditions.join(" AND ");
    }

    const result = await pool.query(query, values);

    res.json(result.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};
