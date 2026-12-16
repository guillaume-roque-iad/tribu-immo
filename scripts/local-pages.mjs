const p=t=>'<p>'+t+'</p>', h=t=>'<h2>'+t+'</h2>';
const link=(url,t,cls='')=>'<a href="'+url+'"'+(cls?' class="'+cls+'"':'')+'>'+t+'</a>';
function refs(t,...urls){
 const result=t.replace(/\[([^\]]+)\]/g,(_,label)=>link(urls.shift(),label));
 if(urls.length||result.includes('href="undefined"'))throw Error(t);
 return result;
}
const meeting='presentation-opportunites-affaires';
const actions=(t,a,b)=>{
 const [x,y]=t.split('|');
 return '<div class="actions">'+link(a,x+' ↗','btn')+link(b,y,'btn outline')+'</div>';
};
export function area(a,l,map){
 const dir='/'+l+'/';
 return h(a[3])+p(refs(a[4],dir+meeting))+h(a[5])+p(a[6])+p(a[7])+h(a[8])+
 p(refs(a[9],'https://app.dvf.etalab.gouv.fr/'))+h(a[10])+p(a[11].replace('Guillaume Roque',link(dir+'guillaume-roque','Guillaume Roque')))+
 p(refs(a[12],dir+'parcours-reconversion#budget-transition'))+p(refs(a[13],dir+'article-changer-reseau-mandats-commissions'))+
 p(refs(a[14],'/parcours-equipe'))+h(a[15])+p(refs(a[16],dir+'statut-demarches-mandataire-immobilier','/couts-et-revenus'))+
 h(a[17])+p(a[18])+p(a[19])+map+p(a[20])+actions(a[21],dir+meeting,dir+'#rejoindre');
}
export function career(a,l){
 const dir='/'+l+'/',sim='/simulateur?profil=reconversion',job=dir+'devenir-conseiller-immobilier-iad';
 const dual=dir+'article-double-activite-immobilier-organiser-semaine',start=dir+'guide-1-mandataire-iad';
 const [home,project,label]=a[2].split('|'), [more,work,budget,days]=a[21].split('|');
 const panels=a.slice(7,10).map((s,i)=>{
  const [name,title,body]=s.split('|');
  return '<article class="journey-panel"><span>0'+(i+1)+' / '+name+'</span>'+h(title)+p(body)+'</article>';
 }).join('');
 const steps=a.slice(16,20).map(s=>{
  const [title,body]=s.split('|');return '<li><strong>'+title+'</strong>'+p(body)+'</li>';
 }).join('');
 const faq=a.slice(34,37).map(s=>{
  const [q,r]=s.split('|');return '<details><summary>'+q+'</summary>'+p(r)+'</details>';
 }).join('');
 return '<section class="journey-hero"><div class="wrap"><div class="journey-crumb">'+link(dir,home)+' / '+project+'</div><div class="eyebrow">'+label+'</div><h1>'+a[3]+'</h1><p class="lead">'+a[4]+'</p>'+actions(a[5],sim,dir+'#rejoindre')+'</div></section>'+
 '<section class="journey-main wrap"><p class="journey-intro">'+a[6]+'</p><div class="journey-columns">'+panels+'</div>'+
 '<div class="journey-roadmap" id="budget-transition">'+h(a[10])+p(a[11])+'<h3>'+a[12]+'</h3>'+p(a[13])+p(refs(a[14],dual,job))+'</div>'+
 '<div class="journey-roadmap">'+h(a[15])+'<ol>'+steps+'</ol>'+p(a[20])+p([more,link(job,work),link('#budget-transition',budget),link(start,days)].join(' · '))+'</div></section>'+
 '<section class="seo-detail wrap">'+h(a[22])+p(refs(a[23],dual))+p(a[24])+h(a[25])+p(refs(a[26],'/couts-et-revenus'))+
 p(refs(a[27],'/preparer-mon-projet'))+h(a[28])+p(a[29])+p(refs(a[30],start,dir+'article-reconversion-45-ans'))+h(a[31])+p(a[32])+
 '<div class="seo-faq">'+h(a[33])+faq+'</div></section><section class="journey-bottom"><div class="wrap">'+h(a[37])+p(a[38])+actions(a[39],sim,dir+meeting)+'</div></section>';
}
export function comparison(a,dir,table){
 const pay='https://www.join-iad.fr/remuneration/',fees=dir+'combien-gagne-mandataire-iad';
 const list=t=>'<ul>'+t.split('|').map(x=>'<li>'+x+'</li>').join('')+'</ul>';
 const [sources,status,cost,networks]=a[48].split('|');
 return '<section class="resume">'+h(a[2])+a.slice(3,6).map(p).join('')+'</section>'+p(a[6])+h(a[7])+p(a[8])+
 table(a[9],a.slice(10,18).map(t=>t.replace(/\[([^\]]+)\]/g,(_,s)=>link(fees,s)).split('|')))+
 h(a[18])+p(a[19])+p(refs(a[20],pay))+h(a[21])+p(a[22])+list(a[23])+h(a[24])+p(refs(a[25],'https://www.join-iad.fr/formation/'))+
 h(a[26])+p(refs(a[27],pay))+p(refs(a[28],fees))+p(a[29])+h(a[30])+p(a[31])+list(a[32])+h(a[33])+
 p(refs(a[34],dir+'#rejoindre',dir+'devenir-conseiller-immobilier-iad'))+p(a[35])+h(a[36])+p(a[37])+h(a[38])+p(a[39])+p(a[40])+
 h(a[41])+[42,44,46].map(i=>'<h3>'+a[i]+'</h3>'+p(a[i+1])).join('')+h(sources)+
 p([link('https://entreprendre.service-public.gouv.fr/vosdroits/F37410?lang=fr',status),link('/couts-et-revenus',cost),link(dir+'iad-vs-autres-reseaux-mandataires',networks)].join(' · '));
}
