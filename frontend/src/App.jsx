import { useState, useEffect } from "react";

function App() {
  const [transactions, setTransactions] = useState([]);
  const [summary, setSummary] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [insight, setInsight] = useState("");
  const [loadingInsight, setLoadingInsight] = useState(false);

  const fetchData = async () => {
    const txRes = await fetch("http://127.0.0.1:8000/transactions");
    const txData = await txRes.json();
    setTransactions(txData);
    const sumRes = await fetch("http://127.0.0.1:8000/summary");
    const sumData = await sumRes.json();
    setSummary(sumData);
  };

  useEffect(() => { fetchData(); }, []);

  const handleUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    setMessage("");
    const formData = new FormData();
    formData.append("file", file);
    const res = await fetch("http://127.0.0.1:8000/upload", {
      method: "POST",
      body: formData,
    });
    const data = await res.json();
    setMessage(`Successfully uploaded ${data.uploaded} transactions`);
    setUploading(false);
    fetchData();
  };

  const getAIInsight = async () => {
    setLoadingInsight(true);
    setInsight("");
    const res = await fetch("http://127.0.0.1:8000/ai-summary");
    const data = await res.json();
    setInsight(data.insight);
    setLoadingInsight(false);
  };

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto", padding: "2rem", fontFamily: "sans-serif" }}>
      <h1 style={{ fontSize: "2rem", fontWeight: "bold", marginBottom: "0.5rem" }}>
        💰 ExpenseIQ
      </h1>
      <p style={{ color: "#666", marginBottom: "2rem" }}>
        Upload your bank CSV to analyze your spending
      </p>

      <div style={{ background: "#f9f9f9", padding: "1.5rem", borderRadius: "8px", marginBottom: "2rem" }}>
        <h2 style={{ marginBottom: "1rem" }}>Upload Transactions</h2>
        <input type="file" accept=".csv" onChange={handleUpload} disabled={uploading} />
        {uploading && <p style={{ color: "#888", marginTop: "0.5rem" }}>Uploading...</p>}
        {message && <p style={{ color: "green", marginTop: "0.5rem" }}>{message}</p>}
      </div>

      {summary && summary.count > 0 && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginBottom: "2rem" }}>
          <div style={{ background: "#e8f4fd", padding: "1.5rem", borderRadius: "8px" }}>
            <p style={{ color: "#666", margin: 0 }}>Total Spent</p>
            <p style={{ fontSize: "2rem", fontWeight: "bold", margin: "0.5rem 0" }}>
              ${summary.total.toLocaleString()}
            </p>
          </div>
          <div style={{ background: "#e8fdf0", padding: "1.5rem", borderRadius: "8px" }}>
            <p style={{ color: "#666", margin: 0 }}>Transactions</p>
            <p style={{ fontSize: "2rem", fontWeight: "bold", margin: "0.5rem 0" }}>
              {summary.count}
            </p>
          </div>
        </div>
      )}

      {summary && summary.count > 0 && (
        <div style={{ background: "#fff8e1", padding: "1.5rem", borderRadius: "8px", marginBottom: "2rem" }}>
          <h2 style={{ marginBottom: "1rem" }}>🤖 AI Spending Insights</h2>
          <button
            onClick={getAIInsight}
            disabled={loadingInsight}
            style={{ background: "#f0a500", color: "white", border: "none", padding: "0.75rem 1.5rem", borderRadius: "6px", cursor: "pointer", fontSize: "1rem" }}
          >
            {loadingInsight ? "Analyzing..." : "Explain My Finances"}
          </button>
          {insight && <p style={{ marginTop: "1rem", lineHeight: "1.6" }}>{insight}</p>}
        </div>
      )}

      {summary && summary.by_category && Object.keys(summary.by_category).length > 0 && (
        <div style={{ background: "#f9f9f9", padding: "1.5rem", borderRadius: "8px", marginBottom: "2rem" }}>
          <h2 style={{ marginBottom: "1rem" }}>Spending by Category</h2>
          {Object.entries(summary.by_category)
            .sort((a, b) => b[1] - a[1])
            .map(([category, amount]) => (
              <div key={category} style={{ display: "flex", justifyContent: "space-between", padding: "0.5rem 0", borderBottom: "1px solid #eee" }}>
                <span>{category}</span>
                <span style={{ fontWeight: "bold" }}>${amount.toFixed(2)}</span>
              </div>
            ))}
        </div>
      )}

      {transactions.length > 0 && (
        <div style={{ background: "#f9f9f9", padding: "1.5rem", borderRadius: "8px" }}>
          <h2 style={{ marginBottom: "1rem" }}>Recent Transactions</h2>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ background: "#eee" }}>
                <th style={{ padding: "0.75rem", textAlign: "left" }}>Date</th>
                <th style={{ padding: "0.75rem", textAlign: "left" }}>Merchant</th>
                <th style={{ padding: "0.75rem", textAlign: "left" }}>Category</th>
                <th style={{ padding: "0.75rem", textAlign: "right" }}>Amount</th>
              </tr>
            </thead>
            <tbody>
              {transactions.slice(0, 20).map((t) => (
                <tr key={t.id} style={{ borderBottom: "1px solid #eee" }}>
                  <td style={{ padding: "0.75rem" }}>{t.date}</td>
                  <td style={{ padding: "0.75rem" }}>{t.merchant}</td>
                  <td style={{ padding: "0.75rem" }}>{t.category}</td>
                  <td style={{ padding: "0.75rem", textAlign: "right" }}>${t.amount.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {transactions.length === 0 && (
        <div style={{ textAlign: "center", padding: "3rem", color: "#999" }}>
          Upload a CSV file to see your transactions here
        </div>
      )}
    </div>
  );
}

export default App;