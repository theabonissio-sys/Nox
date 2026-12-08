/* VitaHub Academia: rotina por dia da semana e guia de aparelhos. Dados só no aparelho. */
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const DAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  const iso = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  ICONS.dumbbell = ICONS.dumbbell || 'M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12';

  let S = { week: {}, log: {} };
  try { S = { ...S, ...JSON.parse(localStorage.getItem('academia') || '{}') }; } catch { /* começa vazio */ }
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
      }).join('') + `<button class="btn ghost block" data-act="rest">${icon('clock')} Descanso de 60 s</button>`;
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
  const close = () => { $('#sheet').hidden = true; };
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
  const walkView = () => header('Caminhada', 'Distância pelo GPS') + (S.walking
    ? `<section class="card hero"><p class="eyebrow">VOCÊ ANDOU</p><strong class="walk-dist" id="w-dist">${dist(S.walking.m)}</strong><span class="muted" id="w-time">${clock(Date.now() - S.walking.start)}</span><p class="muted" id="w-gps">${gps}</p><button class="btn primary block" data-act="walkStop">Terminar caminhada</button></section><div class="map" id="w-map" hidden></div>`
    : `<section class="card hero"><span class="stat-ico">${icon('walk')}</span><button class="btn primary block" data-act="walkStart">Começar caminhada</button></section>`) +
    `<p class="muted">Deixe o app aberto e a tela ligada. O valor é aproximado. O mapa vem do OpenStreetMap e precisa de internet.</p>
    <section class="card"><h3>Últimas caminhadas</h3>${(S.walks || []).map((w, i) => `<button class="row between walk-row" data-act="walkMap" data-v="${i}" ${w.path ? '' : 'disabled'}><span>${w.date.slice(8)}/${w.date.slice(5, 7)}</span><b>${dist(w.m)}</b><small class="muted">${clock(w.ms)}${w.path ? ' · ver mapa' : ''}</small></button>`).join('') || '<p class="muted">Nenhuma ainda.</p>'}</section>`;
  Object.assign(acts, {
    walkMap: i => {
      const w = (S.walks || [])[+i];
      if (!w?.path) return;
      sheet(`<h2>${dist(w.m)} em ${clock(w.ms)}</h2><div class="map" id="s-map"></div>`);
      drawMap($('#s-map'), w.path);
    },
    walkStart: () => {
      if (!navigator.geolocation) return toast('Este aparelho não informa a localização');
      S.walking = { m: 0, start: Date.now() }; save(); follow(); render();
    },
    walkStop: () => {
      unfollow();
      const w = S.walking;
      if (w.m >= 1) S.walks = [{ date: iso(), m: Math.round(w.m), ms: Date.now() - w.start, path: w.path }, ...(S.walks || [])].slice(0, 20);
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
  const caliView = () => {
    const l = S.cali || [], today = l.filter(x => x.date === iso());
    return header('Calistenia', 'A câmera conta por você') +
      `<section class="card hero"><strong class="walk-dist">${today.reduce((a, x) => a + x.reps, 0)}</strong><span class="muted">repetições hoje</span></section>
      <div class="cali-pick">${CEX.map(([id, n]) => `<button data-act="caliGo" data-v="${id}"><b>${n}</b><span>${Reps.EXS[id].cue.split(',')[0]}</span></button>`).join('')}</div>
      <section class="card"><h3>Últimas séries</h3>${l.slice(0, 12).map(x => `<div class="row between"><span>${x.date.slice(8)}/${x.date.slice(5, 7)}</span><b>${Reps.EXS[x.id]?.name || x.id}</b><b>${x.reps}x</b></div>`).join('') || '<p class="muted">Nenhuma ainda.</p>'}</section>`;
  };
  Object.assign(acts, {
    caliGo: id => Cali.start(id, r => {
      if (r) { S.cali = [{ date: iso(), id: r.id, reps: r.reps, ms: r.ms }, ...(S.cali || [])].slice(0, 60); save(); toast(`${r.reps} repetições salvas`); }
      render();
    }),
  });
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
