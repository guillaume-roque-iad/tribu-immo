import fs from 'node:fs';
const titles=JSON.parse(fs.readFileSync(new URL('../i18n/titles.json',import.meta.url)));
const titleOverrides=JSON.parse(fs.readFileSync(new URL('../i18n/title-overrides.json',import.meta.url)));
const languages=['en','es','it','de','pt'];
const css=".language-bar a[lang]{display:inline-flex;align-items:center;justify-content:center;min-height:28px;min-width:28px;padding:4px 6px;box-sizing:border-box}.deadline{display:block;line-height:1.45;margin:0 0 .4rem}.path-card[id^=\"session-\"]{scroll-margin-top:8rem}.path-card:target{outline:3px solid #00B4EC;outline-offset:3px}.article-meta{gap:.4rem 1rem;align-items:baseline}.local-plan{display:block;max-width:100%;height:auto;margin:1.25rem auto}.article-body .source-note a{text-decoration:underline} @media(min-width:1000px){.hero-new .hero-copy h1,.hero-new h1{font-size:clamp(2rem,3.05vw,3.35rem);line-height:1.09;text-wrap:balance}.article-hero h1,#poa-title{font-size:clamp(2rem,3.45vw,3.45rem);text-wrap:balance}}@media(max-width:680px){#bandeau-cookies{padding:7px 10px;gap:4px;max-height:34dvh;overflow:auto}#bandeau-cookies .bc-txt p{font-size:.8125rem;line-height:1.25;margin:0}#bandeau-cookies .bc-btn{gap:6px;display:flex;margin:0}#bandeau-cookies .bc-btn button{min-height:44px;flex:1;padding:4px 8px}.hero-new .btn.outline,.hero-new .hero-actions .btn{font-size:clamp(.8rem,3.6vw,.95rem);padding-inline:10px;max-width:100%;width:100%;text-wrap:balance}.article-hero h1{hyphens:auto}.article-meta{row-gap:.2rem}}";
export function onPage(html,lang,name){
 const slug=name.slice(0,-5);
 const i=languages.indexOf(lang),title=titles[slug]?.[i];
 if(title){
   html=html.replace(/<title>(.*?)<\/title>/,(_,old)=>'<title>'+((old.endsWith(' | Tribu Immo') && old.length<=60 && !['statut-demarches-mandataire-immobilier','mandataire-iad-ou-agent-immobilier'].includes(slug))?old:title+' | Tribu Immo')+'</title>');
   if(['statut-demarches-mandataire-immobilier','mandataire-iad-ou-agent-immobilier'].includes(slug))html=html.replace(/<h1\b[^>]*>[\s\S]*?<\/h1>/,'<h1>'+title+'</h1>');
 }
 if(lang==='es')html=html.replace(/\b(?:Encargado|encargado|Mandatario|mandatario)(?: de la vivienda| inmobiliario)?(?: (?:de )?iad)?\b/g,'asesor iad').replace(/\b[Mm]andato(s?)\b/g,'encargo$1');
 if(lang==='de')html=html.replace(/(?:iad[- ])?(?:Beamte(?:r|n)?|Immobilienbeauftragte(?:r|n)?|Mandatar)(?: iad)?\b/g,'iad-Berater');
 if(i>=0)html=html.replace(/(<a\b[^>]*href="\/[a-z]{2}\/devenir-conseiller-immobilier-iad"[^>]*>)[^<>]*(?:\(in French\)|\(Französisch\)|\(en francés\)|\(em francês\)|\(in francese\))\s*<\/a>/gi,'$1'+titles['devenir-conseiller-immobilier-iad'][i]+'</a>');
 html=html.replace(/<div class="article-meta">[\s\S]*?<\/div>/g,box=>box.replace(/<span>\s*[·•]\s*<\/span>/g,'').replace(/(?:\s*[·•]\s*)+(?=<\/(?:div|span)>)/g,''));
 if(name==='iad-narbonne-aude.html' && lang==='fr'){
   html=html.replace(/<title>.*?<\/title>/,'<title>Mandataire iad à Narbonne, Aude et Hérault | Tribu Immo</title>')
    .replace('<p class="source-note">','<h2>Choisir son secteur entre l’Aude et l’Hérault</h2><p>Un candidat installé à Lézignan-Corbières peut comparer deux journées types, l’une autour de Narbonne et l’autre vers Carcassonne. Dans l’Hérault, faites le même exercice autour de Béziers ou de Montpellier. Intégrez le trajet retour, le stationnement, le temps de préparation des visites et la possibilité de revenir rapidement pour une contre-visite. Gardez une zone où vous pourrez tenir vos engagements de rappel.</p><p>Ces villes sont des repères géographiques pour préparer votre projet. La liste ne constitue pas un annuaire d’agences. Pour un premier échange à distance, choisissez une présentation en visioconférence.</p><img class="local-plan" src="/assets/optimized/secteur-narbonne-v1.svg" alt="D’ouest en est, Carcassonne, Lézignan-Corbières et Narbonne dans l’Aude, puis Béziers et Montpellier dans l’Hérault." width="680" height="216" loading="lazy" decoding="async"><p><a href="https://maps.app.goo.gl/7YMDYy23162RHRKC7">Fiche Google professionnelle de Guillaume Roque</a></p><p class="source-note">');
 }
 // Lot SEO: only these explicitly marked title overrides supersede the generic normalizers.
 const override=titleOverrides[(lang==='fr'?'':lang+'/')+name];
 if(override?.production)html=html.replace(/<title>.*?<\/title>/,()=>'<title>'+override.title+'</title>');
 if(lang==='es' && name==='article-idees-recues.html')html=html.replace(/(<h1\b[^>]*>)asesor iad:/i,'$1Asesor iad:');
 if(name!=='simulateur-outil.html')html=html.replace('</head>','<style data-readability>'+css+'</style></head>');
 return html;
}
