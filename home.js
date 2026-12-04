(() => {
  const origin = "https://octopusx.ai";
  const modelDirectory = `${origin}/external/modelPlaza/modelList/modelListIndex`;
  const marquee = document.querySelector(".provider-marquee");
  const track = marquee.querySelector(".provider-track");
  const providerList = track.querySelector(".provider-list");
  const providers = [...providerList.children];
  let repeatCount = 0;
  let duplicateList;

  function sizeMarquee() {
    const gap = parseFloat(getComputedStyle(providerList).columnGap) || 0;
    const groupWidth = providers.reduce((width, item) => width + item.getBoundingClientRect().width, 0) + gap * providers.length;
    if (!groupWidth) return;
    const nextCount = Math.max(1, Math.ceil(marquee.clientWidth / groupWidth));
    if (nextCount !== repeatCount) {
      providerList.querySelectorAll('[data-marquee-repeat]').forEach(item => item.remove());
      for (let i = 1; i < nextCount; i++) {
        providers.forEach(item => {
          const clone = item.cloneNode(true);
          clone.dataset.marqueeRepeat = '';
          clone.setAttribute('aria-hidden', 'true');
          clone.querySelectorAll('a').forEach(link => link.tabIndex = -1);
          providerList.append(clone);
        });
      }
      duplicateList?.remove();
      duplicateList = providerList.cloneNode(true);
      duplicateList.setAttribute('aria-hidden', 'true');
      duplicateList.querySelectorAll('a').forEach(link => link.tabIndex = -1);
      track.append(duplicateList);
      repeatCount = nextCount;
    }
    track.style.setProperty('--marquee-duration', `${groupWidth * nextCount / 28}s`);
  }
  new ResizeObserver(sizeMarquee).observe(marquee);
  sizeMarquee();
  marquee.classList.add("is-animated");

  const spotlightCards = ".category-grid > a, .model-card, .article-card, .start-card, .why-card";
  const spotlightMotion = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
  const particleField = document.createElement("span");
  particleField.className = "card-particle-field";
  particleField.setAttribute("aria-hidden", "true");
  for (let i = 0; i < 20; i++) {
    const particle = document.createElement("span");
    particle.className = "card-particle";
    particle.style.setProperty("--particle-x", `${6 + (i * 37 % 88)}%`);
    particle.style.setProperty("--particle-y", `${12 + (i * 53 % 76)}%`);
    particle.style.setProperty("--particle-drift", `${(i % 5 - 2) * 5}px`);
    particle.style.setProperty("--particle-rise", `-${16 + (i % 5) * 6}px`);
    particle.style.setProperty("--particle-size", `${i % 5 === 0 ? 3 : 2}px`);
    particle.style.setProperty("--particle-duration", `${2.7 + (i % 6) * .4}s`);
    particle.style.setProperty("--particle-delay", `-${i * .21}s`);
    particleField.append(particle);
  }
  let activeCard;
  let particleRemoval;
  document.addEventListener("pointerover", event => {
    if (!spotlightMotion.matches || event.pointerType === "touch" || !(event.target instanceof Element)) return;
    const card = event.target.closest(spotlightCards);
    if (!card || card === activeCard) return;
    clearTimeout(particleRemoval);
    activeCard = card;
    particleField.classList.remove("is-active");
    card.append(particleField);
    requestAnimationFrame(() => {
      if (activeCard === card) particleField.classList.add("is-active");
    });
  }, { passive: true });
  document.addEventListener("pointermove", event => {
    if (!spotlightMotion.matches || !(event.target instanceof Element)) return;
    const card = event.target.closest(spotlightCards);
    if (!card) return;
    const bounds = card.getBoundingClientRect();
    card.style.setProperty("--spotlight-x", `${event.clientX - bounds.left}px`);
    card.style.setProperty("--spotlight-y", `${event.clientY - bounds.top}px`);
  }, { passive: true });
  document.addEventListener("pointerout", event => {
    if (!(event.target instanceof Element)) return;
    const card = event.target.closest(spotlightCards);
    if (!card || (event.relatedTarget instanceof Node && card.contains(event.relatedTarget))) return;
    card.style.removeProperty("--spotlight-x");
    card.style.removeProperty("--spotlight-y");
    if (card === activeCard) {
      activeCard = null;
      particleField.classList.remove("is-active");
      particleRemoval = setTimeout(() => {
        if (!activeCard) particleField.remove();
      }, 500);
    }
  }, { passive: true });
  spotlightMotion.addEventListener("change", () => {
    if (spotlightMotion.matches) return;
    clearTimeout(particleRemoval);
    activeCard = null;
    particleField.classList.remove("is-active");
    particleField.remove();
  });

  const toggle = document.querySelector(".menu-toggle");
  const nav = document.querySelector("#primary-nav");
  const mobileMenu = window.matchMedia("(max-width: 740px)");
  const resources = document.querySelector(".nav-resources");
  const themeMenu = document.querySelector(".theme-menu");
  const systemTheme = window.matchMedia("(prefers-color-scheme: light)");

  function setMenu(open) {
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    if (!open) {
      resources.open = false;
      themeMenu.open = false;
    }
  }

  function updateMenu() {
    toggle.hidden = !mobileMenu.matches;
    setMenu(false);
  }

  nav.dataset.enhanced = "";
  updateMenu();
  mobileMenu.addEventListener("change", updateMenu);
  toggle.addEventListener("click", () => setMenu(!nav.classList.contains("is-open")));
  nav.addEventListener("click", event => {
    if (event.target.closest("a")) setMenu(false);
  });
  document.addEventListener("click", event => {
    if (!resources.contains(event.target)) resources.open = false;
    if (!themeMenu.contains(event.target)) themeMenu.open = false;
  });
  document.addEventListener("keydown", event => {
    if (event.key !== "Escape") return;
    if (resources.open) {
      resources.open = false;
      resources.querySelector("summary").focus();
    } else if (themeMenu.open) {
      themeMenu.open = false;
      themeMenu.querySelector("summary").focus();
    } else if (nav.classList.contains("is-open")) {
      setMenu(false);
      toggle.focus();
    }
  });

  const themeStorageKey = "app_theme_mode";
  let themeChoice;
  try { themeChoice = localStorage.getItem(themeStorageKey) || "dark"; }
  catch { themeChoice = "dark"; }

  function applyTheme() {
    const light = themeChoice === "light" || (themeChoice === "auto" && systemTheme.matches);
    document.documentElement.dataset.theme = light ? "light" : "dark";
    themeMenu.querySelectorAll("[data-theme-choice]").forEach(button => {
      const selected = button.dataset.themeChoice === "system" ? "auto" : button.dataset.themeChoice;
      button.setAttribute("aria-pressed", String(selected === themeChoice));
    });
  }
  themeMenu.addEventListener("click", event => {
    const button = event.target.closest("[data-theme-choice]");
    if (!button) return;
    themeChoice = button.dataset.themeChoice === "system" ? "auto" : button.dataset.themeChoice;
    try { localStorage.setItem(themeStorageKey, themeChoice); } catch {}
    applyTheme();
    themeMenu.open = false;
  });
  systemTheme.addEventListener("change", applyTheme);
  applyTheme();

  const announcement = document.querySelector(".announcement");
  try { announcement.hidden = sessionStorage.getItem("octopusx-home-banner-dismissed") === "1"; } catch {}
  announcement.querySelector("button").addEventListener("click", () => {
    announcement.hidden = true;
    try { sessionStorage.setItem("octopusx-home-banner-dismissed", "1"); } catch {}
  });

  const cookieBanner = document.querySelector(".cookie-banner");
  const cookieStorageKey = "octopusx_cookie_preferences_v1";
  const cookieDismissalKey = "octopusx_cookie_preferences_dismissed";
  function readCookiePreferences() {
    try {
      const prefs = JSON.parse(localStorage.getItem(cookieStorageKey));
      if (typeof prefs?.statistics === "boolean" && typeof prefs?.advertising === "boolean") return prefs;
    } catch {}
    return null;
  }
  function expiredCookieChoices(prefs) {
    if (!prefs) return [];
    return ["statistics", "advertising"].filter(name => {
      if (!prefs[name]) return false;
      const at = prefs.grants?.[name]?.at;
      if (!Number.isFinite(at)) return true;
      const expires = new Date(at);
      const day = expires.getDate();
      expires.setMonth(expires.getMonth() + 6);
      if (expires.getDate() !== day) expires.setDate(0);
      return Date.now() >= expires.getTime();
    });
  }
  function cookieBannerDismissed(expired) {
    try { return sessionStorage.getItem(cookieDismissalKey) === JSON.stringify(expired); }
    catch { return false; }
  }
  const preferences = readCookiePreferences();
  const expiredPreferences = expiredCookieChoices(preferences);
  cookieBanner.hidden = cookieBannerDismissed(expiredPreferences) || Boolean(preferences && !expiredPreferences.length);
  document.querySelector(".cookie-settings").addEventListener("click", () => {
    cookieBanner.hidden = false;
    cookieBanner.querySelector(".cookie-close").focus();
  });
  cookieBanner.querySelector(".cookie-close").addEventListener("click", () => {
    cookieBanner.hidden = true;
    try { sessionStorage.setItem(cookieDismissalKey, JSON.stringify(expiredCookieChoices(readCookiePreferences()))); } catch {}
  });
  cookieBanner.querySelectorAll("[data-cookie-choice]").forEach(button => {
    button.addEventListener("click", () => {
      const accepted = button.dataset.cookieChoice === "all";
      const saved = { statistics: accepted, advertising: accepted, grants: {} };
      if (accepted) {
        const at = Date.now();
        saved.grants = { statistics: { at }, advertising: { at } };
      }
      try {
        localStorage.setItem(cookieStorageKey, JSON.stringify(saved));
        localStorage.removeItem("octopusx_meta_ads_consent");
        sessionStorage.removeItem("octopusx_meta_ads_dismissed");
        window.dispatchEvent(new Event("cookie-preferences-change"));
        cookieBanner.hidden = true;
      } catch {
        cookieBanner.querySelector(".cookie-error").hidden = false;
      }
    });
  });

  const backToTop = document.querySelector(".back-to-top");
  function updateBackToTop() { backToTop.hidden = window.scrollY < 300; }
  window.addEventListener("scroll", updateBackToTop, { passive: true });
  updateBackToTop();

  function element(tag, className, content) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (content !== undefined && content !== null) node.textContent = content;
    return node;
  }
  function link(text, href, className) {
    const node = element("a", className, text);
    node.href = href;
    return node;
  }
  async function getData(path) {
    const response = await fetch(`${origin}${path}`, { credentials: "omit", signal: AbortSignal.timeout(12000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    if (data.code !== 0 || !data.data) throw new Error("Invalid response");
    return data.data;
  }
  function errorState(container, message, load, fallbackHref) {
    const state = element("div", "data-state");
    state.append(element("p", "", message));
    const retry = element("button", "retry-button", "Retry");
    retry.type = "button";
    retry.addEventListener("click", load);
    state.append(retry);
    if (fallbackHref) state.append(link("View on OctopusX", fallbackHref, "text-link"));
    container.replaceChildren(state);
  }
  function modelUrl(model) {
    const slug = value => encodeURIComponent(String(value || "").trim().toLowerCase().replace(/\s+/g, "-"));
    return `${origin}/external/modelPlaza/modelDetail/modelDetailIndex/${encodeURIComponent(model.id)}/${slug(model.vendor_slug || model.vendor)}/${slug(model.model_slug || model.name)}`;
  }
  const money = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
  function priceValue(amount, ratio) {
    return `$${money.format(Number(amount) * ratio)}`;
  }
  function discountRatio(model) {
    if (model.discount_ratio == null) return 1;
    const ratio = Number(model.discount_ratio);
    return Number.isFinite(ratio) && ratio >= 0 && ratio <= 1 ? ratio : 1;
  }

  function pricingDetails(model, href) {
    const details = element("details", "pricing-details");
    details.append(element("summary", "", "Pricing details"));
    const body = element("div", "pricing-details-body");
    const tiers = model.pricing?.calculator?.expression?.tiers;
    if (model.price_unit === "1M tokens" && Array.isArray(tiers) && tiers.length
      && tiers.every(tier => tier.prices_usd_per_million)) {
      const table = element("table");
      const header = element("tr");
      ["Billing condition", "Input / MTok", "Output / MTok", "Cache read / MTok", "Cache write / MTok"].forEach(label => header.append(element("th", "", label)));
      table.append(header);
      const ratio = discountRatio(model);
      tiers.forEach(tier => {
        const row = element("tr");
        const condition = Array.isArray(tier.conditions) && tier.conditions.length
          ? tier.conditions.map(c => `${String(c.variable || "").replaceAll("_", " ")} ${c.op || ""} ${c.value ?? ""}`).join(", ")
          : "Otherwise";
        row.append(element("td", "", condition));
        for (const key of ["prompt_tokens", "completion_tokens", "cache_read_tokens", "cache_write_tokens"]) {
          const amount = tier.prices_usd_per_million?.[key];
          const value = amount === undefined || amount === null ? "—" : priceValue(amount, 1);
          const discounted = amount !== undefined && amount !== null && ratio < 1 ? ` / ${priceValue(amount, ratio)}` : "";
          row.append(element("td", "", value + discounted));
        }
        table.append(row);
      });
      body.append(element("p", "price-legend", "Standard / SVIP"), table);
    } else {
      body.append(element("p", "", "See the model page for full pricing and billing conditions."));
    }
    const actions = element("div", "pricing-actions");
    actions.append(link("Full pricing", `${href}?from=%2F&section=pricing`, "text-link"));
    actions.append(link("Price calculator", `${href}?from=%2F&section=pricing&tab=calculator`, "text-link"));
    body.append(actions);
    details.append(body);
    return details;
  }

  function createModelCard(model, options = {}) {
    const href = options.href || modelUrl(model);
    const card = element("article", "model-card");
    const main = link("", href, "model-main");
    const top = element("span", "model-card-top");
    const iconBox = element("span", "model-icon");
    const icons = { openai: "openai.svg", anthropic: "claude-color.svg", deepseek: "deepseek-color.svg", google: "gemini-color.svg", alibaba: "qwen-color.svg", bytedance: "bytedance-color.svg" };
    const iconFile = icons[String(model.vendor || "").toLowerCase()];
    if (iconFile) {
      const img = element("img", model.vendor?.toLowerCase() === "openai" ? "openai-icon" : "");
      img.src = `assets/${iconFile}`;
      img.alt = "";
      img.width = 21;
      img.height = 21;
      iconBox.append(img);
    } else if (options.icon) {
      const mark = options.icon.cloneNode(true);
      mark.removeAttribute("class");
      mark.setAttribute("aria-hidden", "true");
      iconBox.append(mark);
    } else iconBox.textContent = String(model.vendor || "?").slice(0, 1);
    const vendor = element("span", "", options.vendorLabel || model.vendor || "");
    if (options.labelId) vendor.id = options.labelId;
    top.append(iconBox, vendor);
    const ratio = discountRatio(model);
    if (Number.isFinite(ratio) && ratio > 0 && ratio < 1) top.append(element("span", "discount", `${Math.round((1 - ratio) * 100)}% off`));
    main.append(top, element("h3", "", model.display_name || model.name || ""), element("p", "", model.summary || model.description || ""));
    card.append(main);
    const caps = Array.isArray(model.capabilities) ? model.capabilities : [];
    if (caps.length) {
      const tags = element("div", "model-tags");
      caps.slice(0, 2).forEach(cap => tags.append(element("span", "", cap)));
      if (caps.length > 2) tags.append(element("span", "", `+${caps.length - 2}`));
      card.append(tags);
    }
    if (options.example) {
      card.append(element("p", "model-example-note", "Example model · availability may vary"));
      card.append(link(options.exampleSource ? "Learn about this model" : "Explore models", href, "text-link"));
      return card;
    }
    const pricing = element("div", "model-price");
    const unit = model.price_unit === "1M tokens" ? "/ MTok" : model.price_unit || "";
    const hasPrices = model.input_price_value != null || model.output_price_value != null;
    if (hasPrices && model.price_unit === "1M tokens") {
      for (const [label, amount] of [["Input", model.input_price_value], ["Output", model.output_price_value]]) {
        if (amount == null || !Number.isFinite(Number(amount))) continue;
        const part = element("span", "price-part");
        part.append(element("span", "price-label", label));
        if (ratio > 0 && ratio < 1) part.append(element("del", "", priceValue(amount, 1)), element("strong", "", priceValue(amount, ratio)));
        else part.append(element("strong", "", priceValue(amount, 1)));
        pricing.append(part);
      }
      pricing.append(element("span", "price-unit", unit));
    } else {
      pricing.append(link("View pricing", `${href}?from=%2F&section=pricing`, "text-link"));
    }
    card.append(pricing, pricingDetails(model, href));
    return card;
  }
  window.createOctopusModelCard = createModelCard;

  const featured = document.querySelector("#featured-models");
  async function loadModels() {
    featured.replaceChildren(element("p", "data-state", "Loading featured models…"));
    try {
      const data = await getData("/app/public/pricing/models?type=popular");
      if (!Array.isArray(data.items)) throw new Error("Missing models");
      const seen = new Set();
      const models = data.items.filter(model => model.id != null && !seen.has(model.id) && seen.add(model.id)).slice(0, 6);
      if (!models.length) {
        featured.replaceChildren(element("p", "data-state", "No featured models are currently available. Explore all models by category."));
        return;
      }
      const cards = models.map(model => createModelCard(model));
      featured.replaceChildren(...cards);
    } catch {
      errorState(featured, "Featured models could not be loaded.", loadModels, modelDirectory);
    }
  }

  const faqList = document.querySelector("#faq-list");
  async function loadFaqs() {
    try {
      const data = await getData("/app/public/home/faqs");
      if (!Array.isArray(data.items)) throw new Error("Missing FAQs");
      const rows = data.items.filter(item => item.question && item.answer).map(item => {
        const details = element("details");
        details.append(element("summary", "", item.question));
        details.append(element("p", "", item.answer));
        if (Array.isArray(item.links)) {
          item.links.forEach(itemLink => {
            if (!itemLink.href || !itemLink.label) return;
            try {
              const url = new URL(itemLink.href, origin);
              if (url.protocol === "https:" || url.protocol === "http:") details.append(link(itemLink.label, url.href, "text-link"));
            } catch {}
          });
        }
        return details;
      });
      faqList.replaceChildren(...rows);
    } catch {
      errorState(faqList, "Frequently asked questions could not be loaded.", loadFaqs, `${origin}/#home-faq-title`);
    }
  }

  const articles = document.querySelector("#article-grid");
  async function loadArticles() {
    try {
      const data = await getData("/app/public/blog?p=1&page_size=6");
      if (!Array.isArray(data.list)) throw new Error("Missing articles");
      const seen = new Set();
      const cards = data.list.filter(item => item.id && item.title && !seen.has(item.id) && seen.add(item.id)).slice(0, 6).map(item => {
        const card = link("", `${origin}/external/resource/blogDetail/blogDetailIndex/${encodeURIComponent(item.id)}`, "article-card");
        if (item.cover) {
          try {
            const cover = new URL(item.cover, origin);
            if (cover.protocol === "https:") {
              const image = element("img");
              image.src = cover.href;
              image.alt = "";
              image.loading = "lazy";
              image.width = 640;
              image.height = 320;
              card.append(image);
            }
          } catch {}
        }
        const title = element("div", "article-title");
        title.append(element("h3", "", item.title));
        card.append(title);
        return card;
      });
      articles.replaceChildren(...cards);
    } catch {
      errorState(articles, "Articles could not be loaded.", loadArticles, `${origin}/external/resource/blogPage/blogPageIndex`);
    }
  }

  loadModels();
  loadFaqs();
  loadArticles();
})();
