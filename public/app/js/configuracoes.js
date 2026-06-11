/* CONFIGURAÇÕES */
window.addEventListener("DOMContentLoaded", () => {
  const content = UI.renderShell("configuracoes", "Configurações");
  const tabs = [
    { key: "geral", label: "Geral" },
    { key: "usuarios", label: "Usuários" },
    { key: "tema", label: "Aparência" },
    { key: "dados", label: "Dados & Backup" },
    { key: "audit", label: "Auditoria" },
  ];
  let active = "geral";

  function renderGeral() {
    const s = DB.get("settings");
    return `
      <div class="card card-pad">
        <h3 class="mt-0 mb-4" style="font-size:14px">Dados do negócio</h3>
        <div class="grid grid-2">
          <div class="field"><label>Nome do negócio</label><input class="input" id="cf_brand" value="${s.brand}"/></div>
          <div class="field"><label>Tagline</label><input class="input" id="cf_tag" value="${s.tagline}"/></div>
          <div class="field"><label>Moeda</label><select class="select" disabled><option>Real (BRL)</option></select></div>
          <div class="field"><label>Unidade padrão</label><select class="select"><option>kg, L, un</option></select></div>
        </div>
        <div class="row mt-4"><button class="btn btn-primary" id="saveGeneral">Salvar alterações</button></div>
      </div>`;
  }

  function renderUsuarios() {
    const users = [
      { name: "Marina Costa", role: "Proprietária", email: "marina@savor.com", perm: "Total" },
      { name: "Lucas Tavares", role: "Atendente", email: "lucas@savor.com", perm: "Operações" },
      { name: "Renata Lopes", role: "Cozinha", email: "renata@savor.com", perm: "Produção · Estoque" },
    ];
    return `
      <div class="card"><div class="card-header"><h3>Equipe</h3><button class="btn btn-primary btn-sm">${UI.ICONS.plus} Convidar</button></div>
        <div class="table-wrap"><table class="table"><thead><tr><th>Nome</th><th>Cargo</th><th>Email</th><th>Permissões</th></tr></thead><tbody>
          ${users.map(u => `<tr><td><strong>${u.name}</strong></td><td>${u.role}</td><td class="muted">${u.email}</td><td><span class="badge info">${u.perm}</span></td></tr>`).join("")}
        </tbody></table></div>
      </div>`;
  }

  function renderTema() {
    const cur = UI.getTheme();
    const opts = [
      { v: "light", label: "Claro", desc: "Interface limpa para uso diurno" },
      { v: "dark", label: "Escuro", desc: "Reduz cansaço visual à noite" },
      { v: "auto", label: "Automático", desc: "Segue a preferência do sistema" },
    ];
    return `
      <div class="card card-pad">
        <h3 class="mt-0 mb-3" style="font-size:14px">Tema</h3>
        <div class="grid grid-3">
          ${opts.map(o => `
            <label class="card card-pad" style="cursor:pointer;border-color:${cur===o.v?'var(--text)':'var(--border)'}">
              <div class="row-between mb-2">
                <strong style="font-size:13px">${o.label}</strong>
                <input type="radio" name="theme" value="${o.v}" ${cur===o.v?"checked":""}/>
              </div>
              <div class="tiny muted">${o.desc}</div>
            </label>`).join("")}
        </div>
      </div>`;
  }

  function renderDados() {
    return `
      <div class="grid grid-2">
        <div class="card card-pad">
          <h3 class="mt-0 mb-2" style="font-size:14px">Exportar</h3>
          <p class="tiny muted mb-3">Baixe seus dados em CSV ou JSON.</p>
          <div class="row"><button class="btn" id="exportJson">Exportar JSON</button><button class="btn">Exportar CSV</button></div>
        </div>
        <div class="card card-pad">
          <h3 class="mt-0 mb-2" style="font-size:14px">Resetar dados</h3>
          <p class="tiny muted mb-3">Restaura o sistema com dados de exemplo.</p>
          <button class="btn" id="resetData" style="color:var(--danger);border-color:var(--danger)">Resetar tudo</button>
        </div>
      </div>`;
  }

  function renderAudit() {
    return `
      <div class="card"><div class="table-wrap">
        <table class="table"><thead><tr><th>Data</th><th>Usuário</th><th>Ação</th></tr></thead>
          <tbody>${DB.get("audit").map(a => `<tr><td>${a.date}</td><td>${a.user}</td><td>${a.action}</td></tr>`).join("")}</tbody>
        </table>
      </div></div>`;
  }

  function draw() {
    let body = "";
    if (active === "geral") body = renderGeral();
    else if (active === "usuarios") body = renderUsuarios();
    else if (active === "tema") body = renderTema();
    else if (active === "dados") body = renderDados();
    else body = renderAudit();
    content.innerHTML = `
      <div class="mb-4"><h2 class="page-title">Configurações</h2><p class="page-subtitle">Gerencie sua conta, equipe, tema e backups.</p></div>
      <div class="tabs">${tabs.map(t => `<button class="tab ${t.key===active?'active':''}" data-tab="${t.key}">${t.label}</button>`).join("")}</div>
      ${body}
    `;
    content.querySelectorAll(".tab").forEach(t => t.addEventListener("click", () => { active = t.dataset.tab; draw(); }));

    if (active === "geral") {
      document.getElementById("saveGeneral").addEventListener("click", () => {
        const d = DB.load();
        d.settings.brand = document.getElementById("cf_brand").value;
        d.settings.tagline = document.getElementById("cf_tag").value;
        DB.save(); UI.toast("Configurações salvas.", "ok");
        setTimeout(() => location.reload(), 600);
      });
    }
    if (active === "tema") {
      content.querySelectorAll('input[name="theme"]').forEach(r => {
        r.addEventListener("change", () => { UI.setTheme(r.value); UI.toast("Tema atualizado.", "ok"); draw(); });
      });
    }
    if (active === "dados") {
      document.getElementById("exportJson").addEventListener("click", () => {
        const blob = new Blob([JSON.stringify(DB.load(), null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url; a.download = "savor-backup.json"; a.click();
        UI.toast("Backup exportado.", "ok");
      });
      document.getElementById("resetData").addEventListener("click", () => {
        if (confirm("Tem certeza? Todos os dados serão restaurados ao padrão.")) {
          DB.reset(); UI.toast("Dados resetados.", "ok"); setTimeout(() => location.reload(), 600);
        }
      });
    }
  }
  draw();
});
