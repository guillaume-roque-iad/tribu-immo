import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {parseNodes} from '../scripts/structured-data.mjs';
const read=p=>readFileSync(p,'utf8'), base='https://tribu-immo.com';
const langs=['fr','en','es','de','it','pt'];
const excludedSlugs=['article-changer-reseau-rc-pro','article-iad-mlm','article-iad-safti','article-rejoindre-iad-etranger','iad-narbonne-aude','parcours-reconversion'];
const excluded=new Set(langs.slice(1).flatMap(l=>[...excludedSlugs,...(l==='de'?['iad-vs-autres-reseaux-mandataires']:[])].map(s=>'/'+l+'/'+s)));
const title=p=>read(p+'.html').match(/<title>([^<]+)<\/title>/)[1];
test('31 translations remain accessible but excluded from indexing, all sitemaps and hreflang',()=>{
 assert.equal(excluded.size,31);
 const docs=langs.flatMap(l=>{const dir=l==='fr'?'':l+'/';return readdirSync(dir||'.').filter(n=>n.endsWith('.html')).map(n=>read(dir+n));});
 for(const route of excluded){
  const html=read(route.slice(1)+'.html');
  assert.match(html,/<meta name="robots" content="noindex, follow">/);
  assert.ok(html.includes('<link rel="canonical" href="'+base+route+'">'));
  for(const lang of langs)assert.ok(!read('sitemap-'+lang+'.xml').includes(base+route+'<'),route);
  for(const doc of docs){
    for(const [tag] of doc.matchAll(/<(?:a|link)\b[^>]*hreflang[^>]*>/gi)){
      const href=tag.match(/\bhref="([^"]+)"/)?.[1];assert.notEqual(href,route);assert.notEqual(href,base+route);
    }
  }
 }
 for(const slug of excludedSlugs.slice(0,4))assert.match(read(slug+'.html'),/<meta name="robots" content="index, follow,/);
});
test('explicit titles, H1 and English local headings survive the production build',()=>{
 const p='combien-gagne-mandataire-iad',h=read(p+'.html');
 assert.equal(title(p),'Honoraires et barème iad 2026 : combien gagne un mandataire ?');
 assert.ok(h.includes('property="og:title" content="'+title(p)+'"'));
 assert.match(h,/<h1>Combien gagne un mandataire immobilier iad \?<\/h1>/);
 assert.match(h,/<meta name="description" content="De 69 % à 85 % des honoraires HT selon le barème iad France\. Comparez les commissions pour 5, 10 ou 15 ventes et le coût du pack\. Aucun revenu garanti\.">/);
 assert.equal(title('es/article-changer-reseau-mandats-commissions'),'Mandatos y comisiones al cambiar de red | Tribu Immo');
 assert.match(read('es/article-idees-recues.html'),/<h1>Asesor iad:/);
 assert.ok(title('de/statut-demarches-mandataire-immobilier').length<=60 && title('de/statut-demarches-mandataire-immobilier').includes('iad-Berater'));
 assert.ok(title('es/statut-demarches-mandataire-immobilier').length<=60 && title('es/statut-demarches-mandataire-immobilier').includes('Asesor iad'));
 const area=read('en/iad-narbonne-aude.html');
 assert.match(area,/<h1>How to join iad in Narbonne and the Aude\?<\/h1>/);
 for(const h2 of ['Choosing your area between the Aude and the Hérault','Which area could you cover each week?','A first meeting in Narbonne or online'])assert.ok(area.includes('<h2>'+h2+'</h2>'));
});
test('one actual revision date in the sitemap, structured data and visible content',()=>{
 const dates=new Set();let count=0;
 for(const l of langs){
  const xml=read('sitemap-'+l+'.xml');
  for(const [,url,day] of xml.matchAll(/<url><loc>([^<]+)<\/loc><lastmod>([^<]+)<\/lastmod>/g)){
    const route=url.slice(base.length), html=read(route.slice(1)+(route.endsWith('/')?'index.html':'.html'));
    const nodes=parseNodes(html).filter(n=>['Article','WebPage','ProfilePage','CollectionPage'].includes(n['@type']));
    assert.ok(nodes.length,url);for(const n of nodes)assert.equal(n.dateModified,day,url);
    const times=[...html.matchAll(/<time\b[^>]*itemprop="dateModified"[^>]*>/g)];assert.equal(times.length,1,url);assert.equal(times[0][0].match(/datetime="([^"]+)"/)[1],day,url);
    count++;dates.add(day);
  }
  assert.ok(!/<url><loc>[^<]+<\/loc>(?!<lastmod>)/.test(xml),'missing date in '+l);
 }
 assert.ok(count>0);assert.ok(dates.size>3,'single batch date is not editorial history');
});
