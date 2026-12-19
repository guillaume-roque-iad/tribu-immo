/* Mesure la barre de langues pour que seul le menu reste collé en haut. */
(() => {
  const bar = document.querySelector('.header .language-bar');
  if (!bar) return;
  const set = () => document.documentElement.style.setProperty('--lang-h', bar.offsetHeight + 'px');
  set();
  if (window.ResizeObserver) new ResizeObserver(set).observe(bar);
})();
