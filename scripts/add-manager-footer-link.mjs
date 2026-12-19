import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const managerLink = "<a href=\"https://espace.tribu-immo.com\" rel=\"nofollow\" style=\"font-family:Montserrat,Helvetica,Arial,sans-serif;color:#3c4a5f\">Espace équipe</a>";
const groupStyle = "display:inline-flex;flex-wrap:wrap;align-items:baseline;column-gap:.75rem";
const fontStyle = "<style>@font-face{font-family:Montserrat;src:url(\"/assets/fonts/montserrat-latin-v31.woff2\") format(\"woff2\");font-weight:100 900;font-display:swap}</style>";
// Google verification files and the simulator embedded in the public page.
const excluded = new Set(["google497db1ae50672d38.html","google5eec14221a4304c1.html","simulateur-outil.html"]);
const confirmations = new Set(["candidature-envoyee.html","estimation-demandee.html"]);

function addManagerLink(html, name) {
  const teamLabel = { en:'Team area', it:'Area del team', es:'Área del equipo', de:'Teambereich', pt:'Área da equipa' };
  const entry = managerLink.replace('Espace équipe', teamLabel[name.split('/')[0]] || 'Espace équipe');
  const footer = /<footer\b[^>]*>[\s\S]*?<\/footer>/i;
  const legalLink = /<a\b[^>]*\bhref="(?:\/[a-z]{2})?\/mentions-legales"[^>]*>[^<]+<\/a>/i;
  const currentFooter = html.match(footer)?.[0];
  if (!currentFooter) throw new Error(`Pied de page introuvable dans ${name}`);
  if (currentFooter.includes(entry)) return html;

  if (confirmations.has(name)) {
    const links = `<div style="margin-top:.75rem"><span style="${groupStyle};background:#fff;border-radius:.25rem;padding:.25rem .5rem;font-size:.75rem;color:#3c4a5f"><a href="/mentions-legales" style="color:inherit">Mentions légales</a>${entry}</span></div>`;
    return html.replace(footer, currentFooter.replace('</footer>', `${links}</footer>`))
      .replace('</head>', `${fontStyle}</head>`);
  }

  if (!legalLink.test(currentFooter)) throw new Error(`Mentions légales introuvables dans ${name}`);
  const updatedFooter = currentFooter.replace(
    legalLink,
    link => `<span style="${groupStyle}">${link}${entry}</span>`,
  );
  return html.replace(footer, () => updatedFooter);
}

// Final shared head pass, after page-specific styles and confirmation fonts.
function addDesignFixes(html) {
  const assets = '<link rel="stylesheet" href="/assets/apple-design-fixes.css">\n<script src="/assets/apple-design-fixes.js" defer></script>';
  return html.replace(assets, '').replace('</head>', assets + '</head>');
}

for (const language of ['', 'de', 'en', 'es', 'it', 'pt']) {
  const directory = path.join(root, language);
  for (const name of fs.readdirSync(directory)) {
    if (!name.endsWith('.html') || (!language && excluded.has(name))) continue;
    const filename = path.join(directory, name);
    const html = fs.readFileSync(filename, 'utf8');
    const updated = addDesignFixes(addManagerLink(html, language ? path.join(language, name) : name));
    if (updated !== html) fs.writeFileSync(filename, updated);
  }
}
