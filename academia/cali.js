/* Calistenia pela câmera: acha o corpo (MediaPipe), confere a posição por um instante (js/reps.js), conta as repetições
   e faz a festa a cada uma: partículas, fogo nos marcos, combo, sons, placar ao vivo com até 6 pessoas. */
const Cali = (() => {
  'use strict';
  const CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
  const MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task';
  let lib;
  const load = () => lib || (lib = import(CDN + '/vision_bundle.mjs').then(async m => {
    const fs = await m.FilesetResolver.forVisionTasks(CDN + '/wasm');
    const mk = d => m.PoseLandmarker.createFromOptions(fs, { baseOptions: { modelAssetPath: MODEL, delegate: d }, runningMode: 'VIDEO', numPoses: 1 });
    return mk('GPU').catch(() => mk('CPU'));
  }).catch(e => { lib = null; throw e; }));

  /* baixa o detector em segundo plano na primeira vez com internet, para a câmera funcionar offline depois */
  const warm = () => {
    if (!navigator.onLine || !('serviceWorker' in navigator)) return;
    try { if (localStorage.getItem('cali_warm') === '1') return; } catch (e) { /* segue */ }
    Promise.all([CDN + '/vision_bundle.mjs', CDN + '/wasm/vision_wasm_internal.js', CDN + '/wasm/vision_wasm_internal.wasm', MODEL].map(u => fetch(u).then(r => { if (!r.ok) throw 0; return r.blob(); })))
      .then(() => { try { localStorage.setItem('cali_warm', '1'); } catch (e) { /* sem armazenamento */ } }).catch(() => {});
  };

  /* ---------- sons (sintetizados, nada para baixar) ---------- */
  let ac, muted = false;
  try { muted = localStorage.getItem('cali_mute') === '1'; } catch (e) {}
  const tone = (f, d = .12, type = 'sine', v = .12, at = 0) => {
    if (muted) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
      o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + .02);
    } catch (e) { /* sem áudio */ }
  };
  const Sfx = {
    rep: c => { tone(420 + Math.min(c, 12) * 42, .1, 'triangle', .14); tone(840 + Math.min(c, 12) * 84, .06, 'sine', .05, .02); },
    five: () => [523, 659, 784].forEach((f, i) => tone(f, .18, 'triangle', .13, i * .06)),
    tick: () => tone(760, .07, 'square', .06),
    go: () => { tone(880, .35, 'sawtooth', .09); tone(1320, .35, 'triangle', .08, .02); },
    pass: () => { tone(500, .09, 'square', .07); tone(760, .14, 'square', .07, .08); },
    end: () => [392, 523, 659, 784].forEach((f, i) => tone(f, .2, 'triangle', .12, i * .08)),
    win: () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, .22, 'triangle', .13, i * .09)),
  };

  /* ---------- partículas ---------- */
  const COLORS = ['#e53935', '#ffffff', '#ff9442', '#38d6bb', '#9a96ff', '#f4c542'];
  const mkFx = host => {
    const cv = document.createElement('canvas'); cv.className = 'cam-fx'; host.appendChild(cv);
    const x = cv.getContext('2d'); let P = [], raf = 0;
    const size = () => { const dpr = Math.min(2, devicePixelRatio || 1); cv.width = host.clientWidth * dpr; cv.height = host.clientHeight * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); };
    const tick = () => {
      raf = 0; x.clearRect(0, 0, cv.width, cv.height);
      P = P.filter(p => p.l > 0);
      P.forEach(p => {
        p.vy += p.g; p.x += p.vx; p.y += p.vy; p.vx *= .985; p.r += p.vr; p.l -= 1;
        x.save();
        if (p.f) { // chama: brilha somando luz, vai de amarelo a vermelho e encolhe
          const k = Math.max(0, p.l / p.L), rad = p.z * (.35 + k * .65);
          p.vx += Math.sin((p.L - p.l) * .35 + p.r) * .06;
          x.globalCompositeOperation = 'lighter'; x.translate(p.x, p.y);
          const g = x.createRadialGradient(0, 0, 0, 0, 0, rad);
          g.addColorStop(0, `hsla(${8 + k * 44}, 100%, ${52 + k * 22}%, ${.85 * k})`); g.addColorStop(1, `hsla(${k * 18}, 100%, 45%, 0)`);
          x.fillStyle = g; x.beginPath(); x.arc(0, 0, rad, 0, 7); x.fill();
        } else {
          x.globalAlpha = Math.min(1, p.l / 18); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c;
          if (p.s) x.fillRect(-p.s, -p.s / 2, p.s * 2, p.s); else { x.beginPath(); x.arc(0, 0, p.z, 0, 7); x.fill(); }
        }
        x.restore();
      });
      if (P.length) raf = requestAnimationFrame(tick);
    };
    const add = a => { P.push(...a); if (!raf) { if (cv.width < 10) size(); raf = requestAnimationFrame(tick); } };
    const r = (a, b) => a + Math.random() * (b - a);
    return {
      size,
      burst: (px, py, n = 16, power = 1) => add(Array.from({ length: n }, () => { const a = r(0, 6.28), v = r(2, 7) * power; return { x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.5, g: .12, l: r(28, 50), z: r(2, 5), c: COLORS[Math.random() * COLORS.length | 0], r: 0, vr: 0 }; })),
      /* fogo: chamas que sobem de um ponto (px, py), espalhadas por `spread` px */
      fire: (px, py, n = 14, spread = 30, power = 1) => add(Array.from({ length: n }, () => { const L = r(26, 44); return { x: px + r(-spread, spread), y: py + r(-6, 6), vx: r(-.6, .6), vy: -r(1.8, 3.6) * power, g: -.015, l: L, L, z: r(9, 17), f: 1, r: r(0, 6), vr: 0 }; })),
      /* fogo ao longo da borda de baixo da tela */
      fireEdge: (n = 10, power = 2.3) => { const w = host.clientWidth, h = host.clientHeight; add(Array.from({ length: n }, () => { const L = r(34, 56); return { x: r(w * .04, w * .96), y: h + 6, vx: r(-.5, .5), vy: -r(2.4, 4.4) * power, g: -.012, l: L, L, z: r(14, 24), f: 1, r: r(0, 6), vr: 0 }; })); },
    };
  };
  /* fogo subindo pela borda de baixo, no resultado da batalha (n = intensidade, vence = mais forte) */
  const celebrate = (n = 120) => {
    const h = document.createElement('div'); h.className = 'cam-celebrate'; document.body.appendChild(h);
    const f = mkFx(h); f.size(); let k = 0;
    const t = setInterval(() => { f.fireEdge(n > 100 ? 7 : 4); if (++k >= (n > 100 ? 14 : 8)) clearInterval(t); }, 130);
    setTimeout(() => { clearInterval(t); h.remove(); }, 4200);
  };

  const PRAISE = ['BOA!', 'FORTE!', 'ISSO!', 'IMPARÁVEL!', 'MONSTRO!', 'LENDA!'];
  const ini = n => (String(n || '?').trim().charAt(0) || '?').toUpperCase();
  const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

  const start = (id, done, opts = {}) => {
    const ex = Reps.EXS[id], B = opts.battle, rctx = {};
    let counter = Reps.createCounter(id, rctx), check = null;
    const hold = ex.hold ? Reps.createHold(id) : null; // prancha: cronômetro em vez de repetições
    let rec = null; // vídeo do treino, para rever (apaga em 12 horas)
    let holdValid = false, holdShown = -1;
    const el = document.createElement('div');
    el.id = 'cam'; if (B) el.classList.add('battle'); if (hold) el.classList.add('hold');
    el.innerHTML = `<video playsinline muted></video><canvas class="cam-pose"></canvas>
      <div class="cam-vig"></div>
      <div class="cam-top"><b>${ex.name}</b><span class="cam-time" hidden></span><span class="cam-tb"><button data-snd aria-label="Som">${muted ? '🔇' : '🔊'}</button><button data-x aria-label="Fechar">✕</button></span></div>
      <div class="cam-board" hidden></div>
      <div class="cam-core"><svg viewBox="0 0 200 200"><circle class="rt" cx="100" cy="100" r="92"/><circle class="rp" cx="100" cy="100" r="92"/></svg><div class="cam-n">0</div><div class="cam-combo"></div></div>
      <div class="cam-slam"></div><div class="cam-toast"></div><div class="cam-cd"></div>
      <div class="cam-msg">Abrindo câmera…</div>
      <div class="cam-bot"><button class="btn block" data-end hidden>Terminar</button><button class="btn ghost block" data-skip hidden>Começar assim</button></div>`;
    document.body.appendChild(el);
    const $ = s => el.querySelector(s), video = $('video'), cv = $('.cam-pose'), ctx = cv.getContext('2d');
    const fx = mkFx(el); fx.size();
    const C = 2 * Math.PI * 92, rp = $('.rp'); rp.style.strokeDasharray = C; rp.style.strokeDashoffset = C;
    let stream, pose, raf, alive = true, t0 = 0, countdown = 0, lastTs = -1, endAt = 0, peerReady = false, myReady = false, loopOn = false, ending = false;
    let players = [], myRank = 0, lastRep = 0, streak = 0, lastCd = -1, lastSec = -1, lastLead = 0, leads = 0, lastPass = 0, checkT = 0, wasLead = false, beaten = new Set();
    const msg = t => { const m = $('.cam-msg'); m.textContent = t; m.style.opacity = t ? 1 : 0; };
    const send = m => { try { B.conn.send(m); } catch (e) {} };
    const pulse = (sel, cls, ms = 400) => { const e = $(sel); e.classList.remove(cls); void e.offsetWidth; e.classList.add(cls); setTimeout(() => e.classList.remove(cls), ms); };
    const centre = () => { const r = $('.cam-core').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
    const slam = (t, c) => { const s = $('.cam-slam'); s.textContent = t; s.style.setProperty('--c', c || '#e53935'); s.classList.remove('go'); void s.offsetWidth; s.classList.add('go'); };
    const toast = (t, gold) => { const s = $('.cam-toast'); s.textContent = t; s.classList.toggle('gold', !!gold); s.classList.remove('go'); void s.offsetWidth; s.classList.add('go'); };

    /* ---------- placar ao vivo ---------- */
    const rows = {};
    const paint = () => {
      const board = $('.cam-board'); if (!B) return;
      board.hidden = false;
      const list = players.map(p => ({ ...p, n: p.me ? counter.reps : p.n })).sort((a, b) => b.n - a.n || (a.me ? -1 : 1));
      const max = Math.max(1, ...list.map(p => p.n));
      board.style.height = list.length * 40 + 'px';
      list.forEach((p, i) => {
        let r = rows[p.id];
        if (!r) { r = rows[p.id] = document.createElement('div'); r.className = 'bp' + (p.me ? ' me' : ''); r.innerHTML = '<span class="rk"></span><span class="av"></span><span class="nm"></span><span class="bb"><i></i></span><b></b>'; board.appendChild(r); r._n = 0; }
        r.style.transform = `translateY(${i * 40}px)`;
        r.querySelector('.rk').textContent = i + 1; r.querySelector('.av').textContent = ini(p.nick); r.querySelector('.nm').textContent = p.me ? 'Você' : p.nick;
        r.querySelector('.bb i').style.width = Math.round(p.n / max * 100) + '%'; r.querySelector('b').textContent = p.n;
        r.classList.toggle('lead', i === 0 && p.n > 0);
        if (p.n > r._n) { r.classList.remove('up'); void r.offsetWidth; r.classList.add('up'); }
        r._n = p.n;
      });
      Object.keys(rows).forEach(k => { if (!list.some(p => p.id === k)) { rows[k].remove(); delete rows[k]; } });
      // passou alguém? assumiu a liderança? Só avisa quando vira verdade de novo (estar na frente de verdade, sem empate),
      // com intervalo entre os avisos e no máximo 3 de liderança por batalha
      const rank = list.findIndex(p => p.me) + 1, mine = list[rank - 1]?.n || 0, now = Date.now();
      const lead = mine > 0 && list.length > 1 && list.every(p => p.me || p.n < mine);
      const beat = new Set(list.filter(p => !p.me && p.n > 0 && p.n < mine).map(p => p.id));
      if (t0 && list.length > 1) {
        const fresh = list.find(p => beat.has(p.id) && !beaten.has(p.id));
        if (lead && !wasLead && mine >= 3 && now - lastLead > 20000 && leads < 3) { lastLead = now; leads++; toast('VOCÊ ASSUMIU A LIDERANÇA', true); Sfx.pass(); const [x, y] = centre(); fx.fire(x, y + 80, 14, 34); navigator.vibrate?.([30, 40, 60]); }
        else if (fresh && !lead && now - lastPass > 8000) { lastPass = now; toast(`Passou ${fresh.nick}`); Sfx.pass(); }
        else if (rank > myRank) pulse('.cam-board', 'shake', 380);
      }
      wasLead = lead; beaten = beat; myRank = rank;
    };
    const setPlayers = l => { players = l; paint(); if (!countdown) { const rd = l.filter(p => p.ready).length; msg(B.host ? `Prontos: ${rd}/${l.length}` : 'Esperando todos ficarem prontos…'); } };

    const go = () => { countdown = performance.now() + 4000; endAt = countdown + (B ? B.secs * 1000 : 0); if (!loopOn) { loopOn = true; loop(); } };
    const tryGo = () => { if (B.host && peerReady && myReady) { send({ t: 'go' }); go(); } };
    if (B) {
      $('.cam-time').hidden = false; $('[data-end]').remove();
      B.conn.on('data', m => {
        if (m.t === 'players') setPlayers(m.list);
        else if (m.t === 'ready') { peerReady = true; tryGo(); }
        else if (m.t === 'go' && myReady) go();
        else if (m.t === 'closed' && alive && !ending) { msg('A sala foi fechada'); setTimeout(() => finish(false), 1500); }
        else if (m.t === 'r' || m.t === 'done') setPlayers([{ id: 'me', nick: 'Você', n: 0, me: true }, { id: 'opp', nick: 'Amigo', n: m.n | 0, done: m.t === 'done' }]); // modo direto (2 pessoas)
      });
    }

    const finish = save => {
      alive = false; cancelAnimationFrame(raf);
      el.remove();
      const hms = hold ? Math.round(hold.stop(performance.now(), holdValid)) : 0; // prancha: o tempo para na queda
      const res = hold ? { id, reps: Math.round(hms / 1000), ms: hms } : { id, reps: counter.reps, ms: Date.now() - t0 };
      if (save && (hold ? hms >= 1000 : counter.reps > 0)) res.rid = rec?.stop({ title: `${ex.name} · ${hold ? clock(hms) : counter.reps + ' repetições'}` }) || undefined;
      if (!res.rid) rec?.cancel();
      stream?.getTracks().forEach(t => t.stop());
      if (B && save) { const list = players.map(p => p.me ? { ...p, n: counter.reps } : p); const opp = Math.max(0, ...list.filter(p => !p.me).map(p => p.n)); done({ ...res, opp, players: list, battle: true }); }
      else if (save && (hold ? hms >= 1000 : counter.reps > 0)) done(res);
      else done(null);
    };
    const begin = () => {
      $('[data-skip]').hidden = true;
      if (B) { myReady = true; msg(B.host ? 'Esperando os outros ficarem prontos…' : 'Esperando todos ficarem prontos…'); send({ t: 'ready' }); tryGo(); }
      else countdown = performance.now() + 3000;
    };
    /* prancha: confirma a pose por 0,6 s e conta desde o primeiro quadro bom; ao cair ou sair, o tempo para na queda */
    const clock = ms => { const s = ms / 1000 | 0; return `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`; };
    const onHold = (lm, now) => {
      const h = hold.update(lm, video.videoWidth / video.videoHeight, now); holdValid = h.valid;
      if (!h.run) { rp.style.strokeDashoffset = C * (1 - h.progress); msg(!lm ? 'Não vejo você. Afaste o celular' : h.hint || ex.start); return; }
      if (!t0) { t0 = Date.now(); rec?.start(); $('[data-end]').hidden = false; slam('VAI!', '#38d6bb'); Sfx.go(); navigator.vibrate?.(60); }
      const sec = h.ms / 1000 | 0;
      if (sec !== holdShown) { holdShown = sec; $('.cam-n').textContent = clock(h.ms); if (sec > 0 && sec % 10 === 0) { pulse('.cam-core', 'ping', 500); Sfx.rep(2); } }
      rp.style.strokeDashoffset = C * (1 - (h.ms % 60000) / 60000);
      if (h.ended) { if (ending) return; ending = true; $('.cam-n').textContent = clock(h.ms); slam('FIM!', '#fff'); Sfx.end(); navigator.vibrate?.([80, 40, 80]); msg(''); setTimeout(() => alive && finish(true), 1200); return; }
      msg(h.valid ? '' : h.hint || 'Volte para a posição!');
    };
    /* conferência rápida: vê se a pessoa está na posição de começo (cerca de 0,7 s) e já vai */
    const startCheck = () => { check = Reps.createChecker(id, rctx); checkT = performance.now(); $('[data-skip]').hidden = true; rp.style.strokeDashoffset = C; msg(ex.cue); };
    $('[data-skip]').onclick = () => { check = null; begin(); };
    $('[data-x]').onclick = () => finish(false);
    $('[data-snd]').onclick = e => { muted = !muted; try { localStorage.setItem('cali_mute', muted ? '1' : '0'); } catch (x) {} e.currentTarget.textContent = muted ? '🔇' : '🔊'; Sfx.tick(); };
    const eb = $('[data-end]'); if (eb) eb.onclick = () => finish(true);

    const draw = lm => {
      const W = cv.width, H = cv.height;
      ctx.clearRect(0, 0, W, H);
      if (!lm) return;
      const vw = video.videoWidth, vh = video.videoHeight, s = Math.max(W / vw, H / vh), ox = (W - vw * s) / 2, oy = (H - vh * s) / 2;
      const P = i => [lm[i].x * vw * s + ox, lm[i].y * vh * s + oy];
      ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.strokeStyle = '#e53935'; ctx.fillStyle = '#fff'; ctx.shadowColor = '#e53935'; ctx.shadowBlur = 12;
      Reps.LINES.forEach(([a, b]) => { if ((lm[a].visibility ?? 1) < .4 || (lm[b].visibility ?? 1) < .4) return; const A = P(a), Bp = P(b); ctx.beginPath(); ctx.moveTo(...A); ctx.lineTo(...Bp); ctx.stroke(); });
      [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28].forEach(i => { if ((lm[i].visibility ?? 1) < .4) return; const p = P(i); ctx.beginPath(); ctx.arc(p[0], p[1], 6, 0, 7); ctx.fill(); });
    };

    /* a cada repetição: festa */
    const onRep = (n, now) => {
      streak = now - lastRep < 2800 ? streak + 1 : 1; lastRep = now;
      const num = $('.cam-n'); num.textContent = n; num.style.setProperty('--k', Math.min(streak, 10)); pulse('.cam-n', 'pop', 300); pulse('.cam-core', 'ping', 500); pulse('.cam-vig', 'flash', 350);
      const cb = $('.cam-combo'); cb.textContent = streak >= 3 ? `COMBO x${streak}` : ''; cb.style.setProperty('--k', Math.min(streak, 10)); if (streak >= 3) pulse('.cam-combo', 'hit', 300);
      const [x, y] = centre(); fx.burst(x, y, 8 + Math.min(streak, 10), 1 + Math.min(streak, 10) * .05);
      navigator.vibrate?.(28);
      if (n % 5 === 0) {
        slam(n % 10 === 0 ? PRAISE[Math.min(PRAISE.length - 1, n / 10 + 2)] : PRAISE[Math.min(PRAISE.length - 1, (n / 5 - 1) % 3)], n % 10 === 0 ? '#ff9442' : '#e53935');
        fx.burst(x, y, 22, 1.3); if (n % 10 === 0) fx.fire(x, y + 70, 16, 36); navigator.vibrate?.([40, 30, 70]); Sfx.five();
      } else Sfx.rep(streak);
      if (B) { send({ t: 'r', n }); paint(); }
    };

    const loop = () => {
      if (!alive) return;
      raf = requestAnimationFrame(loop);
      if (video.readyState < 2 || video.currentTime === lastTs) return;
      lastTs = video.currentTime;
      const now = performance.now();
      cv.width = el.clientWidth; cv.height = el.clientHeight;
      let r;
      try { r = pose.detectForVideo(video, now); } catch (e) { return; }
      const lm = r?.landmarks?.[0];
      draw(lm);
      if (hold) { onHold(lm, now); return; }
      if (check) {
        const c = check.update(lm, video.videoWidth / video.videoHeight, now);
        rp.style.strokeDashoffset = C * (1 - c.progress);
        if (c.ready) { check = null; slam('PRONTO', '#38d6bb'); Sfx.pass(); navigator.vibrate?.(40); setTimeout(() => alive && begin(), 300); }
        else {
          msg(!lm ? 'Não vejo você. Afaste o celular' : c.hint || ex.cue);
          if (now - checkT > 5000) $('[data-skip]').hidden = false; // não passou? deixa começar mesmo assim
        }
        return;
      }
      if (!countdown) return;
      if (now < countdown) {
        const k = Math.ceil((countdown - now) / 1000) - 1;
        if (k !== lastCd) { lastCd = k; const c = $('.cam-cd'); c.textContent = k > 0 ? k : 'VAI!'; c.classList.remove('go'); void c.offsetWidth; c.classList.add('go'); k > 0 ? Sfx.tick() : Sfx.go(); if (k <= 0) { const [x, y] = centre(); fx.burst(x, y, 50, 1.6); navigator.vibrate?.(80); } }
        msg(''); return;
      }
      if (!t0) { t0 = Date.now(); rec?.start(); if (!B) $('[data-end]').hidden = false; $('.cam-cd').classList.remove('go'); $('.cam-cd').textContent = ''; }
      if (B) {
        const left = Math.max(0, Math.ceil((endAt - now) / 1000));
        const tm = $('.cam-time'); tm.textContent = left + 's'; tm.classList.toggle('hot', left <= 10);
        if (left !== lastSec) { lastSec = left; if (left <= 10 && left > 0) { Sfx.tick(); pulse('.cam-vig', 'warn', 600); } }
        if (now >= endAt && !ending) {
          ending = true; send({ t: 'done', n: counter.reps }); slam('FIM!', '#fff'); Sfx.end(); fx.fireEdge(8); navigator.vibrate?.([80, 40, 80]);
          const wait = Date.now(); const t = setInterval(() => { if (!alive) return clearInterval(t); if (players.every(p => p.me || p.done) || Date.now() - wait > 3000) { clearInterval(t); finish(true); } }, 300);
          setTimeout(() => { if (alive) finish(true); }, 4000);
          return;
        }
        if (ending) return;
      }
      const o = counter.update(lm, video.videoWidth / video.videoHeight, now);
      rp.style.strokeDashoffset = C * (1 - Math.max(0, Math.min(1, o.progress)));
      msg(!lm ? 'Não vejo você. Afaste o celular' : !o.ok ? (o.hint || ex.cue) : o.phase === 'wait' ? 'Comece quando quiser' : o.hint);
      if (o.ev === 'rep') onRep(o.reps, now);
    };
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
        video.srcObject = stream; await video.play();
        rec = Replay.recorder(stream);
        msg('Carregando detector (só na 1ª vez, precisa de internet)…');
        pose = await load();
        if (!alive) return;
        loopOn = true; loop();
        if (hold) { $('.cam-n').textContent = '0:00'; msg(ex.cue); } else startCheck();
      } catch (e) {
        const denied = e && (e.name === 'NotAllowedError' || e.name === 'SecurityError');
        msg(denied ? 'Permita a câmera para contar' : !pose ? 'Não consegui carregar o detector. Conecte à internet' : 'Algo deu errado');
      }
    })();
  };
  return { start, celebrate, Sfx, load, mkFx, warm };
})();
