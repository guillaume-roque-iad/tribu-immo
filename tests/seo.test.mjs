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
  const items = [...xml.matchAll(/<url><loc>([^<]+)<\/loc>(?:<lastmod>([\d-]+)<\/lastmod>)?((?:<xhtml:link [^>]+\/>)*)<\/url>/g)];
  assert.ok(items.length>0);
  assert.equal(items.length,xml.match(/<url>/g).length,file);
  for (const [,url,day,links] of items) {
    if(day)assert.equal(new Date(day).toISOString().slice(0,10),day,url);
    const path = new URL(url).pathname;
    const html = read(path.slice(1)+(path.endsWith('/')?'index.html':'.html'));
    const pageNode=parseNodes(html).find(n=>n['@id']===url+'#page');
    assert.equal(day,pageNode.dateModified,url);
    const alternatives = [...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">/g)];
    const xmlLangs = [...links.matchAll(/hreflang="([^"]+)" href="([^"]+)"/g)];
    assert.deepEqual(xmlLangs.map(m=>m.slice(1)),alternatives.map(m=>m.slice(1)),url);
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
      const exactTitle=max===60 && url===base+'/combien-gagne-mandataire-iad';
      assert.ok(value && (exactTitle?value==='Combien gagne un mandataire iad ? Barème 2026 | Tribu Immo':value.length<=max) && !snippets.has(value),url+' '+value);
      if(max===60 && !exactTitle) assert.ok(url.endsWith('/guillaume-roque') ? value===JSON.parse(read('i18n/seo-december.json'))[url.split('/').length===4?'fr':url.split('/')[3]].profile : value.endsWith(' | Tribu Immo'),url+' '+value);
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
      const until=Date.parse(event.startDate)-3600000, day=event.startDate.slice(0,10);
      assert.ok(events(filterExpiredEvents(html,until-1)).some(e=>e.url===event.url));
      const after=filterExpiredEvents(html,until);
      assert.ok(!events(after).some(e=>e.url===event.url));
      assert.ok(!after.includes('/'+day+'.ics'));
      assert.ok(!after.includes('data-poa-start="'+day));
      assert.ok(!after.includes('value="'+day+'"'));
      assert.ok(event.url.endsWith('#session-'+day) && html.includes('id="session-'+day+'"'));
      assert.equal(event.organizer['@id'],base+'/#guillaume-roque');
      if(event.isAccessibleForFree)assert.equal(event.offers.price,0);
    }
  }
});

