/* VitaHub Programa: 12 semanas de calistenia em casa. Só matemática; as metas saem do seu recorde e sobem sozinhas. */
const Prog = (() => {
  'use strict';
  const WEEKS = 12, PER = 3;
  /* parte do recorde que vira meta de cada série, por semana (4, 8 e 12 são de descanso ativo) */
  const F = [.5, .55, .6, .45, .6, .65, .7, .5, .7, .75, .8, .6];
  const NAMES = { flexao: 'Flexão', agachamento: 'Agachamento', abdominal: 'Abdominal', polichinelo: 'Polichinelo', barra: 'Barra', prancha: 'Prancha' };
  /* dias: A empurra, B pernas, C puxa. [exercício, séries base, fator do recorde] */
  const DAYS = [
    { k: 'A', name: 'Empurrar e tronco', blocks: [['flexao', 3, 1], ['abdominal', 3, 1], ['prancha', 2, 1]] },
    { k: 'B', name: 'Pernas e fôlego', blocks: [['agachamento', 4, 1], ['polichinelo', 3, 1], ['prancha', 2, 1]] },
    { k: 'C', name: 'Puxar e empurrar', blocks: [['barra', 3, 1], ['flexao', 3, .85], ['abdominal', 2, 1]] },
  ];
  /* quando o recorde passa do limite, é hora de uma variação mais difícil (feita sem a câmera contar) */
  const LADDER = {
    flexao: [[0, 'Flexão no chão'], [15, 'Flexão diamante'], [25, 'Flexão archer'], [35, 'Flexão com um braço apoiado']],
    agachamento: [[0, 'Agachamento livre'], [25, 'Agachamento búlgaro'], [40, 'Agachamento pistol assistido']],
    barra: [[0, 'Barra'], [10, 'Barra com pausa de 2 s no alto'], [15, 'Barra com peso na mochila']],
    abdominal: [[0, 'Abdominal'], [30, 'Abdominal com pernas esticadas']],
    polichinelo: [[0, 'Polichinelo'], [60, 'Polichinelo agachado']],
    prancha: [[0, 'Prancha'], [90, 'Prancha com um braço levantado']],
  };
  const level = (id, pr) => { let r = LADDER[id][0]; for (const l of LADDER[id]) if (pr >= l[0]) r = l; return r[1]; };
  const nextLevel = (id, pr) => { const n = LADDER[id].find(l => l[0] > pr); return n ? { at: n[0], name: n[1] } : null; };
  const week = n => Math.min(WEEKS, Math.ceil(n / PER));
  /* sessão n (1 a 36): lista de blocos com número de séries e meta; sem recorde ainda, a primeira vez é um teste */
  const session = (n, pr) => {
    const w = week(n), d = DAYS[(n - 1) % PER];
    return { n, w, day: d, deload: w % 4 === 0, blocks: d.blocks.map(([id, sets, k]) => {
      const m = pr[id] || 0, s = w >= 5 && w % 4 !== 0 ? sets + 1 : sets;
      const t = m ? Math.max(id === 'prancha' ? 15 : 3, Math.round(m * F[w - 1] * k / (id === 'prancha' ? 5 : 1)) * (id === 'prancha' ? 5 : 1)) : 0;
      return { id, sets: s, target: t, test: !m };
    }) };
  };
  const total = s => s.blocks.reduce((a, b) => a + b.sets, 0);
  const done = (sets, id) => (sets || []).filter(x => x.id === id).length;
  const finished = (s, sets) => s.blocks.every(b => done(sets, b.id) >= b.sets);
  const PTS = { flexao: 1, agachamento: 1, abdominal: 1, polichinelo: .5, barra: 3, prancha: .2 };
  const volume = list => list.reduce((a, x) => a + Math.round((PTS[x.id] || 1) * x.reps), 0);
  return { WEEKS, PER, NAMES, DAYS, session, week, total, done, finished, level, nextLevel, volume };
})();
if (typeof module !== 'undefined') module.exports = Prog;
