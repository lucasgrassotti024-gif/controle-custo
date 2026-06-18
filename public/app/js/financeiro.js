/* FINANCEIRO — fluxo, despesas, contas, metas (cálculos reais) */
window.addEventListener("DOMContentLoaded", () => {
  const content = UI.renderShell("financeiro", "Financeiro");
  const tabs = [
    { key: "fluxo", label: "Fluxo de caixa" },
    { key: "saidas", label: "Despesas" },
    { key: "contas", label: "Contas a pagar/receber" },
    { key: "metas", label: "Metas" },
  ];
  let active = "fluxo";

  function header() {
    return `
      <div class="row-between mb-4">
        <div>
          <h2 class="page-title">Financeiro</h2>
          <p class="page-subtitle">Entradas, saídas, fluxo de caixa e previsão.</p>
        </div>
        <button class="btn btn-primary" id="addExp">${UI.ICONS.plus} Nova despesa</button>
      </div>
      <div class="tabs">${tabs.map(t => `<button class="tab ${t.key===active?'active':''}" data-tab="${t.key}">${t.label}</button>`).join("")}</div>
    `;
  }

  function renderFluxo() {
    const sales = DB.get("sales") || [];
    const expenses = DB.get("expenses") || [];
    const totalIn = sales.reduce((s,x)=>s+x.value,0);
    const totalOut = expenses.reduce((s,x)=>s+x.value,0);
    // Previsão simples: média diária dos últimos 30 dias * 30
    const today = new Date(); today.setHours(0,0,0,0);
    const inLast30 = sales.filter(s => (today - new Date(s.date))/86400000 < 30).reduce((s,x)=>s+x.value,0);
    const outLast30 = expenses.filter(e => (today - new Date(e.date))/86400000 < 30).reduce((s,x)=>s+x.value,0);
    const forecast = inLast30 - outLast30;

    return `
      <div class="stat-grid">
        <div class="stat" style="color:var(--accent)"><div class="stat-label" style="color:var(--text-muted)">Entradas</div><div class="stat-value" style="color:var(--text)">${fmt.money(totalIn)}</div></div>
        <div class="stat" style="color:var(--danger)"><div class="stat-label" style="color:var(--text-muted)">Saídas</div><div class="stat-value" style="color:var(--text)">${fmt.money(totalOut)}</div></div>
        <div class="stat"><div class="stat-label">Saldo</div><div class="stat-value">${fmt.money(totalIn - totalOut)}</div></div>
        <div class="stat"><div class="stat-label">Previsão próximo mês</div><div class="stat-value">${fmt.money(forecast)}</div><div class="stat-delta ${forecast>=0?"up":"down"}">${forecast>=0?UI.ICONS.arrowUp:UI.ICONS.arrowDown} baseado em 30d</div></div>
      </div>
      <div class="card chart-card">
        <div class="chart-head"><h3>Fluxo de caixa</h3><div class="legend"><span><i style="background:var(--accent)"></i> Entradas</span><span><i style="background:var(--danger)"></i> Saídas</span></div></div>
        <div id="flowChart" style="color:var(--accent)"></div>
      </div>`;
  }

  function renderSaidas() {
    const exps = (DB.get("expenses") || []).slice().sort((a,b) => (b.date||"").localeCompare(a.date||""));
    return `
      <div class="card"><div class="table-wrap">
        <table class="table"><thead><tr>
          <th>Data</th><th>Categoria</th><th>Tipo</th><th>Obs.</th><th class="num">Valor</th>
        </tr></thead><tbody>
          ${exps.length ? exps.map(e => `<tr>
            <td>${fmt.date(e.date)}</td>
            <td><strong>${e.category}</strong></td>
            <td><span class="badge ${e.fixed ? 'info' : ''}">${e.fixed ? 'Fixa' : 'Variável'}</span></td>
            <td class="muted">${e.note || '—'}</td>
            <td class="num">${fmt.money(e.value)}</td>
          </tr>`).join("") : `<tr><td colspan="5" class="muted tiny" style="text-align:center;padding:24px">Nenhuma despesa registrada ainda.</td></tr>`}
        </tbody></table>
      </div></div>`;
  }

  function renderContas() {
    // Contas a pagar = despesas fixas projetadas; a receber = média de vendas (simplificado e real-based)
    const exps = (DB.get("expenses") || []).filter(e => e.fixed);
    const todayStr = new Date().toISOString().slice(0,10);
    const items = exps.map(e => ({
      type: "Pagar", who: e.category + (e.note ? " · " + e.note : ""),
      due: e.date, val: e.value, status: e.date >= todayStr ? "pendente" : "vencido"
    }));
    return `
      <div class="card"><div class="table-wrap">
        <table class="table"><thead><tr>
          <th>Tipo</th><th>Descrição</th><th>Vencimento</th><th>Status</th><th class="num">Valor</th>
        </tr></thead><tbody>
          ${items.length ? items.map(i => `<tr>
            <td><span class="badge ${i.type === 'Receber' ? 'ok' : 'warn'}">${i.type}</span></td>
            <td>${i.who}</td>
            <td>${fmt.date(i.due)}</td>
            <td><span class="badge">${i.status}</span></td>
            <td class="num">${fmt.money(i.val)}</td>
          </tr>`).join("") : `<tr><td colspan="5" class="muted tiny" style="text-align:center;padding:24px">Sem contas registradas.</td></tr>`}
        </tbody></table>
      </div></div>`;
  }

  function renderMetas() {
    const goals = DB.get("settings.goals") || { daily: 0, weekly: 0, monthly: 0 };
    const sales = DB.get("sales") || [];
    const today = new Date(); today.setHours(0,0,0,0);
    const startWeek = new Date(today); startWeek.setDate(today.getDate() - today.getDay());
    const ym = today.toISOString().slice(0,7);
    const cur = {
      daily: sales.filter(s => s.date === today.toISOString().slice(0,10)).reduce((s,x)=>s+x.value,0),
      weekly: sales.filter(s => new Date(s.date) >= startWeek).reduce((s,x)=>s+x.value,0),
      monthly: sales.filter(s => (s.date||"").startsWith(ym)).reduce((s,x)=>s+x.value,0),
    };
    return `
      <div class="grid grid-3">
        ${Object.entries(goals).map(([k, v]) => {
          const label = { daily: "Meta diária", weekly: "Meta semanal", monthly: "Meta mensal" }[k];
          const pct = v ? Math.min(100, (cur[k] / v) * 100) : 0;
          return `<div class="card card-pad">
            <div class="tiny muted">${label}</div>
            <div class="stat-value">${fmt.money(v)}</div>
            <div class="tiny muted mt-1">Atual: <strong>${fmt.money(cur[k])}</strong></div>
            <div class="progress mt-2"><span style="width:${pct}%"></span></div>
            <div class="tiny muted mt-2">${fmt.pct(pct,0)} alcançado</div>
          </div>`;
        }).join("")}
      </div>`;
  }

  function draw() {
    let body = "";
    if (active === "fluxo") body = renderFluxo();
    else if (active === "saidas") body = renderSaidas();
    else if (active === "contas") body = renderContas();
    else body = renderMetas();
    content.innerHTML = header() + body;
    content.querySelectorAll(".tab").forEach(t => t.addEventListener("click", () => { active = t.dataset.tab; draw(); }));
    document.getElementById("addExp").addEventListener("click", () => {
      UI.modal({
        title: "Nova despesa",
        body: `<div class="grid grid-2">
          <div class="field"><label>Categoria</label><input class="input" id="ne_cat"/></div>
          <div class="field"><label>Valor</label><input class="input" type="number" id="ne_val" step="0.01" min="0"/></div>
          <div class="field"><label>Tipo</label><select class="select" id="ne_fix"><option value="false">Variável</option><option value="true">Fixa</option></select></div>
          <div class="field"><label>Data</label><input class="input" type="date" id="ne_date" value="${new Date().toISOString().slice(0,10)}"/></div>
          <div class="field" style="grid-column:1/-1"><label>Observação</label><input class="input" id="ne_note"/></div>
        </div>`,
        primary: "Registrar",
        onPrimary: (root) => {
          const r = DB.addExpense({
            category: root.querySelector("#ne_cat").value,
            value: parseFloat(root.querySelector("#ne_val").value),
            fixed: root.querySelector("#ne_fix").value === "true",
            date: root.querySelector("#ne_date").value,
            note: root.querySelector("#ne_note").value,
          });
          if (!r.ok) { UI.toast(r.error, "warn"); return false; }
          UI.toast("Despesa registrada.", "ok"); draw();
        }
      });
    });
    if (active === "fluxo") {
      const sales = DB.get("sales") || [];
      const byDay = {};
      sales.forEach(s => byDay[s.date] = (byDay[s.date] || 0) + s.value);
      const series = Object.keys(byDay).sort().map(d => ({ l: fmt.date(d), v: byDay[d] }));
      Charts.lineChart(document.getElementById("flowChart"), series, { height: 260 });
    }
  }
  draw();
});
