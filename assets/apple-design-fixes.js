/* Mesure la barre de langues pour que seul le menu reste collé en haut. */
(() => {
  const bar = document.querySelector('.header .language-bar');
  if (!bar) return;
  const set = () => document.documentElement.style.setProperty('--lang-h', bar.offsetHeight + 'px');
  set();
  if (window.ResizeObserver) new ResizeObserver(set).observe(bar);
})();

/* Sur certains navigateurs tactiles, :active attend la fin du geste. */
(() => {
  const buttons = '.ti-btn, .ti-burger, .btn, .fsub, .project-button, .insight-button, .article-cta-btn, .menu-toggle, .hero-new .actions-decision > a, .newsletter-fields button, .bc-btn button, .propertips-feature-cta';
  let pressed;
  const clear = () => {
    pressed?.removeAttribute('data-touch-pressed');
    pressed = null;
  };
  document.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.pointerType !== 'touch') return;
    clear();
    pressed = event.target.closest(buttons);
    pressed?.setAttribute('data-touch-pressed', '');
  }, { passive: true, capture: true });
  for (const type of ['pointerup', 'pointercancel', 'scroll', 'blur']) {
    window.addEventListener(type, clear, { passive: true, capture: true });
  }
})();
