/* VitaHub Calistenia: conta repetições a partir dos pontos do corpo (33 pontos do MediaPipe).
   Aqui só tem matemática, sem câmera nem biblioteca: serve para a tela e para os testes. */
const Reps = (() => {
  'use strict';
  const I = { nose: 0, l: { sh: 11, el: 13, wr: 15, hi: 23, kn: 25, an: 27 }, r: { sh: 12, el: 14, wr: 16, hi: 24, kn: 26, an: 28 } };
  const LINES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28]];
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const pt = (lm, i, asp) => ({ x: lm[i].x * asp, y: lm[i].y, v: lm[i].visibility ?? 1 });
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

  /* cada exercício: uma medida (valor), e os limites para descer (lo) e voltar (hi) */
  const EXS = {
    flexao: {
      name: 'Flexão', cue: 'Fique de lado para a câmera, com o corpo todo no quadro', lo: 100, hi: 150, half: 125,
      metric: (lm, a) => {
        const p = get(lm, a, ['sh', 'el', 'wr', 'hi']);
        if (!p.ok) return { ok: false };
        const tilt = Math.atan2(Math.abs(p.hi.y - p.sh.y), Math.abs(p.hi.x - p.sh.x)) * 180 / Math.PI;
        if (tilt > 45) return { ok: false, hint: 'Fique em posição de flexão, de lado para a câmera' };
        return { ok: true, v: angle(p.sh, p.el, p.wr) };
      },
    },
    agachamento: {
      name: 'Agachamento', cue: 'Fique de lado ou de frente, com o corpo todo no quadro', lo: 110, hi: 160, half: 135,
      metric: (lm, a) => {
        const p = get(lm, a, ['hi', 'kn', 'an']);
        return p.ok ? { ok: true, v: angle(p.hi, p.kn, p.an) } : { ok: false };
      },
    },
    abdominal: {
      name: 'Abdominal', cue: 'Deitado de lado para a câmera, com joelhos dobrados', lo: 90, hi: 120, half: 105,
      metric: (lm, a) => {
        const p = get(lm, a, ['sh', 'hi', 'kn']);
        return p.ok ? { ok: true, v: angle(p.sh, p.hi, p.kn) } : { ok: false };
      },
    },
    polichinelo: {
      name: 'Polichinelo', cue: 'Fique de frente, com o corpo todo no quadro', lo: 54, hi: 126, half: 90,
      metric: (lm, a) => {
        const ls = pt(lm, 11, a), rs = pt(lm, 12, a), lw = pt(lm, 15, a), rw = pt(lm, 16, a), la = pt(lm, 27, a), ra = pt(lm, 28, a);
        if (Math.min(ls.v, rs.v, lw.v, rw.v, la.v, ra.v) < .45) return { ok: false };
        const w = Math.hypot(ls.x - rs.x, ls.y - rs.y) || .01;
        const arms = (clamp((ls.y - lw.y) / (w * 1.2)) + clamp((rs.y - rw.y) / (w * 1.2))) / 2;
        const legs = clamp((Math.abs(la.x - ra.x) / w - 1) / 1);
        return { ok: true, v: 180 * (1 - (arms + legs) / 2) };
      },
    },
    barra: {
      name: 'Barra', cue: 'Pendure-se de frente ou de lado, com o corpo todo no quadro', lo: 85, hi: 150, half: 115,
      metric: (lm, a) => {
        const p = get(lm, a, ['sh', 'el', 'wr']);
        if (!p.ok) return { ok: false };
        if (p.wr.y > p.sh.y) return { ok: false, hint: 'Pendure-se na barra com os braços para cima' };
        return { ok: true, v: angle(p.sh, p.el, p.wr) };
      },
    },
  };

  const createCounter = id => {
    const ex = EXS[id];
    let phase = 'wait', reps = 0, v = null, dip = 999, last = -1e9, lost = 0;
    const out = (o = {}) => ({ reps, phase, v, ok: true, ev: null, hint: '', progress: v == null ? 0 : clamp((ex.hi - v) / (ex.hi - ex.lo)), ...o });
    /* recebe o valor medido, já suavizado aqui */
    const feed = (raw, t) => {
      v = v == null ? raw : v + (raw - v) * .5;
      let ev = null, hint = '';
      if (phase === 'wait') { if (v > ex.hi) phase = 'up'; }
      else if (phase === 'up') {
        dip = Math.min(dip, v);
        if (v < ex.lo) phase = 'down';
        else if (v > ex.hi && dip < ex.half) { hint = 'Vá mais fundo'; dip = 999; }
        else if (v > ex.hi) dip = 999;
      } else if (v > ex.hi) {
        phase = 'up'; dip = 999;
        if (t - last > 350) { reps++; last = t; ev = 'rep'; }
      }
      return out({ ev, hint });
    };
    const update = (lm, asp, t) => {
      const m = lm ? ex.metric(lm, asp) : { ok: false };
      if (!m.ok) {
        if (!lost) lost = t;
        if (t - lost > 1500) { phase = 'wait'; v = null; dip = 999; }
        return out({ ok: false, hint: m.hint || '' });
      }
      lost = 0;
      return feed(m.v, t);
    };
    const reset = () => { phase = 'wait'; reps = 0; v = null; dip = 999; lost = 0; };
    return { feed, update, reset, get reps() { return reps; } };
  };

  return { EXS, LINES, angle, createCounter };
})();
