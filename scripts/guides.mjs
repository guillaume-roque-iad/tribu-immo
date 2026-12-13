import fs from 'node:fs';
const root=new URL('../',import.meta.url);
const languageLinks={fr:'Présentation du réseau',en:'Meet the team',es:'Presentación del equipo',it:'Presentazione del gruppo',de:'Team kennenlernen',pt:'Apresentação da equipa'};
export function publishGuide(lang,slug,row,day,sources='',type='Article'){
 const dir=lang==='fr'?'':lang+'/';
 const [title,description,h1,...content]=row;
 const prefix='/'+dir;
 const data={'@type':type,datePublished:day,dateModified:day};
 const byline='<a href="'+prefix+'guillaume-roque">Guillaume Roque</a> · <time itemprop="dateModified" datetime="'+day+'">'+new Intl.DateTimeFormat(lang,{dateStyle:'long',timeZone:'UTC'}).format(new Date(day))+'</time>';
 const sections=content.map((v,i)=>i%2===0?'<h2>'+v+'</h2>':'<p>'+v+'</p>').join('');
 const main='<div class="article-hero"><h1>'+h1+'</h1><div class="article-meta">'+byline+'</div></div><article class="article-body">'+sections+sources+'<p><a class="btn" href="'+prefix+'presentation-opportunites-affaires">'+languageLinks[lang]+'</a></p></article>';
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
for(const [lang,row] of Object.entries(courses))publishGuide(lang,'parcours-reconversion',row,'2026-12-13','','WebPage');
