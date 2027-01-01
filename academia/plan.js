/* Treino sob medida: regras de segurança e o plano calculado no aparelho. A IA (só adultos) passa pelos mesmos limites. */
const Plan = (() => {
  'use strict';
  const DAYS = [1, 3, 5]; // segunda, quarta e sexta
  const NAMES = ['Calistenia A', 'Calistenia B', 'Calistenia C'];
  const TIME = ['prancha', 'prancha-lateral', 'superman', 'l-sit'];
  const IMPACT = ['agachamento-salto', 'burpee', 'polichinelo'];
  const BAR = ['barra', 'barra-supinada', 'remada-australiana', 'barra-escapular', 'elevacao-barra', 'paralelas', 'muscle-up'];
  const NEVER = ['muscle-up', 'parada-mao', 'l-sit', 'pistol']; // avançados: só por escolha própria, nunca no automático
  /* academia: no automático entram máquinas e exercícios fáceis; com experiência (adulto), também pesos livres */
  const GYM = ['chest-press', 'voador', 'desenv-maquina', 'elevacao-lateral', 'triceps-polia', 'puxada', 'remada-baixa', 'voador-inverso', 'rosca-halter', 'rosca-martelo', 'leg-press', 'extensora', 'flexora-sentado', 'abdutora', 'adutora', 'panturrilha-sentado', 'abdominal-maquina', 'prancha', 'lombar', 'esteira', 'bicicleta', 'eliptico'];
  const FREE = ['supino', 'supino-inc-halteres', 'remada-curvada', 'agachamento', 'stiff', 'hip-thrust', 'rosca-barra', 'triceps-testa', 'afundo', 'desenvolvimento'];
  const CARDIO = ['esteira', 'bicicleta', 'eliptico'];
  const gym = p => p.place !== 'casa';
  const teen = p => p.age < 18;
  const easy = p => teen(p) || p.level !== 'inter';
  const heavy = p => p.weight / (p.height / 100) ** 2 >= (teen(p) ? 25 : 28); // só serve para evitar impacto; não é mostrado

  const valid = p => !!p && p.age >= 12 && p.age <= 90 && p.weight >= 25 && p.weight <= 300 && p.height >= 120 && p.height <= 230;
  const allowed = (p, id) => gym(p) ? GYM.includes(id) || (!easy(p) && FREE.includes(id)) : !NEVER.includes(id) && (p.bar || !BAR.includes(id)) && !(heavy(p) && IMPACT.includes(id))
    && !(easy(p) && ['barra', 'paralelas', 'flexao-declinada', 'flexao-diamante', 'elevacao-barra'].includes(id));

  /* teto por série: [séries, repetições, segundos] */
  const limit = p => teen(p) ? [2, 12, 30] : easy(p) ? [3, 12, 40] : [4, 20, 60];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, Math.round(+v) || a));
  const item = (p, id, sets, reps) => {
    const [S, R, T] = limit(p), time = TIME.includes(id);
    if (CARDIO.includes(id)) return { id, sets: 1, reps: clamp(reps, 5, teen(p) ? 15 : 25), time: false, min: true };
    return { id, sets: clamp(sets, 1, S), reps: time ? clamp(reps, 10, T) : clamp(reps, 4, R), time };
  };

  /* semana inteira: quais dias têm treino (0 = domingo) e o nome de cada um */
  const week = p => {
    const many = !easy(p);
    const train = many ? [1, 2, 3, 5, 6] : [1, 3, 5];
    const names = gym(p)
      ? (many ? ['Peito, ombro e tríceps', 'Costas e bíceps', 'Pernas', 'Superior completo', 'Pernas e abdômen'] : ['Peito, ombro e tríceps', 'Costas e bíceps', 'Pernas e abdômen'])
      : (many ? ['Empurrar', 'Puxar', 'Pernas', 'Corpo todo', 'Pernas e abdômen'] : NAMES);
    const rest = { 0: 'Descanso', 2: 'Caminhada leve', 4: 'Descanso', 6: 'Caminhada leve' };
    return { train, names, rest: d => rest[d] || 'Descanso' };
  };

  const make = p => {
    const e = easy(p), n = teen(p) ? 10 : e ? 10 : 12, t = e ? 20 : 40, s = teen(p) ? 2 : e ? 3 : 4;
    let ids;
    if (gym(p)) {
      ids = e ? [
        ['bicicleta', 'chest-press', 'voador', 'desenv-maquina', 'elevacao-lateral', 'triceps-polia'],
        ['esteira', 'puxada', 'remada-baixa', 'voador-inverso', 'rosca-halter', 'prancha'],
        ['eliptico', 'leg-press', 'extensora', 'flexora-sentado', 'panturrilha-sentado', 'abdominal-maquina'],
      ] : [
        ['supino', 'supino-inc-halteres', 'voador', 'desenvolvimento', 'elevacao-lateral', 'triceps-polia'],
        ['puxada', 'remada-curvada', 'remada-baixa', 'voador-inverso', 'rosca-barra', 'rosca-martelo'],
        ['agachamento', 'leg-press', 'stiff', 'extensora', 'flexora-sentado', 'panturrilha-sentado'],
        ['chest-press', 'remada-baixa', 'desenv-maquina', 'puxada', 'triceps-testa', 'rosca-halter'],
        ['hip-thrust', 'afundo', 'abdutora', 'abdominal-maquina', 'prancha', 'bicicleta'],
      ];
    } else {
      const push = e ? 'flexao-inclinada' : 'flexao', pull = p.bar ? (e ? 'barra-escapular' : 'barra') : 'superman', row = p.bar ? 'remada-australiana' : 'ponte';
      const A = [push, 'agachamento', 'prancha', 'ponte', 'mergulho-banco'], B = [pull, row, 'abdominal', 'prancha-lateral', 'superman'], C = [push, 'afundo', heavy(p) ? 'elevacao-pernas' : 'mountain', 'prancha', 'agachamento'];
      ids = e ? [A, B, C] : [A, B, C, ['flexao', 'agachamento', row, 'abdominal', 'prancha'], ['bulgaro', 'ponte', 'elevacao-pernas', 'prancha-lateral', 'afundo']];
    }
    return ids.map(d => d.filter((id, i) => d.indexOf(id) === i && allowed(p, id)).map(id => item(p, id, s, TIME.includes(id) ? t : CARDIO.includes(id) ? 10 : n)));
  };

  /* confere a resposta da IA: só exercícios liberados, dentro dos limites; se vier ruim, devolve null */
  const check = (p, days, known) => {
    if (!Array.isArray(days) || days.length !== week(p).train.length) return null;
    const out = days.map(d => (Array.isArray(d) ? d : []).filter((x, i, a) => x && known.includes(x.id) && allowed(p, x.id) && a.findIndex(y => y?.id === x.id) === i)
      .slice(0, 7).map(x => item(p, x.id, x.sets, x.reps)));
    return out.every(d => d.length >= 4) ? out : null;
  };

  /* teto das metas do programa de 12 semanas, por série */
  const CAP = { low: { flexao: 15, agachamento: 20, abdominal: 20, polichinelo: 30, barra: 6, prancha: 40 }, high: { flexao: 25, agachamento: 35, abdominal: 35, polichinelo: 60, barra: 12, prancha: 90 } };
  const cap = (p, id) => (valid(p) && !easy(p) ? CAP.high : CAP.low)[id];

  return { NAMES, week, gym, valid, teen, allowed, limit, make, check, cap };
})();
if (typeof module !== 'undefined') module.exports = Plan;
