import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {newsletter} from '../scripts/newsletter.mjs';
const read=f=>readFileSync(f,'utf8');
const origin='https://tribu-immo.com';
const request=(locale,extra={},source=origin)=>new Request(origin+'/newsletter',{
 method:'POST',headers:{Origin:source,Accept:'application/json'},
 body:new URLSearchParams({locale,EMAIL:'camille@example.test',email_address_check:'',...extra})
});
test('Newsletter: dedicated opt-in only, six locales, success, failure and timeout',async()=>{
 for(const lang of ['fr','es','en','de','it','pt']){
  const ok=await newsletter(request(lang),async(url,init)=>{
   assert.equal(new URL(url).hostname,'c3c1ab51.sibforms.com');
   assert.equal(init.body.get('locale'),lang);
   assert.deepEqual([...init.body.keys()],['EMAIL','locale','email_address_check','html_type']);
   return Response.json({success:true,message:'Merci ! Vérifiez votre boîte mail.'});
  });
  const result=await ok.json();
  assert.equal(result.success,true);
  assert.equal(result.message.includes('Merci'),lang==='fr');
  const error=await newsletter(request(lang),async()=>Response.json({success:false,message:'Erreur fournisseur'},{status:400}));
  assert.deepEqual(await error.json(),{success:false,message:'Erreur fournisseur'});
  for(const send of [async()=>{throw Error()},async()=>new Response('bad'),async()=>Response.json({success:true},{status:500})]){
   assert.equal((await (await newsletter(request(lang),send)).json()).success,false);
  }
 }
 let sent=0;
 for(const r of [request('fr',{action:'lead_capture'}),request('fr',{email_address_check:'spam'}),request('fr',{},'https://example.test'),request('fr',{EMAIL:''}),new Request(origin+'/newsletter')]){
  assert.ok(!(await newsletter(r,()=>{sent++})).ok);
 }
 assert.equal(sent,0);
});
test('Contact and simulator choices are independent of callback consent',()=>{
 assert.match(read('site.js'),/donnees\.set\('newsletter', 'non'\)/);
 const html=read('simulateur-outil.html');
 assert.ok(html.includes("body.set('newsletter',values.has('newsletter')?'oui':'non')"));
 assert.match(html,/<input name="newsletter" type="checkbox">/);
 const render=runInNewContext('('+html.slice(html.indexOf('function comparisonImpactMarkup'),html.indexOf('function leadGateMarkup'))+')',{horizon:12});
 assert.match(render(100,true),/renseignez le formulaire/);
 assert.doesNotMatch(render(100),/renseignez le formulaire/);
});
test('Leads.gs: simulated rows and internal alerts, without Google or Brevo',()=>{
 const rows=[Array(32).fill('')],mails=[];
 rows[0][2]='Adresse email';
 rows[0].splice(27,5,'ID formulaire simulateur','Source formulaire','Responsable formulaire','Alerte formulaire envoyée le','Erreur alerte formulaire');
 const sheet={getLastColumn:()=>32,getLastRow:()=>rows.length,getSheetId:()=>1,appendRow:r=>rows.push(r),
  getRange:(n,c)=>({getValue:()=>rows[n-1][c-1],getValues:()=>[rows[n-1]],setNote(){},setValue:v=>rows[n-1][c-1]=v,clearContent(){},
   createTextFinder:()=>({matchEntireCell:()=>({findNext:()=>null})})})};
 const ctx={SpreadsheetApp:{openById:()=>({getSheetByName:()=>sheet}),flush(){}},LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},
  emailValide_:()=>true,Utilities:{formatDate:()=>'',newBlob(){},base64Decode(){}},MailApp:{sendEmail:m=>mails.push(m)},EMAIL_NOTIF:'example@example.test'};
 runInNewContext(read('integrations/apps-script/Leads.gs'),ctx);
 for(const origin of ['contact','simulateur']){
  for(const newsletter of [undefined,'','non','false','on','oui']){
   const sim=origin==='simulateur';
   const params={origine_formulaire:origin,nom:'Exemple',ville:'Test',email:'camille@example.test',telephone:'000',source_site:'Tribu Immo',submission_id:'example-submission-'+rows.length,consentement:'oui',newsletter,simulation:sim?'{"version":"example"}':'',message:'Question <test>\n\n--- Origine de la demande ---\nconfidentiel'};
   assert.equal(ctx.enregistrerLead_(params).notificationSent,true);
   assert.equal(rows.at(-1)[23],sim&&newsletter==='oui'?'Oui':'Non');
   const m=mails.at(-1);
   assert.match(m.subject,sim?/Nouvelle simulation/:/Nouvelle demande de contact/);
   assert.match(m.body,/Question <test>/);
   assert.match(m.htmlBody,/Question &lt;test&gt;/);
   assert.doesNotMatch(m.htmlBody,/confidentiel|<test>/);
  }
 }
 assert.equal(ctx.leadNewsletter_({source_site:'Tribu Immo',newsletter:'oui'}),'Non');
 assert.equal(ctx.leadNewsletter_({source_site:'Tribu Immo',origine_formulaire:'contact',newsletter:'oui',simulation:'{}'}),'Non');
});
test('Brevo filter blocks missing, negative and ambiguous column X values before sync',()=>{
 const ctx={};
 runInNewContext(read('integrations/apps-script/FiltreBrevo.gs'),ctx);
 for(const choice of [undefined,null,'','Non','non',true,1,'Oui','oui','Oui ']){
  const row=Array(32).fill('');row[23]=choice;
  assert.equal(ctx.accordNewsletterBrevo_(row),choice==='Oui');
 }
});
