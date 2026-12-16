import {area,career} from './local-pages.mjs';
import fs from 'node:fs';
const root=new URL('../',import.meta.url);
const languageLinks={fr:'Présentation du réseau',en:'Meet the team',es:'Presentación del equipo',it:'Presentazione del gruppo',de:'Team kennenlernen',pt:'Apresentação da equipa'};
export function publishGuide(lang,slug,row,day,sources='',type='Article',customMain=''){
 const dir=lang==='fr'?'':lang+'/';
 const [title,description,h1,...content]=row;
 const prefix='/'+dir;
 const data={'@type':type,datePublished:day,dateModified:day};
 const byline='<a href="'+prefix+'guillaume-roque">Guillaume Roque</a> · <time itemprop="dateModified" datetime="'+day+'">'+new Intl.DateTimeFormat(lang,{dateStyle:'long',timeZone:'UTC'}).format(new Date(day))+'</time>';
 const sections=content.map((v,i)=>i%2===0?'<h2>'+v+'</h2>':'<p>'+v+'</p>').join('');
 const main=customMain||'<div class="article-hero"><h1>'+h1+'</h1><div class="article-meta">'+byline+'</div></div><article class="article-body">'+sections+sources+(slug==='iad-narbonne-aude'?'':'<p><a class="btn" href="'+prefix+'presentation-opportunites-affaires">'+languageLinks[lang]+'</a></p>')+'</article>';
 let html=fs.readFileSync(new URL(dir+'article-delai-revenus.html',root),'utf8')
  .replace(/<script\b[^>]*type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/gi,'')
  .replace(/<meta (?:property="(?:og:|article:)|name="twitter:)[^>]*>/g,'')
  .replace(/<title>.*?<\/title>/,'<title>'+title+' | Tribu Immo</title>')
  .replace(/<meta name="description"[^>]*>/,'<meta name="description" content="'+description+'">')
  .replace(/(<main\b[^>]*>)[\s\S]*?<\/main>/,(_,tag)=>tag+main+'</main>')
  .replace(/<nav class="language-bar"[\s\S]+?<\/nav>/,nav=>nav.replace(/href="\/(?:[a-z]{2}\/)?[^"]*"([^>]*?)lang="([a-z]{2})"/g,(a,attrs,l)=>a.replace(/href="[^"]*"/,'href="/'+(l==='fr'?'':l+'/')+slug+'"')))
  .replace('</head>','<script type="application/ld+json">'+JSON.stringify(data)+'</script></head>');
 fs.writeFileSync(new URL(dir+slug+'.html',root),html);
}
const courses=JSON.parse(fs.readFileSync(new URL('i18n/reconversion.json',root)));


