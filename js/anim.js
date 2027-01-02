/* VitaHub: ícones que ficam parados e se desenham, parte por parte, só quando a pessoa toca neles. */
const iconAn = (name, cls = '') => `<svg class="ico an an-${name} ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name].split(/(?=M)/).map((d, i) => `<path d="${d}" pathLength="1" style="--i:${i}"/>`).join('')}</svg>`;
document.addEventListener('pointerdown', e => {
  const el = e.target.closest?.('button, a, .gd-grid > div, .pg-steps > div, .pg-row, .tile, summary');
  if (!el || !el.querySelector('.ico.an')) return;
  el.classList.remove('play'); void el.offsetWidth; el.classList.add('play');
  clearTimeout(el._an); el._an = setTimeout(() => el.classList.remove('play'), 1300);
});
