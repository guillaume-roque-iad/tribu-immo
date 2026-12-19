import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(p,'utf8');
const main=s=>s.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)[1];
const words=s=>main(s).replace(/<[^>]+>/g,' ').trim().split(/\s+/).length;

test('Complete local guides and comparisons are reciprocally linked and indexable',()=>{
 for(const slug of ['iad-narbonne-aude','parcours-reconversion','mandataire-iad-ou-agent-immobilier']){
  const fr=read(slug+'.html'),compare=slug.startsWith('mandataire');
  for(const lang of compare?['de','en']:['de','en','es','it','pt']){
   const doc=read(lang+'/'+slug+'.html'),url='https://tribu-immo.com/'+lang+'/'+slug;
   assert.ok(words(doc)>=.8*words(fr),url);
   assert.match(doc,/<meta name="robots" content="index, follow/);
   assert.ok(read('sitemap-'+lang+'.xml').includes('<loc>'+url+'</loc>'));
   for(const [page,target] of [[fr,url],[doc,'https://tribu-immo.com/'+slug]]){
    assert.ok([...page.matchAll(/<link [^>]*hreflang[^>]*>/g)].some(([tag])=>tag.includes('href="'+target+'"')),url);
   }
   if(compare){
    assert.match(main(doc),/<table/);
    assert.match(main(doc),/legifrance.gouv.fr/);
    assert.match(main(doc),/Frequently asked questions|Häufige Fragen/i);
   } else assert.equal(main(doc).split('<h2').length,main(fr).split('<h2').length);
   if(lang==='es')assert.doesNotMatch(main(doc),/encargo/i);
  }
 }
 assert.match(read('en/iad-narbonne-aude.html'),/<title>[^<]*Hérault/);
});
test('Initial layout, deferred CSS with fallback, and consent bootstrap',()=>{
 for(const route of ['index','devenir-conseiller-immobilier-iad','simulateur']){
  const doc=read(route+'.html');
  assert.match(doc,/<style data-critical>[^<]*\.team-signature/);
  assert.match(doc,/<span class="menu-hamburger"/);
  assert.match(doc,/consent\.[a-f0-9]+\.js/);
  assert.doesNotMatch(doc,/<script[^>]*analytics\./);
  assert.match(doc,/IAD_ICONS-09-v1.webp/);
  const links=doc.replace(/<noscript>[\s\S]*?<\/noscript>/g,'').match(/<link rel="stylesheet"[^>]+>/g);
  assert.ok(links?.length > 1);
  assert.equal(links.pop(), '<link rel="stylesheet" href="/assets/apple-design-fixes.css">');
  assert.ok(doc.includes('<script src="/assets/apple-design-fixes.js" defer></script></head>'));
  for(const tag of links){
   assert.match(tag,/media="print" onload=/);
   assert.ok(doc.includes('<noscript><link rel="stylesheet" '+tag.match(/href="[^"]+"/)[0]+'></noscript>'));
  }
 }
});
test('Catalog entries refer to distinct Markdown guides',()=>{
 const catalog=JSON.parse(read('.well-known/ai-catalog.json'));
 assert.equal(catalog.specVersion,'1.0');
 assert.ok(catalog.entries.length);
 assert.equal(new Set(catalog.entries.map(x=>x.identifier)).size,catalog.entries.length);
 for(const entry of catalog.entries){
  assert.match(entry.identifier,/^urn:air:tribu-immo\.com:/);
  assert.equal(entry.type,'text/markdown');
  assert.equal(entry.url,entry.metadata.canonical+'.md');
 }
});
