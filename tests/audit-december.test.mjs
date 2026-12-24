import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseNodes} from '../scripts/structured-data.mjs';
const read=f=>readFileSync(f,'utf8');
const body=f=>read(f+'.html').match(/<main\b[^>]*>([\s\S]*?)<\/main>/)[1];
const langs=['','en/','es/','it/','de/','pt/'];
const clean=s=>s.replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim();
test('Formalités, FAQ et sources',()=>{
 for(const lang of langs){
  const guide=body(lang+'statut-demarches-mandataire-immobilier');
  assert.match(guide,/LEGIARTI000045802125/);
  assert.match(guide,/F23264/);
  assert.doesNotMatch(guide,/15 (jours|days|Tagen|días|dias|giorni)|18[ ,.\u00a0]000/);
  assert.match(body(lang+'article-idees-recues'),/www.herault.cci.fr/);
 }
 const slug='devenir-conseiller-immobilier-iad';
 const doc=read(slug+'.html');
 assert.doesNotMatch(doc,/15 jours suivant/);
 assert.match(body(slug),/<section aria-labelledby="occitanie">[\s\S]*?href="\/iad-narbonne-aude"/);
 const faq=parseNodes(doc).find(n=>n['@type']==='FAQPage');
 assert.deepEqual(faq.mainEntity.map(x=>[x.name,x.acceptedAnswer.text]),[...body(slug).matchAll(/<div class="faq-q">([\s\S]*?)<\/div>\s*<p>([\s\S]*?)<\/p>/g)].map(([,q,a])=>[clean(q),clean(a)]));
});
test('Parcours, liens des articles et comparatif',()=>{
 assert.match(read('_redirects'),/^\/article-3 \/combien-gagne-mandataire-iad 301$/m);
 for(const lang of langs){
  for(const slug of ['article-delai-revenus','article-idees-recues','article-quitter-salariat','article-reconversion-45-ans','article-teletravail-immo']){
   const content=body(lang+slug);
   assert.ok(content.includes('href="/'+lang+'presentation-opportunites-affaires"'),lang+slug);
   assert.doesNotMatch(content,/href="https:\/\/www.iadfrance.fr\/conseiller-immobilier\/guillaume.roque"/);
  }
  assert.doesNotMatch(body(lang+'parcours-reconversion')+body('parcours-equipe'),/session-2026-12-22/);
  const table=body(lang+'article-iad-safti');
  assert.match(table,/5\s520 €/);assert.match(table,/5\s600 €/);
  assert.match(table,/join-iad.fr\/remuneration/);assert.match(table,/join-safti.com\/fr\/remuneration-safti/);
  assert.doesNotMatch(body(lang+'la-tribu'),/<summary>Transcription<\/summary>\s*<p>\s*<\/p>/);
 }
 const ngrams=slug=>{
  const words=body(slug).match(/<article\b[^>]*>([\s\S]*?)<\/article>/)[1].replace(/<[^>]*>/g,' ').toLowerCase().match(/[\p{L}\p{N}]+/gu);
  return new Set(words.slice(7).map((_,i)=>words.slice(i,i+8).join(' ')));
 };
 const a=ngrams('mandataire-iad-ou-agent-immobilier'),b=ngrams('iad-vs-autres-reseaux-mandataires');
 assert.ok([...a].filter(x=>b.has(x)).length<.15*Math.min(a.size,b.size));
});
test('Catalogue et images d’attente',()=>{
 const entries=JSON.parse(read('.well-known/ai-catalog.json')).entries;
 assert.equal(new Set(entries.map(e=>e.identifier)).size,entries.length);
 for(const e of entries)assert.doesNotMatch(e.identifier,/\//);
 for(const name of ['1-accueil','3-votre-situation']){
  const path='assets/videos/tribu-immo-'+name+'.webp';
  assert.ok(body('index').includes('poster="/'+path+'"'));
  assert.ok(readFileSync(path).length<60000);
 }
});
