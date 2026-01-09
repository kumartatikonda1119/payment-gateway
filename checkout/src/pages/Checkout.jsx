import { useEffect, useState } from "react";

export default function Checkout() {
  const [order, setOrder] = useState(null);
  const [method, setMethod] = useState("");
  const [payment, setPayment] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");

  const params = new URLSearchParams(window.location.search);
  const orderId = params.get("order_id");

  useEffect(() => {
    async function loadOrder() {
      try {
        const res = await fetch(
          `http://localhost:8000/api/v1/orders/${orderId}/public`
        );
        if (!res.ok) {
          setError("Order not found");
          return;
        }
        const data = await res.json();
        if (data.error) {
          setError(data.error.description || "Failed to load order");
          return;
        }
        setOrder(data);
      } catch (err) {
        setError("Failed to load order: " + err.message);
      }
    }

    if (orderId) {
      loadOrder();
    } else {
      setError("No order ID provided");
    }
  }, [orderId]);

  async function handleUPI(e) {
    e.preventDefault();
    setProcessing(true);
    setError("");

    try {
      const res = await fetch("http://localhost:8000/api/v1/payments/public", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          order_id: orderId,
          method: "upi",
          vpa: e.target.vpa.value
        })
      });

      const data = await res.json();
      
      if (!res.ok || data.error) {
        setError(data.error?.description || "Payment creation failed");
        setProcessing(false);
        return;
      }

      if (!data.id) {
        setError("Invalid payment response from server");
        setProcessing(false);
        return;
      }

      setPayment(data);
      pollStatus(data.id);
    } catch (err) {
      setError("Payment creation error: " + err.message);
      setProcessing(false);
    }
  }

  async function handleCard(e) {
    e.preventDefault();
    setProcessing(true);
    setError("");

    try {
      const expiryParts = e.target.expiry.value.split("/");
      if (expiryParts.length !== 2) {
        setError("Expiry format should be MM/YY");
        setProcessing(false);
        return;
      }

      const res = await fetch("http://localhost:8000/api/v1/payments/public", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          order_id: orderId,
          method: "card",
          card: {
            number: e.target.number.value,
            expiry_month: expiryParts[0],
            expiry_year: expiryParts[1],
            cvv: e.target.cvv.value,
            holder_name: e.target.name.value
          }
        })
      });

      const data = await res.json();
      
      if (!res.ok || data.error) {
        setError(data.error?.description || "Payment creation failed");
        setProcessing(false);
        return;
      }

      if (!data.id) {
        setError("Invalid payment response from server");
        setProcessing(false);
        return;
      }

      setPayment(data);
      pollStatus(data.id);
    } catch (err) {
      setError("Payment creation error: " + err.message);
      setProcessing(false);
    }
  }

  async function pollStatus(paymentId) {
    const interval = setInterval(async () => {
      try {
        const res = await fetch(
          `http://localhost:8000/api/v1/payments/${paymentId}/public`
        );
        const data = await res.json();

        if (data.status === "success") {
          clearInterval(interval);
          window.location.href = "/success";
        }

        if (data.status === "failed") {
          clearInterval(interval);
          window.location.href = "/failure";
        }
      } catch (err) {
        console.error("Poll error:", err);
      }
    }, 2000);
  }

  return (
    <div className="page" data-test-id="checkout-container">
      {error && (
        <div style={{ 
          color: "#742a2a", 
          marginBottom: "20px", 
          padding: "14px", 
          backgroundColor: "#fed7d7", 
          borderRadius: "10px",
          borderLeft: "4px solid #dc2626",
          fontSize: "14px",
          fontWeight: 500
        }}>
          ⚠️ {error}
        </div>
      )}

      {!order ? (
        <p style={{ textAlign: "center", color: "#718096" }}>
          {error ? "❌ Failed to load order" : "⏳ Loading order details..."}
        </p>
      ) : (
        <>
          {/* ORDER SUMMARY */}
          <div data-test-id="order-summary">
            <h2>💳 Complete Your Payment</h2>

            <div>
              <span>Amount: </span>
              <span data-test-id="order-amount">
                ₹{order && order.amount ? (order.amount / 100).toFixed(2) : "0.00"}
              </span>
            </div>

            <div>
              <span>Order ID: </span>
              <span data-test-id="order-id">{order && order.id ? order.id : "N/A"}</span>
            </div>
          </div>

          {/* METHOD BUTTONS */}
          <div data-test-id="payment-methods">
            <button
              data-test-id="method-upi"
              className={method === "upi" ? "active" : ""}
              onClick={() => setMethod("upi")}
            >
              📱 UPI
            </button>

            <button
              data-test-id="method-card"
              className={method === "card" ? "active" : ""}
              onClick={() => setMethod("card")}
            >
              💳 Card
            </button>
          </div>

          {/* UPI FORM */}
          <form
            data-test-id="upi-form"
            style={{ display: method === "upi" ? "block" : "none" }}
            onSubmit={handleUPI}
          >
            <label style={{ fontSize: "13px", fontWeight: 600, color: "#4a5568", display: "block", marginBottom: "4px" }}>
              Virtual Payment Address (VPA)
            </label>
            <input
              data-test-id="vpa-input"
              name="vpa"
              placeholder="username@bank"
              type="text"
              required
            />

            <button data-test-id="pay-button" type="submit">
              Pay ₹{order && order.amount ? (order.amount / 100).toFixed(2) : "0.00"}
            </button>
          </form>

          {/* CARD FORM */}
          <form
            data-test-id="card-form"
            style={{ display: method === "card" ? "block" : "none" }}
            onSubmit={handleCard}
          >
            <label style={{ fontSize: "13px", fontWeight: 600, color: "#4a5568", display: "block", marginBottom: "4px" }}>
              Card Number
            </label>
            <input
              data-test-id="card-number-input"
              name="number"
              placeholder="4111 1111 1111 1111"
              required
            />

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
              <div>
                <label style={{ fontSize: "13px", fontWeight: 600, color: "#4a5568", display: "block", marginBottom: "4px" }}>
                  Expiry
                </label>
                <input
                  data-test-id="expiry-input"
                  name="expiry"
                  placeholder="MM/YY"
                  required
                />
              </div>

              <div>
                <label style={{ fontSize: "13px", fontWeight: 600, color: "#4a5568", display: "block", marginBottom: "4px" }}>
                  CVV
                </label>
                <input
                  data-test-id="cvv-input"
                  name="cvv"
                  placeholder="123"
                  required
                />
              </div>
            </div>

            <label style={{ fontSize: "13px", fontWeight: 600, color: "#4a5568", display: "block", marginBottom: "4px" }}>
              Cardholder Name
            </label>
            <input
              data-test-id="cardholder-name-input"
              name="name"
              placeholder="John Doe"
              required
            />

            <button data-test-id="pay-button" type="submit">
              Pay ₹{order && order.amount ? (order.amount / 100).toFixed(2) : "0.00"}
            </button>
          </form>

          {/* PROCESSING */}
          {processing && (
            <div data-test-id="processing-state">
              <div className="spinner"></div>
              <span data-test-id="processing-message">
                Processing your payment...
