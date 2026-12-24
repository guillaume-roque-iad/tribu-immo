import { readFileSync } from 'node:fs';

const styles = readFileSync(new URL('./feature-video.css', import.meta.url), 'utf8');
const placements = new Map([
  ['la-tribu.html', ['1-accueil', 'jpg', 'Rejoindre Tribu Immo, l’équipe iad de Guillaume Roque', '<section class="section wrap tribu-testimonials"']],
  ['devenir-conseiller-immobilier-iad.html', ['2-quatre-etapes', 'webp', 'Les quatre étapes pour rejoindre Tribu Immo', '<section class="resume"><h2>Comment démarrer chez iad']],
  ['parcours-international.html', ['au-dela-des-frontieres', 'webp', 'Tribu Immo au-delà des frontières, de la France à l’Europe et à l’Amérique', '<div class="intl-three-paths">']],
  ['index.html', ['3-votre-situation', 'jpg', 'Choisir son parcours immobilier selon sa situation professionnelle', '<h2 id="parcours-title"']]
]);

function playerFor(page, id = 'ti-film') {
  const [slug, extension, label] = placements.get(page);
  const path = '/assets/videos/tribu-immo-' + slug;
  return `<div class="ti-zone ti-feature">
    <video id="${id}" aria-label="${label}" width="1920" height="1080" muted loop playsinline preload="none" poster="${path}.${extension}" data-src="${path}.mp4"></video>
    <div class="ti-film-actions">
      <button type="button" aria-controls="${id}" data-play hidden>Lecture</button>
      <button type="button" aria-controls="${id}" data-sound hidden>Activer le son</button>
      <a href="/presentation-opportunites-affaires" class="ti-btn ti-coral">Réserver ma présentation</a>
    </div>
  </div>`;
}

export function addFeatureVideo(html, name) {
  if (!placements.has(name)) return html;
  const anchor = placements.get(name)[3];
  // Les deux sections internationales utilisent la même grille.
  const start = name === 'parcours-international.html' ? html.indexOf('<h2 id="intl-home-title"') : 0;
  if (start < 0) throw new Error('Titre international introuvable');
  const end = start ? html.indexOf('</section>', start) : html.length;
  const section = html.slice(start, end);
  if (section.split(anchor).length !== 2) throw new Error('Emplacement vidéo introuvable ou ambigu dans ' + name);
  if (name === 'index.html') {
    const intro = /<div id="decouvrir-la-tribu">.*?<\/div>(?=<dl>)/g;
    if (html.match(intro)?.length !== 1) throw new Error('Emplacement vidéo manquant dans la section accompagnement');
    html = html.replace(intro, title => title + playerFor('la-tribu.html', 'ti-film-accueil'));
    const manager = '<section class="ti-tint" id="guillaume">';
    if (html.split(manager).length !== 2) throw new Error('Section Guillaume introuvable ou ambiguë');
    const international = `<section id="film-international" aria-labelledby="ti-international-title">
      <div class="ti-wrap">
        <h2 id="ti-international-title">Une équipe qui ne s’arrête pas à la frontière.</h2>
        ${playerFor('parcours-international.html', 'ti-film-international')}
        <a class="ti-link" href="/parcours-international">Explorer l’international →</a>
      </div>
    </section>`;
    html = html.replace(manager, international + manager);
  }
  const player = playerFor(name);
  const block = name === 'la-tribu.html' ? `<div class="ti-zone"><div class="ti-wrap">${player}</div></div>` : player;
  const position = html.indexOf(anchor, start);
  return (html.slice(0, position) + block + html.slice(position)).replace('</head>',
    `<style data-feature-video>${styles}</style><script defer src="/feature-video.js"></script></head>`);
}
