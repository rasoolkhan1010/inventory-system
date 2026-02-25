const pool = require("../config/db");

/* ========================================================= */
/* ================= GET SUGGESTIONS ======================= */
/* ========================================================= */
exports.getSuggestions = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 50,
      market_id,
      store_id,
      custno,
      item,
      itmdesc,
      date,
      qtyFilter,
    } = req.body;

    const offset = (Math.max(1, parseInt(page)) - 1) * parseInt(limit);

    let conditions = [];
    let values = [];

    // Filters
    if (date) {
      values.push(date);
      conditions.push(`s.record_date = $${values.length}`);
    }

    if (req.user && req.user.role === "market_manager") {
      values.push(req.user.market_id);
      conditions.push(`s.market_id = $${values.length}`);
    } else if (market_id) {
      values.push(market_id);
      conditions.push(`s.market_id = $${values.length}`);
    }

    if (store_id) {
      values.push(store_id);
      conditions.push(`s.store_id = $${values.length}`);
    }

    if (custno) {
      values.push(`%${custno}%`);
      conditions.push(`s.cust_no ILIKE $${values.length}`);
    }

    if (item) {
      values.push(`%${item}%`);
      conditions.push(`s.item ILIKE $${values.length}`);
    }

    if (itmdesc) {
      values.push(`%${itmdesc}%`);
      conditions.push(`s.item_desc ILIKE $${values.length}`);
    }

    if (qtyFilter) {
      if (qtyFilter === "less_than_zero")
        conditions.push(`s.recommended_quantity < 0`);
      else if (qtyFilter === "equal_to_zero")
        conditions.push(`s.recommended_quantity = 0`);
      else if (qtyFilter === "more_than_zero")
        conditions.push(`s.recommended_quantity > 0`);
    }

    const whereClause =
      conditions.length > 0 ? "WHERE " + conditions.join(" AND ") : "";

    // Count Total
    const countResult = await pool.query(
      `SELECT COUNT(*) FROM inventory_data s ${whereClause}`,
      values,
    );
    const total = parseInt(countResult.rows[0].count, 10);

    // Fetch Data with JOINS for Market/Store Names
    values.push(limit, offset);
    const dataQuery = `
      SELECT 
        s.*, 
        st.store_name, 
        m.market_name 
      FROM inventory_data s
      LEFT JOIN stores st ON s.store_id = st.id
      LEFT JOIN markets m ON s.market_id = m.id
      ${whereClause}
      ORDER BY s.record_date DESC
      LIMIT $${values.length - 1} OFFSET $${values.length}
    `;

    const result = await pool.query(dataQuery, values);

    res.json({
      total,
      page: Number(page),
      totalPages: Math.ceil(total / limit) || 1,
      data: result.rows,
    });
  } catch (error) {
    console.error("[getSuggestions Error]:", error);
    res.status(500).json({ message: "Server error fetching suggestions" });
  }
};

/* ========================================================= */
/* ================= ADD HISTORY (APPROVAL) ================ */
/* ========================================================= */
exports.addHistory = async (req, res) => {
  try {
    const { suggestion_id, approved_by, order_qty, shipping, comments } =
      req.body;

    if (!suggestion_id || !approved_by) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    // Capture Business columns including market_id into the history archive
    // backend/src/controllers/suggestions.controller.js -> addHistory
    const insertQuery = `
  INSERT INTO suggestion_history (
    original_inventory_id, market_id, store_id, -- [FIX]: Added store_id
    record_date, market_name, store_name, 
    cust_no, company, item, item_desc, status, in_stock, 
    in_transit, total_stock, cost, recommended_quantity,
    approved_by, approved_at, order_qty, total_cost, recommended_shipping, comments
  )
  SELECT 
    i.id, i.market_id, i.store_id,             -- [FIX]: Pull store_id from inventory_data
    i.record_date, m.market_name, st.store_name, 
    i.cust_no, i.company, i.item, i.item_desc, i.status, i.in_stock, 
    i.in_transit, i.total_stock, i.cost, i.recommended_quantity,
    $1, NOW(), $3, ($3 * i.cost), $4, $5
  FROM inventory_data i
  LEFT JOIN markets m ON i.market_id = m.id
  LEFT JOIN stores st ON i.store_id = st.id
  WHERE i.id = $2
  RETURNING *;
`;

    const values = [
      approved_by,
      suggestion_id,
      parseFloat(order_qty) || 0,
      shipping || "No order needed",
      comments || "",
    ];

    const result = await pool.query(insertQuery, values);

    if (result.rowCount === 0) {
      return res.status(404).json({ message: "Record not found for approval" });
    }

    res
      .status(200)
      .json({ message: "History recorded successfully", data: result.rows[0] });
  } catch (error) {
    console.error("[addHistory Error]:", error);
    res.status(500).json({ message: "Server error during approval" });
  }
};

/* ========================================================= */
/* ================= GET HISTORY RECORDS =================== */
/* ========================================================= */
exports.getHistory = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 50,
      market_id,
      store_id,
      item,
      approved_by,
      date,
    } = req.body;
    const offset = (Math.max(1, parseInt(page)) - 1) * parseInt(limit);

    let conditions = [];
    let values = [];

    // Role-Based Restriction: Managers can ONLY see their market_id
    if (req.user && req.user.role === "market_manager") {
      values.push(req.user.market_id);
      conditions.push(`market_id = $${values.length}`);
    } else if (market_id) {
      values.push(market_id);
      conditions.push(`market_id = $${values.length}`);
    }

    // [FIX]: Store Filtering by ID
    if (store_id) {
      values.push(store_id);
      conditions.push(`store_id = $${values.length}`);
    }
    if (date) {
      values.push(date);
      conditions.push(`record_date = $${values.length}`);
    }
    if (item) {
      values.push(`%${item}%`);
      conditions.push(`item ILIKE $${values.length}`);
    }
    if (approved_by) {
      values.push(`%${approved_by}%`);
      conditions.push(`approved_by ILIKE $${values.length}`);
    }

    const whereClause =
      conditions.length > 0 ? "WHERE " + conditions.join(" AND ") : "";

    // Total Count Query
    const countRes = await pool.query(
      `SELECT COUNT(*) FROM suggestion_history ${whereClause}`,
      values,
    );
    const total = parseInt(countRes.rows[0].count, 10);

    // Data Query
    values.push(limit, offset);
    const result = await pool.query(
      `SELECT * FROM suggestion_history ${whereClause} ORDER BY approved_at DESC LIMIT $${values.length - 1} OFFSET $${values.length}`,
      values,
    );

    res.json({
      total,
      page: Number(page),
      totalPages: Math.ceil(total / limit) || 1,
      data: result.rows,
    });
  } catch (error) {
    console.error("[getHistory Error]:", error); // This will show you exactly what is failing in your terminal
    res.status(500).json({ message: "Server error fetching history" });
  }
};
