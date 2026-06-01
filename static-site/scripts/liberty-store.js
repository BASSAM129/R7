import { getWishlistIds, toggleWishlistId, setWishlistCount } from "./wishlist.js";
import { addToCart, getCartCount, setCartCount } from "./cart.js";

function normalizeArabic(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[إأآا]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[\u064B-\u065F]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function formatPrice(price, currency) {
  const num = Number(price);
  if (!Number.isFinite(num)) return "";
  return `${num.toLocaleString("ar-SA")} ${currency || "SAR"}`;
}

async function loadProducts() {
  const res = await fetch("./data/products.json", { cache: "no-store" });
  if (!res.ok) return [];
  const data = await res.json();
  if (!Array.isArray(data)) return [];
  return data.filter((p) => p && typeof p.id === "string");
}

function announce(msg) {
  const live = document.querySelector("[data-live]");
  if (live) live.textContent = String(msg || "");
}

function buildProductCard(product) {
  const el = document.createElement("article");
  el.className = "salla-product";

  const media = document.createElement("div");
  media.className = "salla-product-media";
  media.setAttribute("aria-hidden", "true");

  const body = document.createElement("div");
  body.className = "salla-product-body";

  const title = document.createElement("a");
  title.className = "salla-product-title";
  title.href = `product.html?id=${encodeURIComponent(product.id)}`;
  title.textContent = product.title || "منتج";

  const sub = document.createElement("div");
  sub.className = "salla-product-sub";
  sub.textContent = product.shortDescription || "";

  const priceRow = document.createElement("div");
  priceRow.className = "salla-product-meta";

  const price = document.createElement("div");
  price.className = "salla-product-price";
  price.textContent = formatPrice(product.price, product.currency);

  const actions = document.createElement("div");
  actions.className = "salla-product-actions";

  const wishBtn = document.createElement("button");
  wishBtn.type = "button";
  wishBtn.className = "salla-mini-btn";
  wishBtn.setAttribute("aria-label", "إضافة إلى المفضلة");
  wishBtn.innerHTML =
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 21s-7-4.5-9.5-9A5.5 5.5 0 0 1 12 5a5.5 5.5 0 0 1 9.5 7c-2.5 4.5-9.5 9-9.5 9Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  const cartBtn = document.createElement("button");
  cartBtn.type = "button";
  cartBtn.className = "salla-cart-btn";
  cartBtn.textContent = product.inStock ? "إضافة للسلة" : "نفدت الكمية";
  if (!product.inStock) cartBtn.disabled = true;

  const syncWish = () => {
    const ids = getWishlistIds();
    const saved = ids.includes(product.id);
    wishBtn.classList.toggle("is-active", saved);
    wishBtn.setAttribute("aria-label", saved ? "إزالة من المفضلة" : "إضافة إلى المفضلة");
  };

  wishBtn.addEventListener("click", () => {
    const next = toggleWishlistId(product.id);
    setWishlistCount(next.length);
    syncWish();
    announce(next.includes(product.id) ? "تمت الإضافة للمفضلة." : "تمت الإزالة من المفضلة.");
  });

  cartBtn.addEventListener("click", () => {
    const next = addToCart(product.id, 1);
    setCartCount(next.reduce((sum, x) => sum + Number(x.qty || 0), 0));
    announce("تمت الإضافة للسلة.");
  });

  actions.appendChild(wishBtn);
  actions.appendChild(cartBtn);

  priceRow.appendChild(price);
  priceRow.appendChild(actions);

  const tag = document.createElement("div");
  tag.className = "salla-product-tag";
  tag.textContent = product.category || "عام";

  body.appendChild(tag);
  body.appendChild(title);
  body.appendChild(sub);
  body.appendChild(priceRow);

  el.appendChild(media);
  el.appendChild(body);

  syncWish();
  return el;
}

function initSlider() {
  const slides = Array.from(document.querySelectorAll("[data-slide]"));
  const prev = document.querySelector("[data-slider-prev]");
  const next = document.querySelector("[data-slider-next]");
  const dots = Array.from(document.querySelectorAll("[data-slider-dot]"));

  if (!slides.length) return;

  let idx = 0;
  let timer = null;

  const setActive = (n) => {
    idx = (n + slides.length) % slides.length;
    slides.forEach((s, i) => s.classList.toggle("is-active", i === idx));
    dots.forEach((d, i) => {
      d.classList.toggle("is-active", i === idx);
      d.setAttribute("aria-selected", i === idx ? "true" : "false");
    });
  };

  const start = () => {
    stop();
    timer = window.setInterval(() => setActive(idx + 1), 6500);
  };

  const stop = () => {
    if (timer) window.clearInterval(timer);
    timer = null;
  };

  prev?.addEventListener("click", () => {
    setActive(idx - 1);
    start();
  });
  next?.addEventListener("click", () => {
    setActive(idx + 1);
    start();
  });
  dots.forEach((d) => {
    d.addEventListener("click", () => {
      const n = Number(d.getAttribute("data-slider-dot") || "0");
      setActive(n);
      start();
    });
  });

  const slider = document.querySelector(".salla-hero-slider");
  slider?.addEventListener("pointerenter", stop);
  slider?.addEventListener("pointerleave", start);

  setActive(0);
  start();
}

function initCarouselControls() {
  const track = document.querySelector("[data-products-track]");
  if (!track) return;
  const left = document.querySelector("[data-scroll-left]");
  const right = document.querySelector("[data-scroll-right]");

  const scrollBy = (dir) => {
    const amount = Math.max(280, Math.min(520, track.clientWidth * 0.75));
    track.scrollBy({ left: dir * amount, behavior: "smooth" });
  };

  left?.addEventListener("click", () => scrollBy(1));
  right?.addEventListener("click", () => scrollBy(-1));
}

function initSearch(products, render) {
  const q = document.getElementById("q");
  if (!q) return;
  q.addEventListener("input", () => {
    const query = normalizeArabic(q.value);
    render(query);
  });
}

function initCategoryChips(products, render) {
  const root = document.querySelector("[data-category-chips]");
  if (!root) return;

  const categories = Array.from(new Set(products.map((p) => p.category).filter(Boolean)));
  categories.slice(0, 8).forEach((c) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "salla-chip";
    b.textContent = c;
    b.setAttribute("data-chip", c);
    root.appendChild(b);
  });

  root.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-chip]");
    if (!btn) return;
    root.querySelectorAll("button").forEach((x) => x.classList.remove("is-active"));
    btn.classList.add("is-active");
    render(undefined, btn.getAttribute("data-chip") || "all");
  });
}

document.addEventListener("DOMContentLoaded", async () => {
  setWishlistCount(getWishlistIds().length);
  setCartCount(getCartCount());

  initSlider();
  initCarouselControls();

  const status = document.getElementById("productsStatus");
  const track = document.querySelector("[data-products-track]");

  const products = await loadProducts();
  if (!products.length) {
    if (status) status.textContent = "تعذر تحميل المنتجات حالياً.";
    if (track) track.innerHTML = "";
    return;
  }

  const base = products.slice(0, 12);
  const render = (q = "", category = "all") => {
    const query = normalizeArabic(q);
    const filtered = base.filter((p) => {
      const okCat = category === "all" ? true : String(p.category || "") === category;
      if (!okCat) return false;
      if (!query) return true;
      const hay = normalizeArabic(`${p.title} ${p.shortDescription} ${p.category}`);
      return hay.includes(query);
    });

    if (!track) return;
    track.innerHTML = "";
    filtered.forEach((p) => track.appendChild(buildProductCard(p)));
    if (status) status.textContent = `عرض ${filtered.length} منتج.`;
  };

  initSearch(base, (query) => render(query));
  initCategoryChips(base, (q, cat) => render(q, cat));
  render("", "all");
});

