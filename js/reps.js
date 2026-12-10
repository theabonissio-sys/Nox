/* VitaHub Calistenia: conta repetições a partir dos pontos do corpo (33 pontos do MediaPipe).
   Aqui só tem matemática, sem câmera nem biblioteca: serve para a tela e para os testes. */
const Reps = (() => {
  'use strict';
  const I = { nose: 0, l: { sh: 11, el: 13, wr: 15, hi: 23, kn: 25, an: 27 }, r: { sh: 12, el: 14, wr: 16, hi: 24, kn: 26, an: 28 } };
  const LINES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28]];
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const pt = (lm, i, asp) => ({ x: lm[i].x * asp, y: lm[i].y, v: lm[i].visibility ?? 1 });
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const med = a => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };
  const angle = (a, b, c) => {
    const p = [a.x - b.x, a.y - b.y], q = [c.x - b.x, c.y - b.y], m = Math.hypot(...p) * Math.hypot(...q);
    return m ? Math.acos(clamp((p[0] * q[0] + p[1] * q[1]) / m, -1, 1)) * 180 / Math.PI : 180;
  };
  /* usa o lado do corpo que a câmera enxerga melhor */
  const side = (lm, keys) => {
    const sc = s => Math.min(...keys.map(k => lm[I[s][k]].visibility ?? 1));
    return sc('l') >= sc('r') ? 'l' : 'r';
  };
  const get = (lm, asp, keys) => {
    const s = side(lm, keys), o = {};
    keys.forEach(k => { o[k] = pt(lm, I[s][k], asp); });
    return { ...o, ok: keys.every(k => o[k].v >= .5) };
  };

  /* de frente os ombros aparecem largos e o tronco encurtado; de lado é o contrário */
  const isFront = (lm, asp) => {
    const ls = pt(lm, 11, asp), rs = pt(lm, 12, asp), hips = [pt(lm, 23, asp), pt(lm, 24, asp)].filter(h => h.v >= .5);
    if (Math.min(ls.v, rs.v) < .5) return false; // um ombro escondido: está de lado
    if (!hips.length) return true;
    const mx = (ls.x + rs.x) / 2, my = (ls.y + rs.y) / 2;
    const torso = Math.hypot(mx - hips.reduce((a, h) => a + h.x, 0) / hips.length, my - hips.reduce((a, h) => a + h.y, 0) / hips.length) || .01;
    return dist(ls, rs) / torso > .55;
  };
  /* flexão de frente: quão acima das mãos estão os ombros, em larguras de ombro (alto = braços esticados) */
  const frontH = (lm, asp) => {
    const ls = pt(lm, 11, asp), rs = pt(lm, 12, asp), lw = pt(lm, 15, asp), rw = pt(lm, 16, asp);
    if (Math.min(ls.v, rs.v, lw.v, rw.v) < .5) return null;
    const w = dist(ls, rs);
    return w < .02 ? null : ((lw.y + rw.y) / 2 - (ls.y + rs.y) / 2) / w;
  };
  const FRONT_REF = 1.3;   // altura típica dos ombros acima das mãos, até a pessoa mostrar a dela
  const FRONT_MIN = .75;   // abaixo disso os braços não estão esticados

  /* cada exercício: uma medida (valor), e os limites para descer (lo) e voltar (hi).
     start = como a pessoa deve estar para começar; a conferência espera ver isso por um instante */
  const EXS = {
    flexao: {
      name: 'Flexão', cue: 'Fique de frente para a câmera (de lado também vale), com o corpo no quadro', start: 'Posição de flexão, braços esticados', lo: 100, hi: 150, half: 125,
      metric: (lm, a, ctx = {}) => {
        if (isFront(lm, a)) {
          const h = frontH(lm, a);
          if (h == null) return { ok: false, hint: 'Mostre ombros e mãos para a câmera' };
          if (h < 0) return { ok: false, hint: 'Apoie as mãos no chão, abaixo dos ombros' };
          const ref = ctx.ref || FRONT_REF;
          return { ok: true, front: true, h, v: clamp(100 + (h - .5 * ref) / (.3 * ref) * 50, 0, 200) };
        }
        const p = get(lm, a, ['sh', 'el', 'wr', 'hi']);
        if (!p.ok) return { ok: false };
        const tilt = Math.atan2(Math.abs(p.hi.y - p.sh.y), Math.abs(p.hi.x - p.sh.x)) * 180 / Math.PI;
        if (tilt > 45) return { ok: false, hint: 'Fique em posição de flexão, de frente ou de lado para a câmera' };
        return { ok: true, v: angle(p.sh, p.el, p.wr) };
      },
    },
    agachamento: {
      name: 'Agachamento', cue: 'Fique de frente ou de lado, com o corpo todo no quadro', start: 'Em pé, com o corpo todo no quadro', lo: 110, hi: 160, half: 135,
      metric: (lm, a) => {
        const p = get(lm, a, ['hi', 'kn', 'an']);
        return p.ok ? { ok: true, v: angle(p.hi, p.kn, p.an) } : { ok: false };
      },
    },
    abdominal: {
      name: 'Abdominal', cue: 'Deitado de lado para a câmera, com joelhos dobrados', start: 'Deitado, joelhos dobrados', lo: 90, hi: 120, half: 105,
      metric: (lm, a) => {
        const p = get(lm, a, ['sh', 'hi', 'kn']);
        return p.ok ? { ok: true, v: angle(p.sh, p.hi, p.kn) } : { ok: false };
      },
    },
    polichinelo: {
      name: 'Polichinelo', cue: 'Fique de frente, com o corpo todo no quadro', start: 'Em pé, braços para baixo e pés juntos', lo: 72, hi: 118, half: 96,
      metric: (lm, a) => {
        const ls = pt(lm, 11, a), rs = pt(lm, 12, a), lw = pt(lm, 15, a), rw = pt(lm, 16, a);
        // pés: usa os tornozelos; se o celular não pega os pés, vale os joelhos
        let fl = pt(lm, 27, a), fr = pt(lm, 28, a);
        let knees = false;
        if (Math.min(fl.v, fr.v) < .35) { fl = pt(lm, 25, a); fr = pt(lm, 26, a); knees = true; }
        if (Math.min(ls.v, rs.v, lw.v, rw.v, fl.v, fr.v) < .35) return { ok: false, hint: 'Apareça de frente, do joelho para cima pelo menos' };
        const w = Math.hypot(ls.x - rs.x, ls.y - rs.y) || .01;
        const arms = (clamp((ls.y - lw.y) / (w * .9)) + clamp((rs.y - rw.y) / (w * .9))) / 2; // mãos acima dos ombros
        const gap = Math.abs(fl.x - fr.x) / w;
        const legs = knees ? clamp((gap - .5) / .5) : clamp((gap - 1) / .8);                 // pés (ou joelhos) bem abertos
        return { ok: true, v: 180 * (1 - (arms + legs) / 2) };
      },
    },
    barra: {
      name: 'Barra', cue: 'Pendure-se de frente ou de lado, com o corpo todo no quadro', start: 'Pendurado na barra, braços esticados', lo: 85, hi: 150, half: 115,
      metric: (lm, a) => {
        const p = get(lm, a, ['sh', 'el', 'wr']);
        if (!p.ok) return { ok: false };
        if (p.wr.y > p.sh.y) return { ok: false, hint: 'Pendure-se na barra com os braços para cima' };
        return { ok: true, v: angle(p.sh, p.el, p.wr) };
      },
    },
  };

  /* prancha: de tempo, não de repetições. Vale de lado: corpo reto do ombro ao tornozelo, quase na horizontal,
     com o quadril um pouco acima do chão (nem deitado, nem caído, nem empinado). */
  EXS.prancha = {
    name: 'Prancha', hold: true, cue: 'Fique de lado para a câmera, com o corpo todo no quadro', start: 'Posição de prancha, corpo reto e um pouco acima do chão', lo: 0, hi: 150, half: 0,
  };
  EXS.prancha.metric = (lm, a) => {
    const p = get(lm, a, ['sh', 'el', 'hi', 'an']);
    if (!p.ok) return { ok: false, hint: 'Fique de lado, com o corpo todo no quadro' };
    const dx = p.an.x - p.sh.x, dy = p.an.y - p.sh.y, len = Math.hypot(dx, dy) || .01;
    if (Math.atan2(Math.abs(dy), Math.abs(dx)) * 180 / Math.PI > 30) return { ok: true, v: 0, hint: 'Fique em posição de prancha, de lado para a câmera' };
    const line = p.sh.y + dy * ((p.hi.x - p.sh.x) / (dx || .01)), dev = (p.hi.y - line) / len; // + = quadril caído
    if (dev > .09) return { ok: true, v: 0, hint: 'Suba o quadril, corpo reto' };
    if (dev < -.09) return { ok: true, v: 0, hint: 'Abaixe o quadril, corpo reto' };
    if ((Math.max(p.el.y, p.an.y) - p.hi.y) / len < .07) return { ok: true, v: 0, hint: 'Levante o corpo do chão' };
    return { ok: true, v: 180 };
  };

  /* tempo mínimo de uma repetição de verdade (ms): abaixo disso é tremida ou erro do detector */
  const MIN_MS = { flexao: 550, agachamento: 650, abdominal: 500, polichinelo: 120, barra: 700 };

  /* conferência rápida (substitui a calibração): vê se a pessoa está na posição certa de começo, firme por
     ~0,7 s. Na flexão de frente, guarda a altura dos ombros em ctx.ref para medir a descida dela. */
  const HOLD = 700;
  const createChecker = (id, ctx = {}) => {
    const ex = EXS[id], buf = [];
    let since = 0;
    const reset = () => { since = 0; buf.length = 0; };
    const update = (lm, asp, t) => {
      const m = lm ? ex.metric(lm, asp, ctx) : { ok: false };
      if (!m.ok) { reset(); return { ok: false, ready: false, progress: 0, hint: m.hint || ex.cue }; }
      const val = m.front ? m.h : m.v;
      if (m.front ? m.h < FRONT_MIN : m.v < ex.hi) { reset(); return { ok: true, ready: false, progress: 0, hint: m.hint || ex.start }; }
      if (buf.length && Math.abs(val - med(buf)) > (m.front ? .15 * med(buf) : 15)) reset(); // mexeu: recomeça
      if (!since) since = t;
      buf.push(val);
      const progress = clamp((t - since) / HOLD);
      if (progress < 1) return { ok: true, ready: false, progress, hint: 'Segura…' };
      if (m.front) ctx.ref = med(buf);
      return { ok: true, ready: true, progress: 1, hint: '' };
    };
    return { update, ctx };
  };

  /* cronômetro da prancha: começa quando a pose se firma (0,6 s) contando desde o primeiro quadro bom; para quando a
     pose some por mais de 0,8 s, mas o tempo termina no ÚLTIMO quadro em que a pose valia (a queda), não 0,8 s depois */
  const createHold = id => {
    const ex = EXS[id], CONFIRM = 600, GRACE = 800;
    let streak = 0, startT = 0, lastValid = 0, run = false, ended = false, ms = 0;
    const update = (lm, asp, t) => {
      const m = lm ? ex.metric(lm, asp) : { ok: false };
      const valid = !!(m.ok && m.v >= ex.hi);
      if (!ended) {
        if (valid) { lastValid = t; if (!streak) streak = t; if (!run && t - streak >= CONFIRM) { run = true; startT = streak; } }
        else if (!run) streak = 0;
        else if (t - lastValid > GRACE) { ended = true; }
        if (run) ms = lastValid - startT;
      }
      return { run, ended, ms, valid, ok: m.ok, hint: m.hint || (m.ok ? '' : ex.cue), progress: run ? 1 : streak ? clamp((t - streak) / CONFIRM) : 0 };
    };
    /* encerra na mão (botão): vale até agora se a pose está valendo, senão até a última vez que valeu */
    const stop = (t, validNow) => { if (run && !ended) { ended = true; ms = (validNow ? t : lastValid) - startT; } return ended ? ms : 0; };
    return { update, stop, get ms() { return ms; }, get running() { return run && !ended; } };
  };

  const createCounter = (id, ctx = {}) => {
    const ex = EXS[id], L = { lo: ex.lo, hi: ex.hi, half: ex.half }, minMs = MIN_MS[id] || 500, gap = id === 'polichinelo' ? 220 : 350;
    let phase = 'wait', reps = 0, v = null, raw = null, dip = 999, last = -1e9, lost = 0, downAt = 0, hiN = 0, loN = 0;
    const out = (o = {}) => ({ reps, phase, v, ok: true, ev: null, hint: '', progress: v == null ? 0 : clamp((L.hi - v) / (L.hi - L.lo)), ...o });
    const feed = (rawV, t) => {
      // erro do detector: salto grande entre dois quadros seguidos é ignorado
      if (raw != null && Math.abs(rawV - raw) > 65) { raw = rawV; return out(); }
      raw = rawV;
      v = v == null ? rawV : v + (rawV - v) * .5;
      let ev = null, hint = '';
      hiN = v > L.hi ? hiN + 1 : 0; loN = v < L.lo ? loN + 1 : 0; // confirma em 2 quadros seguidos
      if (phase === 'wait') { if (hiN >= 2) phase = 'up'; }
      else if (phase === 'up') {
        dip = Math.min(dip, v);
        if (loN >= 2) { phase = 'down'; downAt = t; }
        else if (hiN >= 2 && dip < L.half) { hint = 'Vá mais fundo'; dip = 999; }
        else if (hiN >= 2) dip = 999;
      } else if (hiN >= 2) {
        phase = 'up'; dip = 999;
        if (t - downAt < minMs) hint = 'Mais devagar, com controle';
        else if (t - last > gap) { reps++; last = t; ev = 'rep'; }
      }
      return out({ ev, hint });
    };
    const update = (lm, asp, t) => {
      const m = lm ? ex.metric(lm, asp, ctx) : { ok: false };
      if (!m.ok) {
        if (!lost) lost = t;
        if (t - lost > 1500) { phase = 'wait'; v = raw = null; dip = 999; hiN = loN = 0; }
        return out({ ok: false, hint: m.hint || '' });
      }
      lost = 0;
      if (m.front) { // a altura "em cima" da pessoa só sobe, devagar (ignora saltos do detector)
        const r = ctx.ref;
        if (!r) ctx.ref = clamp(m.h, FRONT_MIN, 3);
        else if (m.h > r && m.h < r * 1.25) ctx.ref = r + (m.h - r) * .05;
      }
      return feed(m.v, t);
    };
    const reset = () => { phase = 'wait'; reps = 0; v = raw = null; dip = 999; lost = 0; hiN = loN = 0; };
    return { feed, update, reset, get reps() { return reps; } };
  };

  return { EXS, LINES, angle, createCounter, createChecker, createHold };
})();
