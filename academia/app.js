/* VitaHub Academia: rotina por dia da semana e guia de aparelhos. Dados só no aparelho. */
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const DAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  const iso = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  ICONS.dumbbell = ICONS.dumbbell || 'M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12';

  let S = { week: {}, log: {} };
  const social = () => { Object.defineProperties(S, { me: { get: () => Social.id(), enumerable: false, configurable: true }, nick: { get: () => Social.nick(), set: v => Social.setNick(v), enumerable: false, configurable: true }, friends: { get: () => Social.friends(), set: v => Social.setFriends(v), enumerable: false, configurable: true } }); };
  try { S = { ...S, ...JSON.parse(localStorage.getItem('academia') || '{}') }; } catch { /* começa vazio */ }
  social();
  const save = () => { try { localStorage.setItem('academia', JSON.stringify(S)); } catch { toast('Não foi possível salvar'); } };

  let tab = 'hoje', day = new Date().getDay(), group = 'Todos', toastT, restT, shown;
  const toast = m => { const t = $('#toast'); t.textContent = m; t.className = 'show'; clearTimeout(toastT); toastT = setTimeout(() => { t.className = ''; }, 2400); };
  const plan = d => S.week[d] || { name: '', items: [] };
  const edit = d => (S.week[d] = S.week[d] || { name: '', items: [] });
  const info = it => EX.find(e => e.id === it.ex);
  const label = it => info(it)?.name || it.name || 'Exercício';
  const thumb = it => info(it) ? `<img src="img/${info(it).id}-0.jpg" alt="" loading="lazy">` : `<span class="stat-ico">${icon('dumbbell')}</span>`;
  const header = (title, sub) => `<header class="top"><div><p class="muted">${sub}</p><h1>${title}</h1></div><a class="brand" href="../index.html">‹ VITAHUB</a></header>`;
  const lastLoad = (key, before) => Object.keys(S.log).filter(d => d < before && S.log[d][key]?.load).sort().reverse().map(d => S.log[d][key].load)[0];

  const todayView = () => {
    const now = new Date(), d = now.getDay(), p = plan(d), date = iso(now), log = S.log[date] || {};
    const sub = now.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
    if (!p.items.length) {
      return header(p.name ? esc(p.name) : 'Sem treino hoje', sub) + `<section class="card empty">${icon('dumbbell')}<h3>${DAYS[d]} está livre</h3><p>Descanse, ou monte o treino deste dia em poucos toques.</p><button class="btn primary block" data-act="build" data-v="${d}">${icon('plus')} Montar treino</button></section>
        <section class="card"><div class="row between"><div><h3>Prefere se mexer?</h3><p class="muted">Registre uma caminhada com distância e mapa.</p></div><button class="btn ghost small" data-act="go" data-v="caminhada">${icon('walk')} Caminhar</button></div></section>`;
    }
    const done = p.items.filter(it => log[it.key]?.done).length;
    return header(esc(p.name || `Treino de ${DAYS[d].toLowerCase()}`), sub) +
      `<section class="card"><div class="row between"><h3>${done === p.items.length ? 'Treino concluído' : 'Progresso'}</h3><span class="muted">${done} de ${p.items.length}</span></div><div class="bar"><i style="width:${done / p.items.length * 100}%"></i></div></section>` +
      p.items.map(it => {
        const l = log[it.key] || {}, prev = lastLoad(it.key, date);
        return `<article class="card ex ${l.done ? 'done' : ''}"><button class="ex-head" data-act="info" data-v="${esc(it.ex || '')}">${thumb(it)}<span><b>${esc(label(it))}</b><small>${esc(it.sets)} séries de ${esc(it.reps)}${prev ? ` · última: ${esc(prev)} kg` : ''}</small></span></button>
        <div class="two"><label>Carga (kg)<input type="number" inputmode="decimal" min="0" max="999" data-load="${it.key}" value="${esc(l.load || '')}"></label><button class="btn ${l.done ? 'primary' : 'ghost'}" data-act="done" data-v="${it.key}">${icon('check')} ${l.done ? 'Feito' : 'Marcar'}</button></div></article>`;
      }).join('') + `<button class="btn ${done === p.items.length ? 'ghost' : 'primary'} block" data-act="doneAll" data-v="${done === p.items.length ? 0 : 1}">${icon('check')} ${done === p.items.length ? 'Desmarcar treino' : 'Marcar treino como feito'}</button><button class="btn ghost block" data-act="rest">${icon('clock')} Descanso de 60 s</button>`;
  };

  const routineView = () => {
    const p = plan(day);
    return header('Minha rotina', 'Escolha o dia') +
      `<div class="chips">${DAYS.map((n, i) => `<button class="${i === day ? 'on' : ''}" data-act="day" data-v="${i}">${n.slice(0, 3)}${plan(i).items.length ? ' •' : ''}</button>`).join('')}</div>
      <section class="card form"><label>Nome do treino de ${DAYS[day].toLowerCase()}<input id="dayname" maxlength="40" placeholder="Ex.: Peito e tríceps" value="${esc(p.name)}"></label></section>
      ${p.items.map(it => `<article class="card ex"><div class="row">${thumb(it)}<span class="grow"><b>${esc(label(it))}</b><small>${esc(it.sets)} × ${esc(it.reps)}</small></span><button class="icon-btn" aria-label="Remover" data-act="remove" data-v="${it.key}">${icon('trash')}</button></div></article>`).join('')}
      <button class="btn primary block" data-act="add">${icon('plus')} Adicionar exercício</button>`;
  };

  const groups = () => ['Todos', ...new Set(EX.map(e => e.group))];
  const gearView = () => header('Aparelhos', 'Toque para entender cada um') +
    `<div class="chips">${groups().map(g => `<button class="${g === group ? 'on' : ''}" data-act="group" data-v="${g}">${g}</button>`).join('')}</div>
    <div class="catalog">${EX.filter(e => group === 'Todos' || e.group === group).map(e => `<button data-act="info" data-v="${e.id}"><img src="img/${e.id}-0.jpg" alt="" loading="lazy"><b>${e.name}</b><small>${e.gear}</small></button>`).join('')}</div>`;

  const sheet = html => { const s = $('#sheet'); s.innerHTML = `<div class="panel">${html}<button class="btn ghost block" data-act="close">Fechar</button></div>`; s.hidden = false; };
  const close = () => { $('#sheet').hidden = true; if (tab === 'calistenia' && !$('#cam')) render(); };
  document.addEventListener('click', e => { if (e.target.closest?.('#sheet [data-act=close]')) { rClose(); if (typeof hosting !== 'undefined' && hosting) { hosting = null; stopPeer(); } } });
  const showInfo = id => {
    const e = EX.find(x => x.id === id);
    if (!e) return;
    sheet(`<p class="muted">${e.group} · ${e.gear}</p><h2>${e.name}</h2><div class="photos"><img src="img/${e.id}-0.jpg" alt="${e.name}: início"><img src="img/${e.id}-1.jpg" alt="${e.name}: movimento"></div>
    <div class="info"><h3>Para que serve</h3><p>${e.why}</p><h3>Músculos</h3><p>${e.muscles}</p><h3>Como fazer</h3><p>${e.how}</p><h3>Erro comum</h3><p>${e.mistake}</p><p><small>Comece leve e peça orientação a um professor. Se sentir dor, pare.</small></p></div>`);
  };
  // outros nomes que as pessoas usam na academia
  const ALIAS = { 'supino': 'supino livre barra', 'supino-inc': 'supino inclinado livre', 'chest-press': 'chest press supino maquina', 'voador': 'peck deck pec fly crucifixo maquina', 'crossover': 'cross over polia crucifixo', 'puxada': 'pulley pulldown puxador frente', 'remada-baixa': 'remada sentada triangulo', 'barra-fixa': 'pull up', 'desenvolvimento': 'ombro press militar', 'elevacao-lateral': 'lateral ombro', 'voador-inverso': 'crucifixo inverso peck deck', 'triceps-polia': 'triceps pulley corda pushdown', 'paralelas': 'mergulho dips triceps', 'rosca-barra': 'biceps barra', 'rosca-halter': 'biceps alternada', 'rosca-martelo': 'biceps hammer', 'scott': 'biceps banco scott', 'agachamento': 'squat', 'leg-press': 'leg 45', 'extensora': 'cadeira extensora quadriceps', 'flexora-deitado': 'flexora deitada posterior', 'flexora-sentado': 'flexora sentada posterior', 'abdutora': 'abducao gluteo', 'adutora': 'aducao', 'hip-thrust': 'gluteo quadril', 'panturrilha': 'gemeos', 'abdominal': 'abs crunch', 'prancha': 'plank abdomen', 'lombar': 'hiperextensao extensao', 'esteira': 'corrida caminhada', 'bicicleta': 'bike', 'eliptico': 'transport' };
  const norm = t => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  // cada palavra digitada precisa ser o começo de uma palavra do nome ou apelido
  const search = text => {
    const q = norm(text).split(/\s+/).filter(Boolean);
    if (!q.length) return [];
    const hits = EX.filter(e => { const words = norm(`${e.name} ${ALIAS[e.id] || ''}`).split(/[\s-]+/); return q.every(p => words.some(w => w.startsWith(p))); });
    return hits.sort((a, b) => norm(b.name).startsWith(q[0]) - norm(a.name).startsWith(q[0])).slice(0, 5);
  };
  let picked = '';
  const suggest = () => {
    const text = $('#q').value, exact = EX.find(e => norm(e.name) === norm(text));
    picked = exact ? exact.id : '';
    const list = exact ? [exact] : search(text);
    $('#sugs').innerHTML = list.map(e => `<button class="${e.id === picked ? 'on' : ''}" data-act="pick" data-v="${e.id}"><img src="img/${e.id}-0.jpg" alt=""><span><b>${e.name}</b><small>${e.gear}</small></span>${e.id === picked ? icon('check') : ''}</button>`).join('') ||
      (text.trim() ? '<p class="muted">Sem foto para esse nome. Ele será salvo como você escreveu.</p>' : '');
  };
  const addSheet = () => {
    picked = '';
    sheet(`<h2>Adicionar em ${DAYS[day].toLowerCase()}</h2>
    <label>Nome do exercício<input id="q" maxlength="40" autocomplete="off" placeholder="Ex.: supino, pulley, leg"></label>
    <div id="sugs" class="sugs" aria-live="polite"></div>
    <div class="two"><label>Séries<input id="sets" type="number" min="1" max="20" value="3"></label><label>Repetições ou tempo<input id="reps" maxlength="12" value="10"></label></div>
    <button class="btn primary block" data-act="confirm">Adicionar</button>`);
  };

  const acts = {
    info: showInfo,
    close,
    day: v => { day = +v; render(); },
    group: v => { group = v; render(); },
    go: v => { tab = v; render(); },
    build: v => { day = +v; tab = 'rotina'; render(); },
    add: addSheet,
    pick: id => { $('#q').value = EX.find(e => e.id === id).name; suggest(); },
    confirm: () => {
      const ex = picked, name = $('#q').value.trim(), sets = Math.round(+$('#sets').value), reps = $('#reps').value.trim();
      if (!ex && !name) return toast('Escreva o nome do exercício');
      if (!(sets >= 1 && sets <= 20) || !reps) return toast('Confira séries e repetições');
      edit(day).items.push({ key: `e${Date.now().toString(36)}`, ex, name: ex ? '' : name, sets, reps });
      save(); close(); render();
    },
    remove: key => { const p = edit(day); p.items = p.items.filter(i => i.key !== key); save(); render(); },
    done: key => {
      const log = (S.log[iso()] = S.log[iso()] || {});
      log[key] = { ...log[key], done: !log[key]?.done };
      save(); render(); navigator.vibrate?.(25);
    },
    doneAll: v => {
      const log = (S.log[iso()] = S.log[iso()] || {});
      plan(new Date().getDay()).items.forEach(it => { log[it.key] = { ...log[it.key], done: v === '1' }; });
      save(); render(); navigator.vibrate?.(v === '1' ? [30, 40, 30] : 20); if (v === '1') toast('Treino feito. Bom trabalho!');
    },
    rest: () => {
      clearInterval(restT);
      $('.rest')?.remove();
      const total = 60, end = Date.now() + total * 1000, box = document.createElement('div');
      box.className = 'rest';
      box.innerHTML = `<div class="dial" role="timer"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52"/><circle class="left" cx="60" cy="60" r="52" pathLength="100"/></svg><div><b></b><small>segundos</small></div></div><p>Descanso</p><button class="btn ghost block" data-act="stop">Parar</button>`;
      document.body.append(box);
      const tick = () => {
        const ms = Math.max(0, end - Date.now());
        if (!ms) { acts.stop(); toast('Descanso acabou'); navigator.vibrate?.([200, 100, 200]); return; }
        box.querySelector('b').textContent = Math.ceil(ms / 1000);
        box.querySelector('.left').style.strokeDashoffset = 100 - ms / (total * 10);
      };
      tick(); restT = setInterval(tick, 100);
    },
    stop: () => {
      clearInterval(restT);
      const box = $('.rest:not(.out)');
      if (!box) return;
      box.classList.add('out');
      setTimeout(() => box.remove(), 300);
    },
  };

  /* ---------- caminhada: distância pelo GPS, só com o app aberto ---------- */
  ICONS.walk = 'M13 3a2 2 0 100 4 2 2 0 000-4zM12 9l-1 6 4 3 1 4M11 15l-3 7M12 9l-4 2v3M12 9l3 3 3 1';
  let watch = null, walkT = null, lock = null, anchor = null, lastFix = 0, gps = '';
  const meters = (a, b) => {
    const r = Math.PI / 180, h = Math.sin((b.latitude - a.latitude) * r / 2) ** 2 + Math.cos(a.latitude * r) * Math.cos(b.latitude * r) * Math.sin((b.longitude - a.longitude) * r / 2) ** 2;
    return 12742000 * Math.asin(Math.sqrt(h));
  };
  const dist = m => m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(2).replace('.', ',')} km`;
  const clock = ms => { const t = Math.floor(ms / 1000), h = Math.floor(t / 3600); return `${h ? `${h}:` : ''}${String(Math.floor(t / 60) % 60).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };
  /* números da caminhada: ritmo, calorias (MET por velocidade x peso) e passos (passada ~ 41,5% da altura) */
  const body = () => { try { const p = JSON.parse(localStorage.getItem('saude') || '{}').profile || {}; return { kg: +p.weight || 70, cm: +p.height || 170 }; } catch (e) { return { kg: 70, cm: 170 }; } };
  const stats = (m, ms) => {
    const km = m / 1000, h = ms / 36e5, v = h > 0 ? km / h : 0, b = body();
    const met = v < 3 ? 2.3 : v < 4 ? 2.9 : v < 5.5 ? 3.5 : v < 6.5 ? 4.5 : v < 8 ? 7 : 9;
    return { v, kcal: Math.round(met * b.kg * h), steps: Math.round(m / (b.cm * .00415)), pace: km >= .05 ? ms / 6e4 / km : 0 };
  };
  const pace = p => p && p < 60 ? `${Math.floor(p)}:${String(Math.round((p % 1) * 60) % 60).padStart(2, '0')}` : '—';
  const goalKm = () => S.walkGoal || 3;
  const mini = (n, l, id) => `<div><b${id ? ` id="${id}"` : ''}>${n}</b><small>${l}</small></div>`;
  // mapa simples: quadros do OpenStreetMap e o trajeto desenhado por cima (null separa trechos)
  const drawMap = (box, path) => {
    if (!box) return;
    const pts = (path || []).filter(Boolean);
    box.hidden = !pts.length;
    if (!pts.length) return;
    const W = box.clientWidth, H = box.clientHeight;
    const world = ([lat, lon]) => { const s = Math.sin(lat * Math.PI / 180); return [(lon + 180) / 360 * 256, (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * 256]; };
    const xy = pts.map(world), xs = xy.map(p => p[0]), ys = xy.map(p => p[1]);
    const box0 = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    let z = 17;
    while (z > 2 && ((box0[1] - box0[0]) * 2 ** z > W - 50 || (box0[3] - box0[2]) * 2 ** z > H - 50)) z--;
    const k = 2 ** z, left = (box0[0] + box0[1]) / 2 * k - W / 2, top = (box0[2] + box0[3]) / 2 * k - H / 2;
    const at = p => { const [x, y] = world(p); return `${(x * k - left).toFixed(1)} ${(y * k - top).toFixed(1)}`; };
    let tiles = '';
    for (let x = Math.floor(left / 256); x * 256 < left + W; x++) {
      for (let y = Math.floor(top / 256); y * 256 < top + H; y++) tiles += `<img src="https://tile.openstreetmap.org/${z}/${(x % k + k) % k}/${y}.png" alt="" style="left:${x * 256 - left}px;top:${y * 256 - top}px">`;
    }
    let d = '', pen = 'M';
    path.forEach(p => { if (!p) { pen = 'M'; return; } d += `${pen}${at(p)} `; pen = 'L'; });
    const dot = (p, cls) => { const [x, y] = at(p).split(' '); return `<circle class="${cls}" cx="${x}" cy="${y}" r="7"/>`; };
    box.innerHTML = `${tiles}<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Trajeto da caminhada"><path d="${d}"/>${dot(pts[0], 'from')}${dot(pts[pts.length - 1], 'to')}</svg><small>© OpenStreetMap</small>`;
  };
  let drawn = 0;
  const liveMap = force => {
    const path = S.walking?.path || [];
    if (!force && path.length === drawn) return;
    drawn = path.length;
    drawMap($('#w-map'), path);
  };
  const paintWalk = () => {
    if (tab !== 'caminhada' || !S.walking) return;
    $('#w-dist').textContent = dist(S.walking.m);
    $('#w-time').textContent = clock(Date.now() - S.walking.start);
    $('#w-gps').textContent = gps;
    const st = stats(S.walking.m, Date.now() - S.walking.start);
    $('#w-pace').textContent = pace(st.pace); $('#w-kcal').textContent = st.kcal; $('#w-steps').textContent = st.steps.toLocaleString('pt-BR');
    $('#w-goal').style.width = Math.min(100, S.walking.m / goalKm() / 10) + '%';
    liveMap();
  };
  const onFix = ({ coords, timestamp }) => {
    // sinal parado por muito tempo (tela apagada): recomeça daqui, sem inventar o trecho
    if (timestamp - lastFix > 30000) anchor = null;
    lastFix = timestamp;
    if (coords.accuracy > 30) { gps = 'Sinal de GPS fraco. Vá para um lugar aberto.'; return paintWalk(); }
    gps = 'GPS ativo';
    const point = { latitude: coords.latitude, longitude: coords.longitude, time: timestamp };
    const here = [+coords.latitude.toFixed(5), +coords.longitude.toFixed(5)];
    const path = (S.walking.path = S.walking.path || []);
    const cut = () => { if (path.length && path[path.length - 1]) path.push(null); };
    if (!anchor) { anchor = point; cut(); path.push(here); save(); }
    else {
      const d = meters(anchor, point), speed = d / Math.max(1, (timestamp - anchor.time) / 1000);
      // ignora o tremor do GPS parado e saltos rápidos demais para quem anda
      if (d >= Math.max(6, coords.accuracy / 2)) { if (speed <= 5) { S.walking.m += d; path.push(here); } else { cut(); path.push(here); } anchor = point; save(); }
    }
    paintWalk();
  };
  const awake = async () => { try { lock = await navigator.wakeLock?.request('screen'); } catch { /* a tela pode apagar */ } };
  const follow = () => {
    anchor = null; lastFix = 0; gps = 'Procurando o GPS…';
    watch = navigator.geolocation.watchPosition(onFix, e => { gps = e.code === 1 ? 'Permita a localização para este site nas configurações do Chrome.' : 'Não achei o GPS. Verifique se a localização está ligada.'; paintWalk(); }, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
    walkT = setInterval(paintWalk, 1000);
    awake();
  };
  const unfollow = () => { navigator.geolocation.clearWatch(watch); clearInterval(walkT); lock?.release().catch(() => {}); watch = lock = null; };
  const weekBars = () => {
    const days = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); const k = iso(d); return { k, l: 'DSTQQSS'[d.getDay()], m: (S.walks || []).filter(w => w.date === k).reduce((a, w) => a + w.m, 0) }; });
    const mx = Math.max(goalKm() * 1000, ...days.map(d => d.m));
    const tot = days.reduce((a, d) => a + d.m, 0), ms = (S.walks || []).filter(w => days.some(d => d.k === w.date)).reduce((a, w) => a + w.ms, 0);
    return `<section class="card"><div class="row between"><h3>Esta semana</h3><b>${dist(tot)}</b></div>
      <div class="wk">${days.map(d => `<div class="${d.k === iso() ? 'now' : ''}"><i style="height:${Math.max(4, d.m / mx * 100)}%" class="${d.m >= goalKm() * 1000 ? 'hit' : ''}"></i><span>${d.l}</span></div>`).join('')}</div>
      <p class="muted">${tot ? `Ritmo médio ${pace(ms / 6e4 / (tot / 1000))} min/km` : 'Sem caminhadas nos últimos 7 dias'}</p></section>`;
  };
  const recordsCard = () => {
    const w = S.walks || []; if (!w.length) return '';
    const far = Math.max(...w.map(x => x.m)), fast = Math.min(...w.filter(x => x.m >= 500).map(x => x.ms / 6e4 / (x.m / 1000)), 99);
    return `<section class="card"><h3>Recordes</h3><div class="mini3">${mini(dist(far), 'mais longe')}${mini(pace(fast), 'melhor ritmo')}${mini(w.length, 'caminhadas')}</div></section>`;
  };
  const walkView = () => header('Caminhada', 'Distância pelo GPS') + (S.walking
    ? `<section class="card hero"><p class="eyebrow">VOCÊ ANDOU</p><strong class="walk-dist" id="w-dist">${dist(S.walking.m)}</strong><span class="muted" id="w-time">${clock(Date.now() - S.walking.start)}</span>
      <div class="pbar" style="margin:14px 0 4px"><u id="w-goal" style="width:${Math.min(100, S.walking.m / goalKm() / 10)}%"></u></div><small class="muted">Meta de hoje: ${String(goalKm()).replace('.', ',')} km</small>
      <div class="mini3">${mini('—', 'min/km', 'w-pace')}${mini(0, 'kcal', 'w-kcal')}${mini(0, 'passos', 'w-steps')}</div>
      <p class="muted" id="w-gps">${gps}</p><button class="btn primary block" data-act="walkStop">Terminar caminhada</button></section><div class="map" id="w-map" hidden></div>`
    : `<section class="card hero"><span class="stat-ico">${icon('walk')}</span><button class="btn primary block" data-act="walkStart">Começar caminhada</button><button class="btn ghost block" data-act="walkGoal">Meta: ${String(goalKm()).replace('.', ',')} km por dia</button></section>`) +
    (S.walking ? '' : ((S.walks || []).some(w => w.path?.length) ? `<button class="btn ghost block" data-act="walkAll">Mapa de todos os lugares</button>` : '') + weekBars() + recordsCard()) +
    `<p class="muted">Deixe o app aberto e a tela ligada. Os valores são aproximados. O mapa vem do OpenStreetMap e precisa de internet.</p>
    <section class="card"><h3>Últimas caminhadas</h3>${(S.walks || []).slice(0, 15).map((w, i) => `<button class="row between walk-row" data-act="walkMap" data-v="${i}" ${w.path ? '' : 'disabled'}><span>${w.date.slice(8)}/${w.date.slice(5, 7)}</span><b>${dist(w.m)}</b><small class="muted">${clock(w.ms)} · ${pace(w.ms / 6e4 / (w.m / 1000))}/km${w.kcal ? ' · ' + w.kcal + ' kcal' : ''}</small></button>`).join('') || '<p class="muted">Nenhuma ainda.</p>'}</section>`;
  Object.assign(acts, {
    walkGoal: () => sheet(`<h2>Meta diária</h2><div class="cali-pick">${[1, 2, 3, 5, 8, 10].map(k => `<button data-act="walkGoalSet" data-v="${k}"><b>${k} km</b></button>`).join('')}</div>`),
    walkGoalSet: k => { S.walkGoal = +k; save(); close(); render(); },
    walkMap: i => {
      const w = (S.walks || [])[+i];
      if (!w?.path) return;
      const st = stats(w.m, w.ms);
      sheet(`<h2>${dist(w.m)} em ${clock(w.ms)}</h2><div class="mini3">${mini(pace(st.pace), 'min/km')}${mini(w.kcal || st.kcal, 'kcal')}${mini(st.steps.toLocaleString('pt-BR'), 'passos')}</div><div class="map" id="s-map"></div><button class="btn ghost block" data-act="walkAll">Ver todos os lugares que andei</button>`);
      drawMap($('#s-map'), w.path);
    },
    walkAll: () => {
      const ws = (S.walks || []).filter(w => w.path?.length), path = [];
      ws.forEach(w => { if (path.length) path.push(null); path.push(...w.path); });
      if (!path.length) return toast('Nenhum trajeto salvo ainda');
      const km = ws.reduce((a, w) => a + w.m, 0);
      sheet(`<h2>Todos os lugares</h2><div class="mini3">${mini(dist(km), 'no total')}${mini(ws.length, 'trajetos')}${mini(new Set(ws.map(w => w.date)).size, 'dias')}</div><div class="map" id="s-map"></div>`);
      drawMap($('#s-map'), path);
    },
    walkStart: () => {
      if (!navigator.geolocation) return toast('Este aparelho não informa a localização');
      S.walking = { m: 0, start: Date.now() }; save(); follow(); render();
    },
    walkStop: () => {
      unfollow();
      const w = S.walking;
      if (w.m >= 1) S.walks = [{ date: iso(), m: Math.round(w.m), ms: Date.now() - w.start, path: w.path, kcal: stats(w.m, Date.now() - w.start).kcal }, ...(S.walks || [])].slice(0, 40);
      toast(`Você andou ${dist(w.m)}`);
      delete S.walking; save(); render();
      // ao terminar, já abre o trajeto feito
      if (w.m >= 1 && w.path) acts.walkMap(0);
    },
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && S.walking) awake(); });
  // o app foi fechado no meio: retoma a contagem (até 6 h depois)
  if (S.walking && Date.now() - S.walking.start < 216e5) { tab = 'caminhada'; follow(); } else delete S.walking;

  ICONS.cali = 'M12 3a2 2 0 100 4 2 2 0 000-4zM5 9h14M12 9v6M12 15l-4 6M12 15l4 6';
  const CEX = [['flexao', 'Flexão'], ['agachamento', 'Agachamento'], ['abdominal', 'Abdominal'], ['polichinelo', 'Polichinelo'], ['barra', 'Barra']];
  /* ---------- amigos ---------- */
  const FC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const me = () => { if (!S.me) { S.me = Array.from({ length: 6 }, () => FC[Math.random() * FC.length | 0]).join(''); save(); } return S.me; };
  const meLink = () => `${location.origin}${location.pathname}?f=${me()}`;
  const pushProfile = () => { if (Room.on) Social.patch({ cali: Object.fromEntries(CEX.map(([id]) => [id, best(id)])) }); };
  const friendsCard = () => {
    const f = Object.entries(S.friends || {});
    return `<section class="card"><div class="row between"><h3>Amigos</h3><button class="btn ghost small" data-act="friendAdd">Adicionar</button></div>
      ${f.map(([id, n]) => `<div class="row between"><b>${esc(n)}</b><button class="btn ghost small" data-act="friendCall" data-v="${id}">Chamar</button></div>`).join('') || '<p class="muted">Adicione um amigo e chame direto para uma batalha.</p>'}</section>`;
  };
  let callTo = null, shownInv = '';
  const syncSocial = async () => {
    if (!Room.on || document.hidden || !S.me) return;
    const fr = await Room.friends(S.me);
    if (fr) { const o = Object.fromEntries(Object.entries(fr).map(([k, v]) => [k, String(v.nick || 'Amigo').slice(0, 16)])); if (JSON.stringify(o) !== JSON.stringify(S.friends || {})) { S.friends = o; save(); if (tab === 'calistenia' && !$('#cam') && $('#sheet').hidden) render(); } }
    if ($('#cam') || !$('#sheet').hidden) return;
    const inv = await Room.inbox(S.me);
    for (const [from, d] of Object.entries(inv || {})) {
      if (!d || Date.now() - (d.at || 0) > 6e5) { Room.dropInvite(S.me, from); continue; }
      if (shownInv === from + d.code) return;
      shownInv = from + d.code;
      sheet(`<p class="eyebrow">CONVITE</p><h2>${esc(String(d.nick || 'Amigo').slice(0, 16))} chamou você</h2><p class="muted">Batalha de ${esc(Reps.EXS[d.id]?.name.toLowerCase() || 'calistenia')} · ${+d.secs || 60}s</p><button class="btn primary block" data-act="inviteGo" data-v="${from}.${esc(d.code)}">Entrar na batalha</button><button class="btn ghost block" data-act="inviteNo" data-v="${from}">Agora não</button>`);
      return;
    }
  };
  const best = id => Math.max(0, ...(S.cali || []).filter(x => x.id === id).map(x => x.reps));
  let cmode = 'treino', bsel = { id: 'flexao', secs: 60 };
  const chips = (list, cur, act) => `<div class="chips">${list.map(([v, n]) => `<button class="chip ${String(v) === String(cur) ? 'on' : ''}" data-act="${act}" data-v="${v}">${n}</button>`).join('')}</div>`;
  const SECS = [[30, '30s'], [60, '60s'], [90, '90s']];
  const caliView = () => {
    const l = S.cali || [], today = l.filter(x => x.date === iso()), d = S.duels || [], w = d.filter(x => x.mine > x.theirs).length;
    const seg = `<div class="seg"><button class="${cmode === 'treino' ? 'on' : ''}" data-act="caliMode" data-v="treino">Treinar</button><button class="${cmode === 'batalha' ? 'on' : ''}" data-act="caliMode" data-v="batalha">Batalha</button></div>`;
    if (cmode === 'batalha') return header('Calistenia', 'Até 6 pessoas, ao vivo') + seg +
      `<section class="card form"><h3>Criar sala</h3>
        ${chips(CEX, bsel.id, 'bselEx')}${chips(SECS, bsel.secs, 'bselSecs')}
        <button class="btn primary block" data-act="battleNew">Criar sala de ${Reps.EXS[bsel.id].name.toLowerCase()}</button></section>
      <section class="card form"><h3>Entrar numa sala</h3><div class="join"><input id="bcode" maxlength="4" placeholder="CÓDIGO" autocapitalize="characters" autocomplete="off"><button class="btn primary" data-act="battleJoin">Entrar</button></div></section>
      ${Room.on ? friendsCard() : ''}
      <section class="card"><div class="row between"><h3>Placar</h3><b>${d.length ? `${w} de ${d.length}` : '—'}</b></div>${d.length ? d.slice(0, 6).map(x => `<div class="row between"><span>${esc(x.who)}</span><b>${Reps.EXS[x.id]?.name || x.id}</b><b>${x.mine} x ${x.theirs}</b></div>`).join('') : '<p class="muted">Suas batalhas aparecem aqui.</p>'}</section>`;
    return header('Calistenia', 'A câmera conta por você') + seg +
      `<section class="card hero"><strong class="walk-dist">${today.reduce((a, x) => a + x.reps, 0)}</strong><span class="muted">repetições hoje</span></section>
      <div class="cali-pick">${CEX.map(([id, n]) => `<button data-act="caliGo" data-v="${id}"><b>${n}</b><span>${best(id) ? 'Recorde ' + best(id) : Reps.EXS[id].cue.split(',')[0]}</span></button>`).join('')}</div>
      <section class="card"><h3>Últimas séries</h3>${l.slice(0, 12).map((x, i) => `<button class="row between walk-row" data-act="caliShare" data-v="${i}"><span>${x.date.slice(8)}/${x.date.slice(5, 7)}</span><b>${Reps.EXS[x.id]?.name || x.id}</b><b>${x.reps}x</b></button>`).join('') || '<p class="muted">Nenhuma ainda.</p>'}</section>`;
  };
  const link = (id, reps) => `${location.origin}${location.pathname}?d=${id}.${reps}.${encodeURIComponent(S.nick || 'Amigo')}`;
  const card = async (id, reps, rec) => {
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const x = c.getContext('2d'), F = 'DM Sans, system-ui, sans-serif';
    try { await document.fonts.load('800 100px "DM Sans"'); } catch (e) {}
    x.fillStyle = '#0b0e17'; x.fillRect(0, 0, 1080, 1350);
    x.fillStyle = '#b6f23a'; x.textAlign = 'center';
    x.font = `700 34px ${F}`; x.fillText('V I T A H U B   ·   D E S A F I O', 540, 150);
    x.font = `800 440px ${F}`; x.fillText(String(reps), 540, 700);
    x.fillStyle = '#fff'; x.font = `800 84px ${F}`; x.fillText(Reps.EXS[id].name.toUpperCase(), 540, 850);
    x.fillStyle = '#9aa1b3'; x.font = `400 44px ${F}`;
    x.fillText((S.nick || 'Eu') + (rec ? ' bateu o recorde' : ' fez'), 540, 940);
    x.fillStyle = '#b6f23a'; x.fillRect(340, 1080, 400, 96); x.fillStyle = '#0b0e17'; x.font = `800 44px ${F}`; x.fillText('CONSEGUE SUPERAR?', 540, 1142);
    return new Promise(r => c.toBlob(r, 'image/png'));
  };
  const share = async (id, reps, rec) => {
    const b = await card(id, reps, rec), f = new File([b], 'desafio.png', { type: 'image/png' }), text = `Fiz ${reps} ${Reps.EXS[id].name.toLowerCase()}. Consegue superar? ${link(id, reps)}`;
    try {
      if (navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f], text });
      else if (navigator.share) await navigator.share({ text });
      else { await navigator.clipboard?.writeText(text); toast('Link copiado'); }
    } catch (e) { /* cancelado */ }
  };
  let chal = null, last = null;
  const run = (id, opts) => Cali.start(id, r => {
    opts?.done?.();
    if (!r) { chal = null; render(); return; }
    if (r.battle) return battleEnd(r);
    const rec = r.reps > best(id);
    S.cali = [{ date: iso(), id: r.id, reps: r.reps, ms: r.ms }, ...(S.cali || [])].slice(0, 60);
    let res = '';
    if (chal && chal.id === id) {
      S.duels = [{ who: chal.who, id, mine: r.reps, theirs: chal.reps }, ...(S.duels || [])].slice(0, 30);
      res = r.reps > chal.reps ? `<p class="eyebrow">VOCÊ VENCEU ${esc(chal.who.toUpperCase())}</p>` : r.reps === chal.reps ? '<p class="eyebrow">EMPATE</p>' : `<p class="eyebrow">${esc(chal.who.toUpperCase())} VENCEU</p>`;
      res += `<p class="muted">${r.reps} x ${chal.reps}</p>`;
    } else if (rec) res = '<p class="eyebrow">NOVO RECORDE</p>';
    chal = null; last = { id, reps: r.reps, rec }; save(); pushProfile(); render();
    sheet(`${res}<h2>${r.reps} ${Reps.EXS[id].name.toLowerCase()}</h2><button class="btn primary block" data-act="caliSend">Desafiar um amigo</button>`);
  }, opts);
  const battleEnd = r => {
    const list = (r.players || []).slice().sort((a, b) => b.n - a.n || (a.me ? -1 : 1)), pos = list.findIndex(p => p.me) + 1, medal = ['🥇', '🥈', '🥉'];
    if (r.reps > 0) S.cali = [{ date: iso(), id: r.id, reps: r.reps, ms: r.ms }, ...(S.cali || [])].slice(0, 60);
    S.duels = [{ who: list.filter(p => !p.me).map(p => p.nick).join(', ').slice(0, 24) || 'Amigo', id: r.id, mine: r.reps, theirs: r.opp }, ...(S.duels || [])].slice(0, 30);
    save(); pushProfile(); render();
    sheet(`${pos === 1 ? '<div class="crown">👑</div>' : ''}<p class="eyebrow">${pos === 1 ? 'VOCÊ VENCEU' : `VOCÊ FICOU EM ${pos}º`}</p><h2>${r.reps} ${Reps.EXS[r.id].name.toLowerCase()}</h2><div class="pod">${list.map((p, i) => `<div class="pr ${p.me ? 'me' : ''} ${i === 0 ? 'w1' : ''}"><span class="md">${medal[i] || i + 1}</span><span class="av sm">${esc((p.nick || '?').charAt(0).toUpperCase())}</span><span class="nm">${p.me ? 'Você' : esc(p.nick)}</span><span class="pn">${p.n}</span></div>`).join('')}</div>`);
    Cali.celebrate(pos === 1 ? 160 : 70); pos === 1 ? Cali.Sfx.win() : Cali.Sfx.end(); navigator.vibrate?.(pos === 1 ? [60, 40, 60, 40, 120] : 60);
  };
  /* batalha ao vivo: os dois celulares se ligam direto (PeerJS), só o placar viaja */
  let bwho = '', peer;
  const loadPeer = () => window.Peer ? Promise.resolve() : new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js'; sc.onload = ok; sc.onerror = no; document.head.appendChild(sc); });
  const stopPeer = () => { try { peer?.destroy(); } catch (e) {} peer = null; };
  const CODE = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', mkCode = () => Array.from({ length: 4 }, () => CODE[Math.random() * CODE.length | 0]).join('');
  const battle = (id, conn, host, secs) => { close(); run(id, { battle: { conn, host, secs }, done: stopPeer }); };
  /* servidor (Firebase): a sala fica salva, então sair do app não derruba. Até 6 pessoas. */
  let rcode = null, rstop = null, rrole = null, rsig = '', invited = {};
  const rClose = () => { if (!rcode) return; rstop?.(); rrole === 'host' ? Room.remove(rcode) : Room.leave(rcode, me()); rcode = null; closeLobby(); };
  const rBattle = (id, secs, code, role) => {
    rstop?.(); rstop = null; const conn = Room.link(code, me(), role === 'host'); rcode = null; closeLobby(); close();
    run(id, { battle: { conn, host: role === 'host', secs }, done: () => { conn.stop(); if (role === 'host') setTimeout(() => Room.remove(code), 20000); } });
  };
  const closeLobby = () => { document.getElementById('lobby')?.remove(); };
  const lobby = (r, code, role) => {
    const list = Room.ordered(r), inRoom = new Set(list.map(p => p.id));
    const sig = [list.map(p => p.id + p.nick).join(), r.id, r.secs, role, Object.keys(invited).join()].join('|');
    let el = document.getElementById('lobby');
    if (el && el.dataset.sig === sig) return;
    if (!el) { el = document.createElement('div'); el.id = 'lobby'; document.body.appendChild(el); }
    el.dataset.sig = sig; $('#sheet').hidden = true;
    const host = role === 'host', fr = Object.entries(S.friends || {}).filter(([k]) => !inRoom.has(k)).slice(0, 8);
    const cards = list.map((p, i) => `<div class="pc ${p.id === me() ? 'me' : ''}" style="--i:${i}"><span class="a">${esc((p.nick || '?').charAt(0).toUpperCase())}</span><b>${esc(p.nick || 'Amigo')}</b><small>${p.id === r.owner ? 'dono' : p.id === me() ? 'você' : 'na sala'}</small></div>`).join('') + Array.from({ length: Math.max(0, Room.MAX - list.length) }, () => '<div class="pc slot"><span class="a">+</span><small>vaga livre</small></div>').join('');
    el.innerHTML = `<div class="lb-top"><button class="lb-x" data-act="roomLeave" aria-label="Sair">✕</button><div class="lb-c" data-act="roomCode"><small>CÓDIGO DA SALA</small><b>${code}</b></div><span class="lb-n">${list.length}/${Room.MAX}</span></div>
      <div class="lb-body">
        ${host ? `<div class="lb-cfg"><small>EXERCÍCIO</small>${chips(CEX, r.id, 'roomEx')}<small>TEMPO</small>${chips(SECS, r.secs, 'roomSecs')}</div>` : `<div class="lb-cfg"><small>EXERCÍCIO</small><h2>${Reps.EXS[r.id].name} · ${r.secs}s</h2></div>`}
        <div class="pgrid">${cards}</div>
        ${host ? `<div class="lb-share"><button class="btn ghost" data-act="battleInvite" data-v="${code}">Enviar convite</button><button class="btn ghost" data-act="battleCopy" data-v="${code}">Copiar link</button></div>
        ${fr.length ? `<small class="lb-h">CHAMAR AMIGOS</small><div class="lb-fr">${fr.map(([k, n]) => `<button class="fr ${invited[k] ? 'sent' : ''}" data-act="lobbyCall" data-v="${k}"><span class="a">${esc(n.charAt(0).toUpperCase())}</span>${esc(n)}<small>${invited[k] ? 'chamado' : 'chamar'}</small></button>`).join('')}</div>` : ''}` : '<p class="muted lb-wait">Esperando o dono começar. Deixe esta tela aberta.</p>'}
      </div>
      ${host ? `<div class="lb-bar"><button class="btn primary block" data-act="battleStart" ${list.length < 2 ? 'disabled' : ''}>${list.length < 2 ? 'Esperando alguém entrar…' : `Começar com ${list.length}`}</button></div>` : ''}`;
  };
  const roomHost = async (id, secs) => {
    sheet('<h2>Criando sala…</h2>');
    try {
      rClose(); rsig = ''; rrole = 'host'; invited = {};
      const code = rcode = await Room.create(id, secs, S.nick || 'Amigo', me());
      if (callTo) { Room.invite(callTo, me(), { nick: S.nick || 'Amigo', id, secs, code, at: Date.now() }); invited[callTo] = 1; callTo = null; }
      lobby(await Room.peek(code), code, 'host');
      rstop = Room.watch(code, r => { if (r) lobby(r, code, 'host'); });
    } catch (e) { sheet('<h2>Sem internet</h2><p class="muted">A batalha precisa de internet.</p>'); }
  };
  const roomJoin = async code => {
    sheet('<h2>Entrando…</h2>');
    try {
      rClose(); rsig = ''; rrole = 'guest';
      const r = await Room.join(code, me(), S.nick || 'Amigo'); rcode = code;
      lobby(r, code, 'guest');
      rstop = Room.watch(code, x => {
        if (!x) { rClose(); closeLobby(); return sheet('<h2>Sala fechada</h2><p class="muted">O dono saiu.</p>'); }
        if (x.state === 'cam' && x.players?.[me()]) rBattle(x.id, Math.min(120, +x.secs || 60), code, 'guest'); else lobby(x, code, 'guest');
      });
    } catch (e) {
      const m = { none: ['Não achei a sala', 'Confira o código ou peça para criarem de novo.'], started: ['Já começou', 'A batalha dessa sala já está rolando.'], full: ['Sala cheia', 'Já tem 6 pessoas.'] }[e.message];
      sheet(m ? `<h2>${m[0]}</h2><p class="muted">${m[1]}</p>` : '<h2>Sem internet</h2><p class="muted">A batalha precisa de internet.</p>');
    }
  };
  let hosting = null;
  const hostRoom = async (id, secs, tries = 0, keep) => {
    if (Room.on) return roomHost(id, secs);
    if (!keep) sheet('<h2>Criando sala…</h2>');
    try { await loadPeer(); } catch (e) { return sheet('<h2>Sem internet</h2><p class="muted">A batalha precisa de internet nos dois celulares.</p>'); }
    stopPeer(); const code = keep || mkCode(); peer = new Peer('vh-' + code); hosting = { id, secs, code };
    peer.on('open', () => { if (!keep) sheet(`<p class="eyebrow">CÓDIGO DA SALA</p><div class="code">${code}</div><p class="muted">${Reps.EXS[id].name} · ${secs}s. Esperando seu amigo entrar…</p><button class="btn primary block" data-act="battleInvite" data-v="${code}">Enviar convite</button><button class="btn ghost block" data-act="battleCopy" data-v="${code}">Copiar link</button>`); });
    peer.on('disconnected', () => setTimeout(() => { try { if (hosting && peer && peer.disconnected && !peer.destroyed) peer.reconnect(); } catch (e) {} }, 800));
    const me = peer;
    peer.on('close', () => { if (hosting && peer === me && hosting.code === code) setTimeout(() => hosting && hostRoom(id, secs, 0, code), 1000); });
    peer.on('connection', conn => conn.on('open', () => {
      bwho = 'Amigo'; hosting = null;
      conn.on('data', m => { if (m.t === 'hi') bwho = String(m.nick || 'Amigo').slice(0, 16); });
      conn.send({ t: 'cfg', id, secs, nick: S.nick || 'Amigo' });
      battle(id, conn, true, secs);
    }));
    peer.on('error', e => {
      if (e.type === 'unavailable-id') { if (keep && tries < 8) setTimeout(() => hosting && hostRoom(id, secs, tries + 1, keep), 1500); else if (!keep && tries < 4) hostRoom(id, secs, tries + 1); else { hosting = null; sheet('<h2>Não deu certo</h2><p class="muted">Tente de novo.</p>'); } }
      else if (hosting && ['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) setTimeout(() => { try { peer.disconnected ? peer.reconnect() : 0; } catch (x) {} }, 1500);
      else { hosting = null; sheet('<h2>Não deu certo</h2><p class="muted">Tente de novo.</p>'); }
    });
  };
  /* ao voltar para o app (ex.: depois de mandar o convite no WhatsApp), religa a sala se o celular derrubou */
  const wakeHost = () => {
    if (!hosting || document.hidden) return;
    if (!peer || peer.destroyed) hostRoom(hosting.id, hosting.secs, 0, hosting.code);
    else if (peer.disconnected) { try { peer.reconnect(); } catch (e) {} }
  };
  document.addEventListener('visibilitychange', wakeHost); addEventListener('online', wakeHost); addEventListener('pageshow', wakeHost);
  setInterval(wakeHost, 4000);
  const joinRoom = async code => {
    code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (code.length !== 4) return toast('O código tem 4 letras');
    if (Room.on) return roomJoin(code);
    sheet('<h2>Entrando…</h2>');
    try { await loadPeer(); } catch (e) { return sheet('<h2>Sem internet</h2><p class="muted">A batalha precisa de internet nos dois celulares.</p>'); }
    stopPeer(); peer = new Peer(); let ok = false;
    const fail = () => { if (!ok) { stopPeer(); sheet('<h2>Não achei a sala</h2><p class="muted">Confira o código e peça para o amigo criar de novo.</p>'); } };
    setTimeout(fail, 15000);
    peer.on('error', fail);
    peer.on('open', () => {
      const conn = peer.connect('vh-' + code, { reliable: true });
      conn.on('data', m => {
        if (m.t !== 'cfg' || ok || !Reps.EXS[m.id]) return;
        ok = true; bwho = String(m.nick || 'Amigo').slice(0, 16);
        conn.send({ t: 'hi', nick: S.nick || 'Amigo' });
        battle(m.id, conn, false, Math.min(120, +m.secs || 60));
      });
    });
  };
  Object.assign(acts, {
    friendAdd: () => { location.href = '../amigos.html'; },
    friendShare: async () => { const n = $('#nick2')?.value.trim(); if (n) S.nick = n.slice(0, 16); save(); pushProfile(); const url = meLink(); try { if (navigator.share) await navigator.share({ title: 'VitaHub', text: `${S.nick || 'Eu'} te chamou para ser amigo no VitaHub. Toque no link:`, url }); else { await navigator.clipboard.writeText(url); toast('Link copiado'); } } catch (e) {} },
    friendType: async () => { const n = $('#nick2')?.value.trim(); if (n) S.nick = n.slice(0, 16); save(); await addFriend(($('#fcode')?.value || '').toUpperCase().replace(/[^A-Z0-9]/g, '')); },
    friendCall: id => { callTo = id; hostRoom(bsel.id, bsel.secs); },
    inviteGo: v => { const [from, code] = v.split('.'); Room.dropInvite(S.me, from); close(); joinRoom(code); },
    inviteNo: from => { Room.dropInvite(S.me, from); close(); },
    caliGo: id => run(id),
    battleStart: async () => { if (!rcode) return; const code = rcode, r = await Room.peek(code); if (!r || Room.ordered(r).length < 2) return toast('Precisa de mais alguém'); await Room.setState(code, 'cam'); rBattle(r.id, +r.secs || 60, code, 'host'); },
    lobbyCall: k => { if (!rcode) return; Room.peek(rcode).then(r => { if (r) { Room.invite(k, me(), { nick: S.nick || 'Amigo', id: r.id, secs: r.secs, code: rcode, at: Date.now() }); invited[k] = 1; rsig = ''; lobby(r, rcode, 'host'); toast(`Convite enviado para ${S.friends[k] || 'amigo'}`); } }); },
    caliMode: m => { cmode = m; render(); },
    bselEx: id => { bsel.id = id; render(); },
    bselSecs: t => { bsel.secs = +t; render(); },
    battleNew: () => hostRoom(bsel.id, bsel.secs),
    roomEx: id => { if (rcode) Room.update(rcode, { id }); },
    roomSecs: t => { if (rcode) Room.update(rcode, { secs: +t }); },
    roomLeave: () => { rClose(); closeLobby(); },
    roomCode: () => { if (rcode) { navigator.clipboard?.writeText(rcode).then(() => toast('Código copiado'), () => {}); } },
    battleJoin: () => joinRoom($('#bcode')?.value),
    battleInvite: async code => { const url = `${location.origin}${location.pathname}?b=${code}`, text = `Bora uma batalha de calistenia (até 6 pessoas)? Toque no link e já entra na sala (código ${code})`; try { if (navigator.share) await navigator.share({ title: 'Batalha VitaHub', text, url }); else { await navigator.clipboard?.writeText(`${text} ${url}`); toast('Convite copiado'); } } catch (e) {} },
    battleCopy: async code => { try { await navigator.clipboard.writeText(`${location.origin}${location.pathname}?b=${code}`); toast('Link copiado'); } catch (e) { toast('Não consegui copiar'); } },
    caliSend: () => last && share(last.id, last.reps, last.rec),
    caliShare: i => { const x = (S.cali || [])[+i]; if (x) share(x.id, x.reps, x.reps >= best(x.id)); },
    caliAccept: () => { close(); run(chal.id); },
  });
  document.addEventListener('change', e => { if (e.target.id === 'nick') { S.nick = e.target.value.trim().slice(0, 16); save(); } });
  /* abriu por um link de desafio */
  try {
    const m = new URLSearchParams(location.search).get('d')?.split('.');
    if (m && Reps.EXS[m[0]] && +m[1] > 0) {
      chal = { id: m[0], reps: Math.min(999, +m[1]), who: decodeURIComponent(m.slice(2).join('.') || 'Amigo').slice(0, 16) };
      tab = 'calistenia'; history.replaceState(null, '', location.pathname);
      setTimeout(() => sheet(`<p class="eyebrow">DESAFIO</p><h2>${esc(chal.who)} fez ${chal.reps} ${Reps.EXS[chal.id].name.toLowerCase()}</h2><button class="btn primary block" data-act="caliAccept">Aceitar desafio</button>`), 300);
    }
    const b = new URLSearchParams(location.search).get('b');
    if (b) { tab = 'calistenia'; history.replaceState(null, '', location.pathname); setTimeout(() => joinRoom(b), 300); }
  } catch (e) { /* link inválido */ }
  const addFriend = async id => {
    if (!Room.on || id.length !== 6 || id === me()) return toast('Código inválido');
    pushProfile();
    const o = await Room.friendUp(me(), S.nick || 'Amigo', id);
    if (!o) return toast('Não achei esse amigo');
    S.friends = { ...(S.friends || {}), [id]: String(o.nick || 'Amigo').slice(0, 16) }; save(); close(); render(); toast(`${S.friends[id]} é seu amigo agora`);
  };
  if (Room.on) {
    pushProfile();
    try { const f = new URLSearchParams(location.search).get('f'); if (f) location.replace('../amigos.html?f=' + encodeURIComponent(f)); const c = new URLSearchParams(location.search).get('call'); if (c && S.friends[c]) { tab = 'calistenia'; history.replaceState(null, '', location.pathname); cmode = 'batalha'; setTimeout(() => { callTo = c; hostRoom(bsel.id, bsel.secs); }, 500); } } catch (e) {}
    Object.assign(acts, { friendLink: async id => { const n = $('#nick2')?.value.trim(); if (n) S.nick = n.slice(0, 16); save(); await addFriend(id); } });
    setInterval(syncSocial, 6000); document.addEventListener('visibilitychange', syncSocial); setTimeout(syncSocial, 1500);
  }
  const TABS = [['hoje', 'Hoje', 'home'], ['rotina', 'Rotina', 'calendar'], ['aparelhos', 'Aparelhos', 'dumbbell'], ['calistenia', 'Calistenia', 'cali'], ['caminhada', 'Caminhada', 'walk']];
  const wheel = Wheel({ nav: $('#nav'), items: TABS, onPick: v => { tab = v; render(); }, onStep: () => navigator.vibrate?.(12) });
  function render() {
    const v = $('#view');
    v.className = tab === shown ? 'still' : 'enter'; shown = tab;
    v.innerHTML = { hoje: todayView, rotina: routineView, aparelhos: gearView, calistenia: caliView, caminhada: walkView }[tab]();
    if (tab === 'caminhada') liveMap(true);
    wheel.select(TABS.findIndex(t => t[0] === tab));
  }
  document.addEventListener('click', e => {
    const n = e.target.closest('#nav button');
    if (n) { tab = n.dataset.v; render(); return; }
    const b = e.target.closest('[data-act]');
    if (b) acts[b.dataset.act]?.(b.dataset.v); else if (e.target.id === 'sheet') close();
  });
  document.addEventListener('input', e => { if (e.target.id === 'q') suggest(); });
  document.addEventListener('change', e => {
    if (e.target.id === 'dayname') { edit(day).name = e.target.value.trim(); save(); }
    const key = e.target.dataset.load;
    if (key) { const log = (S.log[iso()] = S.log[iso()] || {}); log[key] = { ...log[key], load: Math.max(0, Math.min(999, +e.target.value || 0)) || '' }; save(); }
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });
  render();
})();
