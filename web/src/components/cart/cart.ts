export type CartItem = {
  productId: string;
  quantity: number;
};

export type CartState = {
  items: CartItem[];
};

export const CART_STORAGE_KEY = "r7_cart_v1";

export function readCartFromStorage(storage: Storage | undefined): CartState {
  if (!storage) return { items: [] };
  const raw = storage.getItem(CART_STORAGE_KEY);
  if (!raw) return { items: [] };
  try {
    return normalizeCartState(JSON.parse(raw));
  } catch {
    return { items: [] };
  }
}

export function writeCartToStorage(storage: Storage | undefined, state: CartState) {
  if (!storage) return;
  storage.setItem(CART_STORAGE_KEY, JSON.stringify(state));
}

export function addToCart(state: CartState, productId: string, quantity: number): CartState {
  const qty = Number.isFinite(quantity) ? Math.floor(quantity) : 0;
  if (!productId || qty <= 0) return state;
  const items = state.items.slice();
  const idx = items.findIndex((i) => i.productId === productId);
  if (idx >= 0) {
    items[idx] = { productId, quantity: Math.min(1, items[idx].quantity + qty) };
  } else {
    items.push({ productId, quantity: Math.min(1, qty) });
  }
  return { items };
}

export function removeFromCart(state: CartState, productId: string): CartState {
  return { items: state.items.filter((i) => i.productId !== productId) };
}

export function clearCart(): CartState {
  return { items: [] };
}

export function normalizeCartState(input: unknown): CartState {
  const raw = input as { items?: unknown } | null;
  const items = Array.isArray(raw?.items) ? raw?.items : [];
  const normalized: CartItem[] = [];
  for (const it of items) {
    const obj = it as { productId?: unknown; quantity?: unknown } | null;
    const productId = typeof obj?.productId === "string" ? obj.productId : "";
    const quantity = typeof obj?.quantity === "number" ? obj.quantity : Number(obj?.quantity ?? 0);
    if (!productId) continue;
    if (!Number.isFinite(quantity) || quantity <= 0) continue;
    normalized.push({ productId, quantity: Math.min(1, Math.floor(quantity)) });
  }
  return { items: normalized.slice(0, 25) };
}
