import API from "./axios";

export const getAdminDashboard = async () => {
  const response = await API.get("/admin/dashboard");
  return response.data;
};

export const getInventoryOverview = async (params = {}) => {
  const response = await API.get("/admin/inventory", { params });
  return response.data;
};

export const getAdminStats = async () => {
  return getAdminDashboard();
};
