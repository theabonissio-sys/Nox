/* Treino sob medida: regras de segurança e o plano calculado no aparelho. A IA (só adultos) passa pelos mesmos limites. */
const Plan = (() => {
  'use strict';
  const DAYS = [1, 3, 5]; // segunda, quarta e sexta
  const NAMES = ['Calistenia A', 'Calistenia B', 'Calistenia C'];
  const TIME = ['prancha', 'prancha-lateral', 'superman', 'l-sit'];
  const IMPACT = ['agachamento-salto', 'burpee', 'polichinelo'];
  const BAR = ['barra', 'barra-supinada', 'remada-australiana', 'barra-escapular', 'elevacao-barra', 'paralelas', 'muscle-up'];
  const NEVER = ['muscle-up', 'parada-mao', 'l-sit', 'pistol']; // avançados: só por escolha própria, nunca no automático
  const teen = p => p.age < 18;
  const easy = p => teen(p) || p.level !== 'inter';
  const heavy = p => p.weight / (p.height / 100) ** 2 >= (teen(p) ? 25 : 28); // só serve para evitar impacto; não é mostrado

  const valid = p => !!p && p.age >= 12 && p.age <= 90 && p.weight >= 25 && p.weight <= 300 && p.height >= 120 && p.height <= 230;
  const allowed = (p, id) => !NEVER.includes(id) && (p.bar || !BAR.includes(id)) && !(heavy(p) && IMPACT.includes(id))
    && !(easy(p) && ['barra', 'paralelas', 'flexao-declinada', 'flexao-diamante', 'elevacao-barra'].includes(id));

  /* teto por série: [séries, repetições, segundos] */
  const limit = p => teen(p) ? [2, 12, 30] : easy(p) ? [3, 12, 40] : [4, 20, 60];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, Math.round(+v) || a));
  const item = (p, id, sets, reps) => {
    const [S, R, T] = limit(p), time = TIME.includes(id);
    return { id, sets: clamp(sets, 1, S), reps: time ? clamp(reps, 10, T) : clamp(reps, 4, R), time };
  };

  const make = p => {
    const e = easy(p), n = teen(p) ? 8 : e ? 10 : 15, t = e ? 20 : 40, s = teen(p) ? 2 : 3;
    const push = e ? 'flexao-inclinada' : 'flexao';
    const plan = [
      [push, 'agachamento', 'prancha', 'ponte'],
      [p.bar ? (e ? 'barra-escapular' : 'barra') : 'superman', p.bar ? 'remada-australiana' : 'ponte', 'abdominal', 'prancha-lateral'],
      [push, 'afundo', heavy(p) ? 'elevacao-pernas' : 'mountain', 'prancha'],
    ];
    return plan.map(ids => ids.map(id => item(p, id, s, TIME.includes(id) ? t : n)));
  };

  /* confere a resposta da IA: só exercícios liberados, dentro dos limites; se vier ruim, devolve null */
  const check = (p, days, known) => {
    if (!Array.isArray(days) || days.length !== 3) return null;
    const out = days.map(d => (Array.isArray(d) ? d : []).filter((x, i, a) => x && known.includes(x.id) && allowed(p, x.id) && a.findIndex(y => y?.id === x.id) === i)
      .slice(0, 5).map(x => item(p, x.id, x.sets, x.reps)));
    return out.every(d => d.length >= 3) ? out : null;
  };

  /* teto das metas do programa de 12 semanas, por série */
  const CAP = { low: { flexao: 15, agachamento: 20, abdominal: 20, polichinelo: 30, barra: 6, prancha: 40 }, high: { flexao: 25, agachamento: 35, abdominal: 35, polichinelo: 60, barra: 12, prancha: 90 } };
  const cap = (p, id) => (valid(p) && !easy(p) ? CAP.high : CAP.low)[id];

  return { DAYS, NAMES, valid, teen, allowed, limit, make, check, cap };
})();
if (typeof module !== 'undefined') module.exports = Plan;
