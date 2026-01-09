import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import "../styles/dashboard.css";

export default function Dashboard() {
  const [merchant, setMerchant] = useState(null);
  const [payments, setPayments] = useState([]);

  useEffect(() => {
    async function load() {
      const mRes = await fetch("http://localhost:8000/api/v1/test/merchant");
      const mData = await mRes.json();
      setMerchant(mData);

      const pRes = await fetch("http://localhost:8000/api/v1/payments", {
        headers: {
          "X-Api-Key": mData.api_key,
          "X-Api-Secret": "secret_test_xyz789"
        }
      });

      const pData = await pRes.json();
      setPayments(pData);
    }

    load();
  }, []);

  const totalTransactions = payments.length;

  const totalAmount = payments
    .filter((p) => p.status === "success")
    .reduce((sum, p) => sum + p.amount, 0);

  const successRate = totalTransactions
    ? Math.round(
        (payments.filter((p) => p.status === "success").length /
          totalTransactions) *
          100
      )
    : 0;

  return (
    <div className="dashboard-container" data-test-id="dashboard">
      <h1 className="dashboard-title">📊 Merchant Dashboard</h1>

      {merchant && (
        <div className="credentials-section">
          <h3>🔐 API Credentials</h3>
          <div className="credentials" data-test-id="api-credentials">
            <div>
              <label>API Key</label>
              <span data-test-id="api-key">{merchant.api_key}</span>
            </div>

            <div>
              <label>API Secret</label>
              <span data-test-id="api-secret">secret_test_xyz789</span>
            </div>
          </div>
        </div>
      )}

      <div className="stats-section">
        <h3>📈 Overview</h3>
        <div className="stats-grid" data-test-id="stats-container">
          <div className="stat-box">
            <label>Total Transactions</label>
            <div data-test-id="total-transactions">
              {totalTransactions}
            </div>
          </div>

          <div className="stat-box">
            <label>Total Amount</label>
            <div data-test-id="total-amount">
              ₹{(totalAmount / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
          </div>

          <div className="stat-box">
            <label>Success Rate</label>
            <div data-test-id="success-rate">
              {successRate}%
            </div>
          </div>
        </div>
      </div>

      <Link
        to="/dashboard/transactions"
        className="button"
        style={{ display: "inline-block", textDecoration: "none", marginTop: "24px" }}
      >
        → View Transactions
