import { readFileSync } from 'node:fs';
import { join } from 'node:path';
// Preserve nested media queries and selector order when taking the critical subset.
function critical(css,classes){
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
   const inner=critical(body,classes);
   if(inner)result+=selector+'{'+inner+'}';
  } else if(selector.split(',').some(branch=>{
   // Keep global rules and rules for the initial viewport, in cascade order.
   if(branch.includes('.ti-vids.ti-slide') && !classes.has('ti-vids'))return false;
   const first=branch.match(/\.([a-zA-Z_-][\w-]*)/);
   return !first || classes.has(first[1]) || /^(menu|header|hero|team|brand|nav|language|bc-|cookie|simulator|project-|mobile|subnav)/.test(first[1]);
  })){
   result+=selector+'{'+body+'}';
  }
  pos=end;
 }
 return result;
}
export function performance(html,root,name,lang){
 if(!html.includes('</head>'))return html;
 html=html.replace(/<link rel="stylesheet" href="\/(languages|recrutement-reperes|projet-recrutement|home-contact-clean)\.css[^"]*">/g,(tag,k)=>{
   if(!['index.html','devenir-conseiller-immobilier-iad.html','simulateur.html','presentation-opportunites-affaires.html'].includes(name))return tag;
   return '<style data-bundle="'+k+'">'+readFileSync(join(root,k+'.css'),'utf8')+'</style>';
 });
 if(['index.html','devenir-conseiller-immobilier-iad.html','simulateur.html'].includes(name)){
  const menu={de:'Menü',es:'Menú'}[lang]||'Menu';
  html=html.replace(/(<button class="menu-toggle"[^>]*>)[^<]*(<\/button>)/,
   (_,open,end)=>open+'<span class="menu-hamburger" aria-hidden="true"></span><span class="menu-caption">'+menu+'</span>'+end);
  const initial=html.split('</main>')[0];
  const classes=new Set([...initial.matchAll(/\bclass="([^"]+)"/g)].flatMap(m=>m[1].split(/\s+/)));
  html=html.replace(/<link rel="stylesheet" href="(\/assets\/optimized\/site\/(redesign|languages|projet-recrutement)\.[a-f0-9]+\.css)">/g,(tag,href)=>{
    const css=readFileSync(join(root,href),'utf8').replace(/\/\*[\s\S]*?\*\//g,'');
    const rules=critical(css,classes);
    if(!rules || /<\/style/i.test(rules))return tag;
    return '<style data-critical>'+rules+'</style><link rel="stylesheet" href="'+href+'" media="print" onload="this.media=\'all\';this.onload=null"><noscript>'+tag+'</noscript>';
  });
 }
 if(name==='index.html'){
  html=html.replace('</head>','<style>.hero-new,.hero-new *{animation:none!important}.hero-new .hero-visual img{height:auto;max-width:100%}@media(max-width:600px){.hero-new .actions-decision a.presentation-secondaire{display:flex;width:100%;justify-content:center;white-space:nowrap;font-size:clamp(.75rem,3.55vw,.9rem);padding:8px 4px;box-sizing:border-box}}</style></head>');
  if(lang==='fr')html=html.replace('>Simuler mes revenus et mes frais</a>','>Simuler mes revenus</a>');
 }
 if(name==='simulateur.html'){
  html=html.replace('</head>','<style>#simulator-mount{min-height:8rem}#simulator-frame{min-height:clamp(34rem,72vh,48rem)}</style></head>')
   .replace("if (supportedProfile) openSimulator();","if (supportedProfile) { mount.style.minHeight='min(1250px,100vh)';openSimulator(); }");
 }
 return html;
}

// Called after the last page-specific styles, including confirmation-page fonts.
export function designFixes(html,root){
 if(!html.includes('</head>') || html.includes('/assets/apple-design-fixes.css'))return html;
 const href='/assets/apple-design-fixes.css';
 const link='<link rel="stylesheet" href="'+href+'">';
 let styles=link;
 if(html.includes('<style data-critical>')){
  // Keep the first render stable without adding a blocking stylesheet.
  const classes=new Set([...html.matchAll(/\bclass="([^"]+)"/g)].flatMap(m=>m[1].split(/\s+/)));
  const css=readFileSync(join(root,href),'utf8').replace(/\/\*[\s\S]*?\*\//g,'');
  const rules=critical(css,classes);
  if(rules && !/<\/style/i.test(rules)){
   styles='<style data-design-critical>'+rules+'</style><link rel="stylesheet" href="'+href+'" media="print" onload="this.media=\'all\';this.onload=null"><noscript>'+link+'</noscript>';
  }
 }
 return html.replace('</head>',()=>styles+'<script src="/assets/apple-design-fixes.js" defer></script></head>');
}
