/* VitaHub Lutas: reconhece golpes (jab, direto, gancho e martelo) a partir dos pontos do corpo (MediaPipe).
   Aqui só tem matemática, sem câmera nem biblioteca: serve para a tela e para os testes.
   A pessoa fica de frente para a câmera. Usa as coordenadas 3D "do mundo" (metros, origem no quadril). */
const Punch = (() => {
  'use strict';
  const NAMES = { jab: 'Jab', direto: 'Direto', gancho: 'Gancho', martelo: 'Martelo', esquiva: 'Esquiva' };
  const IDX = { l: { sh: 11, el: 13, wr: 15 }, r: { sh: 12, el: 14, wr: 16 } };
  const SENS = { facil: 1.25, normal: 1, rigorosa: .8 };
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
  const len = a => Math.hypot(a.x, a.y, a.z);
  const mix = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k, v: b.v });
  const angle = (a, b, c) => {
    const p = sub(a, b), q = sub(c, b), m = len(p) * len(q);
    return m ? Math.acos(clamp((p.x * q.x + p.y * q.y + p.z * q.z) / m, -1, 1)) * 180 / Math.PI : 180;
  };

  /* pontos em metros. Sem coordenadas do mundo, converte as da imagem pela largura dos ombros (~0,38 m) */
  const points = (res, asp = 4 / 3) => {
    const wl = res?.worldLandmarks?.[0], lm = res?.landmarks?.[0];
    if (!lm) return null;
    // cabeça na imagem (para a esquiva abaixada): posição vertical em "larguras de ombro"
    const sw = Math.max(.05, Math.hypot((lm[11].x - lm[12].x) * asp, lm[11].y - lm[12].y));
    const out = wl ? wl.map((p, i) => ({ x: p.x, y: p.y, z: p.z, v: Math.min(p.visibility ?? 1, lm[i]?.visibility ?? 1) })) : null;
    const flat = i => [lm[i].x * asp, lm[i].y];
    const arm2 = { l: [flat(11), flat(13), flat(15)], r: [flat(12), flat(14), flat(16)] };
    if (out) { out.img = { ny: lm[0].y, sw, nv: lm[0].visibility ?? 1, arm2, asp }; return out; }
    const k = .38 / Math.max(.05, Math.hypot((lm[11].x - lm[12].x) * asp, lm[11].y - lm[12].y));
    const o2 = lm.map(p => ({ x: p.x * asp * k, y: p.y * k, z: (p.z || 0) * asp * k, v: p.visibility ?? 1 }));
    o2.img = { ny: lm[0].y, sw, nv: lm[0].visibility ?? 1, arm2, asp }; return o2;
  };
  /* os dois braços aparecem inteiros? */
  const visible = (P, th = .5) => {
    if (!P) return { ok: false, hint: 'Não vejo você. Afaste o celular' };
    if (P.img && P.img.sw / (P.img.asp || 1) > .46) return { ok: false, hint: 'Muito perto. Afaste-se uns passos' };
    const ok = [11, 12, 13, 14, 15, 16].every(i => P[i] && P[i].v >= th);
    return { ok, hint: ok ? '' : 'Mostre os dois braços inteiros para a câmera' };
  };

  const arm = () => ({ sm: null, last: null, v: 0, buf: [], on: false, seg: [], quiet: 0, cool: 0 });

  const createDetector = (opt = {}) => {
    const lead = opt.stance === 'canhoto' ? 'r' : 'l', k = SENS[opt.sens] || 1;
    const q = 1 / k; // k > 1 = mais fácil: exige menos velocidade, alcance e extensão
    const V_ON = .7 * q, V_OFF = .4 * q, V_PEAK = .85 * q, MIN_TRAVEL = .11 * q, STRAIGHT = 130 - (k - 1) * 30;
    const A = { l: arm(), r: arm() };
    let seq = 0, pending = [], weaks = [];
    /* esquiva: a cabeça sai do lugar para o lado (cintura mantém) ou desce (agachar). Referência = posição média recente */
    const H = { bx: null, by: null, t: 0, hist: [], lock: null, cool: 0 };
    const head = (P, t, out) => {
      const n = P[0]; if (!n || n.v < .4) return;
      const hips = P[23] && P[24] && P[23].v > .3 && P[24].v > .3 ? (P[23].x + P[24].x) / 2 : 0;
      const lat = n.x - hips, img = P.img, dy = img && img.nv > .4 ? img.ny / img.sw : null;
      if (H.bx == null) { H.bx = lat; H.by = dy; H.t = t; H.hist = []; return; }
      const dt = Math.min(200, t - H.t); H.t = t;
      const dx = lat - H.bx, dd = dy != null && H.by != null ? dy - H.by : 0;
      H.hist.push({ t, dx, dd }); while (H.hist.length && t - H.hist[0].t > 500) H.hist.shift();
      const thx = .11 * q, thy = .42 * q;
      if (H.lock) {
        const back = H.lock.dir === 'b' ? dd < thy * .4 : Math.abs(dx) < thx * .4;
        if (back) { out.push({ kind: 'back', id: H.lock.id, ms: t - H.lock.t }); H.lock = null; H.cool = t + 150; }
        else if (t - H.lock.t > 1500) { out.push({ kind: 'back', id: H.lock.id, ms: null }); H.lock = null; H.cool = t + 150; H.bx = lat; H.by = dy; }
        return; // enquanto esquiva, a referência fica parada
      }
      // referência acompanha devagar (~1,5 s)
      const a = Math.min(1, dt / 1500); H.bx += dx * a; if (dy != null) H.by = H.by == null ? dy : H.by + dd * a;
      if (t < H.cool) return;
      const fast = (f) => H.hist.some(h => Math.abs(f(h) - f(H.hist[H.hist.length - 1])) >= .06 * q);
      let dir = null, depth = 0;
      if (dd >= thy) { dir = 'b'; depth = dd / .8; }
      else if (Math.abs(dx) >= thx) { dir = dx > 0 ? 'e' : 'd'; depth = Math.abs(dx) / .25; }
      if (!dir) return;
      const sp = dir === 'b' ? (Math.max(...H.hist.map(h => h.dd)) - Math.min(...H.hist.map(h => h.dd))) / .45 : (Math.max(...H.hist.map(h => h.dx)) - Math.min(...H.hist.map(h => h.dx))) / .45;
      const gl = [A.l.last, A.r.last].filter(Boolean), guard = gl.length ? gl.reduce((s, x) => s + (x.W.y - x.S.y), 0) / gl.length : null;
      const ev = { kind: 'punch', id: ++seq, type: 'esquiva', side: dir, t, speed: Math.max(.3, sp * 3), ang: 180, reach: 1, depth: clamp(depth), guard, back: null };
      H.lock = { id: ev.id, t, dir }; out.push(ev);
    };

    /* analisa um trecho de movimento rápido de um braço e diz que golpe foi (ou null) */
    const classify = (seg, side) => {
      const rel = p => sub(p.W, p.S), n = seg.length, r0 = rel(seg[0]);
      let far = 0, peakV = 0;
      seg.forEach(p => { far = Math.max(far, len(sub(rel(p), r0))); peakV = Math.max(peakV, p.sv); });
      if (far < MIN_TRAVEL || peakV < V_PEAK * .75) return null;
      const mid = seg[n >> 1], inward = Math.sign(mid.mx - mid.S.x) || 1;
      // melhores pares (início i, fim j) para cada tipo: maior descida, maior varrida para dentro, maior extensão
      let drop = null, sweep = null, jr = 0;
      for (let j = 0; j < n; j++) {
        const rj = rel(seg[j]);
        if (seg[j].reach >= seg[jr].reach) jr = j;
        for (let i = 0; i < j; i++) {
          const ri = rel(seg[i]), dy = rj.y - ri.y, dx = inward * (rj.x - ri.x), dz = Math.abs(rj.z - ri.z);
          if (!drop || dy > drop.dy) drop = { i, j, dy, side: Math.max(dz, Math.abs(dx)) };
          if (!sweep || dx > sweep.dx) sweep = { i, j, dx };
        }
      }
      let ir = 0; for (let i = 0; i <= jr; i++) if (seg[i].reach < seg[ir].reach) ir = i;
      const mk = (type, j, i) => {
        const pk = seg[j], other = A[side === 'l' ? 'r' : 'l'].last;
        return { kind: 'punch', id: ++seq, type, side, t: pk.t, speed: peakV, ang: pk.ang, reach: pk.reach, guard: other ? other.W.y - other.S.y : null, back: null };
      };
      let ev = null;
      if (drop && drop.dy > .25 && rel(seg[drop.i]).y < -.2 && drop.dy >= .7 * drop.side && drop.dy / Math.max(.03, (seg[drop.j].t - seg[drop.i].t) / 1000) >= 1.1 * q) ev = mk('martelo', drop.j, drop.i);
      else if (sweep && sweep.dx >= .13) {
        // a pose do golpe é a do momento mais rápido da varrida
        let iv = sweep.i; for (let q = sweep.i; q <= sweep.j; q++) if (seg[q].sv > seg[iv].sv) iv = q;
        const pk = seg[iv], elbowY = pk.E.y - pk.S.y, forearmY = pk.W.y - pk.E.y;
        const maxAng = Math.max(...seg.slice(sweep.i, sweep.j + 1).map(p => p.ang));
        if (maxAng < 135 && pk.ang >= 35 && elbowY > -.17 && elbowY < .14 && Math.abs(forearmY) < .15) ev = mk('gancho', iv, sweep.i);
      }
      if (!ev) {
        const a = seg[ir], pk = seg[jr], T = sub(rel(pk), rel(a)), tz = Math.abs(T.z), straight = tz >= .12 && tz >= .6 * Math.max(Math.abs(T.x), Math.abs(T.y)) && Math.abs(T.y) < .2;
        // alternativa sem profundidade: o braço encurtou muito na imagem e o movimento não é lateral nem de cima para baixo
        const fsMax = Math.max(...seg.slice(0, jr + 1).map(p => p.fs)), fsMin = Math.min(...seg.slice(ir).map(p => p.fs));
        const short = fsMax - fsMin >= .32 && fsMin <= .72 && Math.abs(T.x) < .2 && Math.abs(T.y) < .08;
        if ((straight && pk.reach >= .78 && pk.reach - a.reach >= .22) || short) {
          if (short || pk.ang >= STRAIGHT) ev = mk(side === lead ? 'jab' : 'direto', jr, ir);
          else if (peakV >= V_PEAK) return { weak: 'ext', t: pk.t };
        }
      }
      if (!ev) return null;
      if (peakV < (ev.type === 'jab' || ev.type === 'direto' ? 1.0 * q : V_PEAK)) return { weak: 'slow', t: ev.t };
      seq = ev.id;
      return ev;
    };

    /* onde termina o primeiro golpe de um trecho com dois? (-1 = ainda é um só) */
    const cut = seg => {
      const n = seg.length; if (n < 5) return -1;
      const last = seg[n - 1];
      let jr = 0; for (let i = 0; i < n; i++) if (seg[i].reach >= seg[jr].reach) jr = i;
      let ir = 0; for (let i = 0; i <= jr; i++) if (seg[i].reach < seg[ir].reach) ir = i;
      const d = sub(sub(seg[jr].W, seg[jr].S), sub(seg[ir].W, seg[ir].S));
      if (jr < n - 1 && seg[jr].ang >= 110 && seg[jr].reach - seg[ir].reach >= .25 && last.reach <= seg[jr].reach - .2 && Math.abs(d.z) >= 1.3 * Math.max(Math.abs(d.x), Math.abs(d.y))) return jr;
      const xin = p => Math.sign(p.mx - p.S.x) * (p.W.x - p.S.x);
      let jx = 0; for (let i = 0; i < n; i++) if (xin(seg[i]) >= xin(seg[jx])) jx = i;
      let mx = 9, top = 0; for (let i = 0; i <= jx; i++) { mx = Math.min(mx, xin(seg[i])); top = Math.max(top, seg[i].ang); }
      if (jx < n - 1 && top < 135 && xin(seg[jx]) - mx >= .13 && xin(last) <= xin(seg[jx]) - .1) return jx;
      return -1;
    };

    const feed = (side, P, t, out) => {
      const a = A[side], i = IDX[side], S = P[i.sh], E = P[i.el], W = P[i.wr];
      if (!S || !E || !W || Math.min(S.v, E.v, W.v) < .3) {
        // a mão some um instante quando está rápida (borrão): espera um pouco antes de zerar
        if (a.seen && t - a.seen < 300) return;
        a.sm = a.last = null; a.on = false; a.seg = []; a.buf = []; a.v = 0; a.seen = 0; return;
      }
      a.seen = t;
      const sm = a.sm ? { S: mix(a.sm.S, S, .6), E: mix(a.sm.E, E, .6), W: mix(a.sm.W, W, .6) } : { S, E, W };
      a.sm = sm;
      const up = len(sub(sm.E, sm.S)), fo = len(sub(sm.W, sm.E)), mx = (P[11].x + P[12].x) / 2;
      // encurtamento do braço na imagem: ao socar em direção à câmera o braço "some" na vista de frente (não depende da profundidade)
      let fs = 1;
      const a2 = P.img?.arm2?.[side];
      if (a2) {
        const f2 = Math.hypot(a2[1][0] - a2[0][0], a2[1][1] - a2[0][1]) + Math.hypot(a2[2][0] - a2[1][0], a2[2][1] - a2[1][1]);
        a.h = (a.h || []).filter(q => t - q.t < 1600); a.h.push({ t, f2 });
        fs = f2 / Math.max(...a.h.map(q => q.f2), 1e-3);
      }
      const s = { t, fs, S: sm.S, E: sm.E, W: sm.W, mx, ang: angle(sm.S, sm.E, sm.W), reach: len(sub(sm.W, sm.S)) / ((up + fo) || 1), sv: 0 };
      // velocidade medida em ~90 ms (menos sensível ao tremor do detector que quadro a quadro)
      const ref = [...a.buf].reverse().find(q => t - q.t >= 85) || a.buf[0];
      if (ref) { const dt = Math.max(.012, (t - ref.t) / 1000), v3 = len(sub(s.W, ref.W)) / dt, v2 = Math.max(0, (ref.fs - s.fs) / dt) * .45; a.v = a.v * .3 + Math.max(v3, v2) * .7; } else a.v = 0;
      s.sv = a.v; a.last = s; a.buf.push(s); if (a.buf.length > 8) a.buf.shift();
      if (!a.on) {
        if (a.v >= V_ON && t >= a.cool) { a.on = true; a.seg = a.buf.slice(-4); a.quiet = 0; }
        return;
      }
      a.seg.push(s);
      // dois golpes seguidos com o mesmo braço: fecha o primeiro quando a mão já está voltando
      const c = cut(a.seg);
      if (c >= 0) {
        const r = classify(a.seg.slice(0, c + 2), side);
        a.seg = a.seg.slice(c + 1);
        if (r?.kind) { out.push(r); pending.push({ id: r.id, side, t: r.t }); weaks = weaks.filter(w => !(w.side === side && r.t - w.t < 750)); }
        else if (r?.weak) weaks.push({ kind: 'weak', why: r.weak, side, t: r.t });
      }
      a.quiet = a.v < V_OFF ? a.quiet + 1 : 0;
      if (a.quiet >= 2 || t - a.seg[0].t > 1000) {
        const r = classify(a.seg, side);
        a.on = false; a.seg = []; a.quiet = 0; a.cool = t + 120;
        if (r?.kind) { out.push(r); pending.push({ id: r.id, side, t: r.t }); weaks = weaks.filter(w => !(w.side === side && r.t - w.t < 750)); }
        else if (r?.weak) weaks.push({ kind: 'weak', why: r.weak, side, t: r.t });
      }
    };
    /* depois do golpe: em quanto tempo a mão volta para a guarda? */
    const watch = (t, out) => {
      pending = pending.filter(p => {
        const s = A[p.side].last;
        if (s && t - p.t >= 90 && s.ang < 110 && s.reach < .75 && s.W.y - s.S.y < .08) { out.push({ kind: 'back', id: p.id, ms: t - p.t }); return false; }
        if (t - p.t > 950) { out.push({ kind: 'back', id: p.id, ms: null }); return false; }
        return true;
      });
    };
    /* P = pontos em metros (veja points); t = tempo em ms. Devolve os eventos novos. */
    const updatePoints = (P, t) => {
      const out = [];
      if (!P) { A.l = arm(); A.r = arm(); return out; }
      feed('l', P, t, out); feed('r', P, t, out); watch(t, out); head(P, t, out);
      // aviso de golpe fraco só sai se nenhum golpe do mesmo braço o seguiu (o começo de um gancho parece um reto curto)
      weaks = weaks.filter(w => { if (t - w.t < 750) return true; out.push(w); return false; });
      return out;
    };
    const update = (res, asp, t) => updatePoints(points(res, asp), t);
    return { update, updatePoints, lead, reset: () => { A.l = arm(); A.r = arm(); pending = []; weaks = []; H.bx = H.by = null; H.lock = null; H.hist = []; } };
  };

  /* nota de um golpe (0 a 100 em cada item). back = tempo até a mão voltar à guarda (ms) */
  const rate = ev => {
    if (ev.type === 'esquiva') {
      const speed = clamp(ev.speed / 2) * 100, form = clamp((ev.depth - .25) / .6) * 100, guard = ev.guard == null ? 70 : clamp((.35 - ev.guard) / .25) * 100, back = ev.back == null ? 0 : clamp((1100 - ev.back) / 700) * 100;
      return { speed: Math.round(speed), form: Math.round(form), guard: Math.round(guard), back: Math.round(back), total: Math.round(.2 * speed + .3 * form + .25 * guard + .25 * back) };
    }
    const speed = clamp((ev.speed - .6) / 2.2) * 100;
    const form = ev.type === 'gancho' ? 100 - clamp(Math.abs(ev.ang - 95) - 30, 0, 50) * 2 : clamp((ev.ang - (ev.type === 'martelo' ? 90 : 105)) / 45) * 100;
    const guard = ev.guard == null ? 70 : clamp((.35 - ev.guard) / .25) * 100;
    const back = ev.back == null ? 0 : clamp((1000 - ev.back) / 550) * 100;
    return { speed: Math.round(speed), form: Math.round(form), guard: Math.round(guard), back: Math.round(back), total: Math.round(.2 * speed + .3 * form + .25 * guard + .25 * back) };
  };

  return { NAMES, SENS, points, visible, createDetector, rate, angle };
})();
