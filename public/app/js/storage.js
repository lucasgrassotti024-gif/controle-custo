/* ============================================================
 * DATA LAYER — Savor
 * ------------------------------------------------------------
 * Camada centralizada de persistência e REGRAS DE NEGÓCIO.
 *
 * Arquitetura (preparada para futura migração ao Firebase):
 *   [UI/Páginas]  →  [DB.*]  →  [Storage adapter]  →  [localStorage]
 *
 * Para trocar a persistência (ex.: Firestore), basta trocar o
 * adapter `Storage` por outro que implemente { read, write }.
 * Nenhuma tela precisa ser alterada.
 *
 * Toda alteração de dados (vendas, compras, produção, despesas,
 * caixa, estoque, produtos) DEVE passar pelos métodos DB.*.
 * Nenhuma página acessa arrays diretamente para mutação.
 * ============================================================ */

console.log("=== STORAGE VERSAO 999 ===");

(function () {
  const KEY = "savor_db_v1";

  /* ---------- Storage adapter (substituível por Firebase) ---------- */
  const Storage = {
    async read(key) {
      // Try Firestore first
      if (window.FirebaseDB) {
        try {
          console.log(`[Firestore] Attempting to read key "${key}" from collection "app" document "savor_db"`);
          const docRef = window.firebase.doc(window.FirebaseDB, "app", "savor_db");
          const docSnap = await window.firebase.getDoc(docRef);
          if (docSnap.exists()) {
            const data = docSnap.data();
            if (data && data[key] !== undefined) {
              console.log(`[Firestore] Read success: key "${key}" found`);
              // Also update localStorage as cache
              try { localStorage.setItem(key, JSON.stringify(data[key])); } catch {}
              return data[key];
            } else {
              console.log(`[Firestore] Read: key "${key}" not found in document`);
            }
          } else {
            console.log(`[Firestore] Document "savor_db" does not exist yet, will use localStorage`);
          }
        } catch (error) {
          console.error(`[Firestore] Error reading key "${key}":`, error);
        }
      } else {
        console.warn(`[Firestore] Not initialized, falling back to localStorage`);
      }
      // Fallback to localStorage
      try {
        const value = JSON.parse(localStorage.getItem(key) || "null");
        console.log(`[localStorage] Read key "${key}" (fallback)`);
        return value;
      } catch { return null; }
    },
    async write(key, value) {
      // Try Firestore first
      if (window.FirebaseDB) {
        try {
          console.log(`[Firestore] Attempting to write key "${key}" to collection "app" document "savor_db"`);
          const docRef = window.firebase.doc(window.FirebaseDB, "app", "savor_db");
          const docSnap = await window.firebase.getDoc(docRef);
          let data = {};
          if (docSnap.exists()) {
            data = docSnap.data();
            console.log(`[Firestore] Document exists, will merge data`);
          } else {
            console.log(`[Firestore] Document does not exist, will create new`);
          }
          data[key] = value;
          await window.firebase.setDoc(docRef, data, { merge: true });
          console.log(`[Firestore] Write success: key "${key}" saved to Firestore`);
          // Also update localStorage as cache
          try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
          return;
        } catch (error) {
          console.error(`[Firestore] Error writing key "${key}":`, error);
        }
      } else {
        console.warn(`[Firestore] Not initialized, falling back to localStorage`);
      }
      // Fallback to localStorage
      try {
        localStorage.setItem(key, JSON.stringify(value));
        console.log(`[localStorage] Write key "${key}" (fallback)`);
      } catch {}
    },
    async remove(key) {
      // Try Firestore first
      if (window.FirebaseDB) {
        try {
          console.log(`[Firestore] Attempting to remove key "${key}" from collection "app" document "savor_db"`);
          const docRef = window.firebase.doc(window.FirebaseDB, "app", "savor_db");
          const docSnap = await window.firebase.getDoc(docRef);
          if (docSnap.exists()) {
            const data = docSnap.data();
            delete data[key];
            await window.firebase.setDoc(docRef, data, { merge: true });
            console.log(`[Firestore] Remove success: key "${key}" removed from Firestore`);
          } else {
            console.log(`[Firestore] Document does not exist, nothing to remove`);
          }
        } catch (error) {
          console.error(`[Firestore] Error removing key "${key}":`, error);
        }
      }
      // Fallback to localStorage
      try { localStorage.removeItem(key); } catch {}
    },
  };

  /* ---------- Seeds (dados iniciais somente quando vazio) ---------- */
  const seed = () => ({
    settings: {
      brand: "",
      tagline: "",
      currency: "BRL",
      theme: "auto",
      goals: { daily: 0, weekly: 0, monthly: 0 },
    },
    user: { name: "", role: "", initials: "" },
    ingredients: [],
    products: [],
    sales: [],
    expenses: [],
    customers: [],
    waste: [],
    production: [],
    purchases: [],          // NOVO: histórico de compras
    stockMovements: [],     // NOVO: histórico unificado de movimentações de estoque
    cashHistory: [],        // NOVO: histórico de fechamentos de caixa
    cashOps: [],            // NOVO: sangrias e suprimentos do caixa atual
    audit: [],
    cash: { open: 0, openedAt: null, status: "fechado" },
  });

  function generateSales() {
    const sales = [];
    const products = ["p1", "p2", "p3", "p4", "p5"];
    const prices = { p1: 12, p2: 18, p3: 8, p4: 7, p5: 11 };
    const today = new Date();
    for (let d = 29; d >= 0; d--) {
      const date = new Date(today);
      date.setDate(today.getDate() - d);
      const n = 6 + Math.floor(Math.random() * 12);
      for (let i = 0; i < n; i++) {
        const p = products[Math.floor(Math.random() * products.length)];
        const qty = 1 + Math.floor(Math.random() * 3);
        sales.push({
          id: "s_" + date.getTime() + "_" + i,
          date: date.toISOString().slice(0, 10),
          product: p, qty,
          value: prices[p] * qty,
          payment: ["pix", "cartao", "dinheiro"][Math.floor(Math.random() * 3)],
        });
      }
    }
    return sales;
  }

  /* ---------- Migração — garante novos campos em bases antigas ---------- */
  function migrate(data) {
    const s = seed();
    // Adiciona qualquer coleção/chave nova ausente, preservando dados existentes
    for (const k of Object.keys(s)) {
      if (data[k] === undefined) data[k] = s[k];
    }
    data.products.forEach(p => { if (p.description === undefined) p.description = ""; });
    data.expenses.forEach(e => { if (e.note === undefined) e.note = ""; });
    data.audit.forEach(a => { if (a.details === undefined) a.details = ""; });
    return data;
  }

  /* ---------- Núcleo DB ---------- */
  const DB = {
    _data: null,

    load() {
      if (this._data) return this._data;
      // First try localStorage for immediate response
      const localRaw = localStorage.getItem(KEY);
      if (localRaw) {
        try {
          this._data = migrate(JSON.parse(localRaw));
          // Load from Firestore in background
          Storage.read(KEY).then(firestoreRaw => {
            if (firestoreRaw) {
              this._data = migrate(firestoreRaw);
              this.save();
            }
          });
          return this._data;
        } catch {}
      }
      // If no localStorage, load from Firestore synchronously (will use localStorage fallback)
      // This is a fallback - in reality Firestore is async, so we use localStorage
      const raw = JSON.parse(localStorage.getItem(KEY) || "null");
      this._data = raw ? migrate(raw) : seed();
      // Trigger async Firestore load
      Storage.read(KEY).then(firestoreRaw => {
        if (firestoreRaw) {
          this._data = migrate(firestoreRaw);
          this.save();
        }
      });
      this.save();
      return this._data;
    },
    save() {
      // Save to localStorage immediately
      try { localStorage.setItem(KEY, JSON.stringify(this._data)); } catch {}
      // Save to Firestore in background
      Storage.write(KEY, this._data);
    },
    reset() { this._data = seed(); this.save(); },
    get(path) {
      const d = this.load();
      return path.split(".").reduce((o, k) => (o ? o[k] : undefined), d);
    },

    /* ============ Utilitários internos ============ */
    _id(prefix) { return prefix + "_" + Date.now() + "_" + Math.floor(Math.random() * 1000); },
    _today() { return new Date().toISOString().slice(0, 10); },
    _nowStr() {
      const d = new Date();
      const pad = n => String(n).padStart(2, "0");
      return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
    },
    _user() {
      const u = this.get("user") || { name: "" };
      const name = (u.name || "").trim();
      if (!name) return "Sistema";
      const parts = name.split(" ").filter(Boolean);
      const first = parts[0] || "Sistema";
      const lastInitial = parts.length > 1 ? parts[parts.length - 1][0] : "";
      return lastInitial ? `${first} ${lastInitial}.` : first;
    },

    /* ============ AUDITORIA ============ */
    audit(action, details = "") {
      const d = this.load();
      d.audit.unshift({ date: this._nowStr(), user: this._user(), action, details });
      if (d.audit.length > 200) d.audit.length = 200;
      this.save();
    },

    /* ============ MOVIMENTAÇÕES DE ESTOQUE ============ */
    _moveStock(ing, delta, type, reason) {
      // delta negativo = saída; positivo = entrada
      const before = ing.stock;
      ing.stock = +(before + delta).toFixed(4);
      this.load().stockMovements.unshift({
        id: this._id("mov"),
        date: this._today(),
        time: this._nowStr(),
        ingId: ing.id,
        ingName: ing.name,
        type,                 // 'venda' | 'producao' | 'compra' | 'desperdicio' | 'ajuste'
        reason: reason || "",
        qty: delta,
        before, after: ing.stock,
        user: this._user(),
      });
    },

    /* ============ VENDAS ↔ ESTOQUE ============ */
    /**
     * Registra venda com baixa automática de ingredientes.
     * Valida estoque ANTES de aplicar qualquer mudança.
     * Retorna { ok, sale } ou { ok:false, missing: [...] }.
     */
    addSale({ productId, qty, payment }) {
      const data = this.load();
      const product = data.products.find(p => p.id === productId);
      // Validações
      if (!product) return { ok: false, error: "Produto inexistente." };
      if (!qty || qty <= 0) return { ok: false, error: "Quantidade inválida." };
      if (!payment) return { ok: false, error: "Forma de pagamento obrigatória." };

      // Valida disponibilidade de TODOS os ingredientes da receita primeiro
      const missing = [];
      for (const r of product.recipe) {
        const ing = data.ingredients.find(i => i.id === r.ing);
        if (!ing) { missing.push({ name: "(removido)", need: r.qty * qty, have: 0 }); continue; }
        const need = r.qty * qty;
        if (ing.stock < need) missing.push({ name: ing.name, need, have: ing.stock, unit: ing.unit });
      }
      if (missing.length) return { ok: false, missing };

      // Aplica baixa de estoque
      for (const r of product.recipe) {
        const ing = data.ingredients.find(i => i.id === r.ing);
        this._moveStock(ing, -(r.qty * qty), "venda", `Venda de ${product.name}`);
      }
      const sale = {
        id: this._id("s"),
        date: this._today(),
        product: productId,
        qty, value: product.price * qty,
        payment,
      };
      data.sales.push(sale);
      this.save();
      this.audit(`Venda registrada: ${product.name} (${qty}x)`, `Total ${sale.value.toFixed(2)}`);
      return { ok: true, sale };
    },

    /* ============ PRODUÇÃO ↔ ESTOQUE ============ */
    addProduction({ productId, qty }) {
      const data = this.load();
      const product = data.products.find(p => p.id === productId);
      if (!product) return { ok: false, error: "Produto inexistente." };
      if (!qty || qty <= 0) return { ok: false, error: "Quantidade inválida." };

      // Valida ingredientes
      const missing = [];
      let cost = 0;
      for (const r of product.recipe) {
        const ing = data.ingredients.find(i => i.id === r.ing);
        if (!ing) { missing.push({ name: "(removido)", need: r.qty * qty, have: 0 }); continue; }
        const need = r.qty * qty;
        if (ing.stock < need) missing.push({ name: ing.name, need, have: ing.stock, unit: ing.unit });
        cost += ing.cost * r.qty * qty;
      }
      if (missing.length) return { ok: false, missing };

      // Consome
      for (const r of product.recipe) {
        const ing = data.ingredients.find(i => i.id === r.ing);
        this._moveStock(ing, -(r.qty * qty), "producao", `Produção de ${product.name}`);
      }
      const prod = { id: this._id("pr"), date: this._today(), product: productId, qty, cost: +cost.toFixed(2) };
      data.production.push(prod);
      this.save();
      this.audit(`Produção registrada: ${product.name} (${qty}x)`, `Custo ${cost.toFixed(2)}`);
      return { ok: true, production: prod };
    },

    /* ============ COMPRAS ↔ FINANCEIRO ↔ ESTOQUE ============ */
    addPurchase({ ingId, qty, unitCost, supplier, note }) {
      const data = this.load();
      const ing = data.ingredients.find(i => i.id === ingId);
      if (!ing) return { ok: false, error: "Ingrediente inexistente." };
      if (!qty || qty <= 0) return { ok: false, error: "Quantidade inválida." };
      if (unitCost == null || unitCost < 0) return { ok: false, error: "Custo unitário inválido." };

      const total = +(qty * unitCost).toFixed(2);
      // Atualiza estoque e custo
      this._moveStock(ing, qty, "compra", `Compra · ${supplier || ing.supplier}`);
      if (unitCost > 0) ing.cost = unitCost;
      if (supplier) ing.supplier = supplier;
      ing.lastBuy = this._today();

      // Registra compra
      const purchase = {
        id: this._id("pu"), date: this._today(),
        ingId, ingName: ing.name, qty, unitCost, total,
        supplier: supplier || ing.supplier, note: note || "",
        user: this._user(),
      };
      data.purchases.unshift(purchase);

      // Cria despesa automática
      data.expenses.push({
        id: this._id("e"), date: this._today(),
        category: "Compras", value: total, fixed: false,
        note: `${ing.name} (${qty}${ing.unit}) · ${purchase.supplier}`,
        purchaseId: purchase.id,
      });

      this.save();
      this.audit(`Compra: ${ing.name} (${qty}${ing.unit})`, `Total ${total.toFixed(2)} · ${purchase.supplier}`);
      return { ok: true, purchase };
    },

    /* ============ DESPESAS ============ */
    addExpense({ category, value, fixed, date, note }) {
      if (!category) return { ok: false, error: "Categoria obrigatória." };
      if (value == null || value < 0) return { ok: false, error: "Valor inválido." };
      const data = this.load();
      const exp = {
        id: this._id("e"),
        category, value: +value, fixed: !!fixed,
        date: date || this._today(), note: note || "",
      };
      data.expenses.push(exp);
      this.save();
      this.audit(`Despesa: ${category}`, `Valor ${(+value).toFixed(2)}`);
      return { ok: true, expense: exp };
    },

    /* ============ AJUSTE MANUAL DE ESTOQUE ============ */
    adjustStock({ ingId, newQty, reason }) {
      const data = this.load();
      const ing = data.ingredients.find(i => i.id === ingId);
      if (!ing) return { ok: false, error: "Ingrediente inexistente." };
      if (newQty == null || newQty < 0) return { ok: false, error: "Quantidade inválida (não pode ser negativa)." };
      if (!reason) return { ok: false, error: "Motivo obrigatório para ajustes manuais." };
      const delta = newQty - ing.stock;
      this._moveStock(ing, delta, "ajuste", reason);
      this.save();
      this.audit(`Ajuste de estoque: ${ing.name}`, `${reason} · ${delta >= 0 ? "+" : ""}${delta}${ing.unit}`);
      return { ok: true };
    },

    /* ============ DESPERDÍCIO ============ */
    addWaste({ item, qty, reason, cost }) {
      const data = this.load();
      data.waste.unshift({
        id: this._id("w"), date: this._today(),
        item, qty: +qty || 0, reason: reason || "",
        cost: +cost || 0,
      });
      this.save();
      this.audit(`Desperdício: ${item}`, `${qty} · ${reason}`);
      return { ok: true };
    },

    /* ============ CAIXA ============ */
    openCash({ open }) {
      const data = this.load();
      if (data.cash.status === "aberto") return { ok: false, error: "Caixa já está aberto." };
      if (open == null || open < 0) return { ok: false, error: "Valor inicial inválido." };
      data.cash = { open: +open, openedAt: this._nowStr(), status: "aberto" };
      data.cashOps = [];
      this.save();
      this.audit(`Abertura de caixa`, `Saldo inicial ${(+open).toFixed(2)}`);
      return { ok: true };
    },
    cashMove({ type, value, note }) {
      // type: 'sangria' | 'suprimento'
      const data = this.load();
      if (data.cash.status !== "aberto") return { ok: false, error: "Caixa fechado." };
      if (!value || value <= 0) return { ok: false, error: "Valor inválido." };
      data.cashOps.push({
        id: this._id("co"), time: this._nowStr(),
        type, value: +value, note: note || "", user: this._user(),
      });
      this.save();
      this.audit(`Caixa · ${type}`, `${(+value).toFixed(2)} · ${note || ""}`);
      return { ok: true };
    },
    closeCash({ counted, note }) {
      const data = this.load();
      if (data.cash.status !== "aberto") return { ok: false, error: "Caixa não está aberto." };
      const summary = this.cashSummary();
      const diff = +(counted - summary.expected).toFixed(2);
      data.cashHistory.unshift({
        id: this._id("ch"),
        openedAt: data.cash.openedAt, closedAt: this._nowStr(),
        open: data.cash.open,
        sales: summary.sales, salesCash: summary.salesCash,
        suprimentos: summary.suprimentos, sangrias: summary.sangrias,
        expected: summary.expected, counted: +counted, diff,
        note: note || "", user: this._user(),
      });
      data.cash = { open: 0, openedAt: null, status: "fechado" };
      data.cashOps = [];
      this.save();
      this.audit(`Fechamento de caixa`, `Esperado ${summary.expected.toFixed(2)} · Contado ${(+counted).toFixed(2)} · Dif ${diff.toFixed(2)}`);
      return { ok: true };
    },
    /** Resumo do caixa atual (somente do dia/desde abertura). */
    cashSummary() {
      const data = this.load();
      const open = data.cash.open || 0;
      const openedAt = data.cash.openedAt;
      const today = this._today();
      const sales = data.sales.filter(s => s.date === today);
      const byPay = { pix: 0, cartao: 0, dinheiro: 0 };
      sales.forEach(s => { byPay[s.payment] = (byPay[s.payment] || 0) + s.value; });
      const totalSales = byPay.pix + byPay.cartao + byPay.dinheiro;
      const ops = data.cashOps || [];
      const suprimentos = ops.filter(o => o.type === "suprimento").reduce((s, o) => s + o.value, 0);
      const sangrias = ops.filter(o => o.type === "sangria").reduce((s, o) => s + o.value, 0);
      // Dinheiro físico esperado em caixa = abertura + dinheiro + suprimentos - sangrias
      const expected = +(open + byPay.dinheiro + suprimentos - sangrias).toFixed(2);
      return {
        status: data.cash.status, open, openedAt,
        sales: totalSales, byPay, salesCash: byPay.dinheiro,
        suprimentos, sangrias, expected,
      };
    },

    /* ============ PRODUTOS / RECEITAS ============ */
    addProduct({ name, category, price, cost, description }) {
      if (!name || !name.trim()) return { ok: false, error: "Nome obrigatório." };
      if (price == null || price < 0) return { ok: false, error: "Preço inválido." };
      const data = this.load();
      const p = {
        id: this._id("p"), name: name.trim(),
        category: category || "Geral", price: +price,
        cost: cost != null ? +cost : 0,
        description: description || "", recipe: [],
      };
      data.products.push(p);
      this.save();
      this.audit(`Produto criado: ${p.name}`);
      return { ok: true, product: p };
    },
    updateProduct(id, patch) {
      const data = this.load();
      const p = data.products.find(x => x.id === id);
      if (!p) return { ok: false, error: "Produto inexistente." };
      if (patch.name !== undefined) {
        if (!patch.name.trim()) return { ok: false, error: "Nome obrigatório." };
        p.name = patch.name.trim();
      }
      if (patch.price !== undefined) {
        if (patch.price < 0) return { ok: false, error: "Preço não pode ser negativo." };
        p.price = +patch.price;
      }
      if (patch.cost !== undefined) {
        if (patch.cost < 0) return { ok: false, error: "Custo não pode ser negativo." };
        p.cost = +patch.cost;
      }
      if (patch.category !== undefined) p.category = patch.category;
      if (patch.description !== undefined) p.description = patch.description;
      this.save();
      this.audit(`Produto atualizado: ${p.name}`);
      return { ok: true, product: p };
    },
    deleteProduct(id) {
      const data = this.load();
      const idx = data.products.findIndex(x => x.id === id);
      if (idx < 0) return { ok: false, error: "Produto inexistente." };
      const name = data.products[idx].name;
      data.products.splice(idx, 1);
      this.save();
      this.audit(`Produto removido: ${name}`);
      return { ok: true };
    },
    duplicateProduct(id) {
      const data = this.load();
      const p = data.products.find(x => x.id === id);
      if (!p) return { ok: false, error: "Produto inexistente." };
      const copy = { ...p, id: this._id("p"), name: p.name + " (cópia)", recipe: p.recipe.map(r => ({ ...r })) };
      data.products.push(copy);
      this.save();
      this.audit(`Produto duplicado: ${copy.name}`);
      return { ok: true, product: copy };
    },
    setRecipe(productId, recipe) {
      const data = this.load();
      const p = data.products.find(x => x.id === productId);
      if (!p) return { ok: false, error: "Produto inexistente." };
      // Validações: sem qty negativa e sem ingredientes duplicados
      const seen = new Set();
      for (const r of recipe) {
        if (!r.ing) return { ok: false, error: "Ingrediente vazio na receita." };
        if (seen.has(r.ing)) return { ok: false, error: "Ingrediente duplicado na receita." };
        seen.add(r.ing);
        if (r.qty == null || r.qty < 0) return { ok: false, error: "Quantidade inválida." };
      }
      p.recipe = recipe.map(r => ({ ing: r.ing, qty: +r.qty }));
      this.save();
      this.audit(`Receita atualizada: ${p.name}`);
      return { ok: true };
    },
  };

  /* ---------- Formatadores ---------- */
  const fmt = {
    money(v) { return (v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }); },
    num(v, d = 0) { return (v || 0).toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d }); },
    pct(v, d = 1) { return (v || 0).toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d }) + "%"; },
    date(d) {
      if (!d) return "—";
      const dt = typeof d === "string" ? new Date(d) : d;
      return dt.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
    },
  };

  /* ---------- Helpers de domínio ---------- */
  function recipeCost(product) {
    // Se tiver custo manual definido e maior que 0, usa esse valor
    if (product.cost != null && product.cost > 0) {
      return product.cost;
    }
    // Caso contrário, calcula baseado na receita (ingredientes)
    const ings = DB.get("ingredients");
    return product.recipe.reduce((sum, r) => {
      const ing = ings.find(i => i.id === r.ing);
      return sum + (ing ? ing.cost * r.qty : 0);
    }, 0);
  }
  function productMargin(product) {
    const cost = recipeCost(product);
    const margin = product.price - cost;
    const pct = product.price ? (margin / product.price) * 100 : 0;
    return { cost, margin, pct };
  }
  /** Preço sugerido para uma margem alvo. */
  function suggestedPrice(product, targetPct) {
    const cost = recipeCost(product);
    if (targetPct >= 100) return cost * 4;
    return cost / (1 - targetPct / 100);
  }

  window.DB = DB;
  window.Storage = Storage;
  window.fmt = fmt;
  window.recipeCost = recipeCost;
  window.productMargin = productMargin;
  window.suggestedPrice = suggestedPrice;
})();
