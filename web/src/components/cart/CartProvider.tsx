"use client";

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { addToCart, CART_STORAGE_KEY, clearCart, readCartFromStorage, removeFromCart, writeCartToStorage } from "./cart";
import type { CartState } from "./cart";

type CartContextValue = {
  state: CartState;
  addItem: (productId: string) => void;
  removeItem: (productId: string) => void;
  clear: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("CartProvider missing");
  return ctx;
}

export default function CartProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [state, setState] = useState<CartState>(() => clearCart());

  useEffect(() => {
    setState(readCartFromStorage(window.localStorage));
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    writeCartToStorage(window.localStorage, state);
  }, [hydrated, state]);

  useEffect(() => {
    if (!hydrated) return;
    const onStorage = (e: StorageEvent) => {
      if (e.key !== CART_STORAGE_KEY) return;
      setState(readCartFromStorage(window.localStorage));
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [hydrated]);

  const value = useMemo<CartContextValue>(
    () => ({
      state,
      addItem: (productId) => setState((s) => addToCart(s, productId, 1)),
      removeItem: (productId) => setState((s) => removeFromCart(s, productId)),
      clear: () => setState(clearCart()),
    }),
    [state],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
