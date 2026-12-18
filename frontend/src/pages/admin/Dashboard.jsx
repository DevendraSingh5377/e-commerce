import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getAdminDashboard } from "../../services/adminService";
import { currency } from "../../utils/formatCurrency";
import "./AdminDashboard.css";

const Dashboard = () => {
  const [dashboard, setDashboard] = useState({
    stats: {
      totalUsers: 0,
      totalProducts: 0,
      totalOrders: 0,
      totalRevenue: 0,
    },
    orderStatusSummary: { Pending: 0 },
    lowStockProducts: [],
  });

  useEffect(() => {
    const loadStats = async () => {
      try {
        const data = await getAdminDashboard();
        setDashboard({
          stats: data.stats || {
            totalUsers: 0,
            totalProducts: 0,
            totalOrders: 0,
            totalRevenue: 0,
          },
          orderStatusSummary: data.orderStatusSummary || { Pending: 0 },
          lowStockProducts: data.lowStockProducts || [],
        });
      } catch (err) {
        console.log(err);
      }
    };

    loadStats();
  }, []);

  const { stats, orderStatusSummary, lowStockProducts } = dashboard;

  return (
    <div className="admin-dashboard">
      <h1 className="admin-title">Admin Dashboard</h1>

      <div className="admin-cards">
        <div className="admin-card">
          <h3>Total Products</h3>
          <h1>{stats.totalProducts}</h1>
        </div>

        <div className="admin-card">
          <h3>Total Orders</h3>
          <h1>{stats.totalOrders}</h1>
        </div>

        <div className="admin-card">
          <h3>Revenue</h3>
          <h1>{currency(stats.totalRevenue)}</h1>
        </div>

        <div className="admin-card">
          <h3>Pending Orders</h3>
          <h1>{orderStatusSummary.Pending || 0}</h1>
        </div>
      </div>

      {lowStockProducts.length > 0 && (
        <div
          style={{
            marginTop: "28px",
            padding: "20px",
            borderRadius: "14px",
            background: "#fffbeb",
            border: "1px solid #fde68a",
          }}
        >
          <h2 style={{ margin: "0 0 12px", color: "#92400e" }}>
            Low Stock Alerts ({lowStockProducts.length})
          </h2>
          <div style={{ display: "grid", gap: "8px" }}>
            {lowStockProducts.map((p) => (
              <div
                key={p._id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "8px 12px",
                  borderRadius: "8px",
                  background: "#ffffff",
                }}
              >
                <span>
                  <strong>{p.name}</strong> ({p.brand})
                </span>
                <span style={{ color: "#b45309", fontWeight: 800 }}>
                  {p.stock} left
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="admin-links">
        <Link to="/admin/products" className="admin-btn">
          Manage Products
        </Link>

        <Link to="/admin/orders" className="admin-btn">
          Manage Orders
        </Link>

        <Link to="/admin/add-product" className="admin-btn">
          Add Product
        </Link>
      </div>
    </div>
  );
};

export default Dashboard;
