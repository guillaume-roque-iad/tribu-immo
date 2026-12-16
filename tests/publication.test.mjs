import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as file, readdirSync, existsSync} from 'node:fs';
import {parseNodes} from '../scripts/structured-data.mjs';
import worker,{filterExpiredEvents} from '../scripts/indexing-worker.mjs';
const read=p=>file(p,'utf8');
const lang=['','en/','es/','de/','it/','pt/'];
const base='https://tribu-immo.com/';
test('Every registration closes at H-1, including DST and legacy links',async()=>{
 for(const prefix of lang){
  const html=read(prefix+'presentation-opportunites-affaires.html');
  for(const node of parseNodes(html).filter(n=>n['@type']==='Event')){
   const close=Date.parse(node.startDate)-3600000, date=node.startDate.slice(0,10);
   assert.ok(filterExpiredEvents(html,close-1).includes('data-session="'+date+'"'));
   assert.ok(!filterExpiredEvents(html,close).includes('data-session="'+date+'"'));
   const url=base+prefix+'presentation-opportunites-affaires';
   const r=await worker.fetch(new Request(url+'?session='+date+'&utm_source=test'),{});
   assert.equal(r.headers.get('Location'),url+'?utm_source=test#session-'+date);
  }
  assert.match(html,/toolname="prepare_iad_registration"/);
  assert.doesNotMatch(html,/toolautosubmit/);
 }
});
test('Files excluded from search, articles cached within Workers limits',async()=>{
 const headers=read('_headers');
 assert.ok(headers.split('\n').filter(l=>l.startsWith('/')).length<=100);
 assert.ok(headers.includes('/article-*\n  Cache-Control: public, max-age=0, s-maxage=3600, stale-while-revalidate=86400'));
 assert.match(headers,/^\/presentation-opportunites-affaires\n  Cache-Control: public, max-age=0, s-maxage=3600, stale-while-revalidate=86400$/m);
 const r=await worker.fetch(new Request(base+'assets/checklist-changement-reseau.csv'),{ASSETS:{fetch:()=>new Response('csv')}});
 assert.equal(r.headers.get('X-Robots-Tag'),'noindex');
});
test('Publication, identity and free calculator stay accurate',()=>{
 const nodes=parseNodes(read('simulateur.html'));
 const app=nodes.find(x=>x['@type']==='WebApplication');
 assert.equal(app.offers.price,0);assert.equal(app.offers.priceCurrency,'EUR');
 assert.equal(app.browserRequirements,'Requires JavaScript');
 assert.ok(read('simulateur-outil.html').includes('<noscript>'));
 assert.ok(read('simulateur-outil.html').includes('rel="canonical" href="'+base+'simulateur"'));
 assert.ok(parseNodes(read('couts-et-revenus.html')).some(n=>n.datePublished==='2026-12-09'));
 for(const prefix of lang){
  const graph=parseNodes(read(prefix+'index.html'));
  const org=graph.find(n=>n['@id']===base+'#organisation');
  for(const key of ['email','telephone','sameAs','address','aggregateRating']) assert.ok(!(key in org));
  assert.ok(graph.find(n=>n['@type']==='Person').sameAs.includes('https://maps.app.goo.gl/7YMDYy23162RHRKC7'));
  assert.ok(read(prefix+'parcours-reconversion.html').includes('href="'+base+prefix+'parcours-reconversion"'));
  if(prefix)assert.ok(read('_redirects').includes('/'+prefix+'article-reconversion-2026 /'+prefix+'parcours-reconversion 301'));
 }
});
test('Translated text coverage and comparison length',()=>{
 const words=p=>read(p+'.html').split('<main').at(-1).split('</main>')[0].replace(/<[^>]*>/g,' ').trim().split(/\s+/).length;
 for(const p of ['guillaume-roque','combien-gagne-mandataire-iad','article-delai-revenus','article-indicateurs-suivi-activite-conseiller-immobilier','article-integration-nouveau-reseau-immobilier-30-jours']){
  const n=words(p);for(const l of lang.slice(1))assert.ok(words(l+p)>=n*.8,l+p);
 }
 for(const p of ['mandataire-iad-ou-agent-immobilier','iad-vs-autres-reseaux-mandataires'])assert.ok(words(p)>=1200&&words(p)<=1500);
});
test('Alternative formats resolve and public guides have a local language version',()=>{
 for(const doc of JSON.parse(read('.well-known/ai-catalog.json')).entries){
  assert.ok(read(doc.url.slice(base.length)).includes(doc.metadata.canonical));
 }
 for(const prefix of lang){
  for(const file of readdirSync(prefix||'.').filter(n=>n.endsWith('.html'))){
   const html=read(prefix+file);
   for(const [img] of html.matchAll(/<img\b[^>]*>/gi)){
    for(const key of ['alt','width','height'])assert.ok(img.includes(' '+key+'='),prefix+file+' '+key);
   }
   for(const [path] of html.matchAll(/\/assets\/optimized\/[\w-]+\.avif/g))assert.ok(existsSync(path.slice(1)),path);
   assert.ok(!html.includes('TO CONFIRM'));
  }
  assert.match(read(prefix+'index.html'),/type="image\/avif"/);
  for(const key of Object.keys(JSON.parse(read('i18n/guides-2026-12.json')))){
   const html=read(prefix+key+'.html');
   assert.equal((html.match(/<link rel="alternate" hreflang=/g)||[]).length,prefix?0:2);
   assert.ok(read(prefix+'ressources.html').includes('href="/'+prefix+key+'"'));
  }
 }
});

test('The local map, the four-network comparison and the budgeting guide are connected',()=>{
 for(const prefix of lang.slice(1)){
  const area=read(prefix+'iad-narbonne-aude.html'),comparison=read(prefix+'iad-vs-autres-reseaux-mandataires.html');
  for(const key of ['Carcassonne','Béziers','Montpellier','Lézignan-Corbières','7YMDYy23162RHRKC7'])assert.ok(area.includes(key));
  for(const host of ['join-iad.fr','join-safti.com','recrutement.capifrance.fr','liberkeys.com'])assert.ok(comparison.includes(host));
  assert.ok(read(prefix+'guillaume-roque.html').includes('href="/'+prefix+'iad-narbonne-aude"'));
  assert.ok(read(prefix+'combien-gagne-mandataire-iad.html').includes('href="/simulateur"'));
  assert.ok(read(prefix+'article-iad-safti.html').includes('href="/'+prefix+'iad-vs-autres-reseaux-mandataires"'));
 }
});
