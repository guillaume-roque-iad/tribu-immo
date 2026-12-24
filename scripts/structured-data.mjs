// Produce one connected graph from the individual article, FAQ, service and event templates.
import { entities } from './entities.mjs';
const origin = 'https://tribu-immo.com';
const id = value => ({ '@id': value });
const person = id(origin + '/#guillaume-roque');
const org = id(origin + '/#organisation');
// Only these on-site presentations have a confirmed speaker.
const guillaumeInNarbonne = new Set(['2027-01-12', '2027-04-20', '2027-06-29']);
const site = id(origin + '/#site');
const logo = id(origin + '/#logo');
const scripts = /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
const text = s => s.replace(/<br\s*\/?>/gi,' ').replace(/<[^>]+>/g,'').replace(/&amp;/g,'&')
  .replace(/&(?:nbsp|#160);/g,' ').replace(/&quot;/g,'"').replace(/&#(?:39|x27);/gi,"'").replace(/\s+/g,' ').trim();
const locale = {fr:'fr-FR',en:'en-GB',es:'es-ES',it:'it-IT',de:'de-DE',pt:'pt-PT'};
const start = {fr:'Accueil',en:'Home',es:'Inicio',it:'Home',de:'Startseite',pt:'Início'};
const resources = {fr:'Articles et guides',en:'Guides',es:'Guías',it:'Guide',de:'Ratgeber',pt:'Guias'};
const roles = {
  fr:'Conseiller immobilier indépendant et manager iad', en:'Independent property adviser and team manager at iad',
  es:'Asesor inmobiliario independiente y responsable de equipo en iad', it:'Consulente immobiliare indipendente e responsabile di team iad',
  de:'Selbstständiger Immobilienberater und Teamleiter bei iad', pt:'Consultor imobiliário independente e líder de equipa na iad'
};
const names = {fr:'Présentation du réseau iad avec Guillaume Roque',en:'Meet Guillaume Roque and discover iad',
  es:'Presentación de iad con Guillaume Roque',de:'Vorstellung von iad mit Guillaume Roque',
  it:'Presentazione di iad con Guillaume Roque',pt:'Apresentação da iad com Guillaume Roque'};

export function parseNodes(html) {
  return [...html.matchAll(scripts)].flatMap(([,raw]) => {
    const data = JSON.parse(raw);
    return data['@graph'] || data;
  });
}

export function linkGraph({html, lang, name, canonical: url, cover, modified}, profile) {
  const nodes = parseNodes(html);
  // A page without a legacy schema still gets a connected WebPage graph.
  const type = n => n['@type'];
  const find = t => nodes.find(n => type(n) === t);
  const title = text(html.match(/<title>(.*?)<\/title>/i)?.[1] || '');
  const heading = text(html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1] || title);
  const description = text(html.match(/<meta name="description" content="([^"]*)"/i)?.[1] || '');
  const home = lang === 'fr' ? origin + '/' : origin + '/' + lang + '/';
  const inLanguage = locale[lang];
  const page = nodes.find(n => ['WebPage','ProfilePage','CollectionPage'].includes(type(n))) || {'@type':'WebPage'};
  Object.assign(page, id(url+'#page'), {name:title, url, description, inLanguage, isPartOf:site});
  const image = cover?.url || cover || origin+'/tribu-immo-logo.png';
  const network = id('https://www.iadfrance.fr/#organization');
  const identity = {...profile, url:home+'guillaume-roque', affiliation:network};
  const [entity,notice,descriptionPerson,contactType]=entities[lang];
  page.publisher=org;
  if (lang==='fr' && name!=='index.html') page.author=person;
  const revision=html.match(/<meta property="article:modified_time" content="(\d{4}-\d{2}-\d{2})">/i);
  if (revision) page.dateModified=revision[1];
  if (page.about?.['@type']==='Person' || find('Service')) page.about=person;
  page.image=image;
  if (lang!=='fr') {
    delete identity.knowsAbout;
  }
  identity.description=descriptionPerson;
  identity.knowsLanguage=profile.knowsLanguage;
  const graph = [
    { ...identity, ...person, jobTitle:roles[lang], worksFor:org },
    { '@type':'Organization', ...org, name:'Tribu Immo', alternateName:['iad Tribu Immo','Tribu Immo – équipe iad de Guillaume Roque'],
      url:origin+'/', memberOf:network, logo, image:logo, founder:person, description:entity+' '+notice,
      location:{'@type':'City',name:'Narbonne'},
      areaServed:[{'@type':'AdministrativeArea',name:'Aude'},{'@type':'AdministrativeArea',name:'Hérault'},{'@type':'Country',name:'France'}],
      contactPoint:{'@type':'ContactPoint',contactType,url:home+'presentation-opportunites-affaires',availableLanguage:Object.keys(locale)} },
    { '@type':'ImageObject', ...logo, url:origin+'/tribu-immo-logo.png', contentUrl:origin+'/tribu-immo-logo.png', width:1254, height:1254 },
    { '@type':'Organization', ...network, name:'iad France', url:'https://www.iadfrance.fr/' },
    { '@type':'WebSite', ...site, url:origin+'/', name:'Tribu Immo', alternateName:['iad Tribu Immo'], inLanguage:Object.values(locale), publisher:org },
    page
  ];
  if (type(page)==='ProfilePage') page.mainEntity=person;
  let article = find('Article');
  if (!article && name==='article-choisir-accompagnement-immobilier.html') {
    article = {'@type':'Article', datePublished:'2026-10-12', dateModified:'2026-12-13'};
  }
  if (name==='couts-et-revenus.html'){
    page.datePublished='2026-12-09'; // first added in b9380ec
    if(article) article.datePublished=page.datePublished;
  }
  if (article) {
    Object.assign(article, id(url+'#article'), {headline:heading, image:cover?.variants || image, author:person, publisher:org, url,
      description, inLanguage, mainEntityOfPage:id(page['@id'])});
    page.mainEntity = id(article['@id']);
    if (article.dateModified) page.dateModified = article.dateModified;
    if (article.datePublished) page.datePublished = article.datePublished;
    graph.push(article);
  }
  const crumbs = find('BreadcrumbList');
  if (url!==home) {
    const list = [[home,start[lang]]];
    if (article && (crumbs?.itemListElement?.length !== 2)) list.push([home+'ressources',resources[lang]]);
    list.push([url,heading]);
    page.breadcrumb = id(url+'#breadcrumb');
    graph.push({ '@type':'BreadcrumbList', ...page.breadcrumb,
      itemListElement:list.map(([item,name],i)=>({'@type':'ListItem',position:i+1,name,item})) });
  }
  for (const n of nodes) {
    if (n===page || n['@id']===logo['@id'] || ['Article','BreadcrumbList','Organization','Person','WebSite'].includes(type(n))) continue;
    if(type(n)==='WebApplication' && name==='simulateur.html'){
      n.browserRequirements='Requires JavaScript';
      n.offers={'@type':'Offer',price:0,priceCurrency:'EUR',url};
    }
    if (type(n)==='Service' || type(n)==='WebApplication') {
      Object.assign(n, id(url+'#'+type(n).toLowerCase()), {url, provider:type(n)==='Service'?person:org});
      page.mainEntity = id(n['@id']);
    }
    if (type(n)==='FAQPage') {
      if(lang==='fr' && name==='devenir-conseiller-immobilier-iad.html'){
        const pairs=[...html.matchAll(/<div class="faq-q">([\s\S]*?)<\/div>\s*<p>([\s\S]*?)<\/p>/g)];
        if(!pairs.length || pairs.length!==html.split('class="faq-q"').length-1) throw Error('FAQ incomplète');
        n.mainEntity=pairs.map(([,q,a])=>({'@type':'Question',name:text(q),acceptedAnswer:{'@type':'Answer',text:text(a)}}));
      }
      Object.assign(n, id(url+'#faq'), {inLanguage,isPartOf:id(page['@id'])});
      if (n.url) n.url=url;
    }
    if (type(n)==='Event') {
      const day = n.startDate.slice(0,10);
      const eventUrl = url+'#session-'+day;
      const date = new Intl.DateTimeFormat(inLanguage, {dateStyle:'long', timeStyle:'short', timeZone:'Europe/Paris'}).format(new Date(n.startDate));
      Object.assign(n,id(url+'#'+day),{url:eventUrl, image, organizer:person, description:names[lang]+' · '+date+' · '+(n.location?.name || 'Google Meet')});
      if (n.location?.['@type']==='Place' && n.location.address?.addressLocality==='Narbonne'
          && guillaumeInNarbonne.has(day)) n.performer=person;
      // Language of the booking page does not determine the spoken language.
      if (n.location?.['@type']==='VirtualLocation') n.location.url = eventUrl;
      // A selectable date and a live booking control are the source of availability.
      // No speculative opening date or remaining capacity.
      if (n.isAccessibleForFree===true) {
        n.offers={'@type':'Offer',price:0,priceCurrency:'EUR',url:eventUrl,validThrough:new Date(Date.parse(n.startDate)-3600000).toISOString()};
        if (n.eventStatus==='https://schema.org/EventScheduled' &&
            html.includes('data-session="'+day+'"') &&
            html.match(/<option\b[^>]*>/gi)?.some(t=>t.includes('value="'+day+'"') && !/\bdisabled\b/i.test(t)))
          n.offers.availability='https://schema.org/InStock';
      }
    }
    graph.push(n);
  }
  for(const node of [page,article].filter(Boolean)){
    if(modified)node.dateModified=modified;
    else delete node.dateModified;
  }
  const json = JSON.stringify({'@context':'https://schema.org','@graph':graph},
    function(key,value){return key==='@context' && this['@graph']!==graph ? undefined : value;});
  if (cover) {
    const meta = {
      'og:title':title, 'og:description':description,'og:url':url, 'og:type':article?'article':'website',
      'og:image':image,'og:image:width':'1200','og:image:height':'630','og:image:type':'image/jpeg','og:image:alt':title,
      'twitter:title':title,'twitter:description':description,'twitter:image':image,'twitter:image:alt':title,'twitter:card':'summary_large_image'
    };
    const esc=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
    html=html.replace(/<meta\b[^>]*>/gi,tag=>{
      const key=tag.match(/(?:name|property)="([^"]+)"/i)?.[1];
      return Object.hasOwn(meta,key)||key==='og:image:secure_url'?'':tag;
    });
    const tags=Object.entries(meta).map(([k,v])=>'<meta '+(k.startsWith('og:')?'property':'name')+'="'+k+'" content="'+esc(v)+'">').join('');
    html=html.replace('</head>',()=>tags+'</head>');
  } else if (!html.includes('property="og:image"')) {
    html = html.replace('</head>','<meta property="og:image" content="'+origin+'/tribu-immo-logo.png"><meta property="og:image:width" content="1254"><meta property="og:image:height" content="1254"></head>');
  }
  return html.replace(scripts,'').replace('</head>',()=>'<script type="application/ld+json">'+
    json.replaceAll('<','\\u003c')+'</script></head>');
}
