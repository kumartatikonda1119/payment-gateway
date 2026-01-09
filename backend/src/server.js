require("dotenv").config();
const express = require("express");
const cors = require("cors");

const pool = require("./config/db");
const initDB = require("./models/init");
const seedTestMerchant = require("./services/seedService");
const testRoutes = require("./routes/testRoutes");
const orderRoutes = require("./routes/orderRoutes");
const paymentRoutes = require("./routes/paymentRoutes");

const app = express();

app.use(cors());
app.use(express.json());
app.use("/api/v1/orders", orderRoutes);
app.use("/api/v1/payments", paymentRoutes);

/**
 * Initialize DB + seed test merchant
 */
(async () => {
  try {
    console.log("Initializing database…");
    await initDB();

    console.log("Seeding test merchant…");
    await seedTestMerchant();

    console.log("Startup complete ✔");
  } catch (err) {
    console.error("Startup error:", err);
  }
})();

/**
 * HEALTH CHECK
 */
app.get("/health", async (req, res) => {
  let dbStatus = "disconnected";

  try {
    await pool.query("SELECT 1");
    dbStatus = "connected";
  } catch (err) {}

  return res.status(200).json({
    status: "healthy",
    database: dbStatus,
    timestamp: new Date().toISOString(),
  });
});

/**
 * TEST ROUTES
 */
app.use("/api/v1/test", testRoutes);

/**
 * SUBMISSION INFO ENDPOINT
 */
app.get("/api/v1/submission", (req, res) => {
  return res.status(200).json({
    submission_id: "PG-2024-001",
    project_name: "Payment Gateway Platform",
    submission_status: "Complete",
    technologies: {
      backend: "Node.js + Express",
      frontend: "React + Vite",
      database: "PostgreSQL",
      deployment: "Docker + Docker Compose",
    },
    endpoints_implemented: [
      "GET /health",
      "POST /api/v1/orders",
      "GET /api/v1/orders/{order_id}",
      "POST /api/v1/payments",
      "GET /api/v1/payments/{payment_id}",
      "GET /api/v1/test/merchant",
      "GET /api/v1/submission",
    ],
    submission_date: new Date().toISOString(),
    last_updated: new Date().toISOString(),
  });
});

const PORT = process.env.PORT || 8000;

app.listen(PORT, () => {
  console.log(`API running on port ${PORT}`);
});
