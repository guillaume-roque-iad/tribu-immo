// Run at build time. Keep stable source URLs in the repository and give each
// deployed CSS, script and selected visual an immutable, content-addressed URL.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const languages = ['', 'en', 'es', 'it', 'de', 'pt'];
const output = '/assets/optimized/site';
const assetUrl = new Map();
const renamedArticles = {
  'article-1': 'statut-demarches-mandataire-immobilier',
  'article-2': 'mandataire-iad-ou-agent-immobilier',
  'article-3': 'combien-gagne-mandataire-iad',
  'article-4': 'rejoindre-iad-france-international',
};
const articleUrl = /((?:https:\/\/tribu-immo\.com)?\/(?:en\/|es\/|it\/|de\/|pt\/)?)(article-[1-4])(?:\.html)?(?=$|[\s"'?#<),\\])/g;
const journeyUrl = /((?:https:\/\/tribu-immo\.com)?\/(?:en\/|es\/|it\/|de\/|pt\/)?parcours-(?:equipe|international|mandataire|reconversion))\.html(?=$|[\s"'?#<),\\])/g;
const map = '/assets/optimized/iad-implantations-monde-2026-10';
const mapImage = 'src="' + map + '-1280.webp" srcset="' + map + '-768.webp 768w, ' + map + '-1280.webp 1280w, ' + map + '-2048.webp 2048w" sizes="(max-width: 700px) calc(100vw - 32px), (max-width: 1240px) calc(100vw - 72px), 1168px"';

mkdirSync(join(root, output), { recursive: true });

function fingerprint(url) {
  const match = url.match(/^(\/[^?#]+)(?:\?[^#]*)?(#.*)?$/);
  if (!match) return url;
  const [, source, fragment = ''] = match;
  const isScriptOrStyle = /^\/[\w-]+\.(?:css|js)$/.test(source);
  const isOwnVisual = /^\/assets\/(?:tribu-immo-couts-revenus(?:-mobile)?\.svg|videos\/[\w/-]+\.mp4)$/.test(source);
  if (!isScriptOrStyle && !isOwnVisual && source !== '/photo-guillaume-800.webp') return url;

  if (!assetUrl.has(source)) {
    const bytes = readFileSync(join(root, source));
    const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 16);
    const extension = extname(source);
    const target = output + '/' + basename(source, extension) + '.' + hash + extension;
    writeFileSync(join(root, target), bytes);
    assetUrl.set(source, target);
  }
  return assetUrl.get(source) + fragment;
}

for (const language of languages) {
  const directory = join(root, language);
  for (const name of readdirSync(directory).filter(name => name.endsWith('.html'))) {
    const file = join(directory, name);
    const source = readFileSync(file, 'utf8');
    let html = source
      .replace(articleUrl, (_, prefix, slug) => prefix + renamedArticles[slug])
      .replace(journeyUrl, '$1')
      .replace(/(<h1\b[^>]*>)([\s\S]*?)(<\/h1>)/gi,
        (_, open, content, close) => open + content.replace(/(\S)(<br\s*\/?>)/gi, '$1 $2') + close)
      .replaceAll('src="/assets/iad-implantations-monde-2026-10.png"', mapImage);
    if (name === 'index.html') {
      const portrait = html.match(/<img\b[^>]*src="\/photo-guillaume-800\.webp"[^>]*>/i)?.[0];
      if (portrait) {
        const srcset = portrait.match(/\bsrcset="([^"]+)"/)?.[1];
        const sizes = portrait.match(/\bsizes="([^"]+)"/)?.[1];
        if (srcset && sizes) {
          const preload = '<link rel="preload" as="image" fetchpriority="high" imagesrcset="' + srcset + '" imagesizes="' + sizes + '">';
          html = html.replace('</head>', preload + '</head>');
        }
      }
      html = html.replace(/<style data-inline-css="redesign">[\s\S]*?<\/style>/,
        '<link rel="stylesheet" href="/redesign.css">');
    }
    html = html.replace(/<(?:script|link|source|img|video)\b[^>]*>/gi, tag => {
      return tag.replace(/(\b(?:src|href|srcset|imagesrcset)=)(["'])([^"']+)\2/gi, (whole, attr, quote, value) => {
        const rewritten = attr.toLowerCase().endsWith('srcset=')
          ? value.split(',').map(candidate => candidate.replace(/^(\s*)(\/\S+)/, (_, spaces, url) => spaces + fingerprint(url))).join(',')
          : fingerprint(value);
        return attr + quote + rewritten + quote;
      });
    });
    if (html !== source) writeFileSync(file, html);
  }
}
console.log('Assets: ' + assetUrl.size + ' immutable script, style and media URLs prepared.');
