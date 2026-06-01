import { getWishlistIds, toggleWishlistId, setWishlistCount } from "./wishlist.js";

function formatPrice(price, currency) {
  const num = Number(price);
  if (!Number.isFinite(num)) return "";
  return `${num.toLocaleString("ar-SA")} ${currency || "SAR"}`;
}

function getIdFromQuery() {
  const params = new URLSearchParams(location.search);
  const id = params.get("id");
  return id && String(id).trim() ? String(id).trim() : null;
}

async function loadProducts() {
  const res = await fetch("./data/products.json", { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load products");
  const data = await res.json();
  if (!Array.isArray(data)) return [];
  return data;
}

function setText(id, value) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = value;
}

function renderNotFound() {
  const wrap = document.getElementById("productWrap");
  if (!wrap) return;
  wrap.innerHTML = "";

  const box = document.createElement("div");
  box.className = "card card-pad";
  box.innerHTML = `
    <h2 class="h2">المنتج غير موجود</h2>
    <p class="subhead">قد يكون الرابط غير صحيح أو تم حذف المنتج من القائمة.</p>
    <div style="margin-top: 16px; display: flex; gap: 12px; flex-wrap: wrap;">
      <a class="btn btn-primary" href="products.html">عودة إلى المنتجات</a>
      <a class="btn btn-secondary" href="index.html">الصفحة الرئيسية</a>
    </div>
  `;
  wrap.appendChild(box);
}

function renderProduct(product) {
  setText("productTitle", product.title || "منتج");
  setText("productCategory", product.category || "");
  setText("productPrice", formatPrice(product.price, product.currency));
  setText("productStock", product.inStock ? "متوفر" : "غير متوفر حالياً");
  setText("productShort", product.shortDescription || "");
  setText("productDesc", product.description || "");

  const list = document.getElementById("productFeatures");
  if (list) {
    list.innerHTML = "";
    (product.features || []).forEach((f) => {
      const li = document.createElement("li");
      li.textContent = String(f);
      list.appendChild(li);
    });
  }

  const wishBtn = document.getElementById("wishlistBtn");
  if (wishBtn) {
    const ids = getWishlistIds();
    setWishlistCount(ids.length);
    const setState = (saved) => {
      wishBtn.textContent = saved ? "محفوظ في قائمة الرغبات" : "إضافة إلى قائمة الرغبات";
      wishBtn.setAttribute("aria-pressed", saved ? "true" : "false");
    };
    setState(ids.includes(product.id));
    wishBtn.addEventListener("click", () => {
      const next = toggleWishlistId(product.id);
      setWishlistCount(next.length);
      const saved = next.includes(product.id);
      setState(saved);
      const live = document.querySelector("[data-live]");
      if (live) live.textContent = saved ? "تمت الإضافة إلى قائمة الرغبات." : "تمت الإزالة من قائمة الرغبات.";
    });
  }

  const headTitle = product.title ? `${product.title} | R7 STORE` : "R7 STORE";
  document.title = headTitle;
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) metaDesc.setAttribute("content", product.shortDescription || "تفاصيل منتج من R7 STORE");

  const ld = document.getElementById("productJsonLd");
  if (ld) {
    const json = {
      "@context": "https://schema.org",
      "@type": "Product",
      name: product.title,
      description: product.description || product.shortDescription,
      offers: {
        "@type": "Offer",
        priceCurrency: product.currency || "SAR",
        price: String(product.price ?? ""),
        availability: product.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      },
    };
    ld.textContent = JSON.stringify(json);
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  const id = getIdFromQuery();
  if (!id) {
    renderNotFound();
    return;
  }

  try {
    const products = await loadProducts();
    const product = products.find((p) => p && p.id === id);
    if (!product) {
      renderNotFound();
      return;
    }
    renderProduct(product);
  } catch {
    renderNotFound();
  }
});

