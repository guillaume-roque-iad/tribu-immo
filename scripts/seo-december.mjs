import {readFileSync} from 'node:fs';
const dictionary=name=>JSON.parse(readFileSync(new URL('../i18n/'+name+'.json',import.meta.url)));
const copy=dictionary('seo-december'), navigation=dictionary('navigation');
const titles={'statut-demarches-mandataire-immobilier':'status','iad-narbonne-aude':'local',
 'guillaume-roque':'profile','iad-vs-autres-reseaux-mandataires':'compare','combien-gagne-mandataire-iad':'pay'};
const ctas=new Set(['article-delai-revenus','article-idees-recues','article-quitter-salariat','article-reconversion-45-ans','article-teletravail-immo']);
const related={
 'guillaume-roque':['area','team','refer'], 'iad-narbonne-aude':['team','refer'],
 'decouvrir-iad':['area','team','refer'], 'article-parrainage':['refer','team'],
 'article-idees-recues':['training','formal'], 'article-quitter-salariat':['training','formal'],
 'statut-demarches-mandataire-immobilier':['career','area'], 'article-reconversion-2026':['area']
};
const paths={team:'la-tribu',refer:'recommander',area:'iad-narbonne-aude',formal:'statut-demarches-mandataire-immobilier',training:'article-conseiller-immobilier-sans-diplome',career:'parcours-reconversion'};
function comparison(t,base){
 const row=(network,url,rate,cap)=>`<tr><th scope="row">${network}</th><td><a href="${url}">${rate} % – ${cap} %</a></td><td>8 000 € × ${rate} % = ${(80*rate).toLocaleString('fr-FR')} €</td></tr>`;
 return `<h2>${t.question}</h2><p>${t.example}</p><div style="overflow:auto"><table class="comparatif-table"><caption>iad France / SAFTI · <time datetime="2026-12-24">24/12/2026</time></caption><thead><tr><th scope="col">${t.network}</th><th scope="col">${t.rate}</th><th scope="col">${t.result}</th></tr></thead><tbody>${row('iad','https://www.join-iad.fr/remuneration/',69,85)}${row('SAFTI','https://www.join-safti.com/fr/remuneration-safti',70,100)}</tbody></table></div><p><a href="${base}combien-gagne-mandataire-iad">${t.pay}</a>${base==='/'?' · <a href="/couts-et-revenus">'+t.costs+'</a>':''}</p>`;
}
const transcripts=dictionary('transcripts');
function transcript(card){
 const key=card.match(/aria-label="([^"]+)"/)?.[1];
 const text=transcripts[key]?.trim();
 return text ? card.replace('</article>','<details><summary>Transcription</summary><p>'+text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('\n','<br>')+'</p></details></article>') : card;
}
export function revise({html,lang,name}){
 const slug=name.slice(0,-5),fr=lang==='fr',base=fr?'/':'/'+lang+'/',t=copy[lang];
 if(!fr && slug==='devenir-conseiller-immobilier-iad')return html;
 const key=titles[slug];
 if(key)html=html.replace(/<title>.*?<\/title>/,()=>'<title>'+t[key]+(key==='profile'?'':' | Tribu Immo')+'</title>');
 const desc=slug==='mandataire-iad-ou-agent-immobilier'?t.description:key==='profile'?t.bio:null;
 if(desc)html=html.replace(/<meta name="description" content="[^"]*"/,()=>'<meta name="description" content="'+desc+'"');
 if(fr && slug==='devenir-conseiller-immobilier-iad')html=html.replace('</head>',`<style data-guide-contrast>
 html body main .cta a,html body main .recruitment-hero-cta {background:#ae3227!important;color:#fff!important}
 html body main a[href="/guillaume-roque"] {color:#005a80!important;text-decoration:underline}
 </style></head>`);
 return html.replace(/<main\b[^>]*>[\s\S]*?<\/main>/,body=>{
   if(slug==='mandataire-iad-ou-agent-immobilier')body=body.replace(/<\/article>/, '<h2>'+t.exampleTitle+'</h2><p>'+t.case+'</p></article>');
   if(fr && slug==='devenir-conseiller-immobilier-iad')body=body.replace('Autour de Narbonne, de Béziers','Autour de <a href="/iad-narbonne-aude">Narbonne</a>, de Béziers');
   if(key==='status')body=body.replace(/<h1[^>]*>.*?<\/h1>/,'<h1>'+t.status+'</h1>');
   if(key==='profile')body=body.replace(/(<article class="article-body">\s*)<p>.*?<\/p>/,(_,a)=>a+'<p>'+t.bio+' '+t.support+'</p>');
   if(slug==='index')body=body.replace('</h1>','</h1><p class="ti-intro">'+t.home.replace('Narbonne (Aude)','<a href="'+base+'iad-narbonne-aude">Narbonne (Aude)</a>')+'</p>');
   if(slug==='la-tribu'&&fr)body=body.replace(/<article class="tribu-testimonial">[\s\S]*?<\/article>/g,transcript);
   if(slug==='article-iad-safti')body=body.replace(/<h2\b/,()=>comparison(t,base)+'<h2');
   if(key==='pay'&&fr)body=body.replace('Comment se calcule la commission sur une vente ?', 'Comment se calcule la commission sur une vente avec le barème iad 2026 ?');
   if(ctas.has(slug))body=body.replace(/<a href="https:\/\/www.iadfrance.fr\/conseiller-immobilier\/guillaume.roque"[^>]*>[^<]*<\/a>/g,()=>'<a href="'+base+'presentation-opportunites-affaires" data-evt="presentation">'+navigation[lang].menu[13]+' →</a>');
   const links=related[slug]?.filter(id=>!body.includes('href="'+base+paths[id]+'"')).map(id=>'<a href="'+base+paths[id]+'">'+t[id]+'</a>');
   if(links?.length)body=body.replace(/<div class="cta">|<nav class="guide-routes"|<\/article>|<\/main>/,a=>'<p class="guide-routes">'+links.join(' · ')+'</p>'+a);
   return body;
 });
}
