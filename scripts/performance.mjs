import { readFileSync } from 'node:fs';
import { join } from 'node:path';
// Preserve nested media queries and selector order when taking the critical subset.
function critical(css){
 let result='',pos=0;
 while(pos<css.length){
  const open=css.indexOf('{',pos);
  if(open<0)break;
  const selector=css.slice(pos,open).trim();
  let end=open+1,depth=1;
  for(;depth && end<css.length;end++){
   if(css[end]==='{')depth++;else if(css[end]==='}')depth--;
  }
  if(depth)return '';
  const body=css.slice(open+1,end-1);
  if(/^@(media|supports|layer)/.test(selector)){
   const inner=critical(body);
   if(inner)result+=selector+'{'+inner+'}';
  } else if(/:root|@font-face|(?:^|,)\s*(?:\*|body|html|a|img|p|button|h[1-3]|main|header)(?:$|,|:|\s)|\.((?:hero|header|logo|brand|nav|language|wrap|btn|presentation-|micro|proof|portrait|actions|accent|eyebrow|menu|bandeau|bc-|skip|team-logo|topbar|site-header|scroll-|container|mobile|subnav|tagline|simulator|article-hero|article-label|article-meta|seo-breadcrumb|section-head|resume|cookie|site-logo))/.test(selector)){
   result+=selector+'{'+body+'}';
  }
  pos=end;
 }
 return result;
}
const criticalCache=new Map();
export function performance(html,root,name,lang){
 if(!html.includes('</head>'))return html;
 html=html.replace(/<link rel="stylesheet" href="\/(languages|recrutement-reperes|projet-recrutement|home-contact-clean)\.css[^"]*">/g,(tag,k)=>{
   if(!['index.html','devenir-conseiller-immobilier-iad.html','simulateur.html','presentation-opportunites-affaires.html'].includes(name))return tag;
   return '<style data-bundle="'+k+'">'+readFileSync(join(root,k+'.css'),'utf8')+'</style>';
 });
 if(name==='index.html'){
  html=html.replace(/<link rel="stylesheet" href="(\/assets\/optimized\/site\/redesign\.[a-f0-9]+\.css)">/,(tag,href)=>{
    if(!criticalCache.has(href))criticalCache.set(href,critical(readFileSync(join(root,href),'utf8').replace(/\/\*[\s\S]*?\*\//g,'')));
    const rules=criticalCache.get(href);
    if(!rules || /<\/style/i.test(rules))return tag;
    return '<style data-critical>'+rules+'</style><link rel="stylesheet" href="'+href+'" media="print" onload="this.media=\'all\';this.onload=null"><noscript>'+tag+'</noscript>';
  });
  html=html.replace('</head>','<style>.hero-new,.hero-new *{animation:none!important}.hero-new .hero-visual img{height:auto;max-width:100%}@media(max-width:600px){.hero-new .actions-decision a.presentation-secondaire{display:flex;width:100%;justify-content:center;white-space:nowrap;font-size:clamp(.75rem,3.55vw,.9rem);padding:8px 4px;box-sizing:border-box}}</style></head>');
  if(lang==='fr')html=html.replace('>Simuler mes revenus et mes frais</a>','>Simuler mes revenus</a>');
 }
 if(name==='simulateur.html'){
  html=html.replace('</head>','<style>#simulator-mount{min-height:8rem}#simulator-frame{min-height:clamp(34rem,72vh,48rem)}</style></head>')
   .replace("if (supportedProfile) openSimulator();","if (supportedProfile) { mount.style.minHeight='min(1250px,100vh)';openSimulator(); }");
 }
 return html;
}
