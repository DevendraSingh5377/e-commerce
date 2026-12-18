import { useCallback, useEffect, useState } from "react";
import { getAllOrders, updateOrderStatus } from "../../services/orderService";
import Pagination from "../../components/common/Pagination";
import { currency } from "../../utils/formatCurrency";

const Orders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalOrders, setTotalOrders] = useState(0);

  const reloadOrders = useCallback(async () => {
    try {
      const data = await getAllOrders({
        page,
        limit: 10,
        search,
        status: statusFilter,
      });
      setOrders(data.orders || []);
      setTotalPages(data.totalPages || 1);
      setTotalOrders(data.totalOrders || 0);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    let ignore = false;
    async function init() {
      try {
        const data = await getAllOrders({
          page,
          limit: 10,
          search,
          status: statusFilter,
        });
        if (!ignore) {
          setOrders(data.orders || []);
          setTotalPages(data.totalPages || 1);
          setTotalOrders(data.totalOrders || 0);
        }
      } catch (error) {
        console.log(error);
      } finally {
        if (!ignore) setLoading(false);
      }
    }
    init();
    return () => {
      ignore = true;
    };
  }, [page, search, statusFilter]);

  const changeStatus = async (id, status) => {
    try {
      await updateOrderStatus(id, status);
      await reloadOrders();
    } catch (error) {
      console.log(error);
    }
  };

  return (
    <div style={{ maxWidth: "1300px", margin: "30px auto", padding: "0 16px" }}>
      <h1>Manage Orders ({totalOrders})</h1>

      <div
        style={{
          display: "flex",
          gap: "12px",
          flexWrap: "wrap",
          marginBottom: "20px",
        }}
      >
        <input
          type="text"
          placeholder="Search customer name or email..."
          value={search}
          onChange={(e) => {
            setPage(1);
            setSearch(e.target.value);
          }}
          style={{
            flex: 1,
            minWidth: "240px",
            padding: "12px",
            border: "1px solid #ddd",
            borderRadius: "8px",
          }}
        />
        <select
          value={statusFilter}
          onChange={(e) => {
            setPage(1);
            setStatusFilter(e.target.value);
          }}
          style={{
            padding: "12px",
            border: "1px solid #ddd",
            borderRadius: "8px",
          }}
        >
          <option value="">All Statuses</option>
          <option value="Pending">Pending</option>
          <option value="Packed">Packed</option>
          <option value="Shipped">Shipped</option>
          <option value="Delivered">Delivered</option>
          <option value="Cancelled">Cancelled</option>
        </select>
      </div>

      {loading ? (
        <div style={{ padding: "40px" }}>Loading orders...</div>
      ) : orders.length === 0 ? (
        <p>No orders found.</p>
      ) : (
        orders.map((order) => (
          <div
            key={order._id}
            style={{
              background: "white",
              padding: "20px",
              borderRadius: "12px",
              marginBottom: "20px",
              boxShadow: "0 4px 10px rgba(0,0,0,.08)",
            }}
          >
            <h3>Order #{order._id.slice(-8)}</h3>
            <p>
              <strong>Customer:</strong> {order.user?.name}
            </p>
            <p>
              <strong>Email:</strong> {order.user?.email}
            </p>
            <p>
              <strong>Amount:</strong> {currency(order.finalAmount)}
            </p>
            <p>
              <strong>Items:</strong> {order.items?.length}
            </p>
            <p>
              <strong>Date:</strong>{" "}
              {new Date(order.createdAt).toLocaleDateString()}
            </p>

            <div style={{ marginTop: "10px" }}>
              <strong>Status:</strong>
              <select
                value={order.orderStatus}
                onChange={(e) => changeStatus(order._id, e.target.value)}
                style={{ marginLeft: "10px", padding: "8px" }}
              >
                <option>Pending</option>
                <option>Packed</option>
                <option>Shipped</option>
                <option>Delivered</option>
                <option>Cancelled</option>
              </select>
            </div>
          </div>
        ))
      )}

      <Pagination
        currentPage={page}
        totalPages={totalPages}
        totalItems={totalOrders}
        pageSize={10}
        onPageChange={(next) => setPage(next)}
      />
    </div>
  );
};

export default Orders;
