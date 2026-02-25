const express = require("express");
const cors = require("cors");
require("dotenv").config();

const authRoutes = require("./routes/auth.routes");
const inventoryRoutes = require("./routes/inventory.routes");
const marketRoutes = require("./routes/markets.routes");
const storeRoutes = require("./routes/stores.routes");
const dashboardRoutes = require("./routes/dashboard.routes");
const suggestionsRoutes = require("./routes/suggestions.routes");

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/inventory", inventoryRoutes);

app.use("/api/markets", marketRoutes);
app.use("/api/stores", storeRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/suggestions", suggestionsRoutes);
app.listen(process.env.PORT, () => {
  console.log(`Server running on port ${process.env.PORT}`);
});
