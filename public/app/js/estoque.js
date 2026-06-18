/* ESTOQUE — listagem, compras (delegada), ajuste manual e histórico */
window.addEventListener("DOMContentLoaded", () => {
  const content = UI.renderShell("estoque", "Estoque");

  function draw() {
    const ings = DB.get("ingredients") || [];
    const low = ings.filter(i => i.stock <= i.min);
    const totalValue = ings.reduce((s, i) => s + i.stock * i.cost, 0);
    const movs = DB.get("stockMovements") || [];
    const waste = DB.get("waste") || [];

    // Desperdício do mês corrente
    const ym = new Date().toISOString().slice(0, 7);
    const wasteMonth = waste.filter(w => (w.date || "").startsWith(ym)).reduce((s, w) => s + w.cost, 0);

    content.innerHTML = `
      <div class="row-between mb-4">
        <div>
          <h2 class="page-title">Estoque</h2>
          <p class="page-subtitle">Controle automático de entradas, saídas, ajustes e desperdício.</p>
        </div>
        <div class="row">
          <button class="btn" id="addAdjust">Ajuste manual</button>
          <button class="btn" id="addWaste">Registrar desperdício</button>
          <button class="btn btn-primary" id="addStock">${UI.ICONS.plus} Entrada de estoque</button>
        </div>
      </div>

      <div class="stat-grid">
        <div class="stat"><div class="stat-label">Itens cadastrados</div><div class="stat-value">${ings.length}</div></div>
        <div class="stat"><div class="stat-label">Valor em estoque</div><div class="stat-value">${fmt.money(totalValue)}</div></div>
        <div class="stat" style="color:${low.length ? 'var(--warning)' : 'var(--accent)'}"><div class="stat-label" style="color:var(--text-muted)">Abaixo do mínimo</div><div class="stat-value" style="color:var(--text)">${low.length}</div><div class="stat-delta ${low.length ? 'down' : 'up'}">${low.length ? 'Reposição recomendada' : 'Tudo certo'}</div></div>
        <div class="stat"><div class="stat-label">Desperdício (mês)</div><div class="stat-value">${fmt.money(wasteMonth)}</div></div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3>Ingredientes</h3>
          <div class="search-input" style="max-width:240px">
            <span class="icon-search">${UI.ICONS.search}</span>
            <input id="filterStock" placeholder="Filtrar ingredientes..." />
          </div>
        </div>
        <div class="table-wrap">
          <table class="table" id="stockTable">
            <thead><tr>
              <th>Ingrediente</th><th>Fornecedor</th><th class="num">Estoque</th><th class="num">Mínimo</th><th class="num">Custo</th><th class="num">Valor total</th><th>Status</th>
            </tr></thead>
            <tbody>
              ${ings.length ? ings.map(i => {
                const status = i.stock <= i.min ? `<span class="badge warn"><i class="dot"></i> Baixo</span>`
                  : i.stock <= i.min * 1.5 ? `<span class="badge info"><i class="dot"></i> Atenção</span>`
                  : `<span class="badge ok"><i class="dot"></i> OK</span>`;
                return `<tr data-name="${i.name.toLowerCase()}">
                  <td><strong>${i.name}</strong></td>
                  <td class="muted">${i.supplier}</td>
                  <td class="num">${i.stock} ${i.unit}</td>
                  <td class="num muted">${i.min} ${i.unit}</td>
                  <td class="num">${fmt.money(i.cost)}</td>
                  <td class="num">${fmt.money(i.stock * i.cost)}</td>
                  <td>${status}</td>
                </tr>`;
              }).join("") : `<tr><td colspan="7" class="muted tiny" style="text-align:center;padding:24px">Nenhum ingrediente cadastrado ainda.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card mt-4">
        <div class="card-header"><h3>Histórico de movimentações</h3><span class="badge">${movs.length}</span></div>
        <div class="table-wrap">
          <table class="table">
            <thead><tr>
              <th>Quando</th><th>Ingrediente</th><th>Tipo</th><th>Motivo</th>
              <th class="num">Δ</th><th class="num">Antes</th><th class="num">Depois</th><th>Usuário</th>
            </tr></thead>
            <tbody>
              ${movs.length ? movs.slice(0, 50).map(m => `<tr>
                <td class="tiny">${m.time}</td>
                <td><strong>${m.ingName}</strong></td>
                <td><span class="badge ${m.type==='compra'?'ok':m.type==='ajuste'?'info':m.type==='desperdicio'?'warn':''}">${m.type}</span></td>
                <td class="muted">${m.reason || "—"}</td>
                <td class="num" style="color:${m.qty>=0?'var(--accent)':'var(--danger)'}">${m.qty>=0?"+":""}${m.qty}</td>
                <td class="num muted">${m.before}</td>
                <td class="num">${m.after}</td>
                <td class="muted">${m.user}</td>
              </tr>`).join("") : `<tr><td colspan="8" class="muted tiny" style="text-align:center;padding:24px">Sem movimentações ainda.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>

      <div class="grid grid-2 mt-4">
        <div class="card card-pad">
          <h3 class="mt-0 mb-3" style="font-size:14px">Desperdício recente</h3>
          ${waste.length ? waste.slice(0,5).map(w => `
            <div class="list-item">
              <div class="avatar-sq" style="color:var(--danger)">!</div>
              <div class="meta"><strong>${w.item}</strong><small>${w.reason} · ${fmt.date(w.date)}</small></div>
              <div class="val">${fmt.money(w.cost)}</div>
            </div>`).join("") : `<p class="tiny muted">Nenhum desperdício registrado.</p>`}
        </div>
        <div class="card card-pad">
          <h3 class="mt-0 mb-3" style="font-size:14px">Itens críticos</h3>
          ${low.length ? low.map(i => `
            <div class="list-item">
              <div class="avatar-sq" style="color:var(--warning)">${i.name[0]}</div>
              <div class="meta"><strong>${i.name}</strong><small>Mín. ${i.min}${i.unit} · atual ${i.stock}${i.unit}</small></div>
              <div class="val">${fmt.money(i.cost)}</div>
            </div>`).join("") : `<p class="tiny muted">Todos os ingredientes acima do mínimo.</p>`}
        </div>
      </div>
    `;

    document.getElementById("filterStock").addEventListener("input", (e) => {
      const q = e.target.value.toLowerCase();
      document.querySelectorAll("#stockTable tbody tr").forEach(tr => {
        tr.style.display = tr.dataset.name.includes(q) ? "" : "none";
      });
    });
    document.getElementById("addStock").addEventListener("click", openEntrada);
    document.getElementById("addAdjust").addEventListener("click", openAjuste);
    document.getElementById("addWaste").addEventListener("click", openWaste);
  }

  function openEntrada() {
    const ings = DB.get("ingredients") || [];
    if (!ings.length) {
      UI.modal({ title: "Entrada de estoque", body: `<p class="tiny muted">Nenhum ingrediente cadastrado. Cadastre ao menos um ingrediente antes de registrar uma entrada.</p>`, primary: null });
      return;
    }
    UI.modal({
      title: "Entrada de estoque (compra)",
      body: `
        <div class="field mb-3"><label>Ingrediente</label>
          <select class="select" id="es_ing">${ings.map(i=>`<option value="${i.id}">${i.name}</option>`).join("")}</select>
        </div>
        <div class="grid grid-2">
          <div class="field"><label>Quantidade</label><input class="input" type="number" id="es_qty" value="1" step="0.01" min="0"/></div>
          <div class="field"><label>Custo unitário</label><input class="input" type="number" id="es_cost" step="0.01" min="0"/></div>
        </div>
        <div class="field"><label>Fornecedor</label><input class="input" id="es_sup" placeholder="Opcional"/></div>
        <p class="tiny muted mt-2">Cria automaticamente a compra e a despesa correspondente.</p>`,
      primary: "Adicionar ao estoque",
      onPrimary: (root) => {
        const r = DB.addPurchase({
          ingId: root.querySelector("#es_ing").value,
          qty: parseFloat(root.querySelector("#es_qty").value),
          unitCost: parseFloat(root.querySelector("#es_cost").value),
          supplier: root.querySelector("#es_sup").value,
        });
        if (!r.ok) { UI.toast(r.error, "warn"); return false; }
        UI.toast("Entrada registrada.", "ok"); draw();
      }
    });
  }

  function openAjuste() {
    const ings = DB.get("ingredients") || [];
    if (!ings.length) {
      UI.modal({ title: "Ajuste manual de estoque", body: `<p class="tiny muted">Nenhum ingrediente cadastrado. Cadastre ao menos um ingrediente antes de ajustar o estoque.</p>`, primary: null });
      return;
    }
    UI.modal({
      title: "Ajuste manual de estoque",
      body: `
        <div class="field mb-3"><label>Ingrediente</label>
          <select class="select" id="aj_ing">${ings.map(i=>`<option value="${i.id}" data-stock="${i.stock}" data-unit="${i.unit}">${i.name} (atual ${i.stock}${i.unit})</option>`).join("")}</select>
        </div>
        <div class="grid grid-2">
          <div class="field"><label>Nova quantidade</label><input class="input" type="number" id="aj_qty" step="0.01" min="0"/></div>
          <div class="field"><label>Motivo (obrigatório)</label><input class="input" id="aj_reason" placeholder="Contagem física, perda, etc."/></div>
        </div>`,
      primary: "Aplicar ajuste",
      onPrimary: (root) => {
        const r = DB.adjustStock({
          ingId: root.querySelector("#aj_ing").value,
          newQty: parseFloat(root.querySelector("#aj_qty").value),
          reason: root.querySelector("#aj_reason").value,
        });
        if (!r.ok) { UI.toast(r.error, "warn"); return false; }
        UI.toast("Estoque ajustado.", "ok"); draw();
      }
    });
  }

  function openWaste() {
    const ings = DB.get("ingredients") || [];
    if (!ings.length) {
      UI.modal({ title: "Registrar desperdício", body: `<p class="tiny muted">Nenhum ingrediente cadastrado. Cadastre ao menos um ingrediente antes de registrar desperdício.</p>`, primary: null });
      return;
    }
    UI.modal({
      title: "Registrar desperdício",
      body: `
        <div class="field mb-3"><label>Ingrediente</label>
          <select class="select" id="w_ing">${ings.map(i=>`<option value="${i.id}" data-cost="${i.cost}" data-stock="${i.stock}" data-unit="${i.unit}">${i.name}</option>`).join("")}</select>
        </div>
        <div class="grid grid-2">
          <div class="field"><label>Quantidade descartada</label><input class="input" type="number" id="w_qty" step="0.01" min="0" value="1"/></div>
          <div class="field"><label>Motivo</label><input class="input" id="w_reason" placeholder="Vencimento, queimou..."/></div>
        </div>`,
      primary: "Registrar",
      onPrimary: (root) => {
        const sel = root.querySelector("#w_ing");
        const opt = sel.options[sel.selectedIndex];
        const qty = parseFloat(root.querySelector("#w_qty").value);
        const reason = root.querySelector("#w_reason").value;
        if (!qty || qty <= 0) { UI.toast("Quantidade inválida.", "warn"); return false; }
        if (!reason) { UI.toast("Motivo obrigatório.", "warn"); return false; }
        // Ajusta estoque com motivo de desperdício e registra na lista de desperdícios.
        const ing = (DB.get("ingredients") || []).find(i => i.id === sel.value);
        if (!ing) { UI.toast("Ingrediente inválido.", "warn"); return false; }
        if (ing.stock < qty) { UI.toast("Quantidade maior que o estoque disponível.", "warn"); return false; }
        const adj = DB.adjustStock({ ingId: sel.value, newQty: +(ing.stock - qty).toFixed(4), reason: "Desperdício: " + reason });
        if (!adj.ok) { UI.toast(adj.error, "warn"); return false; }
        DB.addWaste({ item: ing.name, qty, reason, cost: +(qty * ing.cost).toFixed(2) });
        UI.toast("Desperdício registrado.", "ok"); draw();
      }
    });
  }

  draw();
});
