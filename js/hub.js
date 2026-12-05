/* VitaHub: resumo do dia. Só lê os dados de cada área. */
(async () => {
  'use strict';
  // convites e atalhos antigos apontavam para cá: seguem para o Sono
  if (location.hash || location.search) return location.replace('sono.html' + location.search + location.hash);
  const card = (href, cls, ic, name, value, note, pct) => `<a class="card module ${cls}" href="${href}"><span class="stat-ico">${icon(ic)}</span><div class="grow"><small>${name}</small><b>${value}</b><small>${note}</small>${pct === null ? '' : `<div class="bar"><i style="width:${Math.min(100, pct * 100)}%"></i></div>`}</div>${icon('right')}</a>`;
  const water = () => {
    let s = {};
    try { s = JSON.parse(localStorage.getItem('aqua') || '{}'); } catch { /* sem dados */ }
    const day = s.days?.[Logic.today()], goal = Number(day?.goal || s.goal) || 2000;
    const total = (day?.log || []).reduce((a, l) => a + (Number(l.ml) || 0), 0);
    ICONS.drop = ICONS.drop || 'M12 3s-7 7.500-7 12a7 7 0 0014 0c0-4.500-7-12-7-12z';
    return card('agua/index.html', 'water', 'drop', 'Água', s.ok ? `${total} ml` : 'Começar', s.ok ? `Meta de hoje: ${goal} ml` : 'Comece a registrar', s.ok ? total / goal : null);
  };
  const gym = () => {
    let s = {};
    try { s = JSON.parse(localStorage.getItem('academia') || '{}'); } catch { /* sem dados */ }
    const p = s.week?.[new Date().getDay()], n = p?.items?.length || 0;
    const name = String(p?.name || (n ? 'Treino de hoje' : 'Sem treino')).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
    ICONS.dumbbell = ICONS.dumbbell || 'M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12';
    return card('academia/index.html', 'gym', 'dumbbell', 'Academia', name, n ? `${n} exercícios hoje` : 'Monte sua rotina', null);
  };
  let sleep = card('sono.html', '', 'moon', 'Sono', 'Abrir', 'Registre sua noite', null);
  try {
    await DB.open();
    const data = await DB.load();
    const last = [...data.records].sort((a, b) => a.date.localeCompare(b.date)).pop();
    if (last) sleep = card('sono.html', '', 'moon', 'Sono', Logic.fmtDur(last.minutes), `Último registro: ${last.date.slice(8)}/${last.date.slice(5, 7)}`, last.minutes / (last.goal || data.settings?.goal || 480));
  } catch { /* o cartão simples continua funcionando */ }
  const h = new Date().getHours();
  document.getElementById('view').innerHTML = `<header class="top"><div><p>${h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'}</p><h1>Seu hub</h1></div><span class="brand">VITAHUB</span></header><div class="logo"><img src="icons/logo.svg" alt="Logo VitaHub"></div>${sleep}${water()}${gym()}`;
  // no hub não há nada sendo digitado: versão nova entra na hora, sem botão
  if ('serviceWorker' in navigator) {
    const had = !!navigator.serviceWorker.controller;
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !reloaded) { reloaded = true; location.reload(); } });
    const apply = w => w && navigator.serviceWorker.controller && w.postMessage('nox-update');
    navigator.serviceWorker.register('sw.js').then(reg => {
      apply(reg.waiting);
      reg.addEventListener('updatefound', () => { const w = reg.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed') apply(w); }); });
      document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
    }).catch(() => {});
  }
})();
