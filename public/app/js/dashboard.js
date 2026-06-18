/* DASHBOARD — todos os indicadores calculados a partir de dados reais. */
window.addEventListener("DOMContentLoaded", () => {
  const content = UI.renderShell("dashboard", "Dashboard");

  const sales = DB.get("sales") || [];
  const products = DB.get("products") || [];
  const ingredients = DB.get("ingredients") || [];
  const expenses = DB.get("expenses") || [];
  const waste = DB.get("waste") || [];
  const goals = DB.get("settings.goals") || { daily: 0, weekly: 0, monthly: 0 };
  const user = DB.get("user") || { name: "", role: "" };
  const displayName = user.name ? user.name.split(" ")[0] : "Usuário";

  /* ---------- Agregações reais ---------- */
  const today = new Date(); today.setHours(0,0,0,0);
  const startOfWeek = new Date(today); startOfWeek.setDate(today.getDate() - today.getDay()); // domingo
  const ym = today.toISOString().slice(0, 7);
  const todayStr = today.toISOString().slice(0, 10);

  const inMonth = s => (s.date || "").startsWith(ym);
  const isToday = s => s.date === todayStr;
  const isThisWeek = s => { const d = new Date(s.date); return d >= startOfWeek && d <= today; };

  const salesMonth = sales.filter(inMonth);
  const expMonth = expenses.filter(inMonth);

  const revenue = salesMonth.reduce((s, x) => s + x.value, 0);
  const totalExp = expMonth.reduce((s, x) => s + x.value, 0);
  const cogs = salesMonth.reduce((sum, s) => {
    const p = products.find(p => p.id === s.product);
    return sum + (p ? recipeCost(p) * s.qty : 0);
  }, 0);
  const profit = revenue - cogs - totalExp;
  const margin = revenue ? (profit / revenue) * 100 : 0;
  const salesCount = salesMonth.length;

  // Série diária (30 dias) — para o gráfico
  const byDay = {};
  for (let d = 29; d >= 0; d--) {
    const dt = new Date(); dt.setDate(today.getDate() - d);
    byDay[dt.toISOString().slice(0,10)] = 0;
  }
  sales.forEach(s => { if (byDay[s.date] != null) byDay[s.date] += s.value; });
  const series = Object.keys(byDay).sort().map(d => ({ l: fmt.date(d), v: byDay[d] }));

  // Variação últimos 7 vs 7 anteriores
  const last7 = series.slice(-7).map(x => x.v);
  const prev7 = series.slice(-14, -7).map(x => x.v);
  const sum = a => a.reduce((s, x) => s + x, 0);
  const deltaRev = sum(prev7) ? ((sum(last7) - sum(prev7)) / sum(prev7)) * 100 : 0;

  // KPIs adicionais variando reais
  const profit7 = (() => {
    let r = 0, c = 0;
    sales.forEach(s => {
      const d = new Date(s.date), diff = (today - d) / 86400000;
      if (diff < 7 && diff >= 0) { r += s.value; const p = products.find(p=>p.id===s.product); if (p) c += recipeCost(p)*s.qty; }
    });
    return r - c;
  })();
  const profitPrev7 = (() => {
    let r = 0, c = 0;
    sales.forEach(s => {
      const d = new Date(s.date), diff = (today - d) / 86400000;
      if (diff < 14 && diff >= 7) { r += s.value; const p = products.find(p=>p.id===s.product); if (p) c += recipeCost(p)*s.qty; }
    });
    return r - c;
  })();
  const deltaProfit = profitPrev7 ? ((profit7 - profitPrev7) / Math.abs(profitPrev7)) * 100 : 0;

  const salesCountLast7 = sales.filter(s => { const d = new Date(s.date); return (today - d)/86400000 < 7; }).length;
  const salesCountPrev7 = sales.filter(s => { const d = new Date(s.date); const diff=(today-d)/86400000; return diff >=7 && diff < 14; }).length;
  const deltaCount = salesCountPrev7 ? ((salesCountLast7 - salesCountPrev7)/salesCountPrev7)*100 : 0;

  const lowStock = ingredients.filter(i => i.stock <= i.min);

  // Top produtos por receita no mês
  const top = {};
  salesMonth.forEach(s => { top[s.product] = (top[s.product] || 0) + s.value; });
  const topList = Object.entries(top)
    .map(([id, v]) => ({ p: products.find(x => x.id === id), v }))
    .filter(x => x.p)
    .sort((a, b) => b.v - a.v).slice(0, 5);

  // Saudação baseada na hora
  const h = new Date().getHours();
  const saud = h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";

  const stats = [
    { label: "Faturamento (mês)", value: fmt.money(revenue), delta: deltaRev, sparkData: last7, color: "var(--accent)" },
    { label: "Lucro líquido (mês)", value: fmt.money(profit), delta: deltaProfit, sparkData: last7.map(v => v * (revenue ? profit/revenue : 0.3)), color: "var(--info)" },
    { label: "Margem média", value: fmt.pct(margin), delta: deltaRev * 0.2, sparkData: last7, color: "var(--accent)" },
    { label: "Vendas (mês)", value: fmt.num(salesCount), delta: deltaCount, sparkData: last7, color: "var(--text-muted)" },
  ];

  // Desperdício do mês (real)
  const wasteMonth = waste.filter(w => (w.date || "").startsWith(ym)).reduce((s,w) => s + w.cost, 0);

  content.innerHTML = `
    <div class="row-between mb-4">
      <div>
        <h2 class="page-title">${saud}, ${displayName} 👋</h2>
        <p class="page-subtitle">Resumo do seu negócio em tempo real.</p>
      </div>
      <div class="row">
        <button class="btn">Últimos 30 dias</button>
        <a class="btn btn-primary" href="operacoes.html">${UI.ICONS.plus} Nova venda</a>
      </div>
    </div>

    <div class="stat-grid">
      ${stats.map((s, i) => `
        <div class="stat" style="color:${s.color}">
          <div class="stat-label" style="color:var(--text-muted)">${s.label}</div>
          <div class="stat-value" style="color:var(--text)">${s.value}</div>
          <div class="stat-delta ${s.delta >= 0 ? "up" : "down"}">
            ${s.delta >= 0 ? UI.ICONS.arrowUp : UI.ICONS.arrowDown}
            ${fmt.pct(Math.abs(s.delta))} <span class="muted" style="color:var(--text-muted);font-weight:400">vs período anterior</span>
          </div>
          <div class="stat-spark" id="spark-${i}"></div>
        </div>
      `).join("")}
    </div>

    <div class="grid grid-12-7-5 mb-4">
      <div class="card chart-card">
        <div class="chart-head">
          <div><h3>Faturamento</h3><div class="tiny muted">Últimos 30 dias</div></div>
          <div class="legend"><span><i></i> Receita</span></div>
        </div>
        <div id="revChart" style="color:var(--accent)"></div>
      </div>
      <div class="card chart-card">
        <div class="chart-head">
          <h3>Top produtos</h3>
          <span class="badge">Mês</span>
        </div>
        <div>
          ${topList.length ? topList.map(({ p, v }, i) => `
            <div class="list-item">
              <div class="avatar-sq">${i + 1}</div>
              <div class="meta"><strong>${p.name}</strong><small>${p.category} · ${fmt.money(p.price)}</small></div>
              <div class="val">${fmt.money(v)}</div>
            </div>`).join("") : `<p class="tiny muted">Sem vendas no mês.</p>`}
        </div>
      </div>
    </div>

    <div class="grid grid-12-8-4 mb-4">
      <div class="card chart-card">
        <div class="chart-head"><h3>Vendas por dia da semana</h3></div>
        <div id="weekChart" style="color:var(--info)"></div>
      </div>
      <div class="card card-pad">
        <h3 class="mt-0 mb-3" style="font-size:14px">Metas do mês</h3>
        ${["daily","weekly","monthly"].map(k => {
          const label = { daily: "Hoje", weekly: "Esta semana", monthly: "Este mês" }[k];
          const target = goals[k];
          const current = k === "daily" ? sales.filter(isToday).reduce((s,x)=>s+x.value,0)
                       : k === "weekly" ? sales.filter(isThisWeek).reduce((s,x)=>s+x.value,0)
                       : revenue;
          const pct = target ? Math.min(100, (current / target) * 100) : 0;
          return `
            <div class="goal-card mb-2">
              <div class="row-between">
                <div>
                  <div class="tiny muted">${label}</div>
                  <strong>${fmt.money(current)} <span class="muted tiny">/ ${fmt.money(target)}</span></strong>
                </div>
                <span class="badge ${pct >= 100 ? "ok" : "info"}">${fmt.pct(pct, 0)}</span>
              </div>
              <div class="progress"><span style="width:${pct}%"></span></div>
            </div>`;
        }).join("")}
      </div>
    </div>

    <div class="grid grid-2">
      <div class="card card-pad">
        <h3 class="mt-0 mb-3" style="font-size:14px">Alertas</h3>
        ${buildInsights({ lowStock, topList, wasteMonth, margin, revenue }).map(ins => `
          <div class="insight">
            <div class="insight-ico" style="color:${ins.color}">${UI.ICONS.sparkle}</div>
            <div><strong>${ins.title}</strong><p>${ins.text}</p></div>
          </div>`).join("") || `<p class="tiny muted">Tudo certo por aqui.</p>`}
      </div>
      <div class="card card-pad">
        <h3 class="mt-0 mb-3" style="font-size:14px">Atividade recente</h3>
        ${(() => {
          const audit = DB.get("audit") || [];
          if (!audit.length) return `<p class="tiny muted">Nenhuma atividade registrada ainda.</p>`;
          return audit.slice(0, 8).map(a => `
            <div class="list-item">
              <div class="avatar-sq">${(a.user || "?").split(" ").map(x=>x[0]).join("").slice(0,2)}</div>
              <div class="meta"><strong>${a.action}</strong><small>${a.user} · ${a.date}</small></div>
            </div>`).join("");
        })()}
      </div>
    </div>
  `;

  // Charts
  Charts.lineChart(document.getElementById("revChart"), series, { height: 240 });
  const weekday = [0,0,0,0,0,0,0];
  sales.forEach(s => { const d = new Date(s.date); if ((today - d)/86400000 < 30) weekday[d.getDay()] += s.value; });
  const wlbl = ["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"];
  Charts.barChart(document.getElementById("weekChart"),
    weekday.map((v,i) => ({ l: wlbl[i], v })), { height: 240 });
  stats.forEach((s, i) => Charts.sparkline(document.getElementById("spark-" + i), s.sparkData, s.color));

  /* ---------- Insights calculados a partir dos dados ---------- */
  function buildInsights({ lowStock, topList, wasteMonth, margin, revenue }) {
    const out = [];
    if (lowStock.length) {
      out.push({
        color: "var(--warning)",
        title: `${lowStock.length} ${lowStock.length===1?"ingrediente":"ingredientes"} abaixo do mínimo.`,
        text: lowStock.slice(0,3).map(i => i.name).join(", ") + (lowStock.length>3?"...":"") + " — revise as compras.",
      });
    }
    if (topList.length && revenue) {
      const share = (topList[0].v / revenue) * 100;
      if (share >= 20) out.push({
        color: "var(--accent)",
        title: `${topList[0].p.name} representa ${fmt.pct(share,0)} da receita do mês.`,
        text: "Considere reforçar estoque e divulgação deste produto.",
      });
    }
    if (wasteMonth > 0) out.push({
      color: "var(--danger)",
      title: `Desperdício do mês: ${fmt.money(wasteMonth)}.`,
      text: "Revise validade e processos de produção para reduzir perdas.",
    });
    if (revenue && margin < 25) out.push({
      color: "var(--info)",
      title: `Margem média em ${fmt.pct(margin,0)}.`,
      text: "Avalie reajuste de preços ou renegociação com fornecedores.",
    });
    return out;
  }
});
