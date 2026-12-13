// Run from the repository root after the three wrangler build commands.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import worker, { filterExpiredEvents } from '../scripts/indexing-worker.mjs';
import { parseNodes } from '../scripts/structured-data.mjs';

const read = file=>readFileSync(file,'utf8');
const base = 'https://tribu-immo.com';
const reviewed = JSON.parse(read('i18n/reviewed-pages.json'));
const pages = new Map(), index = read('sitemap.xml');
const files = [...index.matchAll(/<loc>https:\/\/tribu-immo\.com\/(sitemap-[a-z]+\.xml)<\/loc>/g)];
for (const [,file] of files) {
  const xml = read(file);
  const items = [...xml.matchAll(/<url><loc>([^<]+)<\/loc><lastmod>([\d-]+)<\/lastmod><\/url>/g)];
  assert.ok(items.length>0);
  assert.equal(items.length,xml.match(/<url>/g).length,file);
  for (const [,url,day] of items) {
    assert.equal(new Date(day).toISOString().slice(0,10),day,url);
    const path = new URL(url).pathname;
    const html = read(path.slice(1)+(path.endsWith('/')?'index.html':'.html'));
    const alternatives = [...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">/g)];
    assert.ok(!pages.has(url),url);
    pages.set(url,{html,langs:Object.fromEntries(alternatives.map(([,lang,href])=>[lang,href]))});
  }
}

test('sitemaps, canonical URLs, language review list and return links agree',()=>{
  assert.equal(files.length,6);
  for(const [lang,names] of Object.entries(reviewed)) {
    for(const name of names) assert.ok(pages.has(base+'/'+lang+'/'+name.replace(/^(index)?\.html$|\.html$/,'')),name);
    for(const name of readdirSync(lang).filter(n=>n.endsWith('.html')&&!names.includes(n))){
      const html=read(lang+'/'+name);
      if(!html.includes('<head'))continue;
      assert.match(html,/<meta name="robots" content="noindex/);
      assert.doesNotMatch(html,/<link rel="alternate" hreflang=/);
    }
  }
  for(const [url,{html,langs}] of pages) {
    assert.deepEqual([...html.matchAll(/<link rel="canonical" href="([^"]+)"/g)].map(m=>m[1]),[url],url);
    assert.match(html,/<meta name="robots" content="index, follow/);
    const lang=html.match(/<html[^>]*lang="(\w+)/)[1];
    if(lang!=='fr') assert.ok(Object.keys(langs).length>2,url);
    if(Object.keys(langs).length) {
      assert.equal(langs[lang],url,url);
      assert.equal(langs['x-default'],langs.fr,url);
      for(const href of Object.values(langs))assert.deepEqual(pages.get(href)?.langs,langs,href);
    }
  }
});

test('one heading, unique snippets and one JSON-LD graph per indexable page',()=>{
  const snippets=new Set();
  for(const [url,{html}] of pages){
    assert.equal(html.match(/<h1\b/gi)?.length,1,url);
    assert.doesNotMatch(html,/<img\b(?![^>]*\balt=)[^>]*>/i);
    for(const [regex,max] of [[/<title>(.*?)<\/title>/,60],[/<meta name="description" content="([^"]+)"/,160]]){
      const value=html.match(regex)?.[1];
      assert.ok(value && value.length<=max && !snippets.has(value),url+' '+value);
      snippets.add(value);
    }
    assert.equal(html.match(/application\/ld\+json/g)?.length,1,url);
    const graph=parseNodes(html);
    const ids=graph.map(n=>n['@id']);
    assert.ok(ids.every(Boolean),url);
    assert.equal(new Set(ids).size,ids.length,url);
    for(const n of graph){
      assert.ok(!n['@context'],url);
      if(n['@type']==='Article'){
        assert.equal(n.mainEntityOfPage['@id'],url+'#page');
        assert.deepEqual(n.author,{'@id':base+'/#guillaume-roque'});
        assert.deepEqual(n.publisher,{'@id':base+'/#organisation'});
      }
      if(n['@type']==='BreadcrumbList')assert.equal(n.itemListElement.at(-1).item,url);
    }
  }
});

test('calendar deadlines are evaluated per request in all languages',()=>{
  for(const prefix of ['',...Object.keys(reviewed).map(l=>l+'/')]){
    const html=read(prefix+'presentation-opportunites-affaires.html');
    assert.match(html,/href="\/assets\/optimized\/site\/redesign\.[a-f0-9]+\.css"/);
    assert.match(html,/class="btn poa-choose" href="#poa-dates"/);
    const events=doc=>parseNodes(doc).filter(n=>n['@type']==='Event');
    assert.ok(events(html).length);
    for(const event of events(html)){
      const until=Date.parse(event.endDate), day=event.startDate.slice(0,10);
      assert.ok(events(filterExpiredEvents(html,until-1)).some(e=>e.url===event.url));
      const after=filterExpiredEvents(html,until);
      assert.ok(!events(after).some(e=>e.url===event.url));
      assert.ok(!after.includes('/'+day+'.ics'));
      assert.ok(!after.includes('data-poa-start="'+day));
      assert.ok(!after.includes('value="'+day+'"'));
      assert.ok(event.url.includes('?session='+day));
      assert.equal(event.organizer['@id'],base+'/#guillaume-roque');
      if(event.isAccessibleForFree)assert.equal(event.offers.price,0);
    }
  }
});

test('session and profile variants preserve their canonical and are noindex in both HTML and headers',async()=>{
  for(const path of ['/presentation-opportunites-affaires?session=2026-12-22','/simulateur?profil=equipe','/en/presentation-opportunites-affaires?session=2026-12-22']){
    const url=new URL(path,base);
    const env={ASSETS:{fetch:()=>new Response(read(url.pathname.slice(1)+'.html'),{headers:{'Content-Type':'text/html','ETag':'old'}})}};
    for(const method of ['GET','HEAD']){
      const response=await worker.fetch(new Request(url,{method}),env);
      assert.equal(response.headers.get('X-Robots-Tag'),'noindex, follow');
      assert.equal(response.headers.get('ETag'),null);
      if(method==='GET'){
        const body=await response.text();
        assert.match(body,/<meta name="robots" content="noindex, follow">/);
        assert.ok(body.includes('rel="canonical" href="'+base+url.pathname+'"'));
      }
    }
  }
  const redirect=await worker.fetch(new Request(base+'/en?utm_source=example'),{});
  assert.equal(redirect.status,301);
  assert.equal(redirect.headers.get('location'),base+'/en/?utm_source=example');
  assert.match(read('_redirects'),/^\/decouvrir-iad\/ \/decouvrir-iad 301$/m);
});

test('homepage retains booking and project summary without the calculator script',()=>{
  const html=read('index.html');
  assert.doesNotMatch(html,/projet-recrutement\.[\da-f]+\.js/);
  assert.match(html,/data-home-meeting-select/);
  assert.match(html,/name="message"/);
  assert.equal(html.match(/<link rel="stylesheet"/g)?.length,1);
  assert.match(read('site.js'),/recruitment-project/);
  assert.match(read('preparer-mon-projet.html'),/projet-recrutement\.[\da-f]+\.js/);
});
