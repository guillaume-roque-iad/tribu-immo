import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import worker,{filterExpiredEvents} from '../scripts/indexing-worker.mjs';
import {parseNodes} from '../scripts/structured-data.mjs';

const read=file=>readFileSync(file,'utf8');
const base='https://tribu-immo.com/';
const languages=['fr','en','es','de','it','pt'];
const prefix=l=>l==='fr'?'':l+'/';

test('localised homepages, identities, bylines and booking links',()=>{
  for (const l of languages) {
    const dir=prefix(l);
    const home=read(dir+'index.html');
    assert.match(home,/name="robots" content="index, follow/);
    assert.equal((home.match(/<link rel="alternate" hreflang=/g)||[]).length,7);
    const graph=parseNodes(home);
    const person=graph.find(n=>n['@type']==='Person');
    assert.equal(person.url,base+dir+'guillaume-roque');
    assert.ok(graph.some(n=>n['@id']===person.affiliation['@id']&&n.name==='iad France'));
    assert.equal(graph.find(n=>n['@type']==='WebSite').name,'Tribu Immo');
    assert.match(home,/class="team-mark"/);
    assert.match(home,/<img [^>]*srcset="[^"]*portrait-480.webp 480w[^"]*"/);
    for(const html of [home,read(dir+'presentation-opportunites-affaires.html')]){
      for(const [a] of html.matchAll(/<a\b[^>]*href="[^"]*(?:\.ics|\?profil=|\?session=)[^"]*"[^>]*>/g))assert.match(a,/rel="[^"]*nofollow/);
    }
    const poa=read(dir+'presentation-opportunites-affaires.html');
    const events=parseNodes(poa).filter(n=>n['@type']==='Event');
    assert.ok(events.length);
    for (const e of events) {
      if (e.location?.['@type']==='VirtualLocation') assert.equal(e.performer,undefined);
      if (e.location?.address?.addressLocality==='Narbonne' &&
          ['2027-01-12','2027-04-20','2027-06-29'].includes(e.startDate.slice(0,10))) {
        assert.equal(e.performer['@id'],person['@id']);
      }
      if (!e.isAccessibleForFree) continue;
      assert.equal(e.offers.availability,'https://schema.org/InStock');
      assert.equal(Date.parse(e.offers.validThrough),Date.parse(e.startDate)-3600000);
      assert.ok(!parseNodes(filterExpiredEvents(poa,Date.parse(e.startDate))).find(n=>n['@id']===e['@id'])?.offers);
    }
    if(l!=='fr')for(const page of ['article-delai-revenus','guillaume-roque','combien-gagne-mandataire-iad']){
      assert.ok(read(dir+page+'.html').includes('href="/'+page+'" hreflang="fr"'));
    }
  }
});

test('agenda attachments preserve content and exclude indexing for GET and HEAD',async()=>{
  for (const method of ['GET','HEAD']){
    const req=new Request(base+'agenda/fr/2027-01-05.ics',{method});
    const env={ASSETS:{fetch:async()=>new Response(method==='GET'?'BEGIN:VCALENDAR':null,{headers:{'Content-Type':'text/calendar'}})}};
    const res=await worker.fetch(req,env);
    assert.equal(res.headers.get('X-Robots-Tag'),'noindex');
    assert.equal(res.headers.get('Content-Type'),'text/calendar');
    assert.equal(await res.text(),method==='GET'?'BEGIN:VCALENDAR':'');
  }
  assert.ok(read('wrangler.toml').includes('"/agenda/*"'));
});

test('French canonical merger and new landing pages',()=>{
  assert.match(read('_redirects'),/^\/article-reconversion-2026 \/parcours-reconversion 301$/m);
  assert.doesNotMatch(read('sitemap-fr.xml'),/article-reconversion-2026/);
  for(const name of ['iad-narbonne-aude','iad-vs-autres-reseaux-mandataires']){
    assert.ok(read('sitemap-fr.xml').includes('<loc>'+base+name+'</loc>'));
    assert.ok(read('ressources.html').includes('href="/'+name+'"'));
    assert.ok(read('llms.txt').includes(base+name));
  }
  for(const name of ['index','presentation-opportunites-affaires'])assert.ok(read(name+'.html').includes('href="/iad-narbonne-aude"'));
  for(const [l,part] of Object.entries({de:'ersten 90 Tage',es:'primeros 90 días',it:'primi 90 giorni',pt:'primeiros 90 dias'}))
    assert.ok(read(l+'/guide-1-mandataire-iad.html').match(/<h1>(.*?)<\/h1>/s)[1].includes(part));
});
