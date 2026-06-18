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
(function () {
  const KEY = "savor_db_v1";

  /* ---------- Storage adapter (substituível por Firebase) ---------- */
  const Storage = {
    read(key) {
      try { return JSON.parse(localStorage.getItem(key) || "null"); }
      catch { return null; }
    },
    write(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
    },
    remove(key) { try { localStorage.removeItem(key); } catch {} },
  };

  /* ---------- Seeds (dados iniciais somente quando vazio) ---------- */
  const seed = () => ({
    settings: {
      brand: "Savor",
      tagline: "Gestão Inteligente",
      currency: "BRL",
      theme: "auto",
      goals: { daily: 800, weekly: 5000, monthly: 22000 },
    },
    user: { name: "Marina Costa", role: "Proprietária", initials: "MC" },
    ingredients: [
      { id: "i1", name: "Chocolate 70%", unit: "kg", stock: 4.2, min: 2, cost: 78.5, lastBuy: "2026-05-12", supplier: "CacauBR" },
      { id: "i2", name: "Manteiga sem sal", unit: "kg", stock: 1.8, min: 1.5, cost: 52.0, lastBuy: "2026-05-18", supplier: "Lácteos Vale" },
      { id: "i3", name: "Açúcar refinado", unit: "kg", stock: 8.5, min: 5, cost: 5.4, lastBuy: "2026-05-10", supplier: "Mercado Central" },
      { id: "i4", name: "Farinha de trigo", unit: "kg", stock: 6.0, min: 5, cost: 6.2, lastBuy: "2026-05-15", supplier: "Mercado Central" },
      { id: "i5", name: "Ovos", unit: "un", stock: 42, min: 30, cost: 0.85, lastBuy: "2026-05-20", supplier: "Granja Santa Fé" },
      { id: "i6", name: "Nozes", unit: "kg", stock: 0.6, min: 1, cost: 95.0, lastBuy: "2026-04-28", supplier: "Importadora Nuts" },
      { id: "i7", name: "Café em grãos", unit: "kg", stock: 2.4, min: 2, cost: 68.0, lastBuy: "2026-05-22", supplier: "Cafés do Sul" },
      { id: "i8", name: "Leite integral", unit: "L", stock: 9, min: 6, cost: 5.9, lastBuy: "2026-05-23", supplier: "Lácteos Vale" },
    ],
    products: [
      { id: "p1", name: "Brownie Tradicional", category: "Brownies", price: 12.0, description: "", recipe: [
        { ing: "i1", qty: 0.05 }, { ing: "i2", qty: 0.03 }, { ing: "i3", qty: 0.04 },
        { ing: "i4", qty: 0.03 }, { ing: "i5", qty: 1 }
      ]},
      { id: "p2", name: "Brownie Premium c/ Nozes", category: "Brownies", price: 18.0, description: "", recipe: [
        { ing: "i1", qty: 0.07 }, { ing: "i2", qty: 0.035 }, { ing: "i3", qty: 0.04 },
        { ing: "i4", qty: 0.03 }, { ing: "i5", qty: 1 }, { ing: "i6", qty: 0.02 }
      ]},
      { id: "p3", name: "Cookie Duplo Chocolate", category: "Cookies", price: 8.0, description: "", recipe: [
        { ing: "i1", qty: 0.03 }, { ing: "i2", qty: 0.02 }, { ing: "i3", qty: 0.025 },
        { ing: "i4", qty: 0.03 }, { ing: "i5", qty: 0.5 }
      ]},
      { id: "p4", name: "Café Espresso", category: "Bebidas", price: 7.0, description: "", recipe: [
        { ing: "i7", qty: 0.009 }
      ]},
      { id: "p5", name: "Cappuccino", category: "Bebidas", price: 11.0, description: "", recipe: [
        { ing: "i7", qty: 0.009 }, { ing: "i8", qty: 0.15 }
      ]},
    ],
    sales: generateSales(),
    expenses: [
      { id: "e1", date: "2026-05-01", category: "Aluguel", value: 2400, fixed: true, note: "Loja Centro" },
      { id: "e2", date: "2026-05-05", category: "Energia", value: 480, fixed: true, note: "" },
      { id: "e3", date: "2026-05-08", category: "Embalagens", value: 320, fixed: false, note: "" },
      { id: "e4", date: "2026-05-15", category: "Marketing", value: 250, fixed: false, note: "Instagram Ads" },
      { id: "e5", date: "2026-05-20", category: "Salários", value: 3200, fixed: true, note: "" },
    ],
    customers: [
      { id: "c1", name: "Ana Beatriz", orders: 14, total: 386, last: "2026-05-23", tier: "vip" },
      { id: "c2", name: "Rodrigo Lima", orders: 9, total: 218, last: "2026-05-21", tier: "frequente" },
      { id: "c3", name: "Juliana Reis", orders: 21, total: 612, last: "2026-05-24", tier: "vip" },
      { id: "c4", name: "Pedro Santos", orders: 4, total: 88, last: "2026-05-18", tier: "novo" },
      { id: "c5", name: "Carla Mendes", orders: 7, total: 165, last: "2026-05-22", tier: "frequente" },
    ],
    waste: [
      { id: "w1", date: "2026-05-18", item: "Brownie Tradicional", qty: 3, reason: "Vencimento", cost: 24 },
      { id: "w2", date: "2026-05-21", item: "Cookie Duplo Chocolate", qty: 5, reason: "Queimou", cost: 18 },
      { id: "w3", date: "2026-05-23", item: "Cappuccino", qty: 2, reason: "Erro de pedido", cost: 7 },
    ],
    production: [
      { id: "pr1", date: "2026-05-22", product: "p1", qty: 24, cost: 86 },
      { id: "pr2", date: "2026-05-23", product: "p2", qty: 12, cost: 96 },
      { id: "pr3", date: "2026-05-24", product: "p3", qty: 30, cost: 72 },
    ],
    purchases: [],          // NOVO: histórico de compras
    stockMovements: [],     // NOVO: histórico unificado de movimentações de estoque
    cashHistory: [],        // NOVO: histórico de fechamentos de caixa
    cashOps: [],            // NOVO: sangrias e suprimentos do caixa atual
    audit: [
      { date: "2026-05-24 09:12", user: "Marina C.", action: "Ajustou preço de Brownie Premium", details: "" },
      { date: "2026-05-24 08:40", user: "Marina C.", action: "Abriu caixa do dia (R$ 100,00)", details: "" },
      { date: "2026-05-23 19:55", user: "Lucas T.", action: "Registrou desperdício (2x Cappuccino)", details: "" },
      { date: "2026-05-23 14:20", user: "Marina C.", action: "Compra de Chocolate 70% (3kg)", details: "" },
    ],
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
      const raw = Storage.read(KEY);
      this._data = raw ? migrate(raw) : seed();
      this.save();
      return this._data;
    },
    save() { Storage.write(KEY, this._data); },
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
      const u = this.get("user");
      return u ? `${u.name.split(" ")[0]} ${u.name.split(" ").slice(-1)[0][0]}.` : "Sistema";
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
    addProduct({ name, category, price, description }) {
      if (!name || !name.trim()) return { ok: false, error: "Nome obrigatório." };
      if (price == null || price < 0) return { ok: false, error: "Preço inválido." };
      const data = this.load();
      const p = {
        id: this._id("p"), name: name.trim(),
        category: category || "Geral", price: +price,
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
