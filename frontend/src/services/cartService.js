import API from "./axios";

export const getCart = async () => {
  const response = await API.get("/cart");
  return response.data;
};

export const addToCart = async (productId, quantity = 1, variantId = null) => {
  const response = await API.post("/cart/add", {
    productId,
    quantity,
    ...(variantId ? { variantId } : {}),
  });
  return response.data;
};

export const updateCartItem = async (productId, quantity, variantId = null) => {
  const response = await API.put(`/cart/update/${productId}`, {
    quantity,
    ...(variantId ? { variantId } : {}),
  });
  return response.data;
};

export const removeCartItem = async (productId, variantId = null) => {
  const response = await API.delete(`/cart/remove/${productId}`, {
    params: variantId ? { variantId } : undefined,
  });
  return response.data;
};
