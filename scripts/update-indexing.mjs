import { exportGuides } from './markdown.mjs';
// French public pages are indexable; translations require explicit approval.
// Run after translation generation and on every production build.
import { releaseDate } from './editorial.mjs';
import { makeCover } from './share-cards.mjs';
import { parseNodes, linkGraph } from './structured-data.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const base = 'https://tribu-immo.com';
const languages = ['fr', 'en', 'es', 'it', 'de', 'pt'];
// Only complete translations on the review list may be indexed. No fallback by language.
const reviewed = JSON.parse(fs.readFileSync(path.join(root, 'i18n/reviewed-pages.json'), 'utf8'));
const indexableTranslatedRoutes = new Set(languages.slice(1).flatMap(lang =>
  (reviewed[lang] || []).map(file => '/' + lang + '/' + (file === 'index.html' ? '' : file.replace(/\.html$/, '')))));
const technical = new Set(['404.html', 'candidature-envoyee.html', 'estimation-demandee.html', 'simulateur-outil.html']);
const redirects = new Map(fs.readFileSync(path.join(root, '_redirects'), 'utf8').split('\n')
  .filter(line => line.trim() && !line.trim().startsWith('#')).map(line => line.trim().split(/\s+/)));
const migrated = JSON.parse(fs.readFileSync(path.join(root, 'i18n/migrated-pages.json'), 'utf8'));
const tag = /<meta\b[^>]*>/gi;
const links = /<link\b[^>]*>/gi;
const attr = (text, name) => text.match(new RegExp(`\\b${name}\\s*=\\s*["']([^"']*)["']`, 'i'))?.[1];
const xml = value => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
const pages = [];
let unblocked = 0;

// Only editorial dates qualify. SEO markup, builds and HTML hashes do not.
function editorialDate(html) {
  const dates = new Set();
  const accept = value => {
    if (typeof value !== 'string') return;
    const day = value.match(/^\d{4}-\d{2}-\d{2}(?=$|T)/)?.[0];
    if (day && !Number.isNaN(Date.parse(day)) && new Date(day).toISOString().slice(0, 10) === day) dates.add(day);
  };
  const visit = value => {
    if (Array.isArray(value)) value.forEach(visit);
    else if (value && typeof value === 'object') {
      if (value.dateModified) accept(value.dateModified);
      Object.values(value).forEach(visit);
    }
  };
  for (const match of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try { visit(JSON.parse(match[1])); } catch { /* Invalid JSON-LD supplies no editorial date. */ }
  }
  if (!dates.size) {
    for (const match of html.matchAll(/<meta\b[^>]*>/gi)) {
      if (attr(match[0], 'property') === 'article:modified_time') accept(attr(match[0], 'content'));
    }
    for (const match of html.matchAll(/<time\b[^>]*>/gi)) {
      if (attr(match[0], 'itemprop') === 'dateModified') accept(attr(match[0], 'datetime'));
    }
  }
  if (!dates.size) {
    const text = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
    const months = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
    const match = text.match(/(?:Mis à jour(?: le)?|Mise à jour)\s*:?\s*(\d{1,2})\s+(\S+)\s+(\d{4})/i);
    if (match && months.includes(match[2].toLowerCase())) accept(`${match[3]}-${String(months.indexOf(match[2].toLowerCase()) + 1).padStart(2, '0')}-${match[1].padStart(2, '0')}`);
  }
  return dates.size === 1 ? [...dates][0] : undefined;
}

