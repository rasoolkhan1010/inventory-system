const pool = require("../config/db");

exports.getInventoryFilters = async (req, res) => {
  try {
    const { market_id, store_id } = req.query;

    let conditions = [];
    let values = [];

    // Restrict dropdown options for market managers
    if (req.user && req.user.role === "market_manager") {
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

    // [FIX]: Append " AND " if conditions exist, otherwise just start with "WHERE "
    const baseWhere =
      conditions.length > 0
        ? "WHERE " + conditions.join(" AND ") + " AND "
        : "WHERE ";

    const query = `
      SELECT
        ARRAY(SELECT DISTINCT cust_no FROM inventory_data ${baseWhere} cust_no IS NOT NULL) AS custnos,
        ARRAY(SELECT DISTINCT item FROM inventory_data ${baseWhere} item IS NOT NULL) AS items,
        ARRAY(SELECT DISTINCT item_desc FROM inventory_data ${baseWhere} item_desc IS NOT NULL) AS itemdescs
    `;

    const result = await pool.query(query, values);

    res.json(result.rows[0] || { custnos: [], items: [], itemdescs: [] });
  } catch (error) {
    console.error("[getInventoryFilters Error]:", error);
    res.status(500).json({ message: "Server error fetching filters" });
  }
};

exports.getInventory = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 50,
      market_id,
      store_id,
      cust_no,
      company,
      item,
      item_desc,
      date,
      quantity_filter, // [NEW]: Extracted the quantity filter from req.query
    } = req.query;

    // [PROD UPGRADE]: Prevent negative offsets if page is passed as 0 or negative
    const offset = (Math.max(1, parseInt(page)) - 1) * parseInt(limit);

    let conditions = [];
    let values = [];

    if (date) {
      values.push(date);
      conditions.push(`i.record_date = $${values.length}`);
    }

    // Role-based restriction
    if (req.user && req.user.role === "market_manager") {
      values.push(req.user.market_id);
      conditions.push(`i.market_id = $${values.length}`);
    } else if (market_id) {
      values.push(market_id);
      conditions.push(`i.market_id = $${values.length}`);
    }

    if (store_id) {
      values.push(store_id);
      conditions.push(`i.store_id = $${values.length}`);
    }

    if (cust_no) {
      values.push(`%${cust_no}%`);
      conditions.push(`i.cust_no ILIKE $${values.length}`);
    }

    if (company) {
      values.push(`%${company}%`);
      conditions.push(`i.company ILIKE $${values.length}`);
    }

    if (item) {
      values.push(`%${item}%`);
      conditions.push(`i.item ILIKE $${values.length}`);
    }

    if (item_desc) {
      values.push(`%${item_desc}%`);
      conditions.push(`i.item_desc ILIKE $${values.length}`);
    }

    // [NEW]: Recommended Quantity Filter logic
    if (quantity_filter) {
      if (quantity_filter === "less_than_zero") {
        conditions.push(`i.recommended_quantity < 0`);
      } else if (quantity_filter === "equal_to_zero") {
        conditions.push(`i.recommended_quantity = 0`);
      } else if (quantity_filter === "more_than_zero") {
        conditions.push(`i.recommended_quantity > 0`);
      }
    }

    const whereClause =
      conditions.length > 0 ? "WHERE " + conditions.join(" AND ") : "";

    /* ================= COUNT QUERY ================= */
    const countQuery = `
      SELECT COUNT(*)
      FROM inventory_data i
      ${whereClause}
    `;

    const countResult = await pool.query(countQuery, values);
    const total = parseInt(countResult.rows[0].count, 10);

    /* ================= DATA QUERY ================= */
    values.push(limit);
    values.push(offset);

    const dataQuery = `
      SELECT
        i.record_date,
        m.market_name,
        s.store_name,
        i.cust_no,
        i.company,
        i.item,
        i.item_desc,
        i.status,
        i.in_stock,
        i.in_transit,
        i.total_stock,
        i.cost,
        i.allocations,
        i.w1,
        i.w2,
        i.w3,
        i.days_30,
        i.overnight,
        i.to_over_cost_overnight,
        i.two_day_ship,
        i.to_order_cost_2day,
        i.ground,
        i.to_order_cost_ground,
        i.recommended_quantity,
        i.recommended_shipping
      FROM inventory_data i
      LEFT JOIN markets m ON i.market_id = m.id
      LEFT JOIN stores s ON i.store_id = s.id
      ${whereClause}
      ORDER BY i.record_date DESC
      LIMIT $${values.length - 1}
      OFFSET $${values.length}
    `;

    const result = await pool.query(dataQuery, values);

    res.json({
      total,
      page: Number(page),
      totalPages: Math.ceil(total / limit) || 1, // [PROD UPGRADE]: Fallback to 1 if empty
      data: result.rows,
    });
  } catch (error) {
    console.error("[getInventory Error]:", error);
    res.status(500).json({ message: "Server error fetching inventory" });
  }
};
