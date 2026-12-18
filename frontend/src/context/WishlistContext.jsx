/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useAuth } from "./AuthContext";
import {
  addToWishlist,
  getWishlist,
  removeFromWishlist,
} from "../services/wishlistService";

const WishlistContext = createContext();

export const WishlistProvider = ({ children }) => {
  const { isLoggedIn } = useAuth();
  const [wishlistProducts, setWishlistProducts] = useState([]);

  const refreshWishlist = useCallback(async () => {
    if (!isLoggedIn) {
      setWishlistProducts([]);
      return;
    }

    try {
      const data = await getWishlist();
      setWishlistProducts(data.products || []);
    } catch {
      // Keep UI resilient if background fetch fails
    }
  }, [isLoggedIn]);

  useEffect(() => {
    let ignore = false;
    async function syncWishlist() {
      if (!isLoggedIn) {
        await Promise.resolve();
        if (!ignore) setWishlistProducts([]);
        return;
      }
      try {
        const data = await getWishlist();
        if (!ignore) setWishlistProducts(data.products || []);
      } catch {
        // ignore
      }
    }
    syncWishlist();
    return () => {
      ignore = true;
    };
  }, [isLoggedIn]);

  const wishlistIds = new Set(
    wishlistProducts.map((p) => (typeof p === "string" ? p : p._id))
  );

  const isWishlisted = useCallback(
    (productId) => wishlistIds.has(productId),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [wishlistProducts]
  );

  const toggleWishlist = async (productId) => {
    if (!isLoggedIn) {
      toast.error("Please login to save items to your wishlist.");
      return { ok: false };
    }

    try {
      if (wishlistIds.has(productId)) {
        const data = await removeFromWishlist(productId);
        setWishlistProducts(data.wishlist?.products || []);
        toast.success(data.message || "Removed from wishlist");
        return { ok: true, wishlisted: false };
      }

      const data = await addToWishlist(productId);
      setWishlistProducts(data.wishlist?.products || []);
      toast.success(data.message || "Added to wishlist");
      return { ok: true, wishlisted: true };
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not update wishlist.");
      return { ok: false };
    }
  };

  return (
    <WishlistContext.Provider
      value={{
        wishlistProducts,
        wishlistCount: wishlistProducts.length,
        isWishlisted,
        toggleWishlist,
        refreshWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = () => useContext(WishlistContext);
