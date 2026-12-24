import {revise} from "./seo-december.mjs";
import {review} from './editorial-review.mjs';
import { exportGuides } from './markdown.mjs';
// French public pages are indexable; translations require explicit approval.
// Run after translation generation and on every production build.
import { contentDate, writeDateSnapshot } from './content-dates.mjs';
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

// Keep one visible revision date per page, including previously generated guides.
const updateLabel = {fr:'Mis à jour le',en:'Updated',es:'Actualizado el',it:'Aggiornato il',de:'Aktualisiert am',pt:'Atualizado em'};
const updateWords = '(?:Mise à jour|Mis à jour(?: le)?|Updated|Actualización|Actualizado(?: el)?|Aggiornato(?: il)?|Update|Aktualisiert(?: am)?|Atualizado(?: em)?)';
function setRevision(html, lang, day) {
  const date = day && new Intl.DateTimeFormat({fr:'fr-FR',en:'en-GB',es:'es-ES',it:'it-IT',de:'de-DE',pt:'pt-PT'}[lang],{dateStyle:'long',timeZone:'UTC'}).format(new Date(day));
  const value = day ? updateLabel[lang]+' <time itemprop="dateModified" datetime="'+day+'">'+date+'</time>' : '';
  let placed = false;
  const marker='__TRIBU_EDITORIAL_REVISION__';
  // Event verification notices are independent evidence. Keep their wording,
  // attributes and date; reuse as a visible revision only when the dates agree.
  const notices=[];
  html=html.replace(/<p class="notice">[^<]*<time\b[^>]*itemprop="dateModified"[^>]*>[^<]*<\/time>[^<]*<\/p>/gi,notice=>{
    const time=notice.match(/<time\b[^>]*>/i)[0];
    const same=day && attr(time,'datetime')===day;
    if(same)placed=true;
    else notice=notice.replace(/\s+itemprop="dateModified"/i,'');
    return '__TRIBU_VERIFIED_NOTICE_'+(notices.push(notice)-1)+'__';
  });

  html=html.replace(/<meta\b[^>]*>/gi,t=>attr(t,'property')==='article:modified_time'?'':t);
  // Mark old spans, inline bylines, and existing <time> nodes first; then
  // replace precisely one marker. This also handles already-finalized HTML.
  html=html.replace(new RegExp('(<span[^>]*>)\\s*'+updateWords+'\\s*:?\\s*[^<]*?20\\d{2}\\s*</span>','gi'),(_,open)=>open+marker+'</span>');
  html=html.replace(/(<(?:div|p)\b[^>]*class="(?:article-meta|cover-tag)"[^>]*>)([\s\S]*?)(<\/(?:div|p)>)/gi,(_,open,body,close)=>{
    body=body.replace(new RegExp(updateWords+'\\s*:?\\s*[^<]*?20\\d{2}','gi'),marker);
    return open+body+close;
  });
  html=html.replace(new RegExp('(?:'+updateWords+'\\s*:?\\s*)?<time\\b[^>]*itemprop="dateModified"[^>]*>[^<]*</time>','gi'),marker);
  html=html.replaceAll(marker,()=>{if(placed||!value)return '';placed=true;return value;});
  html=html.replace(/__TRIBU_VERIFIED_NOTICE_(\d+)__/g,(_,n)=>notices[Number(n)]);
  if(day){
    html=html.replace('</head>','<meta property="article:modified_time" content="'+day+'"></head>');
    if(!placed)html=html.replace('</main>','<p class="wrap source-note" style="padding-block:1rem">'+value+'</p></main>');
  }
  return html;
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
    p.html=review(p);
    p.html=revise(p);
    const label = p.html.match(/<title>(.*?)<\/title>/i)?.[1] || '';
    if (label) p.cover = renderCover(label.replaceAll('&amp;','&').replaceAll('&#39;',"'").replaceAll('&quot;','"'),parseNodes(p.html).some(n=>n['@type']==='Article')||p.name==='article-choisir-accompagnement-immobilier.html');
    p.modified=contentDate(p.name,p.lang);
    p.html=setRevision(p.html,p.lang,p.modified);
    p.html = linkGraph(p, profile, organization);
  }
}

writeDateSnapshot();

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

// Language directories contain HTML only. Group them to stay below the
// Cloudflare rule limit. Worker responses handle agenda and profile variants.
const headerPath = path.join(root,'_headers'), cacheMarker='# Static guide caching';
const routes=new Set(pages.filter(p=>p.lang==='fr' && (p.canonical===base+p.route || p.name==='simulateur-outil.html'))
 .map(p=>p.route.replace(/^\/article-.*$/,'/article-*')));
for(const lang of languages.slice(1))routes.add('/'+lang+'/*');
const staticHeaders=[...routes].map(route=>route+'\n  Cache-Control: public, max-age=0, s-maxage=3600, stale-while-revalidate=86400').join('\n');
fs.writeFileSync(headerPath,fs.readFileSync(headerPath,'utf8').split(cacheMarker)[0].trimEnd()+'\n\n'+cacheMarker+'\n'+staticHeaders+'\n');

exportGuides(root,pages);
