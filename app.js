(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  const products = Array.isArray(window.PRODUCTS) ? window.PRODUCTS : [];

  let activeCategory = "All";
  let selectedProduct = null;
  let selectedQuantity = 1;
  let authMode = "signin";
  const quantities = new Map();

  const money = cents => {
    const amount = Number(cents || 0) / 100;
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 2
    }).format(amount);
  };

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[char]);
  }

  function cleanDescription(description) {
    if (!description) return "A premium digital product selected for your everyday needs.";
    let text = String(description);
    text = text.replace(/<[^>]*>/g, " ");
    text = text.replace(/\b(description|details|features|product description|about|overview)\s*[:：-]\s*/gi, "");
    text = text.replace(/\b(instant delivery|delivery type|account type|product type)\s*[:：-]\s*/gi, "");
    try {
      text = text.replace(/[\p{Extended_Pictographic}\p{Emoji_Presentation}\uFE0F\u200D]/gu, "");
    } catch (_) {
      text = text.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "");
    }
    text = text.replace(/[*_`~#]/g, "");
    text = text.replace(/\s+/g, " ").trim();
    if (!text) return "A premium digital product selected for your everyday needs.";
    if (text.length > 90) text = text.slice(0, 87).trimEnd() + "...";
    return text;
  }

  // Some catalogue names use fancy Unicode small-caps letters (e.g. ᴄʀᴜɴᴄʜʏʀᴏʟʟ) — normalize to plain ASCII for matching.
  const SMALLCAPS = { "ᴀ": "a", "ʙ": "b", "ᴄ": "c", "ᴅ": "d", "ᴇ": "e", "ꜰ": "f", "ɢ": "g", "ʜ": "h", "ɪ": "i", "ᴊ": "j", "ᴋ": "k", "ʟ": "l", "ᴍ": "m", "ɴ": "n", "ᴏ": "o", "ᴘ": "p", "ǫ": "q", "ʀ": "r", "ꜱ": "s", "ᴛ": "t", "ᴜ": "u", "ᴠ": "v", "ᴡ": "w", "x": "x", "ʏ": "y", "ᴢ": "z" };
  function normName(name) {
    return String(name || "").toLowerCase().split("").map(c => SMALLCAPS[c] || c).join("");
  }

  function getCategory(name) {
    const value = normName(name);
    if (/vpn|nordvpn|expressvpn|surfshark|proton/.test(value)) return "VPN";
    if (/spotify|prime video|crunchyroll|apple music|pocketfm/.test(value)) return "Streaming";
    if (/canva|capcut|adobe|figma/.test(value)) return "Design & Video";
    if (/claude|muse|chatgpt|gemini|grok|lovable|replit|kling|codex|cursor|api/.test(value)) return "AI Tools";
    return "Productivity";
  }

  function brandSVG(name) {
    const n = normName(name);
    const icon = (content, color = "currentColor", viewBox = "0 0 48 48") => `
      <svg viewBox="${viewBox}" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true">
        <g fill="${color}">${content}</g>
      </svg>`;

    const paths = [
      { match: /claude|muse/, color: "#D97757", svg: icon(`
        <path d="M24 4 28.5 17.5 42 22l-13.5 4.5L24 40l-4.5-13.5L6 22l13.5-4.5L24 4Z"/>
        <path d="m39 31 2.2 6.8L48 40l-6.8 2.2L39 49l-2.2-6.8L30 40l6.8-2.2L39 31Z"/>`) },
      { match: /chatgpt|openai/, color: "#10A37F", svg: icon(`
        <path d="M24 5.5a9 9 0 0 1 8.6 6.3 8.9 8.9 0 0 1 7.1 12.6 9 9 0 0 1-5.3 13.1 9 9 0 0 1-15.8 1.4 9 9 0 0 1-7.1-12.6 9 9 0 0 1 5.3-13.1A9 9 0 0 1 24 5.5Zm0 4a5 5 0 0 0-4.6 3l8.1 4.7a2 2 0 0 1 1 1.7v9.4l4.1-2.4V16a5 5 0 0 0-8.6-3.5V9.5Zm-8 7a5 5 0 0 0-4.2 7.7l8.1 4.7a2 2 0 0 1 1 1.7v4.7a5 5 0 0 0 4.1 0v-9.4l-8.1-4.7a2 2 0 0 1-1-1.7v-3Zm16 1.2v9.4a2 2 0 0 1-1 1.7l-8.1 4.7a5 5 0 0 0 8.1-5.3l4.1-2.4a5 5 0 0 0-3.1-8.1Z"/>`) },
      { match: /gemini/, color: "#4285F4", svg: icon(`
        <path d="M24 3c2.8 10.2 10.8 18.2 21 21-10.2 2.8-18.2 10.8-21 21C21.2 34.8 13.2 26.8 3 24 13.2 21.2 21.2 13.2 24 3Z"/>`) },
      { match: /grok/, color: "#111827", svg: icon(`
        <path d="M10 8h7l21 25-5 7L10 15v-7Z"/>
        <path d="M38 8h-7L10 33l5 7L38 15V8Z"/>`) },
      { match: /canva/, color: "#00C4CC", svg: icon(`
        <path d="M24 5C12 5 4 13 4 24s8 19 20 19c7 0 13-3 17-8l-5-4c-3 4-7 6-12 6-8 0-13-5-13-13S16 11 24 11c5 0 9 2 12 6l5-4C37 8 31 5 24 5Z"/>
        <path d="M18 23c2-5 8-8 13-6 3 1 4 4 2 6-1 1-3 1-4 0-1-1 0-3 1-3-3-2-7 0-8 4-1 3 1 6 4 6 2 0 4-1 6-3l3 3c-3 4-7 6-11 5-7-1-9-7-6-12Z"/>`) },
      { match: /capcut/, color: "#111827", svg: icon(`
        <path d="M8 10h32L8 38h32" fill="none" stroke="#111827" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M8 10 40 38" fill="none" stroke="#111827" stroke-width="5" stroke-linecap="round"/>`) },
      { match: /adobe/, color: "#EB1000", svg: icon(`
        <path d="M3 39 18 8h8L11 39H3Z"/>
        <path d="M45 39 30 8h-8l15 31h8Z"/>
        <path d="M18 31h13l4 8H14l4-8Z"/>`) },
      { match: /figma/, color: "#F24E1E", svg: icon(`
        <path fill="#F24E1E" d="M16 4h8v13h-8a6.5 6.5 0 1 1 0-13Z"/>
        <path fill="#FF7262" d="M24 4h8a6.5 6.5 0 1 1 0 13h-8V4Z"/>
        <path fill="#A259FF" d="M16 17h8v13h-8a6.5 6.5 0 1 1 0-13Z"/>
        <path fill="#1ABCFE" d="M24 17h8a6.5 6.5 0 1 1-8 6.5V17Z"/>
        <path fill="#0ACF83" d="M16 30h8v6.5a6.5 6.5 0 1 1-8-6.5Z"/>`) },
      { match: /spotify/, color: "#1DB954", svg: icon(`
        <circle cx="24" cy="24" r="21"/>
        <path d="M12 18c8-2.5 18-1.5 25 2" fill="none" stroke="#111827" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M14 24c7-2 15-1 21 2" fill="none" stroke="#111827" stroke-width="3" stroke-linecap="round"/>
        <path d="M16 30c6-1.5 11-.8 16 1.5" fill="none" stroke="#111827" stroke-width="2.8" stroke-linecap="round"/>`) },
      { match: /prime video/, color: "#00A8E1", svg: icon(`
        <path d="M8 10h8l8 14 8-14h8L24 39 8 10Z"/>
        <path d="M11 38c8 5 20 5 28-1" fill="none" stroke="#00A8E1" stroke-width="3" stroke-linecap="round"/>`) },
      { match: /crunchyroll/, color: "#F47521", svg: icon(`
        <circle cx="24" cy="24" r="20"/>
        <circle cx="26" cy="22" r="11" fill="none" stroke="#FFF" stroke-width="4"/>
        <path d="M29 10a13 13 0 1 0 9 22 15 15 0 0 1-9-22Z" fill="#FFF"/>`) },
      { match: /apple music/, color: "#FA243C", svg: icon(`
        <path d="M30 7v24.5a6 6 0 1 1-4-5.7V13l-12 3v18a6 6 0 1 1-4-5.7V13l20-6Z"/>`) },
      { match: /pocketfm/, color: "#6C4CE4", svg: icon(`
        <path d="M8 6h32v7H15v7h18a11 11 0 1 1 0 22H8v-7h25a4 4 0 1 0 0-8H8V6Z"/>`) },
      { match: /duolingo/, color: "#58CC02", svg: icon(`
        <path d="M24 4c-9 0-16 7-16 16v8c0 9 7 16 16 16s16-7 16-16v-8C40 11 33 4 24 4Z"/>
        <circle cx="18" cy="22" r="2.5" fill="#FFF"/>
        <circle cx="30" cy="22" r="2.5" fill="#FFF"/>
        <path d="M18 31c4 4 8 4 12 0" fill="none" stroke="#FFF" stroke-width="3" stroke-linecap="round"/>`) },
      { match: /linkedin/, color: "#0A66C2", svg: icon(`
        <rect x="5" y="5" width="38" height="38" rx="7"/>
        <circle cx="14" cy="16" r="3" fill="#FFF"/>
        <path d="M11 22h6v16h-6zM21 22h6v2.5c2-3 10-4 10 5V38h-6v-8c0-4-4-4-4 0v8h-6V22Z" fill="#FFF"/>`) },
      { match: /microsoft/, color: "#D83B01", svg: icon(`
        <path fill="#F35325" d="M5 5h17v17H5z"/>
        <path fill="#81BC06" d="M25 5h18v17H25z"/>
        <path fill="#05A6F0" d="M5 25h17v18H5z"/>
        <path fill="#FFBA08" d="M25 25h18v18H25z"/>`) },
      { match: /notion/, color: "#111827", svg: icon(`
        <path d="M10 8 34 6l5 4v30l-25 2-4-4V8Z" fill="none" stroke="#111827" stroke-width="3" stroke-linejoin="round"/>
        <path d="M18 15h4l9 13V15h4v19h-4l-9-13v13h-4V15Z"/>`) },
      { match: /ilovepdf/, color: "#E5322D", svg: icon(`
        <path d="M11 4h17l10 10v29H11a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4Z"/>
        <path d="M28 4v11h10" fill="none" stroke="#FFF" stroke-width="3"/>
        <path d="M13 27h22M13 33h22" stroke="#FFF" stroke-width="3" stroke-linecap="round"/>
        <path d="M16 19h16" stroke="#FFF" stroke-width="3" stroke-linecap="round"/>`) },
      { match: /udemy/, color: "#A435F0", svg: icon(`
        <path d="m7 15 17-10 17 10-17 10L7 15Z"/>
        <path d="M12 22v12c7 7 17 7 24 0V22l-12 7-12-7Z"/>`) },
      { match: /coursera/, color: "#0056D2", svg: icon(`
        <circle cx="24" cy="24" r="19" fill="none" stroke="#0056D2" stroke-width="5"/>
        <path d="M35 18a12 12 0 1 0 0 12l-5-3a6 6 0 1 1 0-6l5-3Z"/>`) },
      { match: /airtable/, color: "#18BFFF", svg: icon(`
        <path fill="#FCB400" d="m24 4 19 9-19 9-19-9 19-9Z"/>
        <path fill="#18BFFF" d="M4 17 22 26v18L4 35V17Z"/>
        <path fill="#F82B60" d="m26 26 18-9v18l-18 9V26Z"/>`) },
      { match: /jetbrains/, color: "#FE315D", svg: icon(`
        <path d="M7 7h34v34H7z"/>
        <path d="m12 13 8 8m0-8-8 8M25 13h10M25 19h8M12 29h24v6H12z" stroke="#FFF" stroke-width="3" fill="none" stroke-linecap="round"/>`) },
      { match: /github/, color: "#181717", svg: icon(`
        <path d="M24 4a20 20 0 0 0-6.3 39c1 .2 1.3-.4 1.3-.9v-3.4c-5.6 1.2-6.8-2.4-6.8-2.4-.9-2.3-2.2-2.9-2.2-2.9-1.8-1.2.1-1.2.1-1.2 2 .1 3.1 2.1 3.1 2.1 1.8 3.1 4.7 2.2 5.9 1.7.2-1.3.7-2.2 1.3-2.7-4.5-.5-9.2-2.2-9.2-10a7.8 7.8 0 0 1 2.1-5.4 7.2 7.2 0 0 1 .2-5.3s1.7-.5 5.5 2.1a19 19 0 0 1 10 0c3.8-2.6 5.5-2.1 5.5-2.1a7.2 7.2 0 0 1 .2 5.3 7.8 7.8 0 0 1 2.1 5.4c0 7.8-4.7 9.5-9.2 10 .7.6 1.3 1.7 1.3 3.5v5.2c0 .5.4 1.1 1.4.9A20 20 0 0 0 24 4Z"/>`) },
      { match: /replit/, color: "#F26207", svg: icon(`
        <path d="M10 5h13v13H10zM23 18h15v13H23zM10 31h13v12H10z"/>
        <path d="M10 18h13v13H10z" opacity=".55"/>`) },
      { match: /kling/, color: "#111827", svg: icon(`
        <path d="M9 6h7v14l13-14h10L23 24l16 18H29L16 28v14H9V6Z"/>`) },
      { match: /lovable/, color: "#F43F5E", svg: icon(`
        <path d="M24 40S5 29 5 17a10 10 0 0 1 19-4 10 10 0 0 1 19 4c0 12-19 23-19 23Z"/>`) },
      { match: /nordvpn/, color: "#4687FF", svg: icon(`
        <path d="M24 4 5 12v11c0 11 8 18 19 21 11-3 19-10 19-21V12L24 4Z"/>
        <path d="M12 28c5-11 12-15 24-14-6 5-9 10-11 18-4-3-8-4-13-4Z" fill="#FFF"/>`) },
      { match: /expressvpn/, color: "#DA3940", svg: icon(`
        <path d="M6 10h36L25 39H13l13-19H6V10Z"/>`) },
      { match: /surfshark/, color: "#178BFF", svg: icon(`
        <path d="M24 5a19 19 0 1 0 0 38 19 19 0 0 0 0-38Zm0 7a12 12 0 1 1 0 24 12 12 0 0 1 0-24Z"/>
        <path d="M24 12v24M12 24h24" stroke="#178BFF" stroke-width="3" fill="none"/>`) },
      { match: /proton/, color: "#6D4AFF", svg: icon(`
        <path d="M8 20a16 16 0 0 1 32 0v4h-7v-4a9 9 0 0 0-18 0v4H8v-4Z"/>
        <path d="M8 26h9v15H8zM31 26h9v15h-9z"/>`) },
      { match: /outlook/, color: "#0078D4", svg: icon(`
        <path d="M22 10h20v28H22z"/>
        <path d="M4 14h22v24H4z" fill="#0078D4"/>
        <path d="m4 17 11 8 11-8" fill="none" stroke="#FFF" stroke-width="2"/>
        <path d="M15 20a6 7 0 1 0 0 14 6 7 0 0 0 0-14Zm0 4a3 4 0 1 1 0 6 3 4 0 0 1 0-6Z" fill="#FFF"/>`) }
    ];

    const found = paths.find(item => item.match.test(n));
    if (found) return found.svg;

    const initial = escapeHTML(String(name || "P").trim().charAt(0).toUpperCase() || "P");
    return `
      <svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <rect x="3" y="3" width="42" height="42" rx="13" fill="#D1FAE5"/>
        <text x="24" y="32" text-anchor="middle" font-size="25" font-weight="800" fill="#047857" font-family="Inter,Arial,sans-serif">${initial}</text>
      </svg>`;
  }

  function getStockInfo(product) {
    if (product.stock_unlimited) return { available: true, label: "Available" };
    if (product.stock_known === false || product.stock == null) return { available: true, label: "Available" };
    const stock = Number(product.stock);
    return { available: stock > 0, label: stock > 0 ? `${stock} in stock` : "Out of stock" };
  }

  function getQuantity(product) {
    if (!quantities.has(product.id)) {
      quantities.set(product.id, Math.max(1, Number(product.min_qty || 1)));
    }
    return quantities.get(product.id);
  }

  function renderProducts() {
    const search = $("#productSearch").value.trim().toLowerCase();
    const sort = $("#sortProducts").value;

    let filtered = products.map((product, index) => ({
      ...product,
      _index: index,
      _category: getCategory(product.name)
    }));

    if (activeCategory !== "All") {
      filtered = filtered.filter(product => product._category === activeCategory);
    }
    if (search) {
      filtered = filtered.filter(product =>
        `${normName(product.name)} ${product.description || ""} ${product._category}`.toLowerCase().includes(search)
      );
    }
    if (sort === "low") filtered.sort((a, b) => Number(a.unit_price_cents || 0) - Number(b.unit_price_cents || 0));
    else if (sort === "high") filtered.sort((a, b) => Number(b.unit_price_cents || 0) - Number(a.unit_price_cents || 0));
    else if (sort === "name") filtered.sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")));
    else if (sort === "stock") filtered.sort((a, b) => Number(getStockInfo(b).available) - Number(getStockInfo(a).available));
    else filtered.sort((a, b) => a._index - b._index);

    const sp = $("#statProducts"), si = $("#statInStock");
    if (sp) sp.textContent = products.length;
    if (si) si.textContent = products.filter(pr => getStockInfo(pr).available).length;

    const grid = $("#productGrid");
    grid.innerHTML = filtered.map(product => {
      const stock = getStockInfo(product);
      const quantity = getQuantity(product);
      const max = Number(product.max_qty || 99);
      const category = product._category;
      const instant = product.delivery_type === "auto";
      const description = cleanDescription(product.description);
      const price = money(product.unit_price_cents);

      return `
        <article class="product-card" data-product-id="${escapeHTML(product.id)}">
          <div class="brand-icon">${brandSVG(product.name)}</div>
          <h3 class="product-title">${escapeHTML(product.name || "Digital product")}</h3>
          <p class="product-description">${escapeHTML(description)}</p>
          <div class="product-tags">
            <span class="product-tag">${escapeHTML(category)}</span>
            <span class="product-tag">${escapeHTML(product.product_type === "coupon" ? "Coupon" : "Account")}</span>
            ${instant ? '<span class="product-tag instant">Instant</span>' : ""}
          </div>
          <div class="product-price">${price} <small>USD</small></div>
          <div class="stock-line">
            <span class="stock-dot ${stock.available ? "" : "out"}"></span>
            <span>${escapeHTML(stock.label)}</span>
          </div>
          <div class="buy-row">
            <div class="quantity-control" aria-label="Select quantity">
              <button type="button" data-qty-action="minus" data-id="${escapeHTML(product.id)}" aria-label="Decrease quantity">−</button>
              <span id="qty-${escapeHTML(product.id)}">${quantity}</span>
              <button type="button" data-qty-action="plus" data-id="${escapeHTML(product.id)}" data-max="${max}" aria-label="Increase quantity">+</button>
            </div>
            <button type="button" class="btn btn-primary buy-button" data-buy-id="${escapeHTML(product.id)}" ${stock.available ? "" : "disabled"}>Buy now →</button>
          </div>
        </article>`;
    }).join("");

    $("#emptyState").style.display = filtered.length ? "none" : "block";

    setupCardReveal();
  }

  // Scroll-triggered card reveal: cards stay hidden until they scroll into view,
  // then animate in. Initial hidden state is set by GSAP itself, so if GSAP
  // fails to load the cards simply stay visible.
  let cardTriggers = [];
  function setupCardReveal() {
    if (!(window.gsap && window.ScrollTrigger)) return;
    cardTriggers.forEach(t => t.kill());
    cardTriggers = [];
    const cards = gsap.utils.toArray(".product-card");
    if (!cards.length) return;
    gsap.set(cards, { opacity: 0, y: 26 });
    ScrollTrigger.batch(cards, {
      start: "top 94%",
      once: true,
      onEnter: batch => gsap.to(batch, { opacity: 1, y: 0, duration: .55, stagger: .07, ease: "power2.out", overwrite: true })
    });
    cardTriggers = ScrollTrigger.getAll().filter(t => t.trigger && t.trigger.classList && t.trigger.classList.contains("product-card"));
    ScrollTrigger.refresh();
  }

  function changeQuantity(id, delta, maxValue) {
    const product = products.find(item => String(item.id) === String(id));
    if (!product) return;
    const min = Math.max(1, Number(product.min_qty || 1));
    const max = Number(product.max_qty || maxValue || 99);
    const current = getQuantity(product);
    const next = Math.min(max, Math.max(min, current + delta));
    quantities.set(product.id, next);
    const label = document.getElementById(`qty-${product.id}`);
    if (label) label.textContent = next;
  }

  function openCheckout(product) {
    if (!product) return;
    const stock = getStockInfo(product);
    if (!stock.available) { showToast("This product is currently out of stock."); return; }
    selectedProduct = product;
    selectedQuantity = getQuantity(product);
    $("#summaryProduct").textContent = product.name || "Digital product";
    $("#summaryQuantity").textContent = selectedQuantity;
    $("#summaryUnitPrice").textContent = money(product.unit_price_cents);
    $("#summaryTotal").textContent = money(Number(product.unit_price_cents || 0) * selectedQuantity);
    $("#checkoutFormView").style.display = "block";
    $("#checkoutSuccess").style.display = "none";
    $("#checkoutEmail").value = localStorage.getItem("mcs_email") || "";
    openModal("checkoutModal");
  }

  function openModal(id) {
    const modal = document.getElementById(id);
    if (modal) modal.classList.add("show");
    document.body.style.overflow = "hidden";
  }

  function closeModal(id) {
    const modal = document.getElementById(id);
    if (modal) modal.classList.remove("show");
    if (!$(".modal-backdrop.show")) document.body.style.overflow = "";
  }

  function showToast(message) {
    const toast = $("#toast");
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => toast.classList.remove("show"), 2600);
  }

  function openAuthModal() {
    const saved = localStorage.getItem("mcs_user");
    if (saved) {
      const user = JSON.parse(saved);
      const confirmed = confirm(`Signed in as ${user.name || user.email}.\n\nSign out?`);
      if (confirmed) {
        localStorage.removeItem("mcs_user");
        updateAuthButton();
        showToast("You have signed out.");
      }
      return;
    }
    authMode = "signin";
    updateAuthMode();
    openModal("authModal");
  }

  function updateAuthMode() {
    const signup = authMode === "signup";
    $("#authTitle").textContent = signup ? "Create your account" : "Welcome back";
    $("#authSubmit").textContent = signup ? "Create account" : "Sign in";
    $("#nameGroup").hidden = !signup;
    $("#authName").required = signup;
    $("#authToggle").textContent = signup ? "Already have an account? Sign in" : "Don't have an account? Create one";
  }

  function toggleAuthMode() {
    authMode = authMode === "signin" ? "signup" : "signin";
    updateAuthMode();
  }

  function updateAuthButton() {
    const button = $("#signInButton");
    const bar = $("#accountBar");
    const saved = localStorage.getItem("mcs_user");
    if (!saved) {
      button.textContent = "Sign in";
      if (bar) bar.textContent = "Sign in / Create your account →";
      return;
    }
    try {
      const user = JSON.parse(saved);
      const label = user.name || user.email || "Account";
      button.textContent = label.split(" ")[0];
      if (bar) bar.textContent = `✓ Signed in as ${label}`;
    } catch (_) {
      localStorage.removeItem("mcs_user");
      button.textContent = "Sign in";
      if (bar) bar.textContent = "Sign in / Create your account →";
    }
  }

  function createOrderCode() {
    const suffix = Math.floor(100000 + Math.random() * 900000);
    return `MCS-${suffix}`;
  }

  function initMarquee() {
    const names = [
      "Gemini Plus", "ChatGPT Plus", "Canva", "Claude AI",
      "CapCut Ultra", "Spotify Premium", "Prime Video",
      "LinkedIn Business", "Microsoft 365", "Grok Plus",
      "ElevenLabs", "Outlook Mail"
    ];
    const track = $("#marqueeTrack");
    if (!track) return;
    const repeated = [...names, ...names, ...names, ...names];
    track.innerHTML = repeated.map(name => `<div class="mq-tile" title="${escapeHTML(name)}">${brandSVG(name)}</div>`).join("");
  }

  $("#productGrid").addEventListener("click", event => {
    const quantityButton = event.target.closest("[data-qty-action]");
    if (quantityButton) {
      const id = quantityButton.dataset.id;
      const delta = quantityButton.dataset.qtyAction === "plus" ? 1 : -1;
      changeQuantity(id, delta, Number(quantityButton.dataset.max || 99));
      return;
    }
    const buyButton = event.target.closest("[data-buy-id]");
    if (buyButton) {
      const product = products.find(item => String(item.id) === String(buyButton.dataset.buyId));
      openCheckout(product);
    }
  });

  $("#productSearch").addEventListener("input", renderProducts);
  $("#sortProducts").addEventListener("change", renderProducts);

  $("#categoryFilters").addEventListener("click", event => {
    const button = event.target.closest("[data-category]");
    if (!button) return;
    activeCategory = button.dataset.category;
    $$(".filter-chip").forEach(chip => chip.classList.toggle("active", chip === button));
    renderProducts();
  });

  $("#authForm").addEventListener("submit", event => {
    event.preventDefault();
    const email = $("#authEmail").value.trim();
    const password = $("#authPassword").value;
    if (!email || password.length < 6) { showToast("Please enter a valid email and password."); return; }
    let user;
    if (authMode === "signup") {
      const name = $("#authName").value.trim();
      if (!name) { showToast("Please enter your name."); return; }
      user = { name, email };
    } else {
      user = { name: email.split("@")[0], email };
    }
    localStorage.setItem("mcs_user", JSON.stringify(user));
    localStorage.setItem("mcs_email", email);
    updateAuthButton();
    closeModal("authModal");
    $("#authForm").reset();
    showToast(authMode === "signup" ? "Account created." : "Signed in successfully.");
  });

  $("#checkoutForm").addEventListener("submit", event => {
    event.preventDefault();
    if (!selectedProduct) return;
    const email = $("#checkoutEmail").value.trim();
    if (!email) { showToast("Please enter your email address."); return; }
    localStorage.setItem("mcs_email", email);
    const order = {
      code: createOrderCode(),
      product_id: selectedProduct.id,
      product_name: selectedProduct.name,
      quantity: selectedQuantity,
      total_cents: Number(selectedProduct.unit_price_cents || 0) * selectedQuantity,
      email,
      created_at: new Date().toISOString()
    };
    const existing = JSON.parse(localStorage.getItem("mcs_orders") || "[]");
    existing.push(order);
    localStorage.setItem("mcs_orders", JSON.stringify(existing));
    $("#checkoutFormView").style.display = "none";
    $("#checkoutSuccess").style.display = "block";
    $("#orderCode").textContent = order.code;
  });

  $$(".modal-backdrop").forEach(backdrop => {
    backdrop.addEventListener("click", event => {
      if (event.target === backdrop) closeModal(backdrop.id);
    });
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      $$(".modal-backdrop.show").forEach(modal => closeModal(modal.id));
    }
  });

  window.openAuthModal = openAuthModal;
  window.toggleAuthMode = toggleAuthMode;
  window.closeModal = closeModal;

  // Live purchases ticker (rotates catalogue products as platform activity).
  function initTicker() {
    const el = $("#tickerItem");
    if (!el || !products.length) return;
    const picks = products.filter((_, i) => i % 6 === 0).slice(0, 9);
    const times = ["1 min ago", "2 min ago", "4 min ago", "7 min ago", "11 min ago", "16 min ago", "23 min ago", "31 min ago", "44 min ago"];
    let idx = 0;
    const show = () => {
      const prod = picks[idx % picks.length];
      el.style.opacity = 0;
      setTimeout(() => {
        el.innerHTML = `<span style="color:#94A3B8">Bought</span><span class="t-ico">${brandSVG(prod.name)}</span><b>${escapeHTML(prod.name)}</b><span class="t-time">· ${times[idx % times.length]}</span>`;
        el.style.opacity = 1;
      }, 350);
      idx++;
    };
    show();
    setInterval(show, 4200);
  }

  const searchBtn = $("#searchBtn");
  if (searchBtn) searchBtn.addEventListener("click", () => {
    document.getElementById("products").scrollIntoView({ behavior: "smooth" });
    setTimeout(() => $("#productSearch").focus(), 450);
  });
  const menuBtn = $("#menuBtn");
  if (menuBtn) menuBtn.addEventListener("click", () => $("#mobileMenu").classList.toggle("open"));
  const mobileSignIn = $("#mobileSignIn");
  if (mobileSignIn) mobileSignIn.addEventListener("click", e => { e.preventDefault(); $("#mobileMenu").classList.remove("open"); openAuthModal(); });
  const accountBar = $("#accountBar");
  if (accountBar) accountBar.addEventListener("click", openAuthModal);

  $("#currentYear").textContent = new Date().getFullYear();
  try { initMarquee(); } catch (e) { /* marquee must never block products */ }
  try { initTicker(); } catch (e) { /* ticker must never block products */ }
  renderProducts();
  updateAuthButton();

  if (window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    gsap.from(".hero-logo", { opacity: 0, scale: .75, y: 20, duration: .9, ease: "back.out(1.6)" });
    gsap.from(".hero h1, .hero-tagline, .hero-description, .hero-pills, .hero-button", {
      opacity: 0, y: 20, duration: .7, stagger: .12, delay: .15, ease: "power2.out"
    });
    gsap.to(".hero-logo", { y: -7, duration: 2.5, repeat: -1, yoyo: true, ease: "sine.inOut" });
    gsap.utils.toArray(".stat-card, .step-card").forEach(element => {
      gsap.from(element, {
        opacity: 0, y: 25, duration: .65, ease: "power2.out",
        scrollTrigger: { trigger: element, start: "top 88%", once: true }
      });
    });
    gsap.from(".section-heading", {
      opacity: 0, y: 22, duration: .7,
      scrollTrigger: { trigger: ".products-section", start: "top 80%", once: true }
    });
    window.addEventListener("load", () => ScrollTrigger.refresh());
  }
})();
