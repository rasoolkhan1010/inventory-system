const pool = require("../config/db");

exports.getMarkets = async (req, res) => {
  try {
    let query = "SELECT id, market_name FROM markets";
    let values = [];

    if (req.user.role === "market_manager") {
      query += " WHERE id = $1";
      values.push(req.user.market_id);
    }

    const result = await pool.query(query, values);

    res.json(result.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};
