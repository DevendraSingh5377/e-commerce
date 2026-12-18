import "./StatusBadge.css";

const variantMap = {
  Pending: "warning",
  Packed: "info",
  Shipped: "purple",
  Delivered: "success",
  Cancelled: "danger",
  Paid: "success",
  Failed: "danger",
  Refunded: "neutral",
  in: "success",
  low: "warning",
  out: "danger",
};

const StatusBadge = ({ status, label }) => {
  const tone = variantMap[status] || "neutral";
  return <span className={`ui-status-badge ${tone}`}>{label || status}</span>;
};

export default StatusBadge;
