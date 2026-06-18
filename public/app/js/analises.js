/* ANÁLISES — insights e tendências calculadas a partir dos dados reais. */
window.addEventListener("DOMContentLoaded", () => {
  const content = UI.renderShell("analises", "Análises");
  const sales = DB.get("sales") || [];
  const products = DB.get("products") || [];
  const customers = DB.get("customers") || [];
  const waste = DB.get("waste") || [];
  const ingredients = DB.get("ingredients") || [];

  // Lucro por produto (real)
  const profitPP = {};
  sales.forEach(s => {
    const p = products.find(x => x.id === s.product);
    if (!p) return;
    profitPP[s.product] = (profitPP[s.product] || 0) + productMargin(p).margin * s.qty;
  });
  const profitList = Object.entries(profitPP).map(([id, v]) => ({
    p: products.find(x => x.id === id), v
  })).filter(x => x.p).sort((a,b) => b.v - a.v);
  const totalProfit = profitList.reduce((s,x) => s + x.v, 0);

  // Vendas por semana (últimas 4 semanas reais)
  const byWeek = [0,0,0,0];
  const today = new Date();
  sales.forEach(s => {
    const d = new Date(s.date);
    const diff = Math.floor((today - d) / (86400000 * 7));
    if (diff >= 0 && diff < 4) byWeek[3 - diff] += s.value;
  });

  // Insights dinâmicos
  const insights = [];
  if (profitList.length && totalProfit > 0) {
    const top = profitList[0];
    const share = (top.v / totalProfit) * 100;
    insights.push({ color: "var(--accent)",
      title: `${top.p.name} representa ${fmt.pct(share,0)} do lucro total.`,
      text: "Recomendação: ampliar divulgação e considerar combo." });
  }
  const low = ingredients.filter(i => i.stock <= i.min);
  if (low.length) insights.push({ color: "var(--warning)",
    title: `${low.length} ingrediente(s) abaixo do estoque mínimo.`,
    text: low.slice(0,3).map(i => i.name).join(", ") + " — afeta a produção." });
  const wasteMonth = waste.filter(w => (w.date||"").startsWith(today.toISOString().slice(0,7)));
  if (wasteMonth.length) insights.push({ color: "var(--danger)",
    title: `Desperdício do mês: ${fmt.money(wasteMonth.reduce((s,w)=>s+w.cost,0))}.`,
    text: `${wasteMonth.length} registro(s) — revise validade e processos.` });
  if (byWeek[3] > 0 && byWeek[0] > 0) {
    const trend = ((byWeek[3] - byWeek[0]) / byWeek[0]) * 100;
    insights.push({ color: trend >= 0 ? "var(--info)" : "var(--warning)",
      title: `Tendência semanal: ${trend>=0?"+":""}${fmt.pct(trend,0)}.`,
      text: trend >= 0 ? "Vendas em crescimento nas últimas semanas." : "Vendas em queda — avalie ações comerciais." });
  }

  content.innerHTML = `
    <div class="row-between mb-4">
      <div>
        <h2 class="page-title">Análises</h2>
        <p class="page-subtitle">Padrões, tendências e insights inteligentes do seu negócio.</p>
      </div>
      <button class="btn">Exportar PDF</button>
    </div>

    <div class="grid grid-2 mb-4">
      <div class="card card-pad">
        <h3 class="mt-0 mb-3" style="font-size:14px">${UI.ICONS.sparkle} Insights automáticos</h3>
        ${insights.length ? insights.map(i => `
          <div class="insight"><div class="insight-ico" style="color:${i.color}">${UI.ICONS.sparkle}</div>
            <div><strong>${i.title}</strong><p>${i.text}</p></div></div>`).join("")
          : `<p class="tiny muted">Sem insights no momento — continue registrando operações.</p>`}
      </div>
      <div class="card card-pad">
        <h3 class="mt-0 mb-3" style="font-size:14px">Produtos mais lucrativos</h3>
        ${profitList.slice(0,5).map((it,i) => `
          <div class="list-item">
            <div class="avatar-sq">${i+1}</div>
            <div class="meta"><strong>${it.p.name}</strong><small>${it.p.category}</small></div>
            <div class="val" style="color:var(--accent)">${fmt.money(it.v)}</div>
          </div>`).join("") || `<p class="tiny muted">Sem vendas ainda.</p>`}
      </div>
    </div>

    <div class="grid grid-12-7-5 mb-4">
      <div class="card chart-card">
        <div class="chart-head"><h3>Evolução semanal das vendas</h3></div>
        <div id="weekTrend" style="color:var(--accent)"></div>
      </div>
      <div class="card card-pad">
        <h3 class="mt-0 mb-3" style="font-size:14px">Composição da receita</h3>
        <div style="display:flex;align-items:center;gap:18px;justify-content:center">
          <div id="donut"></div>
          <div>
            ${profitList.slice(0,4).map((it,i) => {
              const colors = ["var(--accent)", "var(--info)", "var(--warning)", "var(--text-muted)"];
              return `<div class="row tiny mb-2"><span class="dot" style="color:${colors[i]}"></span>&nbsp;${it.p.name}</div>`;
            }).join("")}
          </div>
        </div>
      </div>
    </div>

    <div class="grid grid-2">
      <div class="card card-pad">
        <h3 class="mt-0 mb-3" style="font-size:14px">Clientes VIP</h3>
        ${customers.sort((a,b)=>b.total-a.total).slice(0,5).map(c => `
          <div class="list-item">
            <div class="avatar-sq">${(c.name||"?").split(" ").map(x=>x[0]).join("").slice(0,2)}</div>
            <div class="meta"><strong>${c.name || "—"}</strong><small>${c.orders} pedidos · ticket médio ${fmt.money(c.total/c.orders)}</small></div>
            <span class="badge ${c.tier==='vip'?'ok':c.tier==='frequente'?'info':''}">${c.tier}</span>
          </div>`).join("")}
      </div>
      <div class="card card-pad">
        <h3 class="mt-0 mb-3" style="font-size:14px">Desperdício recente</h3>
        ${waste.length ? waste.slice(0,5).map(w => `
          <div class="list-item">
            <div class="avatar-sq" style="color:var(--danger)">${w.qty}</div>
            <div class="meta"><strong>${w.item}</strong><small>${w.reason} · ${fmt.date(w.date)}</small></div>
            <div class="val" style="color:var(--danger)">-${fmt.money(w.cost)}</div>
          </div>`).join("") : `<p class="tiny muted">Nenhum desperdício registrado.</p>`}
      </div>
    </div>
  `;

  Charts.lineChart(document.getElementById("weekTrend"),
    byWeek.map((v,i) => ({ l: `Sem ${i+1}`, v })), { height: 240 });

  const colors = ["var(--accent)", "var(--info)", "var(--warning)", "var(--text-muted)"];
  Charts.donut(document.getElementById("donut"),
    profitList.slice(0,4).map((it,i) => ({ v: it.v, c: colors[i] })),
    { center: fmt.money(totalProfit) }
  );
});