for (const lang of languages) {
  const dir = lang === 'fr' ? root : path.join(root, lang);
  for (const name of fs.readdirSync(dir).filter(name => name.endsWith('.html')).sort()) {
    const file = path.join(dir, name);
    let html = fs.readFileSync(file, 'utf8');
    if (!/<head\b/i.test(html)) continue; // Search Console verification files.

    // Clean up the legacy Organization service-area placeholder in JSON-LD only.
    html = html.replace(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi, block =>
      block.replace(/("areaServed"\s*:\s*\[\s*\{\s*"@type"\s*:\s*"Country"\s*,\s*"name"\s*:\s*"(?:France|Francia|Frankreich|França)"\s*\})\s*,\s*"Pays où iad est implanté"\s*\]/g, '$1]'));
    const route = (lang === 'fr' ? '/' : `/${lang}/`) + (name === 'index.html' ? '' : name.slice(0, -5));
    const destination = redirects.get(route) || migrated[name.slice(0, -5)];
    // Redirects have no editorial graph of their own.
    if (destination) html=html.replace(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi,'');
    const translationExcluded = lang !== 'fr' && !indexableTranslatedRoutes.has(route);
    const excluded = technical.has(name) || Boolean(destination) || translationExcluded;
    const robots = [...html.matchAll(tag)].map(match => match[0]).filter(t => ['robots', 'googlebot'].includes(attr(t, 'name')?.toLowerCase()));
    if (!excluded && robots.some(t => /noindex/i.test(attr(t, 'content') || ''))) unblocked++;
    html = html.replace(tag, t => ['robots', 'googlebot'].includes(attr(t, 'name')?.toLowerCase()) ? '' : t);
    html = html.replace(links, t => ['canonical', 'alternate'].includes(attr(t, 'rel')) && (attr(t, 'rel') === 'canonical' || attr(t, 'hreflang')) ? '' : t);
    html = html.replace('</head>', `<meta name="robots" content="${excluded ? 'noindex, follow' : 'index, follow, max-image-preview:large'}"></head>`);
    const canonical = name==='simulateur-outil.html'?base+'/simulateur':destination ? new URL(destination, base).href : base + route;
    if (name !== '404.html') html = html.replace('</head>', `<link rel="canonical" href="${xml(canonical)}"></head>`);
    pages.push({ file, name, lang, route, html, excluded, canonical });
  }
}

// Generate a permanent slash rule only for existing, extensionless page URLs.
const rulesFile = path.join(root, '_redirects');
const marker = '# Canonical HTML routes (generated)';
const manual = fs.readFileSync(rulesFile,'utf8').split(marker)[0].trimEnd();
const sources = new Set(manual.split('\n').map(line => line.split(/\s+/)[0]));
const rules = pages.filter(p => !p.route.endsWith('/') && p.name !== '404.html' &&
  p.canonical === base + p.route && !sources.has(p.route+'/')).map(p=>p.route+'/ '+p.route+' 301');
fs.writeFileSync(rulesFile, manual+'\n\n'+marker+'\n'+rules.join('\n')+'\n');

const renderCover=await makeCover();
const profile = parseNodes(pages.find(p => p.route==='/guillaume-roque').html).find(n=>n['@type']==='Person');
const organization = parseNodes(pages.find(p => p.route==='/').html).find(n=>n['@type']==='Organization');
for (const p of pages) {
  if (!technical.has(p.name) && p.canonical === base + p.route) {
    const label = p.html.match(/<title>(.*?)<\/title>/i)?.[1] || '';
    if (label) p.cover = renderCover(label.replaceAll('&amp;','&').replaceAll('&#39;',"'").replaceAll('&quot;','"'),parseNodes(p.html).some(n=>n['@type']==='Article')||p.name==='article-choisir-accompagnement-immobilier.html');
    p.modified=releaseDate(p.name.slice(0,-5),p.lang,editorialDate(p.html));
    p.html=p.html.replace(/<meta property="article:modified_time"[^>]*>/gi,'')
      .replace(/<span>\s*Mise à jour\s*:?\s*13 décembre 2026\s*<\/span>/gi,'')
      .replace(/(?:Updated|Actualizado(?: el)?|Aggiornato(?: il)?|Atualizado(?: em)?|Aktualisiert(?: am)?)\s*<time itemprop="dateModified"[^>]*>[^<]*<\/time>/gi,'')
      .replace(/[·•]\s*<\/div>/g,'</div>');
    if(p.modified){
      const label=new Intl.DateTimeFormat(p.lang,{dateStyle:'long',timeZone:'UTC'}).format(new Date(p.modified));
      const text={fr:'Mis à jour le',en:'Updated',es:'Actualizado el',it:'Aggiornato il',de:'Aktualisiert am',pt:'Atualizado em'}[p.lang];
      const time='<time itemprop="dateModified" datetime="'+p.modified+'">'+label+'</time>';
      p.html=p.html.replace('</head>','<meta property="article:modified_time" content="'+p.modified+'"></head>');
      if(!p.html.includes('itemprop="dateModified"') && !p.html.includes(label+'</time>') && !p.html.includes(text+' '+label)){
        p.html=p.html.replace('</main>','<p class="wrap source-note" style="padding-block:1rem">'+text+' '+time+'</p></main>');
      }
    }
    p.html = linkGraph(p, profile, organization);
  }
}

