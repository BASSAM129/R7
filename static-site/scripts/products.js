import { getWishlistIds, toggleWishlistId, setWishlistCount } from "./wishlist.js";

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
  if (!res.ok) throw new Error("Failed to load products");
  const data = await res.json();
  if (!Array.isArray(data)) return [];
  return data.filter((p) => p && typeof p.id === "string");
}

function buildCard(product, wishlistIds) {
  const a = document.createElement("a");
  a.className = "product-card";
  a.href = `product.html?id=${encodeURIComponent(product.id)}`;
  a.setAttribute("aria-label", `فتح تفاصيل: ${product.title}`);

  const media = document.createElement("div");
  media.className = "product-media";
  media.setAttribute("aria-hidden", "true");

  const body = document.createElement("div");
  body.className = "product-body";

  const topRow = document.createElement("div");
  topRow.style.display = "flex";
  topRow.style.alignItems = "center";
  topRow.style.justifyContent = "space-between";
  topRow.style.gap = "12px";

  const title = document.createElement("h3");
  title.className = "product-title";
  title.textContent = product.title || "منتج";

  const tag = document.createElement("span");
  tag.className = "tag";
  tag.textContent = product.category || "بدون فئة";

  topRow.appendChild(title);
  topRow.appendChild(tag);

  const desc = document.createElement("p");
  desc.className = "product-desc";
  desc.textContent = product.shortDescription || "";

  const meta = document.createElement("div");
  meta.className = "product-meta";

  const price = document.createElement("span");
  price.className = "price";
  price.textContent = formatPrice(product.price, product.currency);

  const wishBtn = document.createElement("button");
  wishBtn.type = "button";
  wishBtn.className = "btn btn-secondary";
  wishBtn.style.padding = "10px 12px";
  wishBtn.style.borderRadius = "14px";
  wishBtn.textContent = wishlistIds.includes(product.id) ? "محفوظ" : "حفظ";
  wishBtn.setAttribute("aria-label", wishlistIds.includes(product.id) ? "إزالة من قائمة الرغبات" : "إضافة إلى قائمة الرغبات");

  wishBtn.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    const next = toggleWishlistId(product.id);
    setWishlistCount(next.length);
    const saved = next.includes(product.id);
    wishBtn.textContent = saved ? "محفوظ" : "حفظ";
    wishBtn.setAttribute("aria-label", saved ? "إزالة من قائمة الرغبات" : "إضافة إلى قائمة الرغبات");
    const live = document.querySelector("[data-live]");
    if (live) live.textContent = saved ? "تمت الإضافة إلى قائمة الرغبات." : "تمت الإزالة من قائمة الرغبات.";
  });

  meta.appendChild(price);
  meta.appendChild(wishBtn);

  const stock = document.createElement("div");
  stock.style.marginTop = "12px";
  stock.className = "hint";
  stock.textContent = product.inStock ? "متوفر" : "غير متوفر حالياً";

  body.appendChild(topRow);
  body.appendChild(desc);
  body.appendChild(meta);
  body.appendChild(stock);

  a.appendChild(media);
  a.appendChild(body);
  return a;
}

function render(products, state) {
  const list = document.getElementById("productsGrid");
  const empty = document.getElementById("emptyState");
  if (!list) return;

  list.innerHTML = "";

  const filtered = products
    .filter((p) => {
      const q = normalizeArabic(state.q);
      if (!q) return true;
      const hay = normalizeArabic(`${p.title} ${p.shortDescription} ${p.category}`);
      return hay.includes(q);
    })
    .filter((p) => {
      if (!state.category || state.category === "all") return true;
      return String(p.category || "") === state.category;
    })
    .slice()
    .sort((a, b) => {
      if (state.sort === "price-asc") return Number(a.price) - Number(b.price);
      if (state.sort === "price-desc") return Number(b.price) - Number(a.price);
      return String(a.title || "").localeCompare(String(b.title || ""), "ar");
    });

  const wishlistIds = getWishlistIds();
  setWishlistCount(wishlistIds.length);

  filtered.forEach((p) => list.appendChild(buildCard(p, wishlistIds)));

  if (empty) empty.style.display = filtered.length ? "none" : "block";
}

function initFilters(products) {
  const q = document.getElementById("searchInput");
  const category = document.getElementById("categorySelect");
  const sort = document.getElementById("sortSelect");

  const state = {
    q: "",
    category: "all",
    sort: "title",
  };

  const categories = Array.from(new Set(products.map((p) => p.category).filter(Boolean)));
  if (category) {
    categories.forEach((c) => {
      const opt = document.createElement("option");
      opt.value = c;
      opt.textContent = c;
      category.appendChild(opt);
    });
  }

  const sync = () => render(products, state);

  if (q) q.addEventListener("input", () => { state.q = q.value; sync(); });
  if (category) category.addEventListener("change", () => { state.category = category.value; sync(); });
  if (sort) sort.addEventListener("change", () => { state.sort = sort.value; sync(); });

  sync();
}

document.addEventListener("DOMContentLoaded", async () => {
  const status = document.getElementById("productsStatus");
  try {
    const products = await loadProducts();
    if (status) status.textContent = `تم تحميل ${products.length} منتج.`;
    initFilters(products);
  } catch {
    if (status) status.textContent = "تعذر تحميل المنتجات حالياً.";
    const empty = document.getElementById("emptyState");
    if (empty) empty.style.display = "block";
  }
});

