import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

for(const dir of ['','de/','en/','es/','it/','pt/']){
 test('Navigation, sessions and contact channels /'+dir,()=>{
  const read=slug=>readFileSync(dir+slug+'.html','utf8');
  const home=read('index');
  for(const slug of ['index','ressources','la-tribu','recommander','presentation-opportunites-affaires']){
   const doc=read(slug);
   assert.equal(doc.split('id="ti-menu"').length,2);
   assert.equal(doc.split('id="newsletter-email"').length,2);
   assert.match(doc,/<script defer src="\/navigation\.js\?v=[a-f0-9]+">/);
   assert.ok(doc.includes('class="newsletter-signup" method="post" action="/newsletter"'));
   assert.ok(doc.includes('class="ti-news-status" role="status"'));
   assert.doesNotMatch(doc,/https:\/\/meet\.google\.com\//);
  }
  assert.match(home,/onsubmit="envoyerFormulaire\(event\); return false;"/);
  assert.match(home,/data-evt="presentation-billetweb"/);
  const sessions=Array.from(home.matchAll(/data-poa-start="([^"]+)"/g),m=>m[1]);
  assert.ok(sessions.length);
  assert.deepEqual(sessions,[...sessions].sort());
  assert.match(read('presentation-opportunites-affaires'),/preparerInscriptionPresentation/);
  assert.match(read('presentation-opportunites-affaires'),/form-mail-note/);
  assert.match(read('la-tribu'),/id="seminaires-nationaux"/);
  assert.match(read('recommander'),/id="propertips"/);
  const resources=read('ressources');
  for(const i of [1,2,3,4])assert.ok(resources.includes('data-filter="'+i+'"')&&resources.includes('data-topic="'+i+'"'));
 });
}

import {readdirSync} from 'node:fs';
test('Every shared footer offers analytics withdrawal and the three restored links',()=>{
 const js=readFileSync('navigation.js','utf8');
 assert.match(js,/footer \.ti-withdraw.*addEventListener\('click'.*window\.tribuRetirerConsentement\(\)/);
 for(const dir of ['','de/','en/','es/','it/','pt/']){
  let count=0;
  for(const file of readdirSync(dir||'.').filter(n=>n.endsWith('.html'))){
   const path=dir+file,html=readFileSync(path,'utf8');
   const footer=html.match(/<footer class="ti-zone">[\s\S]*?<\/footer>/)?.[0];
   if(!footer)continue;
   count++;
   assert.equal(footer.match(/<button class="ti-withdraw" type="button">[^<]+<\/button>/g)?.length,1,path);
   assert.match(html,/<script [^>]*src="[^"]*\/consent\.[a-f0-9]+\.js"/,path);
   for(const href of ['/'+dir+'dispositifs','https://immobiliernarbonne.com','https://maps.app.goo.gl/7YMDYy23162RHRKC7']){
    assert.ok(footer.includes('href="'+href+'"'),path+' '+href);
   }
  }
  assert.ok(count>0,dir);
 }
});
