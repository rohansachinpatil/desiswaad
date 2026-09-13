"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export interface SelectedOption {
  optionName: string;
  valueName: string;
  price: number;
}

export interface CartItem {
  id: string; // generated unique key
  menuItemId: string;
  name: string;
  basePrice: number;
  unitPrice: number;
  quantity: number;
  imageUrl: string;
  isVegetarian: boolean;
  options: SelectedOption[];
  notes?: string;
}

export interface TableSessionInfo {
  tableId: string;
  tableNumber: string; // e.g. "T12"
  displayName: string; // e.g. "Table 12"
  sessionId: string;
  sessionCode: string;
  qrToken?: string;
}

interface CartContextType {
  items: CartItem[];
  tableSession: TableSessionInfo | null;
  taxRate: number;
  subtotal: number;
  tax: number;
  total: number;
  totalItemCount: number;
  setTableSession: (info: TableSessionInfo) => void;
  clearTableSession: () => void;
  addToCart: (
    item: {
      id: string;
      name: string;
      price: number;
      imageUrl: string;
      isVegetarian?: boolean;
    },
    quantity: number,
    options?: SelectedOption[],
    notes?: string
  ) => void;
  updateQuantity: (cartItemId: string, newQuantity: number) => void;
  removeItem: (cartItemId: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const CART_STORAGE_KEY = "desiswaad_cart_v1";
const TABLE_STORAGE_KEY = "desiswaad_table_v1";

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<CartItem[]>([]);
  const [tableSession, setTableSessionState] = useState<TableSessionInfo | null>(null);
  const [taxRate, setTaxRate] = useState<number>(5.0);
  const [isInitialized, setIsInitialized] = useState(false);

  // Load saved state from localStorage
  useEffect(() => {
    try {
      const savedTable = localStorage.getItem(TABLE_STORAGE_KEY);
      if (savedTable) {
        setTableSessionState(JSON.parse(savedTable));
      }

      const savedCart = localStorage.getItem(CART_STORAGE_KEY);
      if (savedCart) {
        setItems(JSON.parse(savedCart));
      }
    } catch (e) {
      console.warn("Failed to load cart from storage", e);
    } finally {
      setIsInitialized(true);
    }
  }, []);

  // Fetch live restaurant tax rate once
  useEffect(() => {
    fetch("/api/restaurant")
      .then((res) => res.json())
      .then((data) => {
        if (data?.restaurant?.taxRate !== undefined) {
          setTaxRate(data.restaurant.taxRate);
        }
      })
      .catch(() => {});
  }, []);

  // Save changes to localStorage
  useEffect(() => {
    if (!isInitialized) return;
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch (e) {
      console.warn("Failed to save cart", e);
    }
  }, [items, isInitialized]);

  const setTableSession = (info: TableSessionInfo) => {
    setTableSessionState(info);
    try {
      localStorage.setItem(TABLE_STORAGE_KEY, JSON.stringify(info));
    } catch (e) {
      console.warn("Failed to save table session", e);
    }
  };

  const clearTableSession = () => {
    setTableSessionState(null);
    try {
      localStorage.removeItem(TABLE_STORAGE_KEY);
    } catch (e) {}
  };

  const addToCart = (
    item: {
      id: string;
      name: string;
      price: number;
      imageUrl: string;
      isVegetarian?: boolean;
    },
    quantity: number,
    options: SelectedOption[] = [],
    notes: string = ""
  ) => {
    const optionsTotal = options.reduce((sum, opt) => sum + opt.price, 0);
    const unitPrice = item.price + optionsTotal;

    // Generate unique ID based on item ID, sorted options, and notes
    const optionsKey = options
      .map((o) => `${o.optionName}:${o.valueName}`)
      .sort()
      .join("|");
    const uniqueCartId = `${item.id}_${optionsKey}_${notes.trim().slice(0, 30)}`;

    setItems((prev) => {
      const existing = prev.find((i) => i.id === uniqueCartId);
      if (existing) {
        return prev.map((i) =>
          i.id === uniqueCartId ? { ...i, quantity: i.quantity + quantity } : i
        );
      } else {
        return [
          ...prev,
          {
            id: uniqueCartId,
            menuItemId: item.id,
            name: item.name,
            basePrice: item.price,
            unitPrice,
            quantity,
            imageUrl: item.imageUrl,
            isVegetarian: item.isVegetarian ?? true,
            options,
            notes: notes.trim(),
          },
        ];
      }
    });
  };

  const updateQuantity = (cartItemId: string, newQuantity: number) => {
    if (newQuantity <= 0) {
      removeItem(cartItemId);
      return;
    }
    setItems((prev) =>
      prev.map((i) => (i.id === cartItemId ? { ...i, quantity: newQuantity } : i))
    );
  };

  const removeItem = (cartItemId: string) => {
    setItems((prev) => prev.filter((i) => i.id !== cartItemId));
  };

  const clearCart = () => {
    setItems([]);
    try {
      localStorage.removeItem(CART_STORAGE_KEY);
    } catch (e) {}
  };

  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const tax = Number(((subtotal * taxRate) / 100).toFixed(2));
  const total = Number((subtotal + tax).toFixed(2));
  const totalItemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        tableSession,
        taxRate,
        subtotal,
        tax,
        total,
        totalItemCount,
        setTableSession,
        clearTableSession,
        addToCart,
        updateQuantity,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
};
