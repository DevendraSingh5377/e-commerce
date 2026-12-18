/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useState } from "react";
import toast from "react-hot-toast";

const STORAGE_KEY = "badminton_compare_items";
const MAX_COMPARE_ITEMS = 4;

const CompareContext = createContext();

export const CompareProvider = ({ children }) => {
  const [compareItems, setCompareItems] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(compareItems));
    } catch {
      // ignore storage quota errors
    }
  }, [compareItems]);

  const isInCompare = (productId) =>
    compareItems.some((item) => item._id === productId);

  const toggleCompare = (product) => {
    if (!product?._id) return;

    if (isInCompare(product._id)) {
      setCompareItems((prev) => prev.filter((item) => item._id !== product._id));
      toast.success("Removed from comparison");
      return;
    }

    if (compareItems.length >= MAX_COMPARE_ITEMS) {
      toast.error(`You can compare up to ${MAX_COMPARE_ITEMS} products at a time.`);
      return;
    }

    setCompareItems((prev) => [
      ...prev,
      {
        _id: product._id,
        name: product.name,
        brand: product.brand,
        category: product.category,
        price: product.price,
        discountPrice: product.discountPrice,
        stock: product.stock,
        averageRating: product.averageRating,
        numReviews: product.numReviews,
        image: product.image,
        specs: product.specs,
        variants: product.variants,
      },
    ]);
    toast.success("Added to comparison");
  };

  const removeFromCompare = (productId) => {
    setCompareItems((prev) => prev.filter((item) => item._id !== productId));
  };

  const clearCompare = () => {
    setCompareItems([]);
  };

  return (
    <CompareContext.Provider
      value={{
        compareItems,
        compareCount: compareItems.length,
        maxCompare: MAX_COMPARE_ITEMS,
        isInCompare,
        toggleCompare,
        removeFromCompare,
        clearCompare,
      }}
    >
      {children}
    </CompareContext.Provider>
  );
};

export const useCompare = () => useContext(CompareContext);
