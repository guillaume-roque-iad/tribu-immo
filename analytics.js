// Loaded at idle by consent.js. Consent can be revoked while this script downloads.
(function () {
  if (!window.tribuMesureAutorisee || !window.tribuMesureAutorisee()) return;
  var ID = 'G-84HH2T5FZV';
  var s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
  document.head.appendChild(s);
  gtag('js', new Date());
  // The cookie notice caps the lifetime at 13 months from the first visit.
  gtag('config', ID, { anonymize_ip: true, send_page_view: true,
    cookie_expires: 390 * 24 * 60 * 60, cookie_update: false });
})();
