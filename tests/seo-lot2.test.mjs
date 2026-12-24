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
test('Public HTML cache, HSTS, and favicon',async()=>{
 const headers=read('_headers');
 assert.match(headers,/Strict-Transport-Security: max-age=31536000; includeSubDomains\n/);
 assert.match(headers,/\/favicon\.ico\n  Cache-Control: public, max-age=31536000\n/);

 for(const route of ['/','/en/','/simulateur?profil=equipe','/presentation-opportunites-affaires','/de/presentation-opportunites-affaires']){
  const response=await worker.fetch(new Request(base+route),{ASSETS:{fetch:()=>new Response('<main></main>',{headers:{'Content-Type':'text/html'}})}});
  assert.equal(response.headers.get('Cache-Control'),'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400');
 }
});

const sources=["'self'",'https://static.cloudflareinsights.com','https://www.googletagmanager.com'];
function checkDirective(policy,key,expected){
 const rows=policy.split(';').map(d=>d.trim().split(/\s+/)).filter(([k])=>k===key);
 assert.equal(rows.length,1,key);
 assert.deepEqual(rows[0].slice(1).sort(),[...expected].sort(),key);
}
test('Script policy in force and stricter report-only policy',()=>{
 for(const mode of ['Content-Security-Policy','Content-Security-Policy-Report-Only']){
  const rows=read('_headers').split(/\r?\n/).map(x=>x.trim()).filter(x=>x.startsWith(mode+':'));
  assert.equal(rows.length,1,mode);
  const policy=rows[0].slice(mode.length+1);
  checkDirective(policy,'script-src',mode.endsWith('Only')?sources:[...sources,"'unsafe-inline'"]);
  assert.doesNotMatch(policy,/(?:^|;)\s*script-src-(?:elem|attr)\b/i);
  for(const key of ['base-uri','frame-ancestors'])checkDirective(policy,key,["'self'"]);
  checkDirective(policy,'object-src',["'none'"]);
 }
});
import {createHash} from 'node:crypto';
test('All six homes retain the restrictive CSP and approved event handlers',async()=>{
 const allowed=["this.media='all';this.onload=null","envoyerFormulaire(event); return false;","tribuRetirerConsentement()"];
 const digest=s=>"'sha256-"+createHash('sha256').update(s).digest('base64')+"'";
 for(const lang of languages){
  const html=read(lang+'index.html');
  assert.doesNotMatch(html,/<meta[^>]+http-equiv=["']Content-Security-Policy["']/i);
  const response=await worker.fetch(new Request(base+'/'+lang),{ASSETS:{fetch:async()=>new Response(html,{headers:{'Content-Type':'text/html','Content-Security-Policy':"script-src 'unsafe-inline'"}})}});
  const policy=response.headers.get('Content-Security-Policy');
  assert.match(policy,/frame-ancestors 'self'; base-uri 'self'; object-src 'none';/);
  assert.doesNotMatch(policy,/,/);
  assert.doesNotMatch(html,/<script\s*>/i);
  checkDirective(policy,'script-src',sources);
  assert.doesNotMatch(policy,/script-src-elem|unsafe-inline|unsafe-eval/i);
  const hashes=policy.split(';').find(d=>d.trim().startsWith('script-src-attr ')).trim().split(/\s+/).slice(1);
  assert.ok(hashes.includes("'unsafe-hashes'"));
  for(const token of hashes)assert.ok(["'unsafe-hashes'",...allowed.map(digest)].includes(token),token);
  for(const [,handler] of html.matchAll(/\son\w+="([^"]+)"/g))assert.ok(hashes.includes(digest(handler)),lang+handler);
 }
});