const indexableCanonicalUrls = new Set(pages.filter(p => !p.excluded).map(p => p.canonical));

// Only advertise multilingual groups containing real, indexable alternatives.
// French-only pages use fr and x-default.
for (const page of pages) {
  if (!page.excluded) {
    const alternatives = pages.filter(p => p.name === page.name && !p.excluded);
    if (alternatives.length > 0) {
      let annotations = alternatives.map(p => `<link rel="alternate" hreflang="${p.lang}" href="${xml(p.canonical)}">`).join('');
      const french = alternatives.find(p => p.lang === 'fr');
      if (french) annotations += `<link rel="alternate" hreflang="x-default" href="${xml(french.canonical)}">`;
      page.html = page.html.replace('</head>', annotations + '</head>');
    }
  }
  // Keep language navigation and its lang labels, but do not advertise a
  // noindex destination via hreflang (including links outside the <head>).
  page.html = page.html.replace(/<a\b[^>]*>/gi, anchor => {
    if (!attr(anchor, 'hreflang')) return anchor;
    const href = attr(anchor, 'href');
    let target;
    try { target = new URL(href || '', base + page.route); } catch { return anchor; }
    target.search = '';
    target.hash = '';
    return indexableCanonicalUrls.has(target.href) ? anchor
      : anchor.replace(/\s+hreflang\s*=\s*["'][^"']*["']/gi, '');
  });
  if (fs.readFileSync(page.file, 'utf8') !== page.html) fs.writeFileSync(page.file, page.html);
}
const ns = 'http://www.sitemaps.org/schemas/sitemap/0.9';
const included = [];
for (const lang of languages) {
  const entries = pages.filter(p => p.lang === lang && !p.excluded);
  const urls = entries.map(p => {
    const modified = p.modified;
    const alternates = [...p.html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">/g)]
      .map(([,lang,href])=>'<xhtml:link rel="alternate" hreflang="'+lang+'" href="'+href+'"/>').join('');
    return `<url><loc>${xml(p.canonical)}</loc>${modified ? `<lastmod>${modified}</lastmod>` : ''}${alternates}</url>`;
  }).join('');
  // Keep empty language sitemap files instead of deleting them. Only nonempty
  // sitemaps are referenced by the index below.
  fs.writeFileSync(path.join(root, `sitemap-${lang}.xml`), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="${ns}" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls}</urlset>\n`);
  if (entries.length) included.push(lang);
}
fs.writeFileSync(path.join(root, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="${ns}">${included.map(lang => `<sitemap><loc>${base}/sitemap-${lang}.xml</loc></sitemap>`).join('')}</sitemapindex>\n`);
console.log(`Indexing: ${pages.filter(p => !p.excluded).length} indexable pages; ${unblocked} noindex blocks removed; ${pages.filter(p => p.excluded).length} technical/migrated/unapproved pages excluded.`);

// Workers Static Assets versions the edge cache at deployment. Time-sensitive
// forms, URL variants and private confirmations deliberately stay outside this rule.
const headerPath = path.join(root,'_headers'), cacheMarker='# Static guide caching';
const routes=new Set(pages.filter(p=>!p.excluded && p.name!=='index.html' && !/^(?:presentation-opportunites-affaires|simulateur|preparer-mon-projet)\.html$/.test(p.name))
 .map(p=>p.route.replace(/\/article-[^/]+$/,'/article-*')));
const staticHeaders=[...routes].map(route=>route+'\n  Cache-Control: public, max-age=0, s-maxage=3600, stale-while-revalidate=86400').join('\n');
fs.writeFileSync(headerPath,fs.readFileSync(headerPath,'utf8').split(cacheMarker)[0].trimEnd()+'\n\n'+cacheMarker+'\n'+staticHeaders+'\n');

exportGuides(root,pages);
