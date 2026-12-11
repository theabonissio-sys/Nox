/* VitaHub: replay dos treinos. Guarda só o esqueleto (13 pontos, ~12 quadros por segundo), nunca o vídeo.
   Fica no aparelho (localStorage). O replay desenha o esqueleto de novo, com contador e linha do tempo. */
const Replay = (() => {
  'use strict';
  const KEY = 'academia-replay', PTS = [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28];
  const BONES = [[1, 2], [1, 3], [3, 5], [2, 4], [4, 6], [1, 7], [2, 8], [7, 8], [7, 9], [9, 11], [8, 10], [10, 12]]; // índices de PTS
  const JOINTS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  const STEP = 80, MAX_FRAMES = 4000, KEEP = 24, CAP = 1.3e6, ROW = PTS.length * 2 + 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

  const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
  const unb64 = t => { const s = atob(t), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };

  /* ---------- gravar ---------- */
  const recorder = () => {
    const rows = []; const ev = []; let t0 = null, last = -1e9, asp = 4 / 3;
    return {
      /* lm = 33 pontos normalizados do MediaPipe; t = relógio em ms */
      add(lm, t, aspect) {
        if (t0 == null) t0 = t;
        const rt = t - t0;
        if (rt - last < STEP || rows.length >= MAX_FRAMES) return;
        last = rt; if (aspect) asp = aspect;
        const row = new Uint8Array(ROW), t10 = Math.min(65535, Math.round(rt / 10));
        row[0] = t10 & 255; row[1] = t10 >> 8;
        PTS.forEach((p, i) => {
          const q = lm?.[p], ok = q && (q.visibility ?? 1) >= .4;
          row[2 + i * 2] = ok ? clamp(Math.round(q.x * 250), 0, 250) : 255;
          row[3 + i * 2] = ok ? clamp(Math.round(q.y * 250), 0, 250) : 255;
        });
        rows.push(row);
      },
      /* marca um momento: n = contagem na tela; txt = texto rápido; ok = deu certo? */
      event(t, o) { if (t0 != null) ev.push({ t: Math.max(0, Math.round(t - t0)), ...o }); },
      get frames() { return rows.length; },
      /* fecha a gravação. meta: { title, unit: 'reps' | 'time' | 'hits' } */
      done(meta = {}) {
        if (rows.length < 8) return null;
        const u = new Uint8Array(rows.length * ROW); rows.forEach((r, i) => u.set(r, i * ROW));
        const ms = (rows[rows.length - 1][0] | rows[rows.length - 1][1] << 8) * 10;
        return { id: `r${Date.now().toString(36)}${(Math.random() * 1296 | 0).toString(36)}`, at: Date.now(), asp: +asp.toFixed(3), ms, ev: ev.slice(-400), d: b64(u), ...meta };
      },
    };
  };

  /* ---------- guardar ---------- */
  const read = () => { try { const l = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(l) ? l : []; } catch (e) { return []; } };
  const write = list => {
    list = list.slice(-KEEP);
    for (;;) {
      try { const s = JSON.stringify(list); if (s.length > CAP && list.length > 1) { list.shift(); continue; } localStorage.setItem(KEY, s); return true; }
      catch (e) { if (list.length <= 1) return false; list.shift(); }
    }
  };
  const save = rec => { if (!rec) return null; return write([...read(), rec]) ? rec.id : null; };
  const get = id => read().find(r => r.id === id) || null;
  const has = id => !!id && read().some(r => r.id === id);
  const remove = id => write(read().filter(r => r.id !== id));

  /* ---------- ver de novo ---------- */
  let view = null;
  const close = () => { if (!view) return; cancelAnimationFrame(view.raf); view.el.remove(); view = null; };
  const clock = ms => { const s = Math.max(0, Math.round(ms / 1000)); return `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`; };

  const open = id => {
    const rec = get(id);
    if (!rec) return false;
    close();
    const u = unb64(rec.d), n = u.length / ROW | 0, T = new Array(n), X = new Array(n);
    for (let i = 0; i < n; i++) {
      T[i] = (u[i * ROW] | u[i * ROW + 1] << 8) * 10;
      X[i] = PTS.map((_, k) => { const x = u[i * ROW + 2 + k * 2], y = u[i * ROW + 3 + k * 2]; return x === 255 ? null : [x / 250, y / 250]; });
    }
    const total = Math.max(T[n - 1], rec.ms || 0, 1000), ev = (rec.ev || []).slice().sort((a, b) => a.t - b.t);
    const el = document.createElement('div'); el.id = 'replay';
    el.innerHTML = `<canvas></canvas><div class="rp-top"><b>${esc(rec.title || 'Replay')}</b><button data-x aria-label="Fechar">✕</button></div>
      <div class="rp-big"><b></b><small></small></div><div class="rp-flash"></div>
      <div class="rp-bar"><div class="rp-line"><button data-play aria-label="Pausar">⏸</button><input type="range" min="0" max="${total}" step="10" value="0" aria-label="Linha do tempo"><span class="rp-t">0:00</span></div>
      <div class="rp-speed">${[['.5', '0,5x'], ['1', '1x'], ['2', '2x']].map(([v, l]) => `<button data-s="${v}" class="${v === '1' ? 'on' : ''}">${l}</button>`).join('')}</div></div>`;
    document.body.appendChild(el);
    const cv = el.querySelector('canvas'), x = cv.getContext('2d'), range = el.querySelector('input'), play = el.querySelector('[data-play]');
    const big = el.querySelector('.rp-big b'), sub = el.querySelector('.rp-big small'), flash = el.querySelector('.rp-flash'), tt = el.querySelector('.rp-t');
    const S = view = { el, raf: 0 };
    let cur = 0, speed = 1, playing = true, last = performance.now(), shownN = null, flashAt = -1, pos = 0, evI = 0;

    const size = () => { const dpr = Math.min(2, devicePixelRatio || 1); cv.width = el.clientWidth * dpr; cv.height = el.clientHeight * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); };
    size(); addEventListener('resize', size);
    /* esqueleto no instante t (mistura os dois quadros vizinhos) */
    const at = t => {
      while (pos < n - 1 && T[pos + 1] <= t) pos++;
      while (pos > 0 && T[pos] > t) pos--;
      const a = X[pos], b = X[Math.min(n - 1, pos + 1)], k = pos < n - 1 && T[pos + 1] > T[pos] ? clamp((t - T[pos]) / (T[pos + 1] - T[pos]), 0, 1) : 0;
      return a.map((p, i) => p && b[i] ? [p[0] + (b[i][0] - p[0]) * k, p[1] + (b[i][1] - p[1]) * k] : (p || b[i]));
    };
    const draw = () => {
      const W = el.clientWidth, H = el.clientHeight;
      x.clearRect(0, 0, W, H);
      const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0e1424'); g.addColorStop(1, '#070a12'); x.fillStyle = g; x.fillRect(0, 0, W, H);
      // moldura do quadro da câmera, no mesmo formato em que foi gravado
      const asp = rec.asp || 4 / 3, bh = Math.min(H * .66, (W - 24) / asp), bw = bh * asp, ox = (W - bw) / 2, oy = H * .5 - bh / 2 + 6;
      x.strokeStyle = '#ffffff14'; x.lineWidth = 1; x.strokeRect(ox, oy, bw, bh);
      const P = at(cur).map(p => p && [ox + (1 - p[0]) * bw, oy + p[1] * bh]); // espelhado, como na câmera
      x.lineCap = 'round'; x.lineWidth = 5; x.strokeStyle = '#b6f23a'; x.shadowColor = '#b6f23a'; x.shadowBlur = 14;
      BONES.forEach(([a, b]) => { if (P[a] && P[b]) { x.beginPath(); x.moveTo(...P[a]); x.lineTo(...P[b]); x.stroke(); } });
      x.fillStyle = '#fff';
      JOINTS.forEach(i => { if (P[i]) { x.beginPath(); x.arc(P[i][0], P[i][1], 6, 0, 7); x.fill(); } });
      if (P[0] && P[1] && P[2]) { x.lineWidth = 4; x.beginPath(); x.arc(P[0][0], P[0][1], Math.hypot(P[1][0] - P[2][0], P[1][1] - P[2][1]) * .42, 0, 7); x.stroke(); }
      x.shadowBlur = 0;
    };
    /* contador e avisos conforme o tempo */
    const hud = () => {
      let c = null, f = null;
      for (let i = 0; i < ev.length && ev[i].t <= cur; i++) { if (ev[i].n != null) c = ev[i].n; if (ev[i].txt && cur - ev[i].t < 1100) f = ev[i]; }
      if (rec.unit === 'time') { big.textContent = clock(cur); sub.textContent = ''; }
      else { const v = c ?? 0; if (v !== shownN) { shownN = v; big.textContent = v; big.classList.remove('pop'); void big.offsetWidth; big.classList.add('pop'); } sub.textContent = rec.unit === 'hits' ? 'acertos' : 'repetições'; }
      if (f && f.t !== flashAt) { flashAt = f.t; flash.textContent = f.txt; flash.classList.remove('go'); flash.classList.toggle('bad', f.ok === false); void flash.offsetWidth; flash.classList.add('go'); }
      if (!f) flashAt = -1;
      tt.textContent = `${clock(cur)} / ${clock(total)}`; range.value = cur;
    };
    const tick = now => {
      S.raf = requestAnimationFrame(tick);
      const dt = now - last; last = now;
      if (playing) { cur += dt * speed; if (cur >= total) { cur = total; playing = false; play.textContent = '↻'; play.setAttribute('aria-label', 'Rever'); } }
      draw(); hud();
    };
    const seek = t => { cur = clamp(t, 0, total); pos = 0; shownN = null; };
    el.querySelector('[data-x]').onclick = () => { removeEventListener('resize', size); close(); };
    play.onclick = () => {
      if (cur >= total) { seek(0); playing = true; } else playing = !playing;
      play.textContent = playing ? '⏸' : '▶'; play.setAttribute('aria-label', playing ? 'Pausar' : 'Tocar'); last = performance.now();
    };
    let was = true;
    range.addEventListener('pointerdown', () => { was = playing; playing = false; });
    range.addEventListener('input', () => { seek(+range.value); });
    range.addEventListener('change', () => { playing = was && cur < total; play.textContent = playing ? '⏸' : (cur >= total ? '↻' : '▶'); last = performance.now(); });
    el.querySelectorAll('[data-s]').forEach(b => { b.onclick = () => { speed = +b.dataset.s; el.querySelectorAll('[data-s]').forEach(o => o.classList.toggle('on', o === b)); }; });
    S.raf = requestAnimationFrame(tick);
    return true;
  };

  return { recorder, save, get, has, remove, open, close, count: () => read().length };
})();