test('session links redirect once, profiles remain noindex',async()=>{
  for(const path of ['/presentation-opportunites-affaires?session=2026-12-22','/simulateur?profil=equipe','/en/presentation-opportunites-affaires?session=2026-12-22']){
    const url=new URL(path,base);
    const env={ASSETS:{fetch:()=>new Response(read(url.pathname.slice(1)+'.html'),{headers:{'Content-Type':'text/html','ETag':'old'}})}};
    for(const method of ['GET','HEAD']){
      const response=await worker.fetch(new Request(url,{method}),env);
      if(url.searchParams.has('session')){
        assert.equal(response.status,301);
        assert.equal(response.headers.get('location'),base+url.pathname+'#session-2026-12-22');
        assert.equal(response.headers.get('X-Robots-Tag'),null);
        continue;
      }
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
  assert.match(html,/<style data-critical>/);
  assert.match(html,/<noscript><link rel="stylesheet"/);
  assert.equal(html.replace(/<noscript>[\s\S]*?<\/noscript>/g,'').match(/<link rel="stylesheet"/g)?.length,2);
  assert.match(read('site.js'),/recruitment-project/);
  assert.match(read('preparer-mon-projet.html'),/projet-recrutement\.[\da-f]+\.js/);
});

test('share cards, metadata and organization references match the page',()=>{
  const covers = new Set();
  for(const [url,{html}] of pages){
    const desc=html.match(/<meta name="description" content="([^"]+)"/)[1];
    assert.ok(desc.length>=120 && !desc.includes('…'),url+' '+desc);
    assert.ok(html.includes('property="og:description" content="'+desc+'"'),url);
    assert.doesNotMatch(html,/\[0<\/p>|130\+|plus de 130|décembre 2025|language of wood/i,url);
    const graph=parseNodes(html);
    const image=html.match(/property="og:image" content="([^"]+)"/)[1];
    assert.ok(image.startsWith(base+'/assets/optimized/share/'),url);
    assert.ok(readFileSync(new URL(image).pathname.slice(1)).length>4096,url);
    assert.ok(html.includes('name="twitter:image" content="'+image+'"'),url);
    covers.add(image);
    const person=graph.find(n=>n['@type']==='Person');
    assert.ok(person.description && person.sameAs.length>=2,url);
    assert.ok(graph.find(n=>n['@type']==='Organization').description,url);
    const logo=graph.find(n=>n['@id']===base+'/#logo');
    assert.equal(logo.width,1254);assert.equal(logo.height,1254);
    for(const node of graph) {
      if(node['@type']==='Event')assert.equal(node.image,image,url);
      if(node['@type']==='Article')assert.equal(new Set(node.image).size,3,url);
      if(node['@id']===url+'#page')assert.deepEqual(node.publisher,{'@id':base+'/#organisation'});
    }
    const first=html.split('</header>').at(-1).match(/<img\b[^>]*>/i)?.[0];
    if(first?.includes('class="local-plan"'))assert.match(first,/loading="lazy"/,url);
    else if(first && !first.includes('footer-')) assert.doesNotMatch(first,/loading="lazy"/,url);
  }
  assert.equal(covers.size,pages.size,'unique page covers');
});

test('commercial examples and French sources remain consistent',()=>{
  const earnings=read('combien-gagne-mandataire-iad.html');
  for(const count of [5,10,15]){
    const yearly=4000*0.69*count-12*166.58;
    for(const value of [yearly,yearly/12]){
      const displayed=value.toLocaleString('fr-FR',{minimumFractionDigits:2,maximumFractionDigits:2}).replaceAll('\u202f',' ');
      assert.ok(earnings.includes(displayed+' €'),displayed);
    }
  }
  assert.match(earnings,/31 décembre 2026/);
  assert.match(earnings,/30 juin 2027/);
  assert.match(read('guillaume-roque.html'),/130 membres sur cinq niveaux/);
  for(const prefix of ['',...Object.keys(reviewed).map(l=>l+'/')]){
    assert.ok(read(prefix+'dispositifs.html').includes('form.iadfrance.fr/mentions-legales-starter-pack/'));
    assert.match(read(prefix+'index.html'),/<strong>130<\/strong><span>[^<]+2026/);
  }
});


test('local HTML links, fragments and article images resolve in all languages',()=>{
  const all = new Map();
  for(const lang of ['',...Object.keys(reviewed)]) {
    const prefix=lang?lang+'/':'';
    for (const file of readdirSync(lang||'.').filter(n=>n.endsWith('.html'))){
      const html=read(prefix+file);
      if(html.includes('<head')) all.set('/'+prefix+(file==='index.html'?'':file.slice(0,-5)),html);
    }
  }
  let checked=0;
  for(const [path,html] of all){
    if (path==='/simulateur-outil') continue;
    for(const node of parseNodes(html)){
      if(!['Article','Event'].includes(node['@type'])) continue;
      for(const src of [node.image].flat()){
        assert.ok(src?.startsWith(base+'/assets/optimized/share/'),path);
        assert.ok(readFileSync(new URL(src).pathname.slice(1)).length>4096);
      }
    }
    for(const [,href] of html.matchAll(/<a\b[^>]*?href="([^"]+)"/g)){
      const u=new URL(href,base+path);
      if(u.origin!==base||/\.[a-zA-Z0-9]{2,6}$/.test(u.pathname))continue;
      assert.ok(all.has(u.pathname),path+' links to '+href);
      if(u.hash)assert.ok(all.get(u.pathname).includes('id="'+decodeURIComponent(u.hash.slice(1))+'"'),path+' links to '+href);
      checked++;
    }
  }
  console.log(checked+' local HTML links checked');
});
test('Google Analytics stays off without consent, waits for idle and respects cancellation',async()=>{
  const {runInNewContext}=await import('node:vm');
  for(const choice of [null,'refuse','accepte','cancel','optIn']) {
    let saved=['cancel','accepte'].includes(choice)?'accepte':choice,queue=[],loaded=[],clicks={};
    const context={
      localStorage:{getItem:()=>saved,setItem:(k,v)=>{saved=v;}},
      document:{readyState:'complete',cookie:'',addEventListener(){},querySelector(){return null;},
        getElementById(id){return id.startsWith('bc-') ? {addEventListener:(name,fn)=>{clicks[id]=fn;}}:null;},
        createElement:()=>({}),head:{appendChild:s=>loaded.push(s.src)}},
      requestIdleCallback:fn=>queue.push(fn),alert(){},location:{reload(){}}
    };
    context.window=context;
    runInNewContext(read('consent.js'),context);
    if(choice==='cancel')context.tribuRetirerConsentement();
    if(choice==='optIn')clicks['bc-accepter']();
    assert.equal(loaded.length,0);
    queue.forEach(fn=>fn());
    if (loaded.length) {
      assert.deepEqual(loaded,['/analytics.js']);
      loaded=[];
      runInNewContext(read('analytics.js'),context);
      assert.equal(context.dataLayer.filter(call=>call[0]==='config' && call[2].send_page_view).length,1);
      const config=context.dataLayer.find(call=>call[0]==='config')[2];
      assert.equal(config.cookie_update,false);
      assert.equal(config.cookie_expires,390*86400);
    }
    assert.equal(loaded.length,['accepte','optIn'].includes(choice)?1:0);
  }
});

test('the cookie notice opens the correct section in each language',()=>{
  for (const lang of ['fr','de','en','es','it','pt']) {
    const prefix=lang==='fr'?'':lang+'/';
    const target=prefix+'mentions-legales';
    assert.equal(read(target+'.html').match(/id="cookies"/g)?.length,1,lang);
    const home=read(prefix+'index.html');
    assert.ok(home.includes('href="/'+target+'#cookies"'),lang);
  }
});

test('Design corrections are last and unique on every generated page',()=>{
 for(const lang of ['','de/','en/','es/','it/','pt/']){
  for(const name of readdirSync(lang||'.').filter(n=>n.endsWith('.html'))){
   const html=read(lang+name);
   if(!html.includes('</head>'))continue;
   const head=html.split('</head>')[0].replace(/<noscript>[\s\S]*?<\/noscript>/g,'');
   const css='/assets/apple-design-fixes.css';
   assert.equal(head.split(css).length,2,lang+name);
   assert.ok(head.lastIndexOf(css)>Math.max(head.lastIndexOf('</style>'),head.lastIndexOf('<link rel="stylesheet"')),lang+name);
   assert.equal(head.split('<script src="/assets/apple-design-fixes.js" defer></script>').length,2,lang+name);
  }
 }
});
