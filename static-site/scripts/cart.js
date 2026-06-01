const STORAGE_KEY = "r7_cart_v1";

function safeParse(value) {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

export function getCartItems() {
  const raw = localStorage.getItem(STORAGE_KEY);
  const parsed = safeParse(raw);
  if (!Array.isArray(parsed)) return [];
  return parsed.filter((x) => x && typeof x.id === "string" && Number.isFinite(Number(x.qty)));
}

export function setCartCount(count) {
  const el = document.querySelector("[data-cart-count]");
  if (!el) return;
  el.textContent = String(count);
  el.setAttribute("aria-label", `عدد العناصر في السلة: ${count}`);
}

export function addToCart(id, qty = 1) {
  const items = getCartItems();
  const next = new Map(items.map((x) => [x.id, x.qty]));
  next.set(id, (next.get(id) || 0) + Number(qty || 1));
  const out = Array.from(next.entries()).map(([pid, q]) => ({ id: pid, qty: q }));
  localStorage.setItem(STORAGE_KEY, JSON.stringify(out));
  return out;
}

export function getCartCount() {
  return getCartItems().reduce((sum, x) => sum + Number(x.qty || 0), 0);
}

