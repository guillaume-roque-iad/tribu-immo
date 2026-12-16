import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as file, readdirSync, existsSync} from 'node:fs';
import worker from '../scripts/indexing-worker.mjs';
const read=f=>file(f,'utf8');
const base='https://tribu-immo.com';
const languages=['','en/','es/','de/','it/','pt/'];
const merged={'article-iad-mlm':'article-parrainage','article-rejoindre-iad-etranger':'rejoindre-iad-france-international'};
test('Merged routes only occur in redirects, and destinations keep their robots policy',()=>{
 const rules=read('_redirects').split('\n');
 const clean=f=>assert.doesNotMatch(read(f),/\/article-(?:iad-mlm|rejoindre-iad-etranger)\b/,f);
 for(const dir of languages){
  for(const [old,target] of Object.entries(merged)){
   assert.ok(rules.includes('/'+dir+old+' /'+dir+target+' 301'));
   assert.ok(!existsSync(dir+old+'.html'));
   const destination=read(dir+target+'.html');
   assert.ok(destination.includes('name="robots" content="'+(dir?'noindex':'index')+', follow'));
   assert.ok(destination.includes(target==='article-parrainage'?'economie.gouv.fr/dgccrf':'cleiss.fr/faq/pluriactivite'));
  }
  for(const name of readdirSync(dir||'.').filter(n=>/\.(html|xml|md)$/.test(n)))clean(dir+name);
 }
 clean('llms.txt');clean('.well-known/ai-catalog.json');
 for(const d of JSON.parse(read('.well-known/ai-catalog.json')).entries){
  assert.ok(read(d.metadata.canonical.slice(base.length+1)+'.html').includes('<link rel="alternate" type="text/markdown" href="'+d.url+'">'));
 }
});
test('French guides include an opening answer, comparison, questions, sources and cross-links',()=>{
 for(const page of ['article-iad-safti','article-changer-reseau-rc-pro']){
  const body=read(page+'.html').split('<article class="article-body">')[1].split('</article>')[0];
  const count=s=>s.replace(/<[^>]*>/g,' ').trim().split(/\s+/).length;
  const intro=count(body.split('</p>')[0]);
  assert.ok(count(body)>=800&&count(body)<=1200&&intro>=40&&intro<=60);
  for(const [,heading] of body.matchAll(/<h2>(.*?)<\/h2>/g))assert.ok(heading.endsWith('?'));
  for(const fragment of ['<table','aria-label="FAQ"','16 décembre 2026'])assert.ok(body.includes(fragment));
 }
 for(const [a,b] of [['rc-pro','mandats-commissions'],['mandats-commissions','rc-pro']])
  assert.ok(read('article-changer-reseau-'+a+'.html').includes('href="/article-changer-reseau-'+b+'"'));
});
test('Public HTML cache, HSTS, script policy and favicon',async()=>{
 const headers=read('_headers');
 assert.match(headers,/Strict-Transport-Security: max-age=31536000; includeSubDomains\n/);
 assert.match(headers,/\/favicon\.ico\n  Cache-Control: public, max-age=31536000\n/);
 assert.equal(headers.match(/Content-Security-Policy: .*?(script-src [^;\n]+)/)[1],headers.match(/Content-Security-Policy-Report-Only: .*?(script-src [^;\n]+)/)[1]);
 for(const route of ['/','/en/','/simulateur?profil=equipe','/presentation-opportunites-affaires','/de/presentation-opportunites-affaires']){
  const response=await worker.fetch(new Request(base+route),{ASSETS:{fetch:()=>new Response('<main></main>',{headers:{'Content-Type':'text/html'}})}});
  assert.equal(response.headers.get('Cache-Control'),'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400');
 }
});
