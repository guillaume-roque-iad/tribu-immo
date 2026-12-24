import { bookingButton } from './navigation.mjs';
import { readFileSync } from 'node:fs';

const styles = readFileSync(new URL('./feature-video.css', import.meta.url), 'utf8');
const placements = new Map([
  ['la-tribu.html', ['1-accueil', 'webp', 'Rejoindre Tribu Immo, l’équipe iad de Guillaume Roque', '<section class="section wrap tribu-testimonials"']],
  ['devenir-conseiller-immobilier-iad.html', ['2-quatre-etapes', 'webp', 'Les quatre étapes pour rejoindre Tribu Immo', '<section class="resume"><h2>Comment démarrer chez iad']],
  ['parcours-international.html', ['au-dela-des-frontieres', 'webp', 'Tribu Immo au-delà des frontières, de la France à l’Europe et à l’Amérique', '<div class="intl-three-paths">']],
  ['index.html', ['3-votre-situation', 'webp', 'Choisir son parcours immobilier selon sa situation professionnelle', '<h2 id="parcours-title"']]
]);

const translations = {
  en: {
    controls: ['Pause', 'Play', 'Turn sound on', 'Turn sound off'],
    team: 'Join Tribu Immo, Guillaume Roque’s iad team',
    steps: 'Four steps to join Tribu Immo',
    situation: 'Choose your real estate career path based on your current situation'
  },
  es: {
    controls: ['Pausa', 'Reproducir', 'Activar el sonido', 'Silenciar'],
    team: 'Únete a Tribu Immo, el equipo iad de Guillaume Roque',
    steps: 'Cuatro pasos para unirte a Tribu Immo',
    situation: 'Elige tu camino en el sector inmobiliario según tu situación profesional'
  },
  it: {
    controls: ['Pausa', 'Riproduci', "Attiva l'audio", "Disattiva l'audio"],
    team: 'Entra in Tribu Immo, il team iad di Guillaume Roque',
    steps: 'Quattro passi per entrare in Tribu Immo',
    situation: 'Scegli il tuo percorso nel settore immobiliare in base alla tua situazione professionale'
  },
  de: {
    controls: ['Pause', 'Abspielen', 'Ton einschalten', 'Ton ausschalten'],
    team: 'Werden Sie Teil von Tribu Immo, dem iad-Team von Guillaume Roque',
    steps: 'In vier Schritten zu Tribu Immo',
    situation: 'Welcher Weg in der Immobilienbranche passt zu Ihrer beruflichen Situation?'
  },
  pt: {
    controls: ['Pausa', 'Reproduzir', 'Ativar o som', 'Desativar o som'],
    team: 'Junte-se à Tribu Immo, a equipa iad de Guillaume Roque',
    steps: 'Quatro passos para se juntar à Tribu Immo',
    situation: 'Escolha o seu percurso no setor imobiliário de acordo com a sua situação profissional'
  }
};

function playerFor(page, language, id = 'ti-film') {
  const [slug, extension, frenchLabel] = placements.get(page);
  const local = translations[language];
  const key = page === 'index.html' ? 'situation' : page === 'la-tribu.html' ? 'team' : 'steps';
  const label = local ? local[key] : frenchLabel;
  const [pause, play, soundOn, soundOff] = local?.controls ?? ['Pause', 'Lecture', 'Activer le son', 'Couper le son'];
  const variant = !language && page === 'index.html' ? '-1152' : '';
  const path = '/assets/videos/tribu-immo-' + slug + (language ? '-' + language : '');
  return `<div class="ti-zone ti-feature">
    <video id="${id}" aria-label="${label}" width="1920" height="1080" muted loop playsinline preload="none" poster="${path}.${local ? 'jpg' : extension}" data-src="${path}${variant}.mp4"></video>
    <div class="ti-film-actions">
      <button type="button" aria-controls="${id}" data-play="${pause}" hidden>${play}</button>
      <button type="button" aria-controls="${id}" data-sound="${soundOff}" hidden>${soundOn}</button>
      ${bookingButton(language || 'fr')}
    </div>
  </div>`;
}

export function addFeatureVideo(html, name, language = '') {
  if (!placements.has(name) || (language && name === 'parcours-international.html')) return html;
  const anchor = language && name === 'devenir-conseiller-immobilier-iad.html'
    ? '<h2 id="etapes">' : placements.get(name)[3];
  // Les deux sections internationales utilisent la même grille.
  const start = name === 'parcours-international.html' ? html.indexOf('<h2 id="intl-home-title"') : 0;
  if (start < 0) throw new Error('Titre international introuvable');
  const end = start ? html.indexOf('</section>', start) : html.length;
  const section = html.slice(start, end);
  if (section.split(anchor).length !== 2) throw new Error('Emplacement vidéo introuvable ou ambigu dans ' + name);
  if (name === 'index.html') {
    const intro = /<div id="decouvrir-la-tribu">.*?<\/div>(?=<dl>)/g;
    if (html.match(intro)?.length !== 1) throw new Error('Emplacement vidéo manquant dans la section accompagnement');
    html = html.replace(intro, title => title + playerFor('la-tribu.html', language, 'ti-film-accueil'));
  }
  if (!language && name === 'index.html') {
    const manager = '<section class="ti-tint" id="guillaume">';
    if (html.split(manager).length !== 2) throw new Error('Section Guillaume introuvable ou ambiguë');
    const international = `<section id="film-international" aria-labelledby="ti-international-title">
      <div class="ti-wrap">
        <h2 id="ti-international-title">Une équipe qui ne s’arrête pas à la frontière.</h2>
        ${playerFor('parcours-international.html', language, 'ti-film-international')}
        <a class="ti-link" href="/parcours-international">Explorer l’international →</a>
      </div>
    </section>`;
    html = html.replace(manager, international + manager);
  }
  const player = playerFor(name, language);
  const block = name === 'la-tribu.html' ? `<div class="ti-zone"><div class="ti-wrap">${player}</div></div>` : player;
  const position = html.indexOf(anchor, start);
  return (html.slice(0, position) + block + html.slice(position)).replace('</head>',
    `<style data-feature-video>${styles}</style><script defer src="/feature-video.js"></script></head>`);
}
