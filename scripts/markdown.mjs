import fs from 'node:fs';
import {join} from 'node:path';
const keys=/^(?:combien-gagne-mandataire-iad|dispositifs|couts-et-revenus|guillaume-roque|simulateur|parcours-reconversion|article-iad-safti|article-changer-reseau-rc-pro|article-parrainage|rejoindre-iad-france-international)\.html$/;
export function exportGuides(root,pages){
 const entries=[];
 for(const p of pages){
   if(p.excluded || !keys.test(p.name))continue;
   const body=p.html.match(/<main\b[^>]*>([\s\S]+?)<\/main>/i)?.[1];
   if(!body)continue;
   const md=body.replace(/<(script|style|nav|form|button)\b[^>]*>[\s\S]*?<\/\1>/gi,'')
    .replace(/<a\b[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi,(_,url,label)=>/^https?:/.test(new URL(url,p.canonical).protocol)?'['+label+']('+new URL(url,p.canonical).href+')':label)
    .replace(/<h([1-6])\b[^>]*>/gi,(_,n)=>'\n\n'+'#'.repeat(Number(n))+' ')
    .replace(/<li\b[^>]*>/gi,'\n- ').replace(/<\/(?:td|th)>/gi,' | ')
    .replace(/<\/(?:p|h[1-6]|section|tr|div|ul|ol)>|<br\s*\/?>/gi,'\n\n')
    .replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').replace(/&nbsp;/g,' ')
    .replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/[ \t]+/g,' ').replace(/\n\s*\n/g,'\n\n').trim();
   const route=p.route+'.md';
   fs.writeFileSync(join(root,route),md+'\n\n['+p.canonical+']('+p.canonical+')\n');
   const tag='<link rel="alternate" type="text/markdown" href="'+p.canonical+'.md">';
   if(!p.html.includes(tag))fs.writeFileSync(p.file,p.html.replace('</head>',tag+'</head>'));
   entries.push({
     identifier:'urn:air:tribu-immo.com:'+p.route.slice(1).replaceAll('/',':'),
     displayName:p.html.match(/<title>(.*?)<\/title>/i)[1].replace(/&amp;/g,'&'),
     type:'text/markdown',url:p.canonical+'.md',
     metadata:{canonical:p.canonical,inLanguage:p.lang}
   });
 }
 const dir=join(root,'.well-known');fs.mkdirSync(dir,{recursive:true});
 fs.writeFileSync(join(dir,'ai-catalog.json'),JSON.stringify({specVersion:'1.0',host:{displayName:'Tribu Immo',documentationUrl:'https://tribu-immo.com/'},entries},null,2));
}
