import {comparison} from './local-pages.mjs';
import fs from 'node:fs';
import {supplement,articles,evidence,info,localGuides} from './guides.mjs';
import {entities} from './entities.mjs';
const read=n=>JSON.parse(fs.readFileSync(new URL('../i18n/'+n+'.json',import.meta.url)));
const budgets=read('budgets'), careers=read('careers'), comparisons=read('comparisons');
const p=x=>'<p>'+x+'</p>';
const h=x=>'<h2>'+x+'</h2>';
const table=(head,rows)=>'<div style="overflow:auto"><table class="comparatif-table"><thead><tr>'+head.split('|').map(v=>'<th scope="col">'+v+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map((v,i)=>i?'<td>'+v+'</td>':'<th scope="row">'+v+'</th>').join('')+'</tr>').join('')+'</tbody></table></div>';
const part=(rows,heads)=>rows.map((x,i)=>heads.includes(i)?h(x):p(x)).join('');
function budget(lang){
 const m=budgets[lang];
 const format=x=>x.toLocaleString(lang,{style:'currency',currency:'EUR'});
 return part(m.slice(1,6),[0,3])+table(m[6],[3000,4000,5000,6000,7000,8000,9000,10000].map(f=>[f,.69*f,.345*f,.69*f-166.58].map(format)))+part(m.slice(7),[1,3,5,8,10,13]);
}
function reserve(lang){
 const a=careers[lang].delay;
 const amounts=Array.from({length:6},(_,i)=>{
   const n=i+1,cash=6000-1500*n;
   return [n,...[cash,cash+(n>=3?2760:0),cash+(n>=5?2760:0)].map(x=>x.toLocaleString(lang,{style:'currency',currency:'EUR',maximumFractionDigits:0}))];
 });
 return h(a[0])+p(a[1])+p(a[2])+table(a[3],amounts)+h(a[4])+p(a[5])+p(a[6]);
}
const intro={
 fr:'En France, Starter+ peut réduire le coût du pack. Production+ s’applique aux ventes personnelles éligibles et Booster+ concerne certaines commissions managériales. Vérifiez la période, les exclusions et les frais de chaque dispositif avant de préparer un budget. Aucun revenu n’est garanti.',
 en:'In France, Starter+ can reduce your subscription. Production+ applies to qualifying personal sales, while Booster+ concerns certain team commissions. Check the dates, exclusions and charges for each programme before preparing a budget. A discount lowers costs and does not guarantee any income.',
 es:'En Francia, Starter+ puede reducir tu cuota. Production+ se aplica a ciertas ventas propias y Booster+ a determinadas comisiones de equipo. Antes de preparar un presupuesto, comprueba los plazos, las exclusiones y los costes de cada programa. No se garantizan ingresos.',
 it:'In Francia Starter+ può ridurre il costo del pacchetto. Production+ riguarda le vendite personali ammesse e Booster+ alcune provvigioni di squadra. Prima di stimare il bilancio controlla date, esclusioni e spese di ogni programma. Uno sconto non garantisce alcun reddito.',
 de:'In Frankreich kann Starter+ den Paketpreis senken. Production+ gilt für bestimmte eigene Verkäufe. Booster+ betrifft einzelne Teamprovisionen. Prüfen Sie vor der Planung die Laufzeit, die Ausschlüsse und die Kosten jedes Programms. Ein Rabatt senkt lediglich die Ausgaben und garantiert kein Einkommen.',
 pt:'Em França, o Starter+ pode reduzir o custo do pacote. O Production+ aplica-se a vendas pessoais elegíveis e o Booster+ a certas comissões de equipa. Antes de preparar o orçamento, confirme os prazos, exclusões e custos de cada programa. Não há garantia de rendimentos.'
};
export function edit(html,lang,file){
 const slug=file.slice(0,-5),prefix=lang==='fr'?'/':'/'+lang+'/';
 const insert=(where,extra)=>{html=html.replace(where,match=>extra+match);};
 const addition=supplement(slug,lang);
 if(addition){
   if(slug==='article-parrainage' && lang==='fr')html=html.replace(/(<section id="mlm">[\s\S]*?<\/section>)/,m=>m+addition);
   else insert('</article>',addition);
 }
 const fr=lang==='fr';
 const headings=Object.entries(articles).map(([route,all])=>'<li><a href="'+prefix+route+'">'+all[lang][0]+'</a></li>').join('');
 const extraLinks=fr?'':[['iad-narbonne-aude',localGuides[lang].area[0]],['iad-vs-autres-reseaux-mandataires',localGuides[lang].networks[0]]].map(([path,label])=>'<li><a href="'+prefix+path+'">'+label+'</a></li>').join('');
 if(slug==='ressources')html=html.replace(/<\/h1>/,'</h1><section class="resume">'+h(info[lang][2])+'<ul>'+headings+extraLinks+'</ul></section>');
 if(slug==='simulateur-outil')html=html.replace('</header>','<p>Le calcul gratuit compare des commissions brutes avec les dépenses d’activité. Il ne garantit aucun revenu. Les coordonnées sont demandées pour afficher le résultat.</p><noscript>Activez JavaScript pour utiliser les champs interactifs ou consultez les exemples de calcul du <a href="/simulateur">guide accessible sans JavaScript</a>.</noscript></header>');
 if(slug==='simulateur')html=html.replace(/(<h1>[^<]*<\/h1>)<p>[^<]*<\/p>/,'$1<p>Le simulateur gratuit estime vos commissions chez iad France à partir des ventes, des honoraires et des frais que vous indiquez. Les résultats restent indicatifs, avant cotisations et impôts. Aucun revenu n’est garanti. Vos coordonnées sont demandées pour afficher les résultats.</p>');
 if(slug==='couts-et-revenus')html=html.replace('</h1>','</h1><p>En France, prévoyez 90 € HT pour l’activation et 166,58 € HT par mois pour le Pack Premium. Sous conditions, Starter+ réduit le pack à 99 € HT. Ajoutez vos frais professionnels et vos cotisations. Sans vente, aucun revenu de transaction n’est garanti.</p>');
 if(slug==='dispositifs')html=html.replace(/<p class="ssub">[\s\S]*?<\/p>/,p(intro[lang]));
 if(slug==='guillaume-roque')html=html.replace('<article class="article-body">',a=>a+p(entities[lang][0]));
 if(fr && slug==='combien-gagne-mandataire-iad')html=html.replace('Seule la documentation officielle en vigueur fait foi.','Seule la documentation officielle en vigueur fait foi. Avant de vous engager, vérifiez qui peut participer, le montant à investir, la durée de conservation éventuelle, les conditions de sortie et le risque de perte. Demandez ce qui se passerait si vous quittiez le réseau. Séparez cette décision du budget de votre activité. Ne comptez ni dividende ni revente dans le financement de vos premiers mois.');
 if(fr && slug==='mandataire-iad-ou-agent-immobilier')insert('</article>',`<h2>Qui porte la responsabilité de l’agence et qui vous accompagne sur le terrain ?</h2>
<p>Commencez par identifier le titulaire de la carte professionnelle. L’agent immobilier peut confier des missions de négociation à un salarié ou à un agent commercial indépendant. La présence d’une vitrine ne permet donc pas de déduire le statut de la personne qui vous reçoit. Voir les <a href="https://www.legifrance.gouv.fr/loda/id/JORFTEXT000000512228/">articles 3 et 4 de la loi Hoguet</a> et la <a href="https://entreprendre.service-public.gouv.fr/vosdroits/F32994">fiche Service Public</a> (consultés le 24 décembre 2026).</p>
<h2>Comment comparer concrètement les deux postes ?</h2>
<p>Imaginez que vous prépariez votre première estimation. Qui vous donne accès aux références de vente ? Qui relit votre avis de valeur et peut vous accompagner au rendez-vous ? Demandez à votre interlocuteur de nommer la personne et de préciser à quel moment elle intervient.</p>
<p>Reprenez ensuite une semaine sans signature. Notez les dépenses que vous devriez avancer pour vos déplacements, vos annonces et vos outils. Pour une offre salariée, repérez les remboursements prévus et la part fixe éventuelle. Pour un mandat indépendant, relevez les services inclus et ceux qui restent à payer. Faites préciser par écrit les points absents de la proposition.</p>
<p>Guillaume Roque est manager iad France. Il présente ici le fonctionnement de son équipe pour vous aider à préparer cet échange.</p>`+evidence(lang,['hoguet' ,'service','habil','iad']));
 if(fr && slug==='iad-vs-autres-reseaux-mandataires'){
   html=html.replace('73 % dans l’exemple de six ventes publié par le réseau. Plafond annoncé de 100 %.','Jusqu’à 100 % selon les conditions du réseau.').replace(' Le réseau annonce un pack offert à partir de 50 000 € de chiffre d’affaires annuel.','').replace(/(<th role="rowheader" scope="row"><a [^>]+>[^<]+<\/a>)/g,'$1<br><small>13/12/2026</small>');
   insert('<p class="guide-routes">',comparisons.extra+comparisons.method+evidence(lang,['iad','safti','service']));
 }
 if(!fr){
   const b=careers[lang], copy=localGuides[lang];
   const networkLink='<p><a href="'+prefix+'iad-vs-autres-reseaux-mandataires">'+copy.networks[0]+'</a></p>';
   if(slug==='article-iad-safti')insert('<p class="source-note">',networkLink);
   if(slug==='iad-vs-autres-reseaux-mandataires'){
     const networks=[['iad France','https://www.join-iad.fr/remuneration/'],['SAFTI','https://www.join-safti.com/fr/remuneration-safti'],['Capifrance','https://recrutement.capifrance.fr/pourquoi-capifrance/meilleure-remuneration/'],['Liberkeys','https://www.liberkeys.com/remuneration']];
     const rows=networks.map(([name,url],i)=>['<a href="'+url+'">'+name+'</a><br><time datetime="2026-12-13">'+new Intl.DateTimeFormat(lang,{dateStyle:'medium',timeZone:'UTC'}).format(new Date('2026-12-13'))+'</time>',...copy.table[i+1].split('|')]);
     insert('<p class="source-note">',table(copy.table[0],rows)+part(copy.extra,[0,2,4])+'<p><a href="'+prefix+'article-iad-safti">'+articles['article-iad-safti'][lang][0]+'</a></p>');
   }
   if(slug==='guillaume-roque')insert('</article>','<p><a href="'+prefix+'iad-narbonne-aude">'+copy.area[0]+'</a></p>');
   if(slug==='combien-gagne-mandataire-iad')insert('</article>',p(copy.tool+' <a href="/simulateur" hreflang="fr">'+copy.cta+'</a>'));

   if(['article-delai-revenus','combien-gagne-mandataire-iad','guillaume-roque'].includes(slug)){
     html=html.replace(/<p class="source-note">[^<>]*·\s*<a href="\/([^"]+)" hreflang="fr">[^<]+<\/a><\/p>/,(_,path)=>'<p class="source-note"><a href="/'+path+'" hreflang="fr" lang="fr">Français</a></p>');
     if(slug==='combien-gagne-mandataire-iad')html=html.replace('<article class="article-body">',a=>a+'<section class="resume">'+p(budgets[lang][0])+'</section>');
     const content=slug==='article-delai-revenus'?reserve(lang):slug==='guillaume-roque'?part(b.bio,[0,2,5]):budget(lang);
     insert(/<nav class="guide-routes"|<\/article>/,content+evidence(lang,slug==='guillaume-roque'?['service','habil','iad']:['iad','starter']));
   }
   if(slug.startsWith('article-indicateurs-'))insert('</main>',p(b.delay[7]));
   if(slug.startsWith('article-integration-'))insert('</main>',p(b.delay[8]));
   if(slug==='mandataire-iad-ou-agent-immobilier'){
     const a=comparisons[lang], full=['en','de'].includes(lang);
     if(full)html=html.replace(/<title>.*?<\/title>/,'<title>'+a[0]+' | Tribu Immo</title>').replace(/<h1>.*?<\/h1>/,'<h1>'+a[0]+'</h1>').replace('>Empfang<','>Startseite<').replace('Durch <a','Von <a').replace('Lesen: 7 Minuten','Lesezeit 7 Minuten');
     html=html.replace(/<meta name="description" content="[^"]*">/,'<meta name="description" content="'+(full?a[1]:copy.desc)+'">');
     if(full)html=html.replace(/<main\b[\s\S]*?<\/main>/,main=>main
       .replace('Unabhängiger Immobilienberater iad','Selbstständiger iad-Berater')
       .replace('Wie viel verdient ein Immobilienmakler iad?', 'Wie viel verdient ein iad-Berater?')
       .replace('Independent Real Estate Advisor iad · manager','Independent iad agent and team manager')
       .replace('iad Agent or Real Estate Agent: Differences',a[0])
       .replace('Real estate agent: status and approaches','Becoming an iad agent in France')
       .replace('How much does an iad real estate agent earn?', 'How much does an iad agent earn?'));
     const body=full ? comparison(a,prefix,table)+evidence(lang,['iad','hoguet','habil','service']) : h(a[0])+p(a[1])+h(a[2])+table(a[3],a.slice(4,8).map(x=>x.split('|')))+part(copy.method,[0,2,4,6])+part(a.slice(8),[0,2,4])+networkLink+evidence(lang,['iad','hoguet','habil','service']);
     html=html.replace(/(<article class="article-body">)[\s\S]*?<\/article>/,(_,open)=>open+body+'</article>');
   }
 }
 return html;
}
