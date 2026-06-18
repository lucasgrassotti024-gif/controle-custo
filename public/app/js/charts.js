/* CHARTS — minimal SVG charts (no deps) */
(function () {
  function lineChart(container, data, opts = {}) {
    const w = container.clientWidth || 600;
    const h = opts.height || 220;
    const pad = { t: 16, r: 16, b: 26, l: 36 };
    if (!Array.isArray(data) || !data.length) {
      container.innerHTML = `<div style="padding:32px;text-align:center;color:var(--text-muted);font-size:13px">Sem dados suficientes para o gráfico.</div>`;
      return;
    }
    const max = Math.max(...data.map(d => d.v)) * 1.1 || 1;
    const min = 0;
    const xStep = (w - pad.l - pad.r) / Math.max(1, data.length - 1);
    const yScale = v => h - pad.b - ((v - min) / (max - min)) * (h - pad.t - pad.b);
    const points = data.map((d, i) => [pad.l + i * xStep, yScale(d.v)]);
    const path = points.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
    const area = path + ` L ${points[points.length-1][0]} ${h - pad.b} L ${points[0][0]} ${h - pad.b} Z`;
    const ticks = 4;
    const ylines = [];
    for (let i = 0; i <= ticks; i++) {
      const v = min + (max - min) * (i / ticks);
      const y = yScale(v);
      ylines.push(`<line x1="${pad.l}" x2="${w - pad.r}" y1="${y}" y2="${y}" stroke="currentColor" stroke-opacity=".06"/>`);
      ylines.push(`<text x="${pad.l - 8}" y="${y + 3}" text-anchor="end" font-size="10" fill="currentColor" fill-opacity=".5">${formatTick(v)}</text>`);
    }
    const xlabels = data.map((d, i) => {
      if (data.length > 14 && i % Math.ceil(data.length / 7) !== 0) return "";
      return `<text x="${pad.l + i * xStep}" y="${h - 8}" text-anchor="middle" font-size="10" fill="currentColor" fill-opacity=".5">${d.l}</text>`;
    }).join("");

    container.innerHTML = `
      <svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}" style="overflow:visible">
        <defs>
          <linearGradient id="g1" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stop-color="currentColor" stop-opacity=".18"/>
            <stop offset="100%" stop-color="currentColor" stop-opacity="0"/>
          </linearGradient>
        </defs>
        ${ylines.join("")}
        <path d="${area}" fill="url(#g1)"/>
        <path d="${path}" fill="none" stroke="currentColor" stroke-width="1.8"/>
        ${points.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="2.5" fill="var(--surface)" stroke="currentColor" stroke-width="1.5"/>`).join("")}
        ${xlabels}
      </svg>`;
  }

  function barChart(container, data, opts = {}) {
    const w = container.clientWidth || 600;
    const h = opts.height || 220;
    const pad = { t: 16, r: 16, b: 26, l: 36 };
    if (!Array.isArray(data) || !data.length) {
      container.innerHTML = `<div style="padding:32px;text-align:center;color:var(--text-muted);font-size:13px">Sem dados suficientes para o gráfico.</div>`;
      return;
    }
    const max = Math.max(...data.map(d => d.v)) * 1.15 || 1;
    const bw = (w - pad.l - pad.r) / data.length;
    const bars = data.map((d, i) => {
      const bh = ((d.v / max)) * (h - pad.t - pad.b);
      const x = pad.l + i * bw + bw * 0.18;
      const y = h - pad.b - bh;
      return `<rect x="${x}" y="${y}" width="${bw * 0.64}" height="${bh}" rx="3" fill="currentColor" fill-opacity=".85"/>
              <text x="${x + bw*0.32}" y="${h - 8}" text-anchor="middle" font-size="10" fill="currentColor" fill-opacity=".5">${d.l}</text>`;
    }).join("");
    container.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}">${bars}</svg>`;
  }

  function sparkline(container, data, color) {
    const w = container.clientWidth || 80;
    const h = container.clientHeight || 32;
    if (!Array.isArray(data) || !data.length) {
      container.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="100%" height="100%"></svg>`;
      return;
    }
    const max = Math.max(...data) || 1;
    const min = Math.min(...data);
    const step = w / Math.max(1, data.length - 1);
    const pts = data.map((v, i) => [i * step, h - ((v - min) / (max - min || 1)) * h]);
    const d = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
    container.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="100%" height="100%">
      <path d="${d}" fill="none" stroke="${color || "currentColor"}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`;
  }

  function donut(container, segments, opts = {}) {
    const size = opts.size || 160;
    const r = size / 2 - 14;
    const cx = size / 2, cy = size / 2;
    const total = segments.reduce((s, x) => s + x.v, 0) || 1;
    let acc = 0;
    const arcs = segments.map((s, i) => {
      const a0 = (acc / total) * Math.PI * 2 - Math.PI / 2;
      acc += s.v;
      const a1 = (acc / total) * Math.PI * 2 - Math.PI / 2;
      const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
      const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
      const large = a1 - a0 > Math.PI ? 1 : 0;
      return `<path d="M ${x0} ${y0} A ${r} ${r} 0 ${large} 1 ${x1} ${y1}" fill="none" stroke="${s.c || "currentColor"}" stroke-width="14" stroke-linecap="butt"/>`;
    }).join("");
    const center = opts.center || "";
    container.innerHTML = `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">
      ${arcs}
      <text x="${cx}" y="${cy - 2}" text-anchor="middle" font-size="11" fill="currentColor" fill-opacity=".5">Total</text>
      <text x="${cx}" y="${cy + 16}" text-anchor="middle" font-size="15" font-weight="600" fill="currentColor">${center}</text>
    </svg>`;
  }

  function formatTick(v) {
    if (Math.abs(v) >= 1000) return (v/1000).toFixed(v >= 10000 ? 0 : 1) + "k";
    return Math.round(v);
  }

  window.Charts = { lineChart, barChart, sparkline, donut };
})();
