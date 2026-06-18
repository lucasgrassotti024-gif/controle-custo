/* PRODUTOS — CRUD, ficha técnica editável, simulador */
window.addEventListener("DOMContentLoaded", () => {
  const content = UI.renderShell("produtos", "Produtos");

  function draw() {
    const products = DB.get("products") || [];

    content.innerHTML = `
      <div class="row-between mb-4">
        <div>
          <h2 class="page-title">Produtos & Receitas</h2>
          <p class="page-subtitle">Ficha técnica, cálculo automático de custo e simulação de preço.</p>
        </div>
        <button class="btn btn-primary" id="addProd">${UI.ICONS.plus} Novo produto</button>
      </div>

      <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(280px,1fr))">
        ${products.length ? products.map(p => {
          const { cost, margin, pct } = productMargin(p);
          const tone = pct >= 50 ? "ok" : pct >= 30 ? "info" : pct >= 15 ? "warn" : "danger";
          return `
            <div class="card card-pad" data-prod="${p.id}" style="cursor:pointer">
              <div class="row-between mb-2">
                <span class="badge">${p.category}</span>
                <span class="badge ${tone}">Margem ${fmt.pct(pct,0)}</span>
              </div>
              <h3 style="margin:6px 0;font-size:15px">${p.name}</h3>
              <div class="tiny muted mb-3">${p.recipe.length} ingredientes</div>
              <div class="row-between">
                <div><div class="tiny muted">Preço</div><strong>${fmt.money(p.price)}</strong></div>
                <div><div class="tiny muted">Custo</div><strong>${fmt.money(cost)}</strong></div>
                <div><div class="tiny muted">Lucro</div><strong style="color:var(--accent)">${fmt.money(margin)}</strong></div>
              </div>
            </div>`;
        }).join("") : `<p class="tiny muted">Nenhum produto cadastrado.</p>`}
      </div>

      <div class="card mt-6">
        <div class="card-header"><h3>Simulador de preço</h3><span class="badge info">${UI.ICONS.sparkle} IA</span></div>
        <div class="card-body grid grid-2">
          <div class="field"><label>Produto</label>
            <select class="select" id="simProd">${products.map(p=>`<option value="${p.id}">${p.name}</option>`).join("")}</select>
          </div>
          <div class="field"><label>Margem desejada (%)</label><input class="input" type="number" id="simPct" value="60"/></div>
          <div></div>
          <div id="simOut" class="card card-pad" style="background:var(--surface-2)"></div>
        </div>
      </div>
    `;

    document.querySelectorAll("[data-prod]").forEach(el => {
      el.addEventListener("click", () => openProd(el.dataset.prod));
    });
    document.getElementById("addProd").addEventListener("click", () => {
      UI.modal({
        title: "Novo produto",
        body: `
          <div class="grid grid-2">
            <div class="field"><label>Nome</label><input class="input" id="np_name"/></div>
            <div class="field"><label>Categoria</label><input class="input" id="np_cat" value="Geral"/></div>
            <div class="field"><label>Preço</label><input class="input" type="number" id="np_price" step="0.01" min="0"/></div>
            <div class="field"><label>Custo</label><input class="input" type="number" id="np_cost" step="0.01" min="0" value="0"/></div>
          </div>
          <div class="field"><label>Descrição</label><input class="input" id="np_desc" placeholder="Opcional"/></div>
          <p class="tiny muted mt-3">A ficha técnica poderá ser editada após criar o produto.</p>`,
        primary: "Criar produto",
        onPrimary: (root) => {
          const r = DB.addProduct({
            name: root.querySelector("#np_name").value,
            category: root.querySelector("#np_cat").value,
            price: parseFloat(root.querySelector("#np_price").value),
            cost: parseFloat(root.querySelector("#np_cost").value),
            description: root.querySelector("#np_desc").value,
          });
          if (!r.ok) { UI.toast(r.error, "warn"); return false; }
          UI.toast("Produto criado.", "ok"); draw();
        }
      });
    });
    if (products.length) {
      document.getElementById("simProd").addEventListener("change", sim);
      document.getElementById("simPct").addEventListener("input", sim);
      sim();
    }
  }

  function sim() {
    const id = document.getElementById("simProd").value;
    const pct = parseFloat(document.getElementById("simPct").value) || 0;
    const p = (DB.get("products") || []).find(x => x.id === id);
    if (!p) return;
    const cost = recipeCost(p);
    const ideal = suggestedPrice(p, pct);
    const diff = ideal - p.price;
    document.getElementById("simOut").innerHTML = `
      <div class="tiny muted">Custo unitário</div><strong>${fmt.money(cost)}</strong>
      <div class="tiny muted mt-2">Preço ideal sugerido</div><strong style="font-size:18px">${fmt.money(ideal)}</strong>
      <div class="tiny ${diff > 0 ? '' : 'muted'} mt-2">${diff > 0 ? `Aumentar em ${fmt.money(diff)} (+${fmt.pct(diff/p.price*100,1)})` : "Preço atual está acima do necessário"}</div>
    `;
  }

  /* ---------- Modal completo de produto: edição + receita ---------- */
  function openProd(id) {
    const p = (DB.get("products") || []).find(x => x.id === id);
    if (!p) return;
    const ings = DB.get("ingredients") || [];
    const { cost, margin, pct } = productMargin(p);
    const recipeRows = p.recipe.map((r, idx) => recipeRowHtml(r, idx, ings)).join("");

    const body = `
      <div class="grid grid-2 mb-3">
        <div class="field"><label>Nome</label><input class="input" id="ep_name" value="${escapeHtml(p.name)}"/></div>
        <div class="field"><label>Categoria</label><input class="input" id="ep_cat" value="${escapeHtml(p.category)}"/></div>
        <div class="field"><label>Preço</label><input class="input" id="ep_price" type="number" step="0.01" min="0" value="${p.price}"/></div>
        <div class="field"><label>Custo manual</label><input class="input" id="ep_cost_manual" type="number" step="0.01" min="0" value="${p.cost || 0}"/></div>
      </div>
      <div class="field mb-3"><label>Descrição</label><input class="input" id="ep_desc" value="${escapeHtml(p.description || "")}"/></div>
      <div class="grid grid-2 mb-3">
        <div><div class="tiny muted">Custo unit. atual</div><strong id="ep_cost">${fmt.money(cost)}</strong></div>
        <div><div class="tiny muted">Margem atual</div><strong style="color:var(--accent)" id="ep_margin">${fmt.pct(pct,1)} · ${fmt.money(margin)}</strong></div>
      </div>

      <h4 class="section-title">Ficha técnica</h4>
      <div class="table-wrap">
      <table class="table" id="recipeTable">
        <thead><tr><th>Ingrediente</th><th class="num" style="width:120px">Qtde</th><th>Unidade</th><th class="num">Custo</th><th></th></tr></thead>
        <tbody>${recipeRows || `<tr><td colspan="5" class="muted tiny" style="text-align:center;padding:12px">Sem ingredientes na receita.</td></tr>`}</tbody>
      </table>
      </div>
      <div class="row mt-2">
        <button class="btn btn-sm" id="ep_addRow">${UI.ICONS.plus} Adicionar ingrediente</button>
      </div>

      <div class="row-between mt-4">
        <div class="row">
          <button class="btn" id="ep_duplicate">Duplicar</button>
          <button class="btn" id="ep_delete" style="color:var(--danger);border-color:var(--danger)">Excluir</button>
        </div>
        <button class="btn btn-primary" id="ep_save">Salvar alterações</button>
      </div>
    `;

    const m = UI.modal({ title: p.name, body, primary: null });

    const root = m.el;
    const recompute = () => {
      const recipe = readRecipe(root);
      const tmpCost = recipe.reduce((s, r) => {
        const ing = ings.find(i => i.id === r.ing);
        return s + (ing ? ing.cost * (r.qty || 0) : 0);
      }, 0);
      const price = parseFloat(root.querySelector("#ep_price").value) || 0;
      const mg = price - tmpCost;
      const pc = price ? (mg / price) * 100 : 0;
      root.querySelector("#ep_cost").textContent = fmt.money(tmpCost);
      root.querySelector("#ep_margin").textContent = `${fmt.pct(pc,1)} · ${fmt.money(mg)}`;
    };

    root.addEventListener("input", recompute);
    root.addEventListener("change", recompute);

    root.querySelector("#ep_addRow").addEventListener("click", () => {
      if (!ings.length) { UI.toast("Cadastre ingredientes antes de editar a receita.", "warn"); return; }
      const tbody = root.querySelector("#recipeTable tbody");
      // Remove apenas a mensagem de "Sem ingredientes na receita", não as linhas existentes
      const emptyRow = tbody.querySelector("td[colspan]");
      if (emptyRow) tbody.innerHTML = "";
      const newRow = document.createElement("tr");
      newRow.innerHTML = recipeRowInner({ ing: ings[0].id, qty: 0 }, ings);
      tbody.appendChild(newRow);
      bindRowRemove(newRow);
      recompute();
    });

    root.querySelectorAll("#recipeTable tbody tr").forEach(bindRowRemove);

    root.querySelector("#ep_save").addEventListener("click", () => {
      const upd = DB.updateProduct(p.id, {
        name: root.querySelector("#ep_name").value,
        category: root.querySelector("#ep_cat").value,
        price: parseFloat(root.querySelector("#ep_price").value),
        cost: parseFloat(root.querySelector("#ep_cost_manual").value),
        description: root.querySelector("#ep_desc").value,
      });
      if (!upd.ok) { UI.toast(upd.error, "warn"); return; }
      const recipe = readRecipe(root);
      const rcp = DB.setRecipe(p.id, recipe);
      if (!rcp.ok) { UI.toast(rcp.error, "warn"); return; }
      UI.toast("Produto atualizado.", "ok"); m.close(); draw();
    });
    root.querySelector("#ep_duplicate").addEventListener("click", () => {
      const r = DB.duplicateProduct(p.id);
      if (!r.ok) { UI.toast(r.error, "warn"); return; }
      UI.toast("Produto duplicado.", "ok"); m.close(); draw();
    });
    root.querySelector("#ep_delete").addEventListener("click", () => {
      if (!confirm(`Excluir o produto "${p.name}"?`)) return;
      const r = DB.deleteProduct(p.id);
      if (!r.ok) { UI.toast(r.error, "warn"); return; }
      UI.toast("Produto removido.", "ok"); m.close(); draw();
    });
  }

  function recipeRowHtml(r, idx, ings) {
    return `<tr>${recipeRowInner(r, ings)}</tr>`;
  }
  function recipeRowInner(r, ings) {
    const cur = ings.find(i => i.id === r.ing) || ings[0] || { unit: "", cost: 0 };
    return `
      <td><select class="select rc_ing">${ings.map(i => `<option value="${i.id}" ${i.id===r.ing?"selected":""}>${i.name}</option>`).join("")}</select></td>
      <td class="num"><input class="input rc_qty" type="number" step="0.001" min="0" value="${r.qty}"/></td>
      <td class="muted rc_unit">${cur.unit}</td>
      <td class="num rc_cost">${fmt.money(cur.cost * (r.qty || 0))}</td>
      <td><button class="btn btn-sm rc_del" type="button">×</button></td>`;
  }
  function bindRowRemove(tr) {
    const del = tr.querySelector(".rc_del");
    if (del) del.addEventListener("click", () => { tr.remove(); });
    const sel = tr.querySelector(".rc_ing");
    const qty = tr.querySelector(".rc_qty");
    const upd = () => {
      const ings = DB.get("ingredients") || [];
      const ing = ings.find(i => i.id === sel.value);
      if (!ing) return;
      tr.querySelector(".rc_unit").textContent = ing.unit;
      tr.querySelector(".rc_cost").textContent = fmt.money(ing.cost * (parseFloat(qty.value) || 0));
    };
    sel && sel.addEventListener("change", upd);
    qty && qty.addEventListener("input", upd);
  }
  function readRecipe(root) {
    const rows = root.querySelectorAll("#recipeTable tbody tr");
    const out = [];
    rows.forEach(tr => {
      const sel = tr.querySelector(".rc_ing");
      const qty = tr.querySelector(".rc_qty");
      if (!sel || !qty) return;
      out.push({ ing: sel.value, qty: parseFloat(qty.value) || 0 });
    });
    return out;
  }
  function escapeHtml(s) { return String(s || "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;" }[c])); }

  draw();
});
