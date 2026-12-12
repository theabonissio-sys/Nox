/* VitaHub: conquistas do hub (sequência, nível, medalhas e resumo da semana). */
(async () => {
  'use strict';
  ICONS.flame = ICONS.flame || 'M12 3c1 4 6 6 6 11a6 6 0 01-12 0c0-3 2-4 3-6 1 2 2 2 2 2s1-4 1-7z';
  ICONS.drop = ICONS.drop || 'M12 3s-7 7.500-7 12a7 7 0 0014 0c0-4.500-7-12-7-12z';
  const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  let records = [];
  try { await DB.open(); records = (await DB.load()).records; } catch { /* segue sem o sono */ }
  const H = Hub.compute(records), v = document.getElementById('view');
  const L = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
  const TIERN = { bronze: 1, prata: 2, ouro: 3 };
  const medal = (m, big) => `<div class="medal ${m.done ? 'on' : ''} ${big ? 'big' : ''}" title="${esc(m.desc)}"><span class="disc">${Medal.svg({ tier: TIERN[m.tier], num: m.target, on: m.done, band: Medal.NAMES[TIERN[m.tier]] })}</span><small>${esc(m.name)}</small>${big ? '' : `<em>${m.done ? 'Conquistada' : `${m.have}/${m.target}`}</em>`}</div>`;
  const kcalAvg = (() => { const d = H.week.filter(x => x.kcal); return d.length ? Math.round(d.reduce((a, x) => a + x.kcal, 0) / d.length) : 0; })();
  const sum = {
    noites: H.week.filter(x => x.sono).length, metaSono: H.week.filter(x => x.sonoHit).length,
    agua: H.week.filter(x => x.aguaHit).length, treino: H.week.filter(x => x.treino).length,
  };
  const risk = H.streak.now > 0 && !H.streak.today;
  const lv = H.level, nx = H.next;
  v.innerHTML = `<header class="top"><div><p>Seu progresso</p><h1>Conquistas</h1></div><a class="brand" href="index.html">‹ VITAHUB</a></header>
    <section class="card streak"><div class="big"><span class="fl">${Hub.flame(H.streak.now > 0)}</span><b>${H.streak.now}</b><small>${H.streak.now === 1 ? 'dia seguido' : 'dias seguidos'}</small></div>
      <div class="wk">${H.week.map(d => `<span class="${d.sono || d.agua || d.treino || d.comida ? 'on' : ''} ${d.date === Hub.back(0) ? 'today' : ''}"><i></i><small>${L[new Date(`${d.date}T12:00:00`).getDay()]}</small></span>`).join('')}</div>
      <p class="note">${risk ? `Registre qualquer coisa hoje para manter sua sequência${H.streak.now > 1 ? ` de ${H.streak.now} dias` : ''}.` : H.streak.now ? 'Sequência em dia. Volte amanhã.' : 'Registre algo hoje para começar uma sequência.'} Melhor sequência: ${H.streak.best}.</p></section>
    <section class="card lvl"><div class="row between"><div><small class="muted">Nível ${lv.n}</small><h2>${lv.title}</h2></div><b class="xpn">${lv.xp} XP</b></div><div class="bar"><i style="width:${lv.pct * 100}%"></i></div><p class="note">Faltam ${lv.to - lv.xp} XP para o nível ${lv.n + 1}. Registrar rende 5 XP por área; bater a meta rende mais 20; usar as 4 áreas no mesmo dia, mais 20.</p></section>
    ${nx ? `<section class="card next"><small class="muted">Próxima medalha</small><div class="row">${medal(nx, true)}<div class="grow"><h3>${esc(nx.name)}</h3><p class="muted">${esc(nx.desc)}</p></div></div><div class="bar" style="--c:${nx.color}"><i style="width:${nx.have / nx.target * 100}%"></i></div><p class="note"><b>${nx.target - nx.have === 1 ? 'Falta 1' : `Faltam ${nx.target - nx.have}`}</b> · ${nx.have} de ${nx.target}</p></section>` : '<section class="card"><h3>Todas as medalhas conquistadas</h3></section>'}
    <h2 class="sec">Medalhas <span class="muted">${H.medals.filter(m => m.done).length} de ${H.medals.length}</span></h2>
    <div class="mgrid">${H.medals.map(m => medal(m)).join('')}</div>
    <section class="card wsum"><h3>Sua semana</h3>
      <div class="rows"><div><small>Noites registradas</small><b>${sum.noites}</b></div><div><small>Noites na meta</small><b>${sum.metaSono}</b></div><div><small>Dias com meta de água</small><b>${sum.agua}</b></div><div><small>Dias com treino</small><b>${sum.treino}</b></div><div><small>Média de calorias</small><b>${kcalAvg ? kcalAvg.toLocaleString('pt-BR') : '—'}</b></div></div>
      <button class="btn primary block" id="share">Compartilhar minha semana</button></section>`;

  const toast = t => { const el = document.getElementById('toast'); el.textContent = t; el.className = 'show'; setTimeout(() => { el.className = ''; }, 2200); };
  document.getElementById('share').onclick = () => {
    const ds = H.streak.now;
    Share.open({ spec: { theme: 'violet', kicker: 'Minha semana', num: { text: String(ds), unit: ds === 1 ? 'dia seguido' : 'dias seguidos' }, title: `Nível ${lv.n} · ${lv.title}`, sub: `${sum.metaSono} noites na meta de sono, ${sum.agua} dias com meta de água e ${sum.treino} de treino.`, stats: [{ v: sum.metaSono, l: 'Noites na meta' }, { v: sum.agua, l: 'Dias de água' }, { v: sum.treino, l: 'Treinos' }], cta: 'Consegue me alcançar?' },
      text: `Minha semana no VitaHub: ${ds} ${ds === 1 ? 'dia seguido' : 'dias seguidos'}.`, name: 'minha-semana-vitahub' });
  };
})();
