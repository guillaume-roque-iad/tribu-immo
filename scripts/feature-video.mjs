import { readFileSync } from 'node:fs';

const styles = readFileSync(new URL('./feature-video.css', import.meta.url), 'utf8');
const placements = new Map([
  ['la-tribu.html', ['1-accueil', 'jpg', 'Rejoindre Tribu Immo, l’équipe iad de Guillaume Roque', '<section class="section wrap tribu-testimonials"']],
  ['devenir-conseiller-immobilier-iad.html', ['2-quatre-etapes', 'webp', 'Les quatre étapes pour rejoindre Tribu Immo', '<section class="resume"><h2>Comment démarrer chez iad']],
  ['index.html', ['3-votre-situation', 'jpg', 'Choisir son parcours immobilier selon sa situation professionnelle', '<h2 id="parcours-title"']]
]);

export function addFeatureVideo(html, name) {
  if (!placements.has(name)) return html;
  const [slug, extension, label, anchor] = placements.get(name);
  if (html.split(anchor).length !== 2) throw new Error('Emplacement vidéo introuvable ou ambigu dans ' + name);
  const path = '/assets/videos/tribu-immo-' + slug;
  const player = `<div class="ti-zone ti-feature">
    <video id="ti-film" aria-label="${label}" width="1920" height="1080" muted loop playsinline preload="none" poster="${path}.${extension}" data-src="${path}.mp4"></video>
    <div class="ti-film-actions">
      <button type="button" aria-controls="ti-film" data-play hidden>Lecture</button>
      <button type="button" aria-controls="ti-film" data-sound hidden>Activer le son</button>
      <a href="/presentation-opportunites-affaires" class="ti-btn ti-coral">Réserver ma présentation</a>
    </div>
  </div>`;
  const block = name === 'la-tribu.html' ? `<div class="ti-zone"><div class="ti-wrap">${player}</div></div>` : player;
  return html.replace(anchor, block + anchor).replace('</head>',
    `<style data-feature-video>${styles}</style><script defer src="/feature-video.js"></script></head>`);
}
