(() => {
  const films = document.querySelectorAll('.ti-feature > video');
  films.forEach(init);

  function init(film) {
    const play = film.parentElement.querySelector('[data-play]');
    const sound = film.parentElement.querySelector('[data-sound]');
    const playLabel = play.textContent;
    const soundLabel = sound.textContent;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let visible = false;
    let manualPause = false;

    function load() {
      if (film.hasAttribute('src')) return;
      film.preload = 'metadata';
      film.src = film.dataset.src;
    }

    function labels() {
      play.textContent = film.paused ? playLabel : play.dataset.play;
      sound.textContent = film.muted ? soundLabel : sound.dataset.sound;
    }

    function start() {
      load();
      film.play().catch(labels);
    }

    function sync() {
      if (!visible || document.hidden) film.pause();
      else if (!manualPause && !reduced.matches && film.muted) start();
    }

    play.addEventListener('click', () => {
      manualPause = !film.paused;
      if (manualPause) film.pause();
      else start();
    });
    sound.addEventListener('click', () => {
      if (film.muted) {
        for (const other of films) {
          if (other !== film) other.muted = true;
        }
      }
      film.muted = !film.muted;
      if (!film.muted) {
        manualPause = false;
        load();
        film.currentTime = 0;
        start();
      }
    });
    for (const event of ['play', 'pause', 'volumechange', 'error']) film.addEventListener(event, labels);
    play.hidden = sound.hidden = false;
    document.addEventListener('visibilitychange', sync);
    reduced.addEventListener('change', () => {
      if (reduced.matches) film.pause();
      else sync();
    });

    if ('IntersectionObserver' in window) {
      const near = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) {
          load();
          near.disconnect();
        }
      }, {rootMargin: '250px 0px'});
      near.observe(film);
      new IntersectionObserver(entries => {
        visible = entries[entries.length - 1].isIntersecting;
        sync();
      }).observe(film);
    } else {
      const check = () => {
        const rect = film.getBoundingClientRect();
        visible = rect.top < innerHeight && rect.bottom > 0;
        sync();
      };
      addEventListener('scroll', check, {passive: true});
      addEventListener('resize', check);
      check();
    }
  }
})();
