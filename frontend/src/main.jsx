import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { AuthProvider } from "./context/AuthContext";
import { WishlistProvider } from "./context/WishlistContext";
import { CompareProvider } from "./context/CompareContext";
import { Toaster } from "react-hot-toast";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./lib/queryClient";
import ErrorBoundary from "./components/common/ErrorBoundary";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
    <ErrorBoundary>
    <AuthProvider>
      <WishlistProvider>
        <CompareProvider>
          <Toaster
            position="top-right"
            reverseOrder={false}
            toastOptions={{
              duration: 2000,
              style: {
                background: "#1e293b",
                color: "#fff",
                borderRadius: "10px",
                padding: "12px 16px",
              },
            }}
          />
          <App />
        </CompareProvider>
      </WishlistProvider>
    </AuthProvider>
    </ErrorBoundary>
    </QueryClientProvider>
  </React.StrictMode>
);
