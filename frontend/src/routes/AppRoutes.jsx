import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import PageLoader from "../components/common/PageLoader";
import ErrorBoundary from "../components/common/ErrorBoundary";

import MainLayout from "../layouts/MainLayout";

const Home = lazy(() => import("../pages/common/Home"));
const Login = lazy(() => import("../pages/auth/Login"));
const Register = lazy(() => import("../pages/auth/Register"));

const Products = lazy(() => import("../pages/common/Products"));
const ProductDetails = lazy(() => import("../pages/common/ProductDetails"));
const Compare = lazy(() => import("../pages/common/Compare"));
const Cart = lazy(() => import("../pages/common/Cart"));
const Wishlist = lazy(() => import("../pages/common/Wishlist"));

import ProtectedRoute from "../components/common/ProtectedRoute";
const Profile = lazy(() => import("../pages/user/Profile"));
const OrderSuccess = lazy(() => import("../pages/common/OrderSuccess"));
const Checkout = lazy(() => import("../pages/common/Checkout"));
const MyOrders = lazy(() => import("../pages/user/MyOrders"));
const OrderDetails = lazy(() => import("../pages/user/OrderDetails"));
import AdminRoute from "../components/admin/AdminRoute";
const Dashboard = lazy(() => import("../pages/admin/Dashboard"));
const Orders = lazy(() => import("../pages/admin/Orders"));
const AdminProducts = lazy(() => import("../pages/admin/AdminProducts"));
const AddProduct = lazy(() => import("../pages/admin/AddProduct"));
const EditProduct = lazy(() => import("../pages/admin/EditProduct"));
const Coupons = lazy(() => import("../pages/admin/Coupons"));
const Users = lazy(() => import("../pages/admin/Users"));
const AddAddress = lazy(() => import("../pages/user/AddAddress"));

const ProductsPage = () => (
  <MainLayout>
    <Products />
  </MainLayout>
);

const ProductDetailsPage = () => (
  <MainLayout>
    <ProductDetails />
  </MainLayout>
);

const ComparePage = () => (
  <MainLayout>
    <Compare />
  </MainLayout>
);

const CartPage = () => (
  <MainLayout>
    <Cart />
  </MainLayout>
);

const WishlistPage = () => (
  <MainLayout>
    <Wishlist />
  </MainLayout>
);

const ProfilePage = () => (
  <MainLayout>
    <Profile />
  </MainLayout>
);

const AppRoutes = () => {
  return (
    <BrowserRouter>
      <ErrorBoundary>
      <Suspense fallback={<PageLoader message="Loading page..." />}>
      <Routes>
        {/* Home Page */}
        <Route
          path="/"
          element={
            <MainLayout>
              <Home />
            </MainLayout>
          }
        />

        {/* Products */}
        <Route path="/products" element={<ProductsPage />} />
        <Route path="/products/:id" element={<ProductDetailsPage />} />
        <Route path="/compare" element={<ComparePage />} />

        {/* Cart & Wishlist */}
        <Route path="/cart" element={<CartPage />} />
        <Route path="/wishlist" element={<WishlistPage />} />

        {/* Authentication */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Protected User Routes */}
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/checkout"
          element={
            <ProtectedRoute>
              <MainLayout>
                <Checkout />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/order-success"
          element={
            <ProtectedRoute>
              <MainLayout>
                <OrderSuccess />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/orders"
          element={
            <ProtectedRoute>
              <MainLayout>
                <MyOrders />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/my-orders"
          element={
            <ProtectedRoute>
              <MainLayout>
                <MyOrders />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/orders/:id"
          element={
            <ProtectedRoute>
              <MainLayout>
                <OrderDetails />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/add-address"
          element={
            <ProtectedRoute>
              <MainLayout>
                <AddAddress />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        {/* Admin Routes */}
        <Route
          path="/admin"
          element={
            <AdminRoute>
              <MainLayout>
                <Dashboard />
              </MainLayout>
            </AdminRoute>
          }
        />
        <Route
          path="/admin/orders"
          element={
            <AdminRoute>
              <MainLayout>
                <Orders />
              </MainLayout>
            </AdminRoute>
          }
        />
        <Route
          path="/admin/products"
          element={
            <AdminRoute>
              <MainLayout>
                <AdminProducts />
              </MainLayout>
            </AdminRoute>
          }
        />
        <Route
          path="/admin/add-product"
          element={
            <AdminRoute>
              <MainLayout>
                <AddProduct />
              </MainLayout>
            </AdminRoute>
          }
        />
        <Route
          path="/admin/products/edit/:id"
          element={
            <AdminRoute>
              <MainLayout>
                <EditProduct />
              </MainLayout>
            </AdminRoute>
          }
        />
        <Route
          path="/admin/coupons"
          element={
            <AdminRoute>
              <MainLayout>
                <Coupons />
              </MainLayout>
            </AdminRoute>
          }
        />
        <Route
          path="/admin/users"
          element={
            <AdminRoute>
              <MainLayout>
                <Users />
              </MainLayout>
            </AdminRoute>
          }
        />
      </Routes>
      </Suspense>
      </ErrorBoundary>
    </BrowserRouter>
  );
};

export default AppRoutes;
