/* OPERAÇÕES — Vendas, Compras, Produção e Caixa
 * Toda mutação passa pelas funções centrais DB.* (regras de negócio).
 */
window.addEventListener("DOMContentLoaded", () => {
  const content = UI.renderShell("operacoes", "Operações");
  const tabs = [
    { key: "vendas", label: "Vendas" },
    { key: "compras", label: "Compras" },
    { key: "producao", label: "Produção" },
    { key: "caixa", label: "Caixa" },
  ];
  let active = "vendas";

  function header() {
    return `
      <div class="row-between mb-4">
        <div>
          <h2 class="page-title">Operações</h2>
          <p class="page-subtitle">Centralize vendas, compras, produção e caixa em um só lugar.</p>
        </div>
        <button class="btn btn-primary" id="quickAction">${UI.ICONS.plus} ${
          active === "vendas" ? "Nova venda" :
          active === "compras" ? "Nova compra" :
          active === "producao" ? "Nova produção" : "Movimentar caixa"
        }</button>
      </div>
      <div class="tabs">
        ${tabs.map(t => `<button class="tab ${t.key === active ? "active" : ""}" data-tab="${t.key}">${t.label}</button>`).join("")}
      </div>
    `;
  }

  /* ---------- VENDAS ---------- */
  function renderVendas() {
    const sales = (DB.get("sales") || []).slice(-30).reverse();
    const products = DB.get("products") || [];
    return `
      <div class="card">
        <div class="table-wrap">
          <table class="table">
            <thead><tr>
              <th>Data</th><th>Produto</th><th class="num">Qtde</th><th>Pagamento</th><th class="num">Valor</th>
            </tr></thead>
            <tbody>
              ${sales.length ? sales.map(s => {
                const p = products.find(x => x.id === s.product);
                return `<tr>
                  <td>${fmt.date(s.date)}</td>
                  <td>${p ? p.name : s.product}</td>
                  <td class="num">${s.qty}</td>
                  <td><span class="badge">${s.payment}</span></td>
                  <td class="num">${fmt.money(s.value)}</td>
                </tr>`;
              }).join("") : `<tr><td colspan="5" class="muted tiny" style="text-align:center;padding:24px">Nenhuma venda registrada ainda.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>`;
  }

  /* ---------- COMPRAS ---------- */
  function renderCompras() {
    const purchases = DB.get("purchases") || [];
    const ings = DB.get("ingredients") || [];
    return `
      <div class="card">
        <div class="card-header"><h3>Histórico de compras</h3></div>
        <div class="table-wrap">
          <table class="table">
            <thead><tr>
              <th>Data</th><th>Ingrediente</th><th>Fornecedor</th>
              <th class="num">Qtde</th><th class="num">Custo unit.</th><th class="num">Total</th>
            </tr></thead>
            <tbody>
              ${purchases.length ? purchases.map(p => `<tr>
                <td>${fmt.date(p.date)}</td>
                <td><strong>${p.ingName}</strong></td>
                <td class="muted">${p.supplier}</td>
                <td class="num">${p.qty}</td>
                <td class="num">${fmt.money(p.unitCost)}</td>
                <td class="num">${fmt.money(p.total)}</td>
              </tr>`).join("") : `<tr><td colspan="6" class="muted tiny" style="text-align:center;padding:24px">Sem compras registradas. Use "Nova compra" para iniciar.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
      <div class="card mt-4">
        <div class="card-header"><h3>Última compra por ingrediente</h3></div>
        <div class="table-wrap">
          <table class="table">
            <thead><tr><th>Última compra</th><th>Ingrediente</th><th>Fornecedor</th><th class="num">Custo atual</th><th class="num">Estoque</th></tr></thead>
            <tbody>
              ${ings.map(i => `<tr>
                <td>${fmt.date(i.lastBuy)}</td>
                <td>${i.name}</td>
                <td class="muted">${i.supplier}</td>
                <td class="num">${fmt.money(i.cost)} / ${i.unit}</td>
                <td class="num">${i.stock} ${i.unit}</td>
              </tr>`).join("")}
            </tbody>
          </table>
        </div>
      </div>`;
  }

  /* ---------- PRODUÇÃO ---------- */
  function renderProducao() {
    const prod = (DB.get("production") || []).slice().reverse();
    const products = DB.get("products") || [];
    return `
      <div class="card">
        <div class="table-wrap">
          <table class="table">
            <thead><tr>
              <th>Data</th><th>Produto</th><th class="num">Qtde</th><th class="num">Custo</th><th class="num">Unitário</th>
            </tr></thead>
            <tbody>
              ${prod.length ? prod.map(p => {
                const prd = products.find(x => x.id === p.product);
                return `<tr>
                  <td>${fmt.date(p.date)}</td>
                  <td>${prd ? prd.name : p.product}</td>
                  <td class="num">${p.qty}</td>
                  <td class="num">${fmt.money(p.cost)}</td>
                  <td class="num">${fmt.money(p.cost / p.qty)}</td>
                </tr>`;
              }).join("") : `<tr><td colspan="5" class="muted tiny" style="text-align:center;padding:24px">Sem produções registradas.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>`;
  }

  /* ---------- CAIXA ---------- */
  function renderCaixa() {
    const c = DB.get("cash") || { status: "fechado" };
    const s = DB.cashSummary();
    const history = DB.get("cashHistory") || [];
    const ops = DB.get("cashOps") || [];
    const open = c.status === "aberto";
    return `
      <div class="grid grid-2">
        <div class="card card-pad">
          <div class="row-between mb-3">
            <h3 class="mt-0" style="font-size:14px">Caixa atual</h3>
            <span class="badge ${open ? "ok" : ""}">${c.status}</span>
          </div>
          <div class="stat-value">${fmt.money(s.expected)}</div>
          <div class="tiny muted mb-3">
            ${open ? `Aberto em ${c.openedAt} · Saldo inicial ${fmt.money(s.open)}` : "Caixa fechado"}
          </div>
          <div class="row">
            ${open
              ? `<button class="btn" id="suprimentoBtn">Suprimento</button>
                 <button class="btn" id="sangriaBtn">Sangria</button>
                 <button class="btn btn-primary" id="closeCash">Fechar caixa</button>`
              : `<button class="btn btn-primary" id="openCash">Abrir caixa</button>`}
          </div>
        </div>
        <div class="card card-pad">
          <h3 class="mt-0 mb-3" style="font-size:14px">Vendas do dia por pagamento</h3>
          <div class="list-item"><div class="avatar-sq">P</div><div class="meta"><strong>Pix</strong><small>${fmt.money(s.byPay.pix)}</small></div><div class="val">${fmt.money(s.byPay.pix)}</div></div>
          <div class="list-item"><div class="avatar-sq">C</div><div class="meta"><strong>Cartão</strong><small>${fmt.money(s.byPay.cartao)}</small></div><div class="val">${fmt.money(s.byPay.cartao)}</div></div>
          <div class="list-item"><div class="avatar-sq">$</div><div class="meta"><strong>Dinheiro</strong><small>${fmt.money(s.byPay.dinheiro)}</small></div><div class="val">${fmt.money(s.byPay.dinheiro)}</div></div>
          <div class="list-item"><div class="avatar-sq" style="color:var(--accent)">+</div><div class="meta"><strong>Suprimentos</strong></div><div class="val">${fmt.money(s.suprimentos)}</div></div>
          <div class="list-item"><div class="avatar-sq" style="color:var(--danger)">−</div><div class="meta"><strong>Sangrias</strong></div><div class="val">${fmt.money(s.sangrias)}</div></div>
        </div>
      </div>

      ${ops.length ? `
      <div class="card mt-4">
        <div class="card-header"><h3>Movimentações deste caixa</h3></div>
        <div class="table-wrap"><table class="table">
          <thead><tr><th>Hora</th><th>Tipo</th><th>Obs.</th><th class="num">Valor</th></tr></thead>
          <tbody>${ops.slice().reverse().map(o => `<tr>
            <td>${o.time}</td>
            <td><span class="badge ${o.type==='sangria'?'warn':'ok'}">${o.type}</span></td>
            <td class="muted">${o.note || "—"}</td>
            <td class="num">${fmt.money(o.value)}</td>
          </tr>`).join("")}</tbody>
        </table></div>
      </div>` : ""}

      <div class="card mt-4">
        <div class="card-header"><h3>Histórico de fechamentos</h3></div>
        <div class="table-wrap"><table class="table">
          <thead><tr><th>Fechado em</th><th class="num">Inicial</th><th class="num">Vendas</th><th class="num">Esperado</th><th class="num">Contado</th><th class="num">Diferença</th></tr></thead>
          <tbody>${history.length ? history.slice(0,15).map(h => `<tr>
            <td>${h.closedAt}</td>
            <td class="num">${fmt.money(h.open)}</td>
            <td class="num">${fmt.money(h.sales)}</td>
            <td class="num">${fmt.money(h.expected)}</td>
            <td class="num">${fmt.money(h.counted)}</td>
            <td class="num" style="color:${h.diff===0?'var(--text)':h.diff>0?'var(--accent)':'var(--danger)'}">${fmt.money(h.diff)}</td>
          </tr>`).join("") : `<tr><td colspan="6" class="muted tiny" style="text-align:center;padding:24px">Nenhum fechamento ainda.</td></tr>`}</tbody>
        </table></div>
      </div>`;
  }

  function draw() {
    let body = "";
    if (active === "vendas") body = renderVendas();
    else if (active === "compras") body = renderCompras();
    else if (active === "producao") body = renderProducao();
    else body = renderCaixa();
    content.innerHTML = header() + body;
    content.querySelectorAll(".tab").forEach(t => {
      t.addEventListener("click", () => { active = t.dataset.tab; draw(); });
    });
    document.getElementById("quickAction").addEventListener("click", quickAction);
    if (active === "caixa") bindCaixa();
  }

  function bindCaixa() {
    const open = (DB.get("cash") || { status: "fechado" }).status === "aberto";
    if (!open) {
      document.getElementById("openCash").addEventListener("click", () => {
        UI.modal({
          title: "Abrir caixa",
          body: `<div class="field"><label>Saldo inicial (dinheiro em caixa)</label>
            <input class="input" type="number" id="oc_val" step="0.01" value="0"/></div>`,
          primary: "Abrir caixa",
          onPrimary: (root) => {
            const v = parseFloat(root.querySelector("#oc_val").value);
            const r = DB.openCash({ open: isNaN(v) ? 0 : v });
            if (!r.ok) { UI.toast(r.error, "warn"); return false; }
            UI.toast("Caixa aberto.", "ok"); draw();
          }
        });
      });
    } else {
      document.getElementById("suprimentoBtn").addEventListener("click", () => cashMoveModal("suprimento"));
      document.getElementById("sangriaBtn").addEventListener("click", () => cashMoveModal("sangria"));
      document.getElementById("closeCash").addEventListener("click", () => {
        const s = DB.cashSummary();
        UI.modal({
          title: "Fechar caixa",
          body: `
            <div class="tiny muted mb-2">Esperado em dinheiro</div>
            <div class="stat-value mb-3">${fmt.money(s.expected)}</div>
            <div class="field"><label>Valor contado (dinheiro)</label>
              <input class="input" type="number" id="cc_count" step="0.01" value="${s.expected}"/></div>
            <div class="field"><label>Observação</label><input class="input" id="cc_note" placeholder="Opcional"/></div>`,
          primary: "Fechar caixa",
          onPrimary: (root) => {
            const counted = parseFloat(root.querySelector("#cc_count").value);
            if (isNaN(counted) || counted < 0) { UI.toast("Valor contado inválido.", "warn"); return false; }
            const r = DB.closeCash({ counted, note: root.querySelector("#cc_note").value });
            if (!r.ok) { UI.toast(r.error, "warn"); return false; }
            UI.toast("Caixa fechado.", "ok"); draw();
          }
        });
      });
    }
  }
  function cashMoveModal(type) {
    UI.modal({
      title: type === "sangria" ? "Sangria" : "Suprimento",
      body: `
        <div class="field"><label>Valor</label><input class="input" type="number" id="cm_val" step="0.01"/></div>
        <div class="field"><label>Observação</label><input class="input" id="cm_note" placeholder="Opcional"/></div>`,
      primary: "Confirmar",
      onPrimary: (root) => {
        const v = parseFloat(root.querySelector("#cm_val").value);
        if (isNaN(v) || v <= 0) { UI.toast("Valor inválido.", "warn"); return false; }
        const r = DB.cashMove({ type, value: v, note: root.querySelector("#cm_note").value });
        if (!r.ok) { UI.toast(r.error, "warn"); return false; }
        UI.toast("Movimentação registrada.", "ok"); draw();
      }
    });
  }

  /* ---------- Quick actions ---------- */
  function quickAction() {
    if (active === "vendas") return openVendaModal();
    if (active === "compras") return openCompraModal();
    if (active === "producao") return openProducaoModal();
    return cashMoveModal("suprimento");
  }

  function openVendaModal() {
    const products = DB.get("products") || [];
    if (!products.length) {
      UI.modal({ title: "Nova venda", body: `<p class="tiny muted">Nenhum produto cadastrado ainda. Cadastre ao menos um produto antes de registrar uma venda.</p>`, primary: null });
      return;
    }
    UI.modal({
      title: "Nova venda",
      body: `
        <div class="field mb-3"><label>Produto</label>
          <select class="select" id="m_prod">${products.map(p=>`<option value="${p.id}">${p.name} — ${fmt.money(p.price)}</option>`).join("")}</select>
        </div>
        <div class="grid grid-2">
          <div class="field"><label>Quantidade</label><input class="input" id="m_qty" type="number" value="1" min="1" step="1"/></div>
          <div class="field"><label>Pagamento</label><select class="select" id="m_pay"><option value="pix">Pix</option><option value="cartao">Cartão</option><option value="dinheiro">Dinheiro</option></select></div>
        </div>`,
      primary: "Registrar venda",
      onPrimary: (root) => {
        const productId = root.querySelector("#m_prod").value;
        const qty = parseInt(root.querySelector("#m_qty").value);
        const payment = root.querySelector("#m_pay").value;
        if (!qty || qty <= 0) { UI.toast("Quantidade inválida.", "warn"); return false; }
        const r = DB.addSale({ productId, qty, payment });
        if (!r.ok) {
          if (r.missing) {
            UI.toast("Estoque insuficiente: " + r.missing.map(m => `${m.name} (precisa ${m.need}${m.unit || ""}, tem ${m.have})`).join(", "), "warn");
          } else UI.toast(r.error || "Erro ao registrar venda.", "warn");
          return false;
        }
        UI.toast("Venda registrada e estoque atualizado.", "ok"); draw();
      }
    });
  }

  function openCompraModal() {
    const ings = DB.get("ingredients") || [];
    if (!ings.length) {
      UI.modal({ title: "Nova compra", body: `<p class="tiny muted">Nenhum ingrediente cadastrado. Cadastre ingredientes antes de registrar compras.</p>`, primary: null });
      return;
    }
    UI.modal({
      title: "Nova compra",
      body: `
        <div class="field mb-3"><label>Ingrediente</label>
          <select class="select" id="co_ing">${ings.map(i=>`<option value="${i.id}">${i.name} (${i.unit})</option>`).join("")}</select>
        </div>
        <div class="grid grid-2">
          <div class="field"><label>Quantidade</label><input class="input" type="number" id="co_qty" value="1" step="0.01" min="0"/></div>
          <div class="field"><label>Custo unitário</label><input class="input" type="number" id="co_cost" step="0.01" min="0"/></div>
        </div>
        <div class="field"><label>Fornecedor</label><input class="input" id="co_sup" placeholder="Opcional"/></div>
        <div class="field"><label>Observação</label><input class="input" id="co_note" placeholder="Opcional"/></div>
        <p class="tiny muted mt-2">A despesa é criada automaticamente no Financeiro.</p>`,
      primary: "Registrar compra",
      onPrimary: (root) => {
        const r = DB.addPurchase({
          ingId: root.querySelector("#co_ing").value,
          qty: parseFloat(root.querySelector("#co_qty").value),
          unitCost: parseFloat(root.querySelector("#co_cost").value),
          supplier: root.querySelector("#co_sup").value,
          note: root.querySelector("#co_note").value,
        });
        if (!r.ok) { UI.toast(r.error, "warn"); return false; }
        UI.toast("Compra registrada · estoque e financeiro atualizados.", "ok"); draw();
      }
    });
  }

  function openProducaoModal() {
    const products = DB.get("products") || [];
    if (!products.length) {
      UI.modal({ title: "Nova produção", body: `<p class="tiny muted">Nenhum produto cadastrado. Cadastre um produto antes de registrar produção.</p>`, primary: null });
      return;
    }
    UI.modal({
      title: "Nova produção",
      body: `
        <div class="field mb-3"><label>Produto</label>
          <select class="select" id="pp_prod">${products.map(p=>`<option value="${p.id}">${p.name}</option>`).join("")}</select>
        </div>
        <div class="field"><label>Quantidade produzida</label><input class="input" id="pp_qty" type="number" value="10" min="1" step="1"/></div>
        <p class="tiny muted mt-2">Os ingredientes da ficha técnica serão consumidos do estoque.</p>`,
      primary: "Registrar produção",
      onPrimary: (root) => {
        const r = DB.addProduction({
          productId: root.querySelector("#pp_prod").value,
          qty: parseInt(root.querySelector("#pp_qty").value),
        });
        if (!r.ok) {
          if (r.missing) UI.toast("Estoque insuficiente: " + r.missing.map(m => `${m.name} (precisa ${m.need}${m.unit||""}, tem ${m.have})`).join(", "), "warn");
          else UI.toast(r.error, "warn");
          return false;
        }
        UI.toast(`Produção registrada · custo ${fmt.money(r.production.cost)}.`, "ok");
        draw();
      }
    });
  }

  draw();
});
