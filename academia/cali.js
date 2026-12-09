/* Calistenia pela câmera: acha o corpo (MediaPipe), conta as repetições (js/reps.js) e faz a festa a cada uma:
   partículas, combo, sons, placar ao vivo com até 6 pessoas. */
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
  const COLORS = ['#b6f23a', '#ffffff', '#ff9442', '#38d6bb', '#9a96ff', '#f4c542'];
  const mkFx = host => {
    const cv = document.createElement('canvas'); cv.className = 'cam-fx'; host.appendChild(cv);
    const x = cv.getContext('2d'); let P = [], raf = 0;
    const size = () => { const dpr = Math.min(2, devicePixelRatio || 1); cv.width = host.clientWidth * dpr; cv.height = host.clientHeight * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); };
    const tick = () => {
      raf = 0; x.clearRect(0, 0, cv.width, cv.height);
      P = P.filter(p => p.l > 0);
      P.forEach(p => {
        p.vy += p.g; p.x += p.vx; p.y += p.vy; p.vx *= .985; p.r += p.vr; p.l -= 1;
        x.save(); x.globalAlpha = Math.min(1, p.l / 18); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c;
        if (p.s) x.fillRect(-p.s, -p.s / 2, p.s * 2, p.s); else { x.beginPath(); x.arc(0, 0, p.z, 0, 7); x.fill(); }
        x.restore();
      });
      if (P.length) raf = requestAnimationFrame(tick);
    };
    const add = a => { P.push(...a); if (!raf) { if (cv.width < 10) size(); raf = requestAnimationFrame(tick); } };
    const r = (a, b) => a + Math.random() * (b - a);
    return {
      size,
      burst: (px, py, n = 16, power = 1) => add(Array.from({ length: n }, () => { const a = r(0, 6.28), v = r(2, 7) * power; return { x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.5, g: .12, l: r(28, 50), z: r(2, 5), c: COLORS[Math.random() * COLORS.length | 0], r: 0, vr: 0 }; })),
      confetti: (n = 90) => { const w = host.clientWidth; add(Array.from({ length: n }, () => ({ x: r(0, w), y: r(-60, 0), vx: r(-2, 2), vy: r(1, 5), g: .09, l: r(90, 160), s: r(4, 8), c: COLORS[Math.random() * COLORS.length | 0], r: r(0, 6), vr: r(-.25, .25) }))); },
    };
  };
  /* confete de tela cheia para a tela de resultado */
  const celebrate = (n = 120) => {
    const h = document.createElement('div'); h.className = 'cam-celebrate'; document.body.appendChild(h);
    const f = mkFx(h); f.size(); f.confetti(n); setTimeout(() => f.confetti(n / 2), 500); setTimeout(() => h.remove(), 4200);
  };

  const PRAISE = ['BOA!', 'FORTE!', 'ISSO!', 'IMPARÁVEL!', 'MONSTRO!', 'LENDA!'];
  const ini = n => (String(n || '?').trim().charAt(0) || '?').toUpperCase();
  const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

  const start = (id, done, opts = {}) => {
    const ex = Reps.EXS[id], B = opts.battle, calKey = 'cali_cal_' + id;
    let cal = null; try { cal = JSON.parse(localStorage.getItem(calKey)); if (!(cal && cal.top - cal.bottom >= 30)) cal = null; } catch (e) {}
    let counter = Reps.createCounter(id, cal), calib = null;
    const el = document.createElement('div');
    el.id = 'cam'; if (B) el.classList.add('battle');
    el.innerHTML = `<video playsinline muted></video><canvas class="cam-pose"></canvas>
      <div class="cam-vig"></div>
      <div class="cam-top"><b>${ex.name}</b><span class="cam-time" hidden></span><span class="cam-tb"><button data-recal aria-label="Recalibrar" hidden>↻</button><button data-snd aria-label="Som">${muted ? '🔇' : '🔊'}</button><button data-x aria-label="Fechar">✕</button></span></div>
      <div class="cam-board" hidden></div>
      <div class="cam-core"><svg viewBox="0 0 200 200"><circle class="rt" cx="100" cy="100" r="92"/><circle class="rp" cx="100" cy="100" r="92"/></svg><div class="cam-n">0</div><div class="cam-combo"></div></div>
      <div class="cam-slam"></div><div class="cam-toast"></div><div class="cam-cd"></div>
      <div class="cam-msg">Abrindo câmera…</div>
      <div class="cam-bot"><button class="btn block" data-end hidden>Terminar</button><button class="btn ghost block" data-skip hidden>Pular calibração</button></div>`;
    document.body.appendChild(el);
    const $ = s => el.querySelector(s), video = $('video'), cv = $('.cam-pose'), ctx = cv.getContext('2d');
    const fx = mkFx(el); fx.size();
    const C = 2 * Math.PI * 92, rp = $('.rp'); rp.style.strokeDasharray = C; rp.style.strokeDashoffset = C;
    let stream, pose, raf, alive = true, t0 = 0, countdown = 0, lastTs = -1, endAt = 0, peerReady = false, myReady = false, loopOn = false, ending = false;
    let players = [], myRank = 0, lastRep = 0, streak = 0, lastCd = -1, lastSec = -1;
    const msg = t => { const m = $('.cam-msg'); m.textContent = t; m.style.opacity = t ? 1 : 0; };
    const send = m => { try { B.conn.send(m); } catch (e) {} };
    const pulse = (sel, cls, ms = 400) => { const e = $(sel); e.classList.remove(cls); void e.offsetWidth; e.classList.add(cls); setTimeout(() => e.classList.remove(cls), ms); };
    const centre = () => { const r = $('.cam-core').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
    const slam = (t, c) => { const s = $('.cam-slam'); s.textContent = t; s.style.setProperty('--c', c || '#b6f23a'); s.classList.remove('go'); void s.offsetWidth; s.classList.add('go'); };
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
      // passou alguém? assumiu a liderança?
      const rank = list.findIndex(p => p.me);
      if (t0 && myRank && rank < myRank && list.length > 1) {
        const below = list[rank + 1];
        if (rank === 0 && list[0].n > 0) { toast('VOCÊ ASSUMIU A LIDERANÇA', true); Sfx.five(); const [x, y] = centre(); fx.confetti(40); fx.burst(x, y, 30, 1.4); navigator.vibrate?.([30, 40, 60]); }
        else if (below) { toast(`Passou ${below.nick}`); Sfx.pass(); }
      } else if (t0 && myRank && rank > myRank) { pulse('.cam-board', 'shake', 380); }
      myRank = rank + 1;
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
      stream?.getTracks().forEach(t => t.stop());
      try { pose?.close(); } catch (e) {}
      el.remove();
      const res = { id, reps: counter.reps, ms: Date.now() - t0 };
      if (B && save) { const list = players.map(p => p.me ? { ...p, n: counter.reps } : p); const opp = Math.max(0, ...list.filter(p => !p.me).map(p => p.n)); done({ ...res, opp, players: list, battle: true }); }
      else if (save && counter.reps > 0) done(res);
      else done(null);
    };
    const begin = () => {
      $('[data-skip]').hidden = true; $('[data-recal]').hidden = !!(B && myReady);
      if (B) { myReady = true; $('[data-recal]').hidden = true; msg(B.host ? 'Esperando os outros ficarem prontos…' : 'Esperando todos ficarem prontos…'); send({ t: 'ready' }); tryGo(); }
      else countdown = performance.now() + 4000;
    };
    const startCal = () => { calib = Reps.createCalibrator(id); $('[data-skip]').hidden = false; $('[data-recal]').hidden = true; rp.style.strokeDashoffset = C; msg('Calibrando: faça 2 repetições devagar e completas'); };
    $('[data-skip]').onclick = () => { calib = null; cal = null; counter = Reps.createCounter(id); begin(); };
    $('[data-recal]').onclick = () => { try { localStorage.removeItem(calKey); } catch (e) {} cal = null; counter = Reps.createCounter(id); countdown = 0; startCal(); };
    $('[data-x]').onclick = () => finish(false);
    $('[data-snd]').onclick = e => { muted = !muted; try { localStorage.setItem('cali_mute', muted ? '1' : '0'); } catch (x) {} e.currentTarget.textContent = muted ? '🔇' : '🔊'; Sfx.tick(); };
    const eb = $('[data-end]'); if (eb) eb.onclick = () => finish(true);

    const draw = lm => {
      const W = cv.width, H = cv.height;
      ctx.clearRect(0, 0, W, H);
      if (!lm) return;
      const vw = video.videoWidth, vh = video.videoHeight, s = Math.max(W / vw, H / vh), ox = (W - vw * s) / 2, oy = (H - vh * s) / 2;
      const P = i => [lm[i].x * vw * s + ox, lm[i].y * vh * s + oy];
      ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.strokeStyle = '#b6f23a'; ctx.fillStyle = '#fff'; ctx.shadowColor = '#b6f23a'; ctx.shadowBlur = 12;
      Reps.LINES.forEach(([a, b]) => { if ((lm[a].visibility ?? 1) < .4 || (lm[b].visibility ?? 1) < .4) return; const A = P(a), Bp = P(b); ctx.beginPath(); ctx.moveTo(...A); ctx.lineTo(...Bp); ctx.stroke(); });
      [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28].forEach(i => { if ((lm[i].visibility ?? 1) < .4) return; const p = P(i); ctx.beginPath(); ctx.arc(p[0], p[1], 6, 0, 7); ctx.fill(); });
    };

    /* a cada repetição: festa */
    const onRep = (n, now) => {
      streak = now - lastRep < 2800 ? streak + 1 : 1; lastRep = now;
      const num = $('.cam-n'); num.textContent = n; num.style.setProperty('--k', Math.min(streak, 10)); pulse('.cam-n', 'pop', 300); pulse('.cam-core', 'ping', 500); pulse('.cam-vig', 'flash', 350);
      const cb = $('.cam-combo'); cb.textContent = streak >= 3 ? `COMBO x${streak}` : ''; cb.style.setProperty('--k', Math.min(streak, 10)); if (streak >= 3) pulse('.cam-combo', 'hit', 300);
      const [x, y] = centre(); fx.burst(x, y, 12 + Math.min(streak, 10) * 2, 1 + Math.min(streak, 10) * .08);
      navigator.vibrate?.(28);
      if (n % 5 === 0) {
        slam(n % 10 === 0 ? PRAISE[Math.min(PRAISE.length - 1, n / 10 + 2)] : PRAISE[Math.min(PRAISE.length - 1, (n / 5 - 1) % 3)], n % 10 === 0 ? '#ff9442' : '#b6f23a');
        fx.burst(x, y, 40, 1.5); if (n % 10 === 0) fx.confetti(60); navigator.vibrate?.([40, 30, 70]); Sfx.five();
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
      if (calib) {
        const c = calib.update(lm, video.videoWidth / video.videoHeight, now);
        rp.style.strokeDashoffset = C * (1 - c.progress);
        if (c.done) { cal = c.cal; try { localStorage.setItem(calKey, JSON.stringify(cal)); } catch (e) {} counter = Reps.createCounter(id, cal); calib = null; slam('CALIBRADO', '#38d6bb'); Sfx.five(); const [x, y] = centre(); fx.burst(x, y, 36, 1.4); navigator.vibrate?.([30, 30, 60]); setTimeout(() => alive && begin(), 900); countdown = 0; }
        else msg(!lm ? 'Não vejo você. Afaste o celular' : !c.ok ? (c.hint || ex.cue) : c.hint || 'Calibrando: faça 2 repetições devagar e completas');
        return;
      }
      if (!countdown) return;
      if (now < countdown) {
        const k = Math.ceil((countdown - now) / 1000) - 1;
        if (k !== lastCd) { lastCd = k; const c = $('.cam-cd'); c.textContent = k > 0 ? k : 'VAI!'; c.classList.remove('go'); void c.offsetWidth; c.classList.add('go'); k > 0 ? Sfx.tick() : Sfx.go(); if (k <= 0) { const [x, y] = centre(); fx.burst(x, y, 50, 1.6); navigator.vibrate?.(80); } }
        msg(''); return;
      }
      if (!t0) { t0 = Date.now(); $('[data-recal]').hidden = true; if (!B) $('[data-end]').hidden = false; $('.cam-cd').classList.remove('go'); $('.cam-cd').textContent = ''; }
      if (B) {
        const left = Math.max(0, Math.ceil((endAt - now) / 1000));
        const tm = $('.cam-time'); tm.textContent = left + 's'; tm.classList.toggle('hot', left <= 10);
        if (left !== lastSec) { lastSec = left; if (left <= 10 && left > 0) { Sfx.tick(); pulse('.cam-vig', 'warn', 600); } }
        if (now >= endAt && !ending) {
          ending = true; send({ t: 'done', n: counter.reps }); slam('FIM!', '#fff'); Sfx.end(); fx.confetti(80); navigator.vibrate?.([80, 40, 80]);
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
        msg('Carregando detector (só na 1ª vez, precisa de internet)…');
        pose = await load();
        if (!alive) return;
        loopOn = true; loop();
        if (cal) begin(); else startCal();
      } catch (e) {
        const denied = e && (e.name === 'NotAllowedError' || e.name === 'SecurityError');
        msg(denied ? 'Permita a câmera para contar' : !pose ? 'Não consegui carregar o detector. Conecte à internet' : 'Algo deu errado');
      }
    })();
  };
  return { start, celebrate, Sfx };
})();
