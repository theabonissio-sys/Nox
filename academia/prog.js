/* VitaHub Programa: motor de progressão adaptativa de calistenia. Só regras; nada avança pelo calendário. */
const Prog = (() => {
  'use strict';
  const BASE = 1, NEED = 2; // posição da variação que a câmera conta; sessões boas seguidas para avançar
  const NAMES = { flexao: 'Flexão', agachamento: 'Agachamento', abdominal: 'Abdominal', polichinelo: 'Polichinelo', barra: 'Barra', prancha: 'Prancha' };
  /* faixa de repetições (segundos na prancha), passo e escada de dificuldade: [mais fácil, base, mais difíceis...] */
  const EX = {
    flexao: { min: 6, max: 15, step: 1, vars: ['Flexão inclinada', 'Flexão no chão', 'Flexão diamante', 'Flexão archer', 'Flexão com um braço apoiado'] },
    agachamento: { min: 10, max: 25, step: 1, vars: ['Agachamento até um banco', 'Agachamento livre', 'Agachamento búlgaro', 'Agachamento pistol assistido'] },
    abdominal: { min: 10, max: 25, step: 1, vars: ['Dead bug', 'Abdominal', 'Abdominal com pernas esticadas'] },
    polichinelo: { min: 20, max: 50, step: 5, vars: ['Polichinelo sem salto', 'Polichinelo', 'Polichinelo agachado'] },
    barra: { min: 3, max: 10, step: 1, vars: ['Remada australiana', 'Barra', 'Barra com pausa de 2 s no alto', 'Barra com peso na mochila'] },
    prancha: { min: 20, max: 60, step: 5, vars: ['Prancha de joelhos', 'Prancha', 'Prancha com um braço levantado'] },
  };
  const DAYS = [
    { name: 'Empurrar e tronco', ids: ['flexao', 'abdominal', 'prancha'] },
    { name: 'Pernas e fôlego', ids: ['agachamento', 'polichinelo', 'prancha'] },
    { name: 'Puxar e empurrar', ids: ['barra', 'flexao', 'abdominal'] },
  ];
  const RPE = { leve: 'Leve', mod: 'Moderado', pesado: 'Pesado', max: 'No limite' };
  const QUALITY = { boa: 'Boa', oscilou: 'Oscilou', ruim: 'Ruim' };

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const round = (id, n) => Math.round(n / EX[id].step) * EX[id].step;
  /* ponto de partida pelo recorde: 60% do máximo; quem passa muito do topo começa um degrau acima */
  const init = (id, pr) => {
    const e = EX[id], up = pr >= e.max * 2, easier = pr < e.min;
    return { v: up ? BASE + 1 : easier ? 0 : BASE, sets: 3, reps: up || easier ? e.min : clamp(round(id, pr * .6), e.min, e.max), rest: id === 'prancha' ? 60 : 90, ok: 0, drops: 0, last: null, careful: false, rpe: '' };
  };
  const plan = (p, prs, tired) => {
    const d = DAYS[(p.n || 0) % DAYS.length];
    return { n: (p.n || 0) + 1, name: d.name, blocks: d.ids.map(id => {
      // quem começou como teste continua teste até o fim do treino, mesmo com o recorde já anotado
      const st = p.ex?.[id] || (prs[id] && !done(p.cur, id) ? init(id, prs[id]) : null);
      if (!st) return { id, test: true, sets: 1, target: 0, rest: 90, v: BASE, name: NAMES[id] };
      return { id, st, test: false, sets: tired ? Math.max(2, st.sets - 1) : st.sets, target: st.reps, rest: st.rest, v: st.v, name: EX[id].vars[st.v] };
    }) };
  };

  /* avança UMA variável por vez: repetições, depois volume, dificuldade e densidade */
  const advance = (id, s, easy) => {
    const e = EX[id];
    if (s.reps < e.max) { const was = s.reps; s.reps = Math.min(e.max, s.reps + e.step * (easy && !s.careful ? 2 : 1)); return ['Repetições', `${was} → ${s.reps} por série`]; }
    if (s.sets < 4) { s.sets++; return ['Volume', `agora ${s.sets} séries`]; }
    if (s.v < e.vars.length - 1) { s.v++; s.reps = e.min; s.sets = 3; s.last = null; return ['Dificuldade', `agora: ${e.vars[s.v]}`]; }
    if (s.rest > 45) { s.rest -= 15; return ['Densidade', `descanso de ${s.rest} s`]; }
    return ['Manter', 'você está no topo desta escada'];
  };
  const reduce = (id, s) => {
    const e = EX[id];
    s.last = null; s.careful = true; s.rest = Math.min(180, s.rest + 30);
    if (s.reps > e.min) s.reps = Math.max(e.min, s.reps - 2 * e.step);
    else if (s.sets > 2) s.sets--;
    else if (s.v > 0) { s.v--; s.reps = e.min; }
    return `${s.sets} × ${s.reps} de ${e.vars[s.v]}, descanso de ${s.rest} s. Durma e se alimente bem`;
  };
  /* log: { reps: [...], sets, rpe, quality, tired } -> { state, title, text } */
  const decide = (id, state, log) => {
    const s = { ...state }, avg = log.reps.reduce((a, b) => a + b, 0) / Math.max(log.sets, log.reps.length);
    const met = log.reps.length >= log.sets && log.reps.every(r => r >= s.reps);
    const drop = log.quality === 'ruim' || (!met && log.rpe === 'max') || (!log.tired && avg < (s.last ? s.last * .85 : s.reps * .7));
    const easy = log.rpe === 'leve' && s.rpe === 'leve';
    s.rpe = log.rpe;
    if (!log.tired) s.last = avg;
    const out = (title, text) => ({ state: s, title, text });
    if (drop) {
      s.ok = 0;
      if (++s.drops >= 2) { s.drops = 0; return out('Reduzir', `caiu de novo: ${reduce(id, s)}`); }
      return out('Verificar recuperação', 'queda pontual; a meta fica igual');
    }
    s.drops = 0;
    if (log.tired) { return out('Manter', 'dia de cansaço não conta para avançar'); }
    const why = !met ? 'meta ainda não completa' : log.quality !== 'boa' ? 'firme a técnica antes' : log.rpe === 'pesado' || log.rpe === 'max' ? 'esforço acima do planejado' : '';
    if (why) { s.ok = 0; return out('Manter', why); }
    const need = s.careful ? NEED + 1 : NEED;
    if (++s.ok < need) return out('Avaliando', `meta cumprida ${s.ok} de ${need} vezes`);
    s.ok = 0;
    const [what, text] = advance(id, s, easy);
    if (what !== 'Manter') s.careful = false;
    return out(what === 'Manter' ? what : `Avançar: ${what}`, text);
  };

  const done = (sets, id) => (sets || []).filter(x => x.id === id).length;
  const PTS = { flexao: 1, agachamento: 1, abdominal: 1, polichinelo: .5, barra: 3, prancha: .2 };
  const volume = list => list.reduce((a, x) => a + Math.round((PTS[x.id] || 1) * x.reps), 0);
  /* fecha o treino: decide cada exercício que teve série */
  const finish = (p, prs, date, tired) => {
    const s = plan(p, prs, tired), ex = { ...p.ex }, out = [];
    s.blocks.forEach(b => {
      const sets = (p.cur || []).filter(x => x.id === b.id);
      if (!sets.length) return;
      const reps = sets.map(x => x.reps), f = p.fb?.[b.id] || {};
      const gaps = sets.slice(1).map((x, i) => Math.round((x.t - sets[i].t - (x.ms || 0)) / 1000)).filter(g => g > 0 && g < 900);
      const rest = gaps.length ? Math.round(gaps.reduce((a, c) => a + c, 0) / gaps.length) : null;
      let title, text;
      if (b.test) {
        ex[b.id] = init(b.id, Math.max(...reps));
        title = 'Ponto de partida'; text = `${ex[b.id].sets} × ${ex[b.id].reps} de ${EX[b.id].vars[ex[b.id].v]}`;
      } else {
        const r = decide(b.id, b.st, { reps, sets: b.sets, rpe: f.rpe, quality: f.q, tired });
        ex[b.id] = r.state; title = r.title; text = r.text;
      }
      out.push({ id: b.id, name: b.name, reps, rpe: f.rpe, quality: f.q, rest, title, text });
    });
    return { ...p, ex, n: s.n, cur: [], fb: {}, rec: null, ending: false, hist: [{ n: s.n, date, vol: volume(p.cur || []), ex: out }, ...(p.hist || [])].slice(0, 40) };
  };
  return { BASE, NAMES, EX, DAYS, RPE, QUALITY, init, plan, decide, done, finish, volume };
})();
if (typeof module !== 'undefined') module.exports = Prog;
