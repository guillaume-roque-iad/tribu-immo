import {readFileSync} from 'node:fs';
const read = file => JSON.parse(readFileSync(new URL('../i18n/'+file+'.json',import.meta.url),'utf8'));
export const reviews = read('editorial-review');
const teamPresence=read('team-presence');
const {consent,meta} = read('seo-labels');

// Run after the navigation and guide templates, before deriving social tags,
// structured data and Markdown. Do not change index eligibility.
export function review({name,lang,html}){
  const slug=name.slice(0,-5);
  const fields=lang==='fr' && meta[slug];
  if(fields){
    html=html.replace(/<title>.*?<\/title>/,'<title>'+fields.title+'</title>');
    if(fields.description)html=html.replace(/<meta name="description" content="[^"]*">/,
      '<meta name="description" content="'+fields.description+'">');
  }
  if(consent[lang])html=html.replace(/(id="bandeau-cookies"[^>]*aria-label=")[^"]*"/,'$1'+consent[lang]+'"');
  if(slug==='presentation-opportunites-affaires'){
    // site.js appends dates to these optgroups only. Keep the two contact choices.
    html=html.replace(/<select id="f-dispo"[^>]*>[\s\S]*?<\/select>/,select=>
      select.replace(/<optgroup [^>]*data-meeting-format[^>]*>[\s\S]*?<\/optgroup>/g,''));
  }
  if(html.includes('id="bandeau-cookies"') && !html.includes('data-consent-bar')){
    html=html.replace('</head>','<style data-consent-bar>body:has(#bandeau-cookies:not([style*="display: none"])) .ti-zone .ti-stick{display:none!important}</style></head>');
  }
  if(slug==='rejoindre-iad-france-international'){
    const sentence=teamPresence[lang];
    if(!html.includes(sentence)){
      const anchor='Tribu Immo.</li>';
      if(html.split(anchor).length!==2)throw Error('Check team presence paragraph: '+lang);
      html=html.replace(anchor,'Tribu Immo. '+sentence+'</li>');
    }
  }
  const row=reviews[lang]?.[slug];
  if(!row)return html;
  const {rate,links,interest,heading,replacements=[]}=row;
  if(heading)html=html.replace(/<h1>.*?<\/h1>/,'<h1>'+heading+'</h1>');
  for(const [before,after] of replacements){
    html=html.replace(before,after);
    if(html.includes(before) || (after && !html.includes(after)))throw Error('Check income text in '+slug);
  }
  for(const [prefix,copy] of Object.entries(row.paragraphs||{})){
    html=html.replace(/<p>[^<]*<\/p>/g,p=>p.startsWith('<p>'+prefix)?'<p>'+copy+'</p>':p);
    if(!html.includes(copy))throw Error('Missing income paragraph in '+lang+'/'+slug);
  }
  if(interest && !html.includes(interest)){
    const start=slug.startsWith('article-')||slug.startsWith('statut-')?'<article class="article-body">':'</h1>';
    html=html.replace(start,start+'<p class="source-note">'+interest+'</p>');
  }
  if(rate && !html.includes(rate)){
    // The French source already specifies the full 2026 validity period.
    html=html.replace(/<p\b[^>]*>[^<]*Production\+[^<]*<a href="https:\/\/www\.(?:playiad|join-iad)\.[^>]*>[\s\S]*?<\/p>/,note=>
      lang==='fr'?note.replace('31 décembre 2026.','$& '+rate):note.replace('</p>',' '+rate+'</p>'));
  }
  if(links && !html.includes('data-guide-links')){
    const list=Object.entries(links).map(([url,text])=>'<a href="'+url+'">'+text+'</a>').join(' · ');
    const block='<p data-guide-links>À lire aussi — '+list+'</p>';
    const anchor=rate?/<p class="source-note">La fiche Production\+[\s\S]*?<\/p>/:/<section class="resume">[\s\S]*?<\/section>/;
    html=html.replace(anchor,'$&'+block);
  }
  for(const text of [interest,rate,heading,...Object.values(links||{})]){
    if(text && !html.includes(text))throw Error('Missing editorial text in '+lang+'/'+slug+': '+text);
  }
  return html;
}
