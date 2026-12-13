// Produce one connected graph from the individual article, FAQ, service and event templates.
const origin = 'https://tribu-immo.com';
const id = value => ({ '@id': value });
const person = id(origin + '/#guillaume-roque');
const org = id(origin + '/#organisation');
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

export function linkGraph({html, lang, name, canonical: url}, profile, organization) {
  const nodes = parseNodes(html);
  if (!nodes.length && name !== 'article-choisir-accompagnement-immobilier.html') return html;
  const type = n => n['@type'];
  const find = t => nodes.find(n => type(n) === t);
  const title = text(html.match(/<title>(.*?)<\/title>/i)?.[1] || '');
  const heading = text(html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1] || title);
  const description = text(html.match(/<meta name="description" content="([^"]*)"/i)?.[1] || '');
  const home = lang === 'fr' ? origin + '/' : origin + '/' + lang + '/';
  const inLanguage = locale[lang];
  const page = nodes.find(n => ['WebPage','ProfilePage','CollectionPage'].includes(type(n))) || {'@type':'WebPage'};
  Object.assign(page, id(url+'#page'), {name:title, url, description, inLanguage, isPartOf:site});
  const identity = {...profile};
  if (lang!=='fr') {
    delete identity.description;
    delete identity.knowsAbout;
  }
  const graph = [
    { ...identity, ...person, jobTitle:roles[lang], worksFor:org },
    { ...organization, ...org, alternateName:'Tribu Immo', logo, image:logo, founder:person },
    { '@type':'ImageObject', ...logo, url:origin+'/tribu-immo-logo.png' },
    { '@type':'WebSite', ...site, url:origin+'/', name:'La Tribu Immo', alternateName:'Tribu Immo', publisher:org },
    page
  ];
  if (type(page)==='ProfilePage') page.mainEntity=person;
  let article = find('Article');
  if (!article && name==='article-choisir-accompagnement-immobilier.html') {
    article = {'@type':'Article', datePublished:'2026-10-12', dateModified:'2026-12-13'};
  }
  if (article) {
    Object.assign(article, id(url+'#article'), {headline:heading, author:person, publisher:org, url,
      description, inLanguage, mainEntityOfPage:id(page['@id'])});
    page.mainEntity = id(article['@id']);
    if (article.dateModified) page.dateModified = article.dateModified;
    if (article.datePublished) page.datePublished = article.datePublished;
    graph.push(article);
  }
  const crumbs = find('BreadcrumbList');
  if (crumbs || article) {
    const list = [[home,start[lang]]];
    if (article && (crumbs?.itemListElement?.length !== 2)) list.push([home+'ressources',resources[lang]]);
    list.push([url,heading]);
    page.breadcrumb = id(url+'#breadcrumb');
    graph.push({ '@type':'BreadcrumbList', ...page.breadcrumb,
      itemListElement:list.map(([item,name],i)=>({'@type':'ListItem',position:i+1,name,item})) });
  }
  for (const n of nodes) {
    if (n===page || ['Article','BreadcrumbList','Organization','Person','WebSite'].includes(type(n))) continue;
    if (type(n)==='Service' || type(n)==='WebApplication') {
      Object.assign(n, id(url+'#'+type(n).toLowerCase()), {url, provider:type(n)==='Service'?person:org});
      page.mainEntity ??= id(n['@id']);
    }
    if (type(n)==='FAQPage') {
      Object.assign(n, id(url+'#faq'), {inLanguage,isPartOf:id(page['@id'])});
      if (n.url) n.url=url;
    }
    if (type(n)==='Event') {
      const day = n.startDate.slice(0,10);
      const eventUrl = url+'?session='+day;
      const date = new Intl.DateTimeFormat(inLanguage, {dateStyle:'long', timeStyle:'short', timeZone:'Europe/Paris'}).format(new Date(n.startDate));
      Object.assign(n,id(url+'#'+day),{url:eventUrl, organizer:person, description:names[lang]+' · '+date+' · '+(n.location?.name || 'Google Meet')});
      // Language of the booking page does not determine the spoken language.
      if (n.location?.['@type']==='VirtualLocation') n.location.url = eventUrl;
      if (n.isAccessibleForFree===true) n.offers={'@type':'Offer',price:0,priceCurrency:'EUR',url:eventUrl};
    }
    graph.push(n);
  }
  const json = JSON.stringify({'@context':'https://schema.org','@graph':graph},
    function(key,value){return key==='@context' && this['@graph']!==graph ? undefined : value;});
  if (!html.includes('property="og:image"')) {
    html = html.replace('</head>','<meta property="og:image" content="'+origin+'/tribu-immo-logo.png"><meta property="og:image:width" content="1254"><meta property="og:image:height" content="1254"></head>');
  }
  return html.replace(scripts,'').replace('</head>',()=>'<script type="application/ld+json">'+
    json.replaceAll('<','\\u003c')+'</script></head>');
}
