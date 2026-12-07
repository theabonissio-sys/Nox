/* VitaHub: sequência, nível e medalhas do hub. Só lê os dados de cada área; nada sai do aparelho. */
const Hub = (() => {
  'use strict';
  const read = key => { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; } };
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const back = n => { const d = new Date(); d.setDate(d.getDate() - n); return iso(d); };
  const dow = d => new Date(`${d}T12:00:00`).getDay();
  const sum = (list, f) => (Array.isArray(list) ? list : []).reduce((a, x) => a + (Number(f(x)) || 0), 0);
  const AREAS = [['sono', 'Sono'], ['agua', 'Água'], ['treino', 'Treino'], ['comida', 'Comida']];

  /* o que cada dia teve: marcou a área (registro) e bateu a meta (resultado) */
  const days = sleep => {
    const aqua = read('aqua'), gym = read('academia'), food = read('saude'), out = {};
    const D = d => (out[d] = out[d] || {});
    sleep.forEach(r => { const x = D(r.date); x.sono = 1; x.minutes = r.minutes; if (r.minutes >= r.goal) x.sonoHit = 1; });
    Object.entries(aqua.days || {}).forEach(([d, v]) => {
      const total = sum(v?.log, l => l.ml);
      if (total > 0) { const x = D(d); x.agua = 1; x.ml = total; if (total >= (Number(v.goal || aqua.goal) || 2000)) x.aguaHit = 1; }
    });
    Object.entries(gym.log || {}).forEach(([d, l]) => {
      const items = gym.week?.[dow(d)]?.items || [], done = items.filter(it => l?.[it.key]?.done).length;
      if (done) { const x = D(d); x.treino = 1; x.series = done; if (done === items.length) x.treinoHit = 1; }
    });
    (gym.walks || []).forEach(w => { const x = D(w.date); x.treino = 1; x.walk = (x.walk || 0) + (Number(w.m) || 0); if (x.walk >= 1000) x.treinoHit = 1; });
    Object.entries(food.log || {}).forEach(([d, meals]) => {
      if (!Array.isArray(meals) || !meals.length) return;
      const x = D(d), kcal = sum(meals, m => m.kcal);
      x.comida = 1; x.kcal = kcal;
      const goal = typeof Calc !== 'undefined' && Calc.valid(food.profile) ? Calc.plan(food.profile, Calc.gym(gym, dow(d))).kcal : 0;
      if (goal && kcal >= goal * .85 && kcal <= goal * 1.15) x.comidaHit = 1;
    });
    return out;
  };
  const active = x => !!x && AREAS.some(([k]) => x[k]);
  const count = x => (x ? AREAS.filter(([k]) => x[k]).length : 0);

  const streaks = map => {
    // a sequência só quebra quando passa um dia inteiro sem nada
    let now = 0, start = active(map[back(0)]) ? 0 : 1;
    while (active(map[back(start + now)])) now++;
    const dates = Object.keys(map).filter(d => active(map[d])).sort();
    let best = 0, run = 0, prev = null;
    dates.forEach(d => {
      run = prev && (new Date(`${d}T12:00:00`) - new Date(`${prev}T12:00:00`)) / 864e5 === 1 ? run + 1 : 1;
      best = Math.max(best, run); prev = d;
    });
    return { now, best, today: active(map[back(0)]) };
  };

  const TITLES = ['Iniciante', 'Em ritmo', 'Constante', 'Disciplinado', 'Imparável', 'Lenda'];
  const level = xp => {
    let n = 1;
    while (50 * (n + 1) * n <= xp) n++;
    const from = 50 * n * (n - 1), to = 50 * (n + 1) * n;
    return { n, title: TITLES[Math.min(n, TITLES.length) - 1], xp, from, to, pct: (xp - from) / (to - from) };
  };
  const points = map => Object.values(map).reduce((a, x) => a + AREAS.reduce((s, [k]) => s + (x[k] ? 5 : 0) + (x[`${k}Hit`] ? 20 : 0), 0) + (count(x) === 4 ? 20 : 0), 0);

  const TIER = { bronze: '#d99358', prata: '#c3ccda', ouro: '#f4c542' };
  const MEDALS = [
    { id: 's3', name: 'Embalo', desc: '3 dias seguidos usando o VitaHub.', tier: 'bronze', target: 3, n: c => c.best },
    { id: 's7', name: 'Semana cheia', desc: '7 dias seguidos usando o VitaHub.', tier: 'prata', target: 7, n: c => c.best },
    { id: 's30', name: 'Hábito de ferro', desc: '30 dias seguidos usando o VitaHub.', tier: 'ouro', target: 30, n: c => c.best },
    { id: 'z7', name: 'Noites de meta', desc: '7 noites dormindo a sua meta.', tier: 'bronze', target: 7, n: c => c.hits.sono },
    { id: 'z20', name: 'Sono de campeão', desc: '20 noites dormindo a sua meta.', tier: 'ouro', target: 20, n: c => c.hits.sono },
    { id: 'a5', name: 'Hidratado', desc: 'Meta de água batida em 5 dias.', tier: 'bronze', target: 5, n: c => c.hits.agua },
    { id: 'a20', name: 'Maré cheia', desc: 'Meta de água batida em 20 dias.', tier: 'prata', target: 20, n: c => c.hits.agua },
    { id: 't3', name: 'Treino em dia', desc: '3 dias de treino completo ou caminhada de 1 km.', tier: 'bronze', target: 3, n: c => c.hits.treino },
    { id: 't12', name: 'Máquina', desc: '12 dias de treino completo ou caminhada de 1 km.', tier: 'prata', target: 12, n: c => c.hits.treino },
    { id: 'c7', name: 'Prato certo', desc: '7 dias comendo perto da sua meta de calorias.', tier: 'prata', target: 7, n: c => c.hits.comida },
    { id: 'm5', name: 'Dia multiárea', desc: '5 dias usando 3 ou mais áreas.', tier: 'bronze', target: 5, n: c => c.multi },
    { id: 'm7', name: 'Dia completo', desc: '7 dias usando as 4 áreas.', tier: 'ouro', target: 7, n: c => c.full },
  ];

  const compute = sleep => {
    const map = days(sleep), st = streaks(map), hits = {};
    AREAS.forEach(([k]) => { hits[k] = Object.values(map).filter(x => x[`${k}Hit`]).length; });
    const c = { best: st.best, hits, multi: Object.values(map).filter(x => count(x) >= 3).length, full: Object.values(map).filter(x => count(x) === 4).length };
    const medals = MEDALS.map(m => ({ ...m, color: TIER[m.tier], have: Math.min(m.target, m.n(c)), done: m.n(c) >= m.target }));
    const xp = points(map);
    // resumo dos últimos 7 dias
    const week = Array.from({ length: 7 }, (_, i) => ({ date: back(6 - i), ...(map[back(6 - i)] || {}) }));
    return { map, streak: st, level: level(xp), medals, week, next: medals.filter(m => !m.done).sort((a, b) => b.have / b.target - a.have / a.target)[0] || null };
  };
  /* fogo da sequência: chama que balança sem parar e faíscas subindo (apagado quando não há sequência) */
  const flame = (on = true) => `<span class="fire ${on ? '' : 'off'}" aria-hidden="true"><svg viewBox="0 0 48 64"><path class="f1" d="M24 2C26 14 42 22 42 40a18 18 0 01-36 0C6 30 12 24 16 18c2 6 5 8 7 8-1-8-1-16 1-24z"/><path class="f2" d="M24 26c1 7 10 11 10 20a10 10 0 01-20 0c0-5 3-8 5-11 1 3 3 4 4 4-1-4-1-8 1-13z"/></svg>${on ? [[8, 0, 0], [26, 1, .55], [38, -1, 1.1], [16, 1, 1.65], [32, 0, 2.2], [22, -1, .3]].map(([x, s, t], i) => `<i class="sp" style="--x:${x}px;--s:${s};--t:${t}s;--k:${i % 3}"></i>`).join('') : ''}</span>`;
  return { compute, AREAS, iso, back, flame };
})();
