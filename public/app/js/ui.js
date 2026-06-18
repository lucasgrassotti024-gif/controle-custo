/* UI — sidebar, theme, command palette, toasts, modals */
(function () {
  const ICONS = {
    dashboard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M3 12l9-9 9 9"/><path d="M5 10v10h14V10"/></svg>',
    ops: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>',
    stock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 16l9 5 9-5"/><path d="M3 12l9 5 9-5"/></svg>',
    product: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 2l3 6 6 .8-4.5 4.3 1.1 6.3L12 16.5 6.4 19.4l1.1-6.3L3 8.8 9 8z"/></svg>',
    finance: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M3 17l6-6 4 4 8-8"/><path d="M21 7v6h-6"/></svg>',
    analytics: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M3 3v18h18"/><path d="M7 14l4-4 4 4 5-5"/></svg>',
    settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3h0a1.7 1.7 0 0 0 1-1.5V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 1 1.5h0a1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8v0a1.7 1.7 0 0 0 1.5 1H21a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" width="16" height="16"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>',
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" width="16" height="16"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" width="16" height="16"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" width="18" height="18"><path d="M3 6h18M3 12h18M3 18h18"/></svg>',
    bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" width="16" height="16"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 7 3 9H3c0-2 3-2 3-9z"/><path d="M10 21a2 2 0 0 0 4 0"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" width="14" height="14"><path d="M12 5v14M5 12h14"/></svg>',
    arrowUp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" width="12" height="12"><path d="M5 12l7-7 7 7M12 19V5"/></svg>',
    arrowDown: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" width="12" height="12"><path d="M19 12l-7 7-7-7M12 5v14"/></svg>',
    sparkle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" width="16" height="16"><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2 2M16.4 16.4l2 2M5.6 18.4l2-2M16.4 7.6l2-2"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" width="16" height="16"><path d="M18 6L6 18M6 6l12 12"/></svg>',
  };

  const PAGES = [
    { key: "dashboard", label: "Dashboard", href: "index.html", icon: "dashboard" },
    { key: "operacoes", label: "Operações", href: "operacoes.html", icon: "ops" },
    { key: "estoque", label: "Estoque", href: "estoque.html", icon: "stock" },
    { key: "produtos", label: "Produtos", href: "produtos.html", icon: "product" },
    { key: "financeiro", label: "Financeiro", href: "financeiro.html", icon: "finance" },
    { key: "analises", label: "Análises", href: "analises.html", icon: "analytics" },
    { key: "configuracoes", label: "Configurações", href: "configuracoes.html", icon: "settings" },
  ];

  // THEME
  function applyTheme(mode) {
    const sys = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    const eff = mode === "auto" ? sys : mode;
    document.documentElement.setAttribute("data-theme", eff);
    const ico = document.querySelector(".theme-toggle .ico");
    if (ico) ico.innerHTML = eff === "dark" ? ICONS.sun : ICONS.moon;
  }
  function getTheme() { return localStorage.getItem("savor_theme") || "auto"; }
  function setTheme(m) { localStorage.setItem("savor_theme", m); applyTheme(m); }
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
    if (getTheme() === "auto") applyTheme("auto");
  });

  // SIDEBAR + TOPBAR render
  function renderShell(activeKey, title) {
    const settings = DB.get("settings") || {};
    const brand = settings.brand || "";
    const tagline = settings.tagline || "";
    const user = DB.get("user") || { name: "", role: "", initials: "" };

    const navHtml = PAGES.map(p => `
      <a class="nav-item ${p.key === activeKey ? "active" : ""}" href="${p.href}" data-page="${p.key}">
        ${ICONS[p.icon]} <span>${p.label}</span>
      </a>
    `).join("");

    const shellHtml = `
      <aside class="sidebar" id="sidebar">
        <div class="sidebar-brand">
          <div class="logo">S</div>
          <div class="name">${brand}<small>${tagline}</small></div>
        </div>
        <nav class="nav">
          <div class="nav-section">Principal</div>
          ${navHtml}
        </nav>
        <div class="sidebar-footer">
          <button class="nav-item theme-toggle" id="themeBtn" type="button">
            <span class="ico"></span><span>Alternar tema</span>
          </button>
          <div class="user-chip">
            <div class="avatar">${user.initials || ""}</div>
            <div class="meta">${user.name || ""}<small>${user.role || ""}</small></div>
          </div>
        </div>
      </aside>
      <section class="main">
        <header class="topbar">
          <button class="btn btn-ghost btn-icon sidebar-toggle" id="sidebarToggle" aria-label="Menu">${ICONS.menu}</button>
          <h1>${title}</h1>
          <div class="topbar-spacer"></div>
          <div class="search-input">
            <span class="icon-search">${ICONS.search}</span>
            <input type="text" placeholder="Buscar ou comandos..." id="globalSearch" />
            <span class="kbd">⌘K</span>
          </div>
          <button class="btn btn-ghost btn-icon" id="notifBtn" aria-label="Notificações">${ICONS.bell}</button>
        </header>
        <div class="content" id="content"></div>
      </section>
      <div class="cmdk-backdrop" id="cmdkBackdrop">
        <div class="cmdk" role="dialog">
          <input class="cmdk-input" id="cmdkInput" placeholder="Buscar páginas, produtos, comandos..." />
          <div class="cmdk-list" id="cmdkList"></div>
        </div>
      </div>
      <div class="toast-stack" id="toastStack"></div>
    `;

    document.body.classList.add("app-shell");
    document.body.innerHTML = shellHtml;

    document.getElementById("themeBtn").addEventListener("click", () => {
      const cur = document.documentElement.getAttribute("data-theme");
      setTheme(cur === "dark" ? "light" : "dark");
    });
    document.getElementById("sidebarToggle").addEventListener("click", () => {
      document.getElementById("sidebar").classList.toggle("open");
    });
    document.getElementById("globalSearch").addEventListener("focus", openCmdk);
    document.addEventListener("keydown", (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault(); openCmdk();
      }
      if (e.key === "Escape") closeCmdk();
    });
    document.getElementById("cmdkBackdrop").addEventListener("click", (e) => {
      if (e.target.id === "cmdkBackdrop") closeCmdk();
    });
    document.getElementById("cmdkInput").addEventListener("input", renderCmdk);
    document.getElementById("notifBtn").addEventListener("click", () => {
      // Notificações calculadas a partir dos dados reais
      const ingredients = DB.get("ingredients") || [];
      const low = ingredients.filter(i => i.stock <= i.min);
      const msgs = [];
      if (low.length) msgs.push(`${low.length} ingrediente(s) abaixo do mínimo`);
      const cash = DB.get("cash") || { status: "fechado" };
      if (cash.status === "aberto") msgs.push("caixa aberto");
      toast(msgs.length ? "Alertas: " + msgs.join(" · ") : "Nenhum alerta no momento.", msgs.length ? "warn" : "info");
    });
    applyTheme(getTheme());
    renderCmdk();
    return document.getElementById("content");
  }

  // CMDK
  function openCmdk() {
    const bd = document.getElementById("cmdkBackdrop");
    bd.classList.add("open");
    setTimeout(() => document.getElementById("cmdkInput").focus(), 50);
  }
  function closeCmdk() {
    document.getElementById("cmdkBackdrop").classList.remove("open");
  }
  function renderCmdk() {
    const q = (document.getElementById("cmdkInput").value || "").toLowerCase();
    const list = document.getElementById("cmdkList");
    const items = [];
    PAGES.forEach(p => items.push({ label: p.label, hint: "Página", href: p.href }));
    (DB.get("products") || []).forEach(p => items.push({ label: p.name, hint: "Produto · " + fmt.money(p.price), href: "produtos.html" }));
    (DB.get("ingredients") || []).forEach(i => items.push({ label: i.name, hint: "Estoque · " + i.stock + i.unit, href: "estoque.html" }));
    items.push({ label: "Alternar tema claro/escuro", hint: "Comando", action: () => {
      const cur = document.documentElement.getAttribute("data-theme");
      setTheme(cur === "dark" ? "light" : "dark"); closeCmdk();
    }});
    items.push({ label: "Resetar dados do sistema", hint: "Comando", action: () => {
      if (confirm("Resetar todos os dados?")) { DB.reset(); location.reload(); }
    }});
    const filtered = items.filter(i => !q || i.label.toLowerCase().includes(q));
    list.innerHTML = filtered.slice(0, 12).map((it, idx) => `
      <div class="cmdk-item ${idx === 0 ? "active" : ""}" data-idx="${idx}">
        <span>${it.label}</span><span class="kbd">${it.hint}</span>
      </div>
    `).join("") || `<div class="empty tiny">Nada encontrado</div>`;
    list.querySelectorAll(".cmdk-item").forEach((el, i) => {
      el.addEventListener("click", () => {
        const it = filtered[i];
        if (it.action) it.action();
        else if (it.href) { location.href = it.href; }
      });
    });
  }

  // TOAST
  function toast(msg, kind = "info") {
    const stack = document.getElementById("toastStack");
    if (!stack) return;
    const el = document.createElement("div");
    el.className = "toast " + kind;
    el.innerHTML = `<div>${msg}</div>`;
    stack.appendChild(el);
    setTimeout(() => { el.style.opacity = "0"; el.style.transform = "translateX(20px)"; }, 3500);
    setTimeout(() => el.remove(), 3900);
  }

  // MODAL helper
  function modal({ title, body, primary, onPrimary }) {
    const wrap = document.createElement("div");
    wrap.className = "modal-backdrop open";
    wrap.innerHTML = `
      <div class="modal">
        <div class="modal-header"><h3>${title}</h3><button class="btn btn-ghost btn-icon" data-close>${ICONS.close}</button></div>
        <div class="modal-body">${body}</div>
        <div class="modal-footer">
          <button class="btn" data-close>Cancelar</button>
          ${primary ? `<button class="btn btn-primary" data-primary>${primary}</button>` : ""}
        </div>
      </div>`;
    document.body.appendChild(wrap);
    const close = () => { wrap.remove(); };
    wrap.querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", close));
    wrap.addEventListener("click", e => { if (e.target === wrap) close(); });
    const prim = wrap.querySelector("[data-primary]");
    if (prim && onPrimary) prim.addEventListener("click", () => { if (onPrimary(wrap) !== false) close(); });
    return { close, el: wrap };
  }

  window.UI = { renderShell, ICONS, PAGES, toast, modal, applyTheme, getTheme, setTheme };
})();
