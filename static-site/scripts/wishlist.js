const STORAGE_KEY = "r7_wishlist_v1";

function safeParse(value) {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

export function getWishlistIds() {
  const raw = localStorage.getItem(STORAGE_KEY);
  const parsed = safeParse(raw);
  if (!Array.isArray(parsed)) return [];
  return parsed.filter((x) => typeof x === "string");
}

export function isInWishlist(id) {
  return getWishlistIds().includes(id);
}

export function toggleWishlistId(id) {
  const ids = new Set(getWishlistIds());
  if (ids.has(id)) ids.delete(id);
  else ids.add(id);
  const next = Array.from(ids);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  return next;
}

export function setWishlistCount(count) {
  const el = document.querySelector("[data-wishlist-count]");
  if (!el) return;
  el.textContent = String(count);
  el.setAttribute("aria-label", `عدد العناصر في قائمة الرغبات: ${count}`);
}