export const info={
  "fr": [
    "Sources consultées le 13 décembre 2026",
    "Guillaume Roque est manager iad et peut percevoir une commission liée aux ventes des conseillers qu’il parraine. Aucun revenu n’est garanti.",
    "Guides pratiques"
  ],
  "en": [
    "Sources checked on 13 December 2026",
    "Guillaume Roque is an iad manager and may receive commission on sales by agents he sponsors. No income is guaranteed.",
    "Practical guides"
  ],
  "es": [
    "Fuentes consultadas el 13 de diciembre de 2026",
    "Guillaume Roque dirige un equipo en iad y puede cobrar comisiones por las ventas de los asesores que patrocina. No se garantizan ingresos.",
    "Guías prácticas"
  ],
  "it": [
    "Fonti consultate il 13 dicembre 2026",
    "Guillaume Roque è manager iad e può ricevere provvigioni sulle vendite dei consulenti che affianca come sponsor. Nessun reddito è garantito.",
    "Guide pratiche"
  ],
  "de": [
    "Quellen geprüft am 13. Dezember 2026",
    "Guillaume Roque ist Teamleiter bei iad und kann Provisionen aus Verkäufen der von ihm geworbenen Berater erhalten. Es gibt keine Einkommensgarantie.",
    "Praxisratgeber"
  ],
  "pt": [
    "Fontes consultadas em 13 de dezembro de 2026",
    "Guillaume Roque é gestor de equipa na iad e pode receber comissões pelas vendas dos consultores que apadrinha. Não há garantia de rendimentos.",
    "Guias práticos"
  ]
};
const refs={
  "iad": [
    "iad France",
    "https://www.join-iad.fr/remuneration/"
  ],
  "safti": [
    "SAFTI",
    "https://www.join-safti.com/fr/remuneration-safti"
  ],
  "starter": [
    "Starter+",
    "https://form.iadfrance.fr/mentions-legales-starter-pack/"
  ],
  "hoguet": [
    "Légifrance · 70-9",
    "https://www.legifrance.gouv.fr/loda/id/JORFTEXT000000512228/"
  ],
  "rc": [
    "Légifrance · L. 134-14",
    "https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000006220510"
  ],
  "service": [
    "Service Public · RSAC",
    "https://entreprendre.service-public.gouv.fr/vosdroits/F23257"
  ],
  "habil": [
    "Service Public · CCI",
    "https://entreprendre.service-public.gouv.fr/vosdroits/R41106"
  ],
  "dgccrf": [
    "DGCCRF · MLM",
    "https://www.economie.gouv.fr/dgccrf/les-fiches-pratiques/marketing-de-reseau-mlm-mefiez-vous-des-promesses-denrichissement-facile"
  ],
  "tax": [
    "impots.gouv.fr",
    "https://www.impots.gouv.fr/les-conventions-internationales"
  ],
  "social": [
    "CLEISS",
    "https://www.cleiss.fr/faq/pluriactivite.html"
  ]
};
export const articles=JSON.parse(fs.readFileSync(new URL('i18n/guides-2026-12.json',root)));
const citations={
 'article-iad-safti':['iad','starter','safti'],
 'article-changer-reseau-rc-pro':['hoguet','rc','habil','service']
};
export function evidence(lang,keys){
 return '<p class="source-note">'+info[lang][0]+' · '+keys.map(k=>'<a href="'+refs[k][1]+'">'+refs[k][0]+'</a>').join(' · ')+'</p><p class="source-note">'+info[lang][1]+'</p>';
}
const merged=JSON.parse(fs.readFileSync(new URL('i18n/merged-guides.json',root)));
export function supplement(slug,lang){
 const row=merged[slug]?.[lang];
 if(!row)return '';
 const [heading,body,first,second,checked]=row;
 const [a,b]=slug==='article-parrainage'?['iad','dgccrf']:['tax','social'];
 const cite=(text,k)=>text+' (<a href="'+refs[k][1]+'">'+refs[k][0]+'</a>, '+checked+').';
 return '<section class="encadre"><h2>'+heading+'</h2><p>'+body+'</p><p>'+cite(first,a)+' '+cite(second,b)+'</p></section>';
}
export const localGuides=JSON.parse(fs.readFileSync(new URL('i18n/local-guides.json',root)));
export function generateGuides(){
for (const [lang,copy] of Object.entries(localGuides)){
  const map='<img class="local-plan" width="680" height="216" src="/assets/optimized/secteur-narbonne-'+lang+'-v1.svg" alt="Carcassonne, Lézignan-Corbières, Narbonne, Béziers, Montpellier" loading="lazy" decoding="async"><p><a href="https://maps.app.goo.gl/7YMDYy23162RHRKC7">'+copy.map+'</a></p>';
  publishGuide(lang,'iad-narbonne-aude',copy.area.slice(0,3),'2026-12-13',area(copy.area,lang,map),'WebPage');
  publishGuide(lang,'iad-vs-autres-reseaux-mandataires',copy.networks,'2026-12-13',evidence(lang,['iad','safti']));
}
for(const [lang,row] of Object.entries(courses))publishGuide(lang,'parcours-reconversion',row,'2026-12-13','','WebPage',career(row,lang));
for(const [slug,translations] of Object.entries(articles)){
 for(const [lang,row] of Object.entries(translations)){
   const body=lang==='fr'
     ? fs.readFileSync(new URL('scripts/articles/'+slug+'.html',root),'utf8')
     : evidence(lang,citations[slug]);
   publishGuide(lang,slug,row,'2026-12-13',body);
 }
}
}
