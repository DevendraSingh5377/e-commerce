export const queryKeys = {
  products: {
    all: ["products"],
    list: (params = {}) => ["products", "list", params],
    detail: (id) => ["products", "detail", id],
    compare: (ids = []) => ["products", "compare", [...ids].sort().join(",")],
  },
  reviews: {
    all: (productId) => ["reviews", productId],
    list: (productId, params = {}) => ["reviews", productId, "list", params],
    eligibility: (productId) => ["reviews", productId, "eligibility"],
  },
  cart: {
    all: ["cart"],
  },
  wishlist: {
    all: ["wishlist"],
  },
  addresses: {
    all: ["addresses"],
  },
  orders: {
    all: ["orders"],
    my: (params = {}) => ["orders", "my", params],
    detail: (id) => ["orders", "detail", id],
    admin: (params = {}) => ["orders", "admin", params],
  },
  admin: {
    dashboard: ["admin", "dashboard"],
    users: (params = {}) => ["admin", "users", params],
    coupons: ["admin", "coupons"],
  },
};
