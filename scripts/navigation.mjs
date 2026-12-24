import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {publishGuide} from './guides.mjs';
const root=new URL('../',import.meta.url);
const read=file=>fs.readFileSync(new URL(file,root),'utf8');
const copy=JSON.parse(read('i18n/navigation.json'));
const languages={fr:'Français',en:'English',es:'Español',it:'Italiano',de:'Deutsch',pt:'Português'};
const home=l=>l==='fr'?'/':'/'+l+'/';
const raw=Object.fromEntries(Object.keys(languages).map(l=>[l,read(home(l).slice(1)+'index.html')]));
const tag=(s,re)=>s.match(re)?.[0]||'';
const plain=s=>s.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
const section=(s,id)=>tag(s,new RegExp('<section[^>]* id="'+id+'"[^>]*>[\\s\\S]*?<\\/section>'));
const exists=(l,s)=>fs.existsSync(new URL(home(l).slice(1)+s+'.html',root));
const footerLabels={
 fr:['Retirer mon consentement à la mesure d’audience','Consulter les avis clients','Vous souhaitez vendre un bien ?','Dispositifs iad'],
 en:['Withdraw analytics consent','Read client reviews','Looking to sell a property?','iad programmes'],
 es:['Retirar mi consentimiento para la medición de audiencia','Consultar las opiniones de clientes','¿Quieres vender un inmueble?','Programas iad'],
 de:['Meine Einwilligung zur Reichweitenmessung widerrufen','Kundenbewertungen lesen','Möchten Sie eine Immobilie verkaufen?','iad-Programme'],
 it:['Revocare il consenso alla misurazione dell’audience','Leggi le recensioni dei clienti','Vuoi vendere un immobile?','Programmi iad'],
 pt:['Retirar o meu consentimento para a medição de audiência','Consultar as avaliações dos clientes','Quer vender um imóvel?','Programas iad']
};
const booking='presentation-opportunites-affaires';
const paths=['parcours-reconversion','parcours-mandataire','parcours-equipe','parcours-international'];
const label=(s,i)=>s.match(/<h[123][^>]*>([\s\S]*?)<\/h[123]>/)?.[1]||i;
const route=(l,s)=>l!=='fr'&&s==='couts-et-revenus'?home(l)+'combien-gagne-mandataire-iad#remuneration':home(exists(l,s)?l:'fr')+s;
const css=read('navigation.css'),js=read('navigation.js');
const digest=s=>createHash('sha256').update(s).digest('hex').slice(0,12);
const bundle='<style data-navigation>'+css+'</style><script defer src="/navigation.js?v='+digest(js)+'"></script>';
const signup=tag(raw.fr,/<form class="newsletter-signup"[\s\S]*?<\/form>/);
const slides=section(raw.fr,'demarrage').match(/<article\b[\s\S]*?<\/article>/g);
const allDates=(s)=>[...section(s,'poa').matchAll(/<article\b[^>]*data-poa-start="([^"]+)"[^>]*>[\s\S]*?<\/article>/g)].sort((x,y)=>x[1].localeCompare(y[1]));
export const bookingButton = language => navData(language).book;
function navData(l){
 const {menu:a,home:b,cards:c,labels:t}=copy[l],base=home(l);
 const link=(slug,text,cls='')=>'<a href="'+route(l,slug)+'"'+(cls?' class="'+cls+'"':'')+'>'+text+(base!=='/'&&!exists(l,slug)&&slug!=='couts-et-revenus'&&!cls?' <small>('+c[8]+')</small>':'')+'</a>';
 const book=link(booking,a[13],'ti-btn ti-coral'),sim=link('simulateur',a[14],'ti-btn ti-out');
 const next='<a id="ti-next" class="ti-next" data-title="'+a[16]+'" href="'+base+booking+'" hidden><b></b><span></span></a>';
 return {a,b,c,t,link,book,sim,next,base};
}
// Build the destinations from the original home sections before any asset rewriting.
export function destinations(){
 for(const l of Object.keys(copy)){
  const {a,b,t,base}=navData(l);
  const films=['vie-equipe','seminaires-nationaux'].map((id,i)=>{
   const source=section(raw[l],id);
   if(source)return source.replaceAll('href="#rejoindre"','href="'+base+'#rejoindre"');
   const video=tag(section(raw.fr,id),/<video\b[\s\S]*?<\/video>/).replace(/aria-label="[^"]*"/,'aria-label="'+t[7+i]+'"');
   return '<section id="'+id+'" class="section wrap"><h2>'+t[7+i]+'</h2><div style="max-width:380px;margin:auto">'+video+'</div></section>';
  }).join('');
  const people=section(raw[l],'temoignages').replaceAll('href="#rejoindre"','href="'+base+'#rejoindre"');
  const referral=section(raw.fr,'propertips');
  const pro=l==='fr'?referral:'<section id="propertips" class="section wrap"><h2>propertips by iad</h2><p>'+t[6]+'</p><p><a href="/recommander">'+a[21]+' ('+copy[l].cards[8]+') →</a></p></section>';
  for(const [slug,title,desc,body] of [['la-tribu',a[10],t[5],people+films],['recommander',a[21],t[6],pro]]){
   publishGuide(l,slug,[title,desc,title],'2026-12-23','','WebPage','<div class="article-hero"><h1>'+title+'</h1><p>'+desc+'</p></div>'+body);
  }
 }
}
function dates(l,source){
 const {a}=navData(l);
 return allDates(source).map(([card],i)=>{
  const place=card.includes('data-poa-format="online"')?a[17]:'Narbonne';
  return card.replace('class="path-card"','class="ti-card" data-place="'+place+'"'+(i>=3?' hidden':''))
   .replace(/<span class="num">.*?<\/span>/,'<span class="eyebrow">'+place+'</span>')
   .replace(/<a ([^>]+)>[\s\S]*?<\/a>/,(_,attrs)=>'<a '+attrs.replace('class="textlink"','class="ti-btn ti-coral"')+'>'+a[13]+'</a>');
 }).join('');
}
function homepage(l,html){
 const {a,b,c,t,link,book,sim,next}=navData(l);
 const source=tag(html,/<main\b[\s\S]*?<\/main>/);
 const stats=[...source.matchAll(/<div class="proof-stat[^"]*">([\s\S]*?)<\/div>/g)].map(m=>'<div>'+m[1]+'</div>').join('');
 const cards=['growth','key','team','globe'].map((k,i)=>{
  const name=l==='fr'?plain([...section(source,'votre-projet').matchAll(/<h3[^>]*>([\s\S]*?)<\/h3>/g)][i][1]):a[i+5];
  return link(paths[i],'<span class="ti-pill"><img width="32" height="32" alt="" src="/assets/iad-icons/'+k+'.svg"></span><h3>'+name+'</h3><p>'+c[i]+'</p><span class="go">'+c[7]+' →</span>','ti-card');
 }).join('');
 const rows=[...section(source,'accompagnement').matchAll(/<div class="support-row">[\s\S]*?<h3>(.*?)<\/h3>\s*<p>(.*?)<\/p>/g)].map(m=>'<dt>'+m[1]+'</dt><dd>'+m[2]+'</dd>').join('');
 const videos=[...section(source,'temoignages').matchAll(/<video\b[\s\S]*?<\/video>/g)].map(([video])=>'<figure>'+video+'<figcaption>'+video.match(/aria-label="([^"]+)"/)[1]+'</figcaption></figure>').join('');
 const bio=(section(source,'guillaume').match(/<p\b[^>]*>[\s\S]*?<\/p>/g)||[]).join('');
 const faq=(section(source,'questions').match(/<details\b[\s\S]*?<\/details>/g)||[]).join('');
 const posts=[...source.matchAll(/<article class="resource-card">[\s\S]*?<\/article>/g)].slice(0,3).map(([s])=>'<a href="'+s.match(/href="([^"]+)"/)[1]+'">'+plain(label(s,''))+' →</a>').join('');
 const panel=section(source,'rejoindre').split('<div class="form-panel">')[1]?.split('</form>')[0];
 if(!panel||!faq||!videos||!stats||!posts||!rows)throw Error('Missing home content: '+l);
 const portrait=tag(source,/<img [^>]*src="\/photo-guillaume-800.webp"[^>]*>/).replace(/<img /,'<img class="ti-portrait" ');
 const me=tag(section(source,'guillaume'),/<picture[^>]*>[\s\S]*?<\/picture>/)||tag(section(source,'guillaume'),/<img [^>]+>/);
 if(!portrait||!me||!signup)throw Error("Missing image or newsletter: "+l);
 const body=`<main class="ti-zone" data-ti-home id="contenu-principal">
 <section class="ti-hero"><div class="ti-wrap"><div><h1>${b[0]}</h1><p class="ti-lead">${b[1]}</p><div class="ti-acts">${book}${sim}</div>${next}</div>${portrait}</div></section>
 <div class="ti-facts"><div class="ti-wrap">${stats}</div></div>
 <section id="votre-projet"><div class="ti-wrap"><h2 id="parcours-title" class="ti-head">${b[2]}</h2><div class="ti-grid4">${cards}</div></div></section>
 <section class="ti-tint" id="poa"><div class="ti-wrap"><h2 id="poa-title">${b[3]}</h2><p class="ti-head">${t[10]}</p><div id="poa-dates"><div class="ti-grid3 ti-slide sessions" id="ti-sessions">${dates(l,source)}</div></div><p style="margin-top:24px">${link(booking,a[18]+' →','ti-link')}</p></div></section>
 <section id="accompagnement"><div class="ti-wrap ti-why"><div id="decouvrir-la-tribu"><h2>${b[4]}</h2>${link('decouvrir-iad',a[1]+' →','ti-link')}</div><dl>${rows}</dl></div></section>
 <section id="temoignages" class="ti-tint"><div class="ti-wrap"><h2 class="ti-head" id="tribu-testimonials-title">${b[5]}</h2><div class="ti-vids ti-slide">${videos}</div>${link('la-tribu',a[10]+' →','ti-link')}</div></section>
 <section id="couts-et-revenus"><div class="ti-wrap"><h2 class="ti-head">${b[6]}</h2><div class="ti-money"><div class="ti-card"><h3>${a[3]}</h3><p>${c[4]}</p>${link('couts-et-revenus',a[3]+' →','ti-link')}</div><div class="ti-card ti-tint" id="simuler-mes-revenus"><h3>${a[11]}</h3><p>${c[5]}</p>${sim}</div></div><p class="ti-fine">${c[6]}</p></div></section>
 <section class="ti-tint" id="guillaume"><div class="ti-wrap ti-me">${me}<div class="manager-copy"><h2>${b[7]}</h2>${bio}${link('guillaume-roque','Guillaume Roque →','ti-link')}</div></div></section>
 <section id="questions"><div class="ti-wrap ti-faq"><div><h2>${b[8]}</h2>${faq}</div><div class="ti-arts"><h3>${b[9]}</h3>${posts}</div></div></section>
 <section class="ti-tint" id="rejoindre"><div class="ti-wrap ti-contact"><div><h2>${a[20]}</h2><p>Guillaume Roque</p><p><a href="tel:+33662108396" data-evt="clic-telephone">06 62 10 83 96</a><br><a data-evt="clic-email" href="mailto:guillaume.roque@iadfrance.fr">guillaume.roque@iadfrance.fr</a></p></div><div class="form-panel">${panel}</form></div></div></section></main>`;
 return html.replace(source,()=>body).replace('</footer>',()=>signup+'</footer>');
}
export function migrate(html,l,name){
 const slug=name.slice(0,-5);
 const put=body=>{html=html.replace('</main>',()=>body+'</main>')};
 if(slug==='index')return homepage(l,html);
 if(l!=='fr'&&slug==='combien-gagne-mandataire-iad')put(section(raw[l],'remuneration').replace(home(l)+'article-3','#contenu-principal'));
 if(l!=='fr'&&slug==='parcours-reconversion'){
  const [title,subtitle,...steps]=copy[l].start;
  put('<section class="section wrap" id="demarrage"><h2>'+title+'</h2><h3>'+subtitle+'</h3><ol>'+steps.map(step=>'<li>'+step+'</li>').join('')+'</ol></section>');
 }
 if(l==='fr'){
  if(slug==='couts-et-revenus')put(section(raw.fr,'remuneration'));
  if(slug==='parcours-equipe')put(section(raw.fr,'projet-equipe')+section(raw.fr,'projet-durable'));
  if(slug==='parcours-international')put(section(raw.fr,'international'));
  if(paths.slice(0,3).includes(slug))put('<section class="section wrap" id="demarrage"><h2>Les premières semaines</h2>'+slides[paths.indexOf(slug)]+'</section>');
 }
 return html;
}
function resources(html,l){
 const {labels}=copy[l];
 const buttons='<div class="ti-filters" hidden>'+labels.slice(0,5).map((text,i)=>'<button type="button" aria-pressed="'+(i===0)+'" data-filter="'+i+'">'+text+'</button>').join('')+'</div>';
 return html.replace(/<\/h1>/,m=>m+buttons)
 .replace(/<ul>(?:\s*<li><a [^>]+>[^<]+<\/a><\/li>\s*)+<\/ul>/g,list=>list.replace('<ul>','<div class="grid3">').replace('</ul>','</div>').replaceAll('<li>','<article class="resource-card"><h3>').replaceAll('</li>','</h3></article>')).replace(/<article class="resource-card">[\s\S]*?<\/article>/g,card=>{
  const href=card.match(/href="([^"]+)"/)?.[1]||'';
  const topic=/changer|reseau|safti|comparer|choisir-accompagnement/.test(href)?2:/commission|revenu|bareme|gagne|frais|cout|remuneration|dispositif|delai/.test(href)?3:/reconver|diplome|formation|statut|devenir|guide-1|double-activite/.test(href)?1:4;
  return card.replace('<article ','<article data-topic="'+topic+'" ');
 });
}
function journey(l,slug){
 const {a,b,t,link,next}=navData(l);
 const profile=slug.slice(9);
 const links={
  reconversion:['article-conseiller-immobilier-sans-diplome','article-double-activite-immobilier-organiser-semaine'],
  mandataire:['article-changer-reseau-mandats-commissions','article-lire-bareme-honoraires-reseau-immobilier'],
  equipe:['article-parrainage','article-choisir-accompagnement-immobilier'],
  international:['rejoindre-iad-france-international','article-parrainage']
 }[profile];
 const articles=links.map(s=>link(s,plain(tag(read(route(l,s).slice(1)+'.html'),/<h1\b[\s\S]*?<\/h1>/))+' →')).join('');
 const href=route(l,'simulateur')+(profile==='international'?'':'?profil='+profile);
 return '<section class="ti-end ti-zone"><h2>'+a[16]+'</h2>'+next+'<div hidden>'+dates(l,raw[l])+'</div>'+link(booking,a[13],'ti-btn ti-coral')+'<a class="ti-btn ti-out" rel="nofollow" href="'+href+'">'+a[14]+'</a><h3>'+b[9]+'</h3>'+articles+'</section>';
}
export function navigation(html,l,name){
 if(!html.includes('</header>')||!html.includes('</main>')||html.includes('data-navigation>'))return html;
 const {a,b,c,t,link,book,base}=navData(l),slug=name.slice(0,-5),isHome=slug==='index';
 const current=base+(isHome?'':slug);
 const group=(title,body,cls='ti-item')=>'<div class="'+cls+'"><button type="button" aria-expanded="false">'+title+'</button><div class="ti-drop">'+body+'</div></div>';
 const choices=Object.entries(languages).map(([code,label])=>{
  const dest=home(code)+(isHome||!exists(code,slug)?'':slug);
  return '<a lang="'+code+'" href="'+dest+'"'+(code===l?' aria-current="true"':'')+'>'+label+'</a>';
 }).join('');
 const lang=group(l.toUpperCase()+' ⌄',choices,'ti-lang').replace('<button ','<button aria-label="'+a[22]+' · '+l.toUpperCase()+'" ');
 const discover=link('decouvrir-iad',a[1])+link('devenir-conseiller-immobilier-iad',a[2])+link('couts-et-revenus',a[3]);
 const plans=paths.map((id,i)=>link(id,a[i+5])).join('');
 const team=link('la-tribu',a[10])+link('guillaume-roque','Guillaume Roque');
 const phone='<a data-evt="clic-telephone" href="tel:+33662108396">06 62 10 83 96</a>';
 const header=`<div class="ti-zone ti-tools"><div class="ti-util"><div class="ti-wrap">${phone.replace('>06','>Guillaume Roque · 06')}${lang}</div></div></div>
 <header class="ti-zone ti-fixed"><div class="ti-top"><div class="ti-wrap">
 <a class="ti-brand" href="${base}" aria-label="${a[23]}"><img width="58" height="58" src="/assets/optimized/iad-logo-188-v1.webp" alt="iad Immobilier"><img width="62" height="62" src="/assets/optimized/tribu-logo-220-v2.webp" alt="Tribu Immo"><span>by Guillaume<b>ROQUE</b></span></a>
 ${lang.replace('class="ti-lang"','class="ti-lang ti-mlang"')}<button class="ti-burger" aria-controls="ti-menu" aria-expanded="false">${a[15]}</button>
 <nav id="ti-menu" class="ti-nav" aria-label="${a[15]}">${group(a[0],discover)}${group(a[4],plans)}${group(a[9],team)}${link('simulateur',a[11])}${link('ressources',a[12])}${phone.replace('<a ','<a class="ti-mtel" ')}${book}</nav></div></div></header>`;
 const active=header.replaceAll('href="'+current+'"','href="'+current+'" aria-current="page"').replaceAll('aria-current="page" aria-current="true"','aria-current="true"');
 const old=tag(html,/<footer\b[\s\S]*?<\/footer>/);
 const legal=tag(old,/<div class="footer-bottom">[\s\S]*?<\/div>/)||old.replace(/<\/?footer[^>]*>/g,'');
 const socials=(old.match(/<a [^>]*href="https:\/\/(?:www\.)?(?:linkedin|instagram)[^"]*"[^>]*>[^<]+<\/a>/g)||[]).join('');
 const [notice,privacy,honey]=copy[l].newsletter;
 const news=signup.replace(/action="[^"]+"/,'action="/newsletter"')
  .replace('</form>','<p class="ti-news-status" role="status" aria-live="polite" aria-atomic="true"></p></form>')
  .replace('Ne pas remplir ce champ',honey).replace('vous@exemple.fr','name@example.com').replace('Votre adresse email',b[11]).replace('Votre adresse e-mail',b[11]).replace('Je m’inscris',b[12]).replace('name="locale" value="fr"','name="locale" value="'+l+'"');
 const [withdraw,reviews,sell,programs]=footerLabels[l];
 const footer=`<footer class="ti-zone"><div class="foot"><div class="ti-wrap"><div class="ti-news" id="newsletter"><div><h3 id="newsletter-title">${b[10]}</h3><p>${notice} <a href="${base}mentions-legales">${privacy}</a></p></div>${news}</div>
 <div class="ti-grid4 ti-cols"><div><h3>${a[0]}</h3>${discover}${link('dispositifs',programs)}${link('simulateur',a[11])}</div><div><h3>${a[4]}</h3>${plans}</div><div><h3>${a[9]}</h3>${team}${link('recommander',a[21])}${link('ressources',a[12])}</div><div><h3>${a[19]}</h3><a href="${base}#rejoindre">${a[20]}</a>${phone}${link('iad-narbonne-aude','Narbonne · Aude')}<a href="https://maps.app.goo.gl/7YMDYy23162RHRKC7" target="_blank" rel="noopener">${reviews}</a><a href="https://immobiliernarbonne.com">${sell}</a>${socials}</div></div><div class="ti-legal">${c[6]}${legal}<button class="ti-withdraw" type="button">${withdraw}</button></div></div></div></footer><div class="ti-zone"><div class="ti-stick" hidden>${book}</div></div>`;
 html=html.replace(/(?:<div class="topbar">[\s\S]*?)?<header\b[\s\S]*?<\/header>/,()=>active)
  .replace(/<div class="mobile-cta">[\s\S]*?<\/div>/g,'').replace(old,()=>footer)
  .replace('</head>',()=>bundle+'</head>');
 if(!isHome){
  html=html.replace(/<body([^>]*)>/,(_,attrs)=>'<body'+(attrs.includes('class="')?attrs.replace('class="','class="ti-inner '):attrs+' class="ti-inner"')+'>');
  if(!/class="(?:seo-breadcrumb|journey-crumb|breadcrumb|fil-ariane|wrap simulator-heading)/.test(html))html=html.replace(/<main\b[^>]*>/,m=>m+'<nav class="ti-bread"><a href="'+base+'">'+a[23]+'</a> / <span aria-current="page">'+plain(label(tag(html,/<h1\b[\s\S]*?<\/h1>/),slug))+'</span></nav>');
 }
 if(['la-tribu','recommander'].includes(slug))html=html.replace('class="article-hero"','class="article-hero ti-padded"');
 if(slug==='ressources')html=resources(html,l);
 const moves={'propertips':'recommander','vie-equipe':'la-tribu','seminaires-nationaux':'la-tribu','remuneration':'couts-et-revenus','international':'parcours-international','projet-equipe':'parcours-equipe','projet-durable':'parcours-equipe','demarrage':'parcours-reconversion'};
 html=html.replace(/href="\/(?:([a-z]{2})\/)?#([a-z-]+)"/g,(original,locale,id)=>{
   if(!Object.hasOwn(moves,id))return original;
   return 'href="'+route(['vie-equipe','seminaires-nationaux','propertips'].includes(id)?locale||'fr':'fr',moves[id])+'#'+id+'"';
 });
 if(paths.includes(slug))html=html.replace('</main>',()=>journey(l,slug)+'</main>');
 if(l==='fr')html=html.replace(/(<a [^>]*href="(?:\/)?#rejoindre"[^>]*>)(?:Parlons de votre projet|Rejoindre la Tribu|En parler avec Guillaume|Nous contacter)/gi,'$1Échanger avec Guillaume');
 return html;
}
