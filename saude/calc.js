/* Contas da área Saúde. São estimativas para adultos (Mifflin-St Jeor). */
const Calc = (() => {
  const between = (v, a, b) => Number.isFinite(v) && v >= a && v <= b;
  const valid = p => !!p && ['m', 'f'].includes(p.sex) && between(p.age, 18, 90) && between(p.height, 130, 230) && between(p.weight, 40, 250);
  // lê a rotina da Academia: dias com treino e séries de hoje
  const gym = (data, weekday) => {
    const week = data?.week || {};
    const days = Object.values(week).filter(d => d?.items?.length).length;
    const today = week[weekday]?.items || [];
    return { days, name: week[weekday]?.name || '', exercises: today.length, sets: today.reduce((s, i) => s + (Number(i.sets) || 0), 0) };
  };
  const plan = (p, g) => {
    const bmr = 10 * p.weight + 6.25 * p.height - 5 * p.age + (p.sex === 'm' ? 5 : -161);
    const factor = g.days >= 6 ? 1.725 : g.days >= 3 ? 1.55 : g.days >= 1 ? 1.375 : 1.2;
    const spend = Math.round(bmr * factor / 10) * 10;
    const kcal = spend + (p.goal === 'manter' ? 0 : 300);
    const protein = Math.round(p.weight * 1.8), fat = Math.round(p.weight * 0.9);
    const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
    // musculação: ~5 MET, cerca de 3 min por série contando o descanso
    const burn = Math.round(5 * p.weight * g.sets * 3 / 60 / 10) * 10;
    return { spend, kcal, protein, carbs, fat, burn };
  };
  return { valid, gym, plan };
})();
if (typeof module !== 'undefined') module.exports = Calc;
