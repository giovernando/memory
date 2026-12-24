"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type CartItemInput = {
  id: string;
  name: string;
  price: string;
  image_url: string;
  size: string;
  sizeSurcharge: number;
  sugar: string;
  ice: string;
  instructions: string;
};

export type CartItem = CartItemInput & {
  key: string;
  quantity: number;
};

type CartContextValue = {
  items: CartItem[];
  isLoaded: boolean;
  itemCount: number;
  subtotal: number;
  addItem: (item: CartItemInput) => void;
  setQuantity: (key: string, quantity: number) => void;
  removeItem: (key: string) => void;
  clearCart: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "coffee_online_cart";
const LEGACY_PRICE_OVERRIDES: Record<string, string> = {
  "Signature Espresso": "Rp25.000",
  "Vanilla Cloud Latte": "Rp35.000",
  "Matcha Harmony": "Rp32.000",
  "Blueberry Muffin": "Rp20.000",
};

export function parsePrice(price: string) {
  const value = price.replace(/[^\d.,]/g, "");
  const lastSeparator = Math.max(value.lastIndexOf("."), value.lastIndexOf(","));
  const decimalDigits = value.length - lastSeparator - 1;
  const normalized = lastSeparator >= 0 && decimalDigits === 2
    ? value.slice(0, lastSeparator).replace(/[.,]/g, "") + "." + value.slice(lastSeparator + 1)
    : value.replace(/[.,]/g, "");
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function formatCartTotal(amount: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    try {
      const savedItems = localStorage.getItem(STORAGE_KEY);
      if (savedItems) {
        const parsed: unknown = JSON.parse(savedItems);
        if (Array.isArray(parsed)) {
          const restoredItems = (parsed as CartItem[]).map((item) => {
            const updatedPrice = LEGACY_PRICE_OVERRIDES[item.name];
            return {
              ...item,
              price: item.price.trimStart().startsWith("$") && updatedPrice
                ? updatedPrice
                : item.price,
              sizeSurcharge: item.sizeSurcharge ?? (item.size === "Double" ? 10000 : 0),
            };
          });
          setItems(restoredItems);
        }
      }
    } catch (error) {
      console.error("Gagal memuat keranjang dari penyimpanan lokal:", error);
    } finally {
      setIsLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (isLoaded) localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, isLoaded]);

  const addItem = useCallback((item: CartItemInput) => {
    const key = JSON.stringify([
      item.id, item.size, item.sugar, item.ice, item.instructions,
    ]);
    setItems((current) => {
      const existing = current.find((line) => line.key === key);
      return existing
        ? current.map((line) => line.key === key
          ? {
            ...line,
            price: item.price,
            sizeSurcharge: item.sizeSurcharge,
            quantity: line.quantity + 1,
          }
          : line)
        : [...current, { ...item, key, quantity: 1 }];
    });
  }, []);

  const setQuantity = useCallback((key: string, quantity: number) => {
    setItems((current) => quantity < 1
      ? current.filter((item) => item.key !== key)
      : current.map((item) => item.key === key ? { ...item, quantity } : item));
  }, []);

  const removeItem = useCallback((key: string) => {
    setItems((current) => current.filter((item) => item.key !== key));
  }, []);

  const clearCart = useCallback(() => setItems([]), []);
  const itemCount = items.reduce((total, item) => total + item.quantity, 0);
  const subtotal = items.reduce(
    (total, item) => total + (parsePrice(item.price) + item.sizeSurcharge) * item.quantity,
    0,
  );

  const value = useMemo(() => ({
    items, isLoaded, itemCount, subtotal, addItem, setQuantity, removeItem, clearCart,
  }), [items, isLoaded, itemCount, subtotal, addItem, setQuantity, removeItem, clearCart]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart harus digunakan di dalam CartProvider");
  return context;
}
