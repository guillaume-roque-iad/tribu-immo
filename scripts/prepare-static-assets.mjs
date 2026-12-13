// Run at build time. Keep stable source URLs in the repository and give each
// deployed CSS, script and selected visual an immutable, content-addressed URL.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const languages = ['', 'en', 'es', 'it', 'de', 'pt'];
const output = '/assets/optimized/site';
const assetUrl = new Map();
const renamedArticles = {
  'article-1': 'statut-demarches-mandataire-immobilier',
  'article-2': 'mandataire-iad-ou-agent-immobilier',
  'article-3': 'combien-gagne-mandataire-iad',
  'article-4': 'rejoindre-iad-france-international',
};
const articleUrl = /((?:https:\/\/tribu-immo\.com)?\/(?:en\/|es\/|it\/|de\/|pt\/)?)(article-[1-4])(?:\.html)?(?=$|[\s"'?#<),\\])/g;
const journeyUrl = /((?:https:\/\/tribu-immo\.com)?\/(?:en\/|es\/|it\/|de\/|pt\/)?parcours-(?:equipe|international|mandataire|reconversion))\.html(?=$|[\s"'?#<),\\])/g;
const map = '/assets/optimized/iad-implantations-monde-2026-10';
const mapImage = 'src="' + map + '-1280.webp" srcset="' + map + '-768.webp 768w, ' + map + '-1280.webp 1280w, ' + map + '-2048.webp 2048w" sizes="(max-width: 700px) calc(100vw - 32px), (max-width: 1240px) calc(100vw - 72px), 1168px"';

mkdirSync(join(root, output), { recursive: true });

function fingerprint(url) {
  const match = url.match(/^(\/[^?#]+)(?:\?[^#]*)?(#.*)?$/);
  if (!match) return url;
  const [, source, fragment = ''] = match;
  const isScriptOrStyle = /^\/[\w-]+\.(?:css|js)$/.test(source);
  const isOwnVisual = /^\/assets\/(?:tribu-immo-couts-revenus(?:-mobile)?\.svg|videos\/[\w/-]+\.mp4)$/.test(source);
  if (!isScriptOrStyle && !isOwnVisual && source !== '/photo-guillaume-800.webp') return url;

  if (!assetUrl.has(source)) {
    let bytes = readFileSync(join(root, source));
    // Include the fingerprints of dynamically imported scripts in the parent hash.
    if (source === '/analytics.js') {
      bytes = Buffer.from(bytes.toString().replace(/\/propertips(?:-media)?\.js(?:\?v=[\w-]+)?/g, url => fingerprint(url)));
    }
    const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 16);
    const extension = extname(source);
    const target = output + '/' + basename(source, extension) + '.' + hash + extension;
    writeFileSync(join(root, target), bytes);
    assetUrl.set(source, target);
  }
  return assetUrl.get(source) + fragment;
}

const labels = {
  fr:'Choisir une date', en:'Choose a date', es:'Elegir una fecha',
  it:'Scegli una data', de:'Termin wählen', pt:'Escolher uma data'
};
const teamRoles = {
  fr:'Conseiller immobilier indépendant et manager iad', en:'Independent property adviser and team manager at iad',
  es:'Asesor inmobiliario independiente y responsable de equipo en iad', it:'Consulente immobiliare indipendente e responsabile di team iad',
  de:'Selbstständiger Immobilienberater und Teamleiter bei iad', pt:'Consultor imobiliário independente e líder de equipa na iad'
};
function prepareNavigation(html, language, name) {
  const lang = language || 'fr';
  // Three older page templates still embed an old copy of the stylesheet.
  // Use the same versioned CSS as the rest of the site on every route.
  html = html.replace(/<style data-inline-css="redesign">[\s\S]*?<\/style>/,
    '<link rel="stylesheet" href="/redesign.css">');
  const labelsByLanguage = {
    en: [['Withdraw my consent to the hearing','Withdraw analytics consent'],['Consent to hearing','Analytics consent'],['Change real estate network','Switch property networks'],['Preparing for conversion','Plan a career change'],['Understand everything about iad','About iad (in French)'],['>Reconversion<','>Career change<'],['Consult customer reviews','Read client reviews'],['You want to sell a property?', 'Selling your property?'],['This tool stores cookies and transmits data to Google. It only triggers with your consent','Google only receives data and stores cookies with your consent'],['independent real estate advisor iad France','independent property adviser with iad France'],['Independent website, unofficial iad France.', 'Independent website. This is not the official iad France website.']],
    de: [['Meine Zustimmung zur Anhörungsmaßnahme zurücknehmen','Einwilligung zur Webanalyse widerrufen'],['Vorbereitung der Umstellung','Berufswechsel planen'],['Ändern von Immobiliennetzwerk','Immobiliennetzwerk wechseln'],['Wollen Sie etwas verkaufen?', 'Möchten Sie Ihre Immobilie verkaufen?'],['wie seine Seiten','wie die Seiten'],['Alles über iad verstehen','Über iad (Französisch)']],
    it: [["Ritiro il mio consenso all'udienza",'Revoca il consenso ai cookie di analisi'],['Preparazione per la conversione','Preparare il cambio di professione'],['Si innesca solo','Si attiva solo'],['Cambiare la rete immobiliare','Cambiare rete immobiliare'],['Sito web indipendente, iad non ufficiale Francia.', 'Sito indipendente da quello ufficiale di iad France.']],
    es: [['Retirar mi consentimiento a la medida de audiencia','Retirar mi consentimiento al análisis de visitas'], ['Convertirse en consejero de iad','Trabajar como asesor iad'],['Preparar su reconversión','Preparar tu cambio profesional'],['Contáctenos','Contacta con nosotros'],['Cambiar la red inmobiliaria','Cambiar de red inmobiliaria'],['consejero inmobiliario independiente iad France','asesor inmobiliario independiente de iad France']],
    pt: [['Retire o meu consentimento para a audiência','Retirar o consentimento para a análise de visitas'],['Preparação para a conversão','Preparar a mudança de profissão'],['Contate-nos','Contacte-nos'],['Torne-se um conselheiro da iad','Torne-se consultor da iad'],['Mudar a rede imobiliária','Mudar de rede imobiliária'],['Desenvolvimento de equipes','Desenvolvimento de equipas'],['conselheiro imobiliário independente iad France','consultor imobiliário independente da iad France']]
  };
  for (const [from,to] of labelsByLanguage[lang] || []) html = html.replaceAll(from,to);
  // Latest dated headcount supplied by the team. Avoid implying a live count.
  const asOf = {fr:'décembre 2025',es:'diciembre de 2025',en:'December 2025',de:'Dezember 2025',it:'dicembre 2025',pt:'dezembro de 2025'}[lang];
  html = html.replace(/\b130 (?:conseillers(?: indépendants)?|(?:independent )?(?:councillors|advisors|advisers)|consejeros(?: independientes)?|asesores|(?:unabhängigen )?Beratern|consiglieri|consulenti(?: indipendenti)?|conselheiros(?: independentes)?|consultores)(?![\wÀ-ž]| \()/gu,
    value=>value.replace('councillors','advisers')+' ('+asOf+')')
    .replace(/(<strong>130\+<\/strong><span>)([^<()]+)(<\/span>)/g, '$1$2 ('+asOf+')$3');
  html = html.replace(/<span>[^<>]*Platinum[^<>]*<\/span>/gi, '<span>'+teamRoles[lang]+'</span>');
  html = html.replace(/<nav class="language-bar"[^>]*>[\s\S]*?<\/nav>/g, bar =>
    bar.replace(/<a ([^>]*\blang="([a-z]{2})"[^>]*)>([^<]+)<\/a>/g,
      (_,attrs,code,label) => '<a '+attrs+' aria-label="'+label+'"><span class="lang-name">'+label+'</span><span class="lang-code" aria-hidden="true">'+code.toUpperCase()+'</span></a>'));
  if (name==='presentation-opportunites-affaires.html' && !html.includes('class="btn poa-choose"')) {
    html = html.replace(/(<h1 id="poa-title">[\s\S]*?<\/h1>)/, '$1<a class="btn poa-choose" href="#poa-dates">'+labels[lang]+'</a>');
  }
  return html.replace(/<a\b[^>]*href="\/agenda\/[^"]+\.ics"[^>]*>/gi, a=>a.includes('rel=') ? a : a.slice(0,-1)+' rel="nofollow">')
    .replace(/<img\b[^>]*src="\/assets\/iad-icons\/[^"]+"[^>]*alt=""[^>]*>/gi, img=>img.includes('aria-hidden') ? img : img.slice(0,-1)+' aria-hidden="true">');
}

for (const language of languages) {
  const directory = join(root, language);
  for (const name of readdirSync(directory).filter(name => name.endsWith('.html'))) {
    const file = join(directory, name);
    const source = readFileSync(file, 'utf8');
    let html = prepareNavigation(source,language,name)
      .replace(articleUrl, (_, prefix, slug) => prefix + renamedArticles[slug])
      .replace(journeyUrl, '$1')
      .replace(/(<h1\b[^>]*>)([\s\S]*?)(<\/h1>)/gi,
        (_, open, content, close) => open + content.replace(/(\S)(<br\s*\/?>)/gi, '$1 $2') + close)
      .replaceAll('src="/assets/iad-implantations-monde-2026-10.png"', mapImage);
    if (name === 'index.html') {
      const portrait = html.match(/<img\b[^>]*src="\/photo-guillaume-800\.webp"[^>]*>/i)?.[0];
      if (portrait) {
        const srcset = portrait.match(/\bsrcset="([^"]+)"/)?.[1];
        const sizes = portrait.match(/\bsizes="([^"]+)"/)?.[1];
        if (srcset && sizes) {
          const preload = '<link rel="preload" as="image" fetchpriority="high" imagesrcset="' + srcset + '" imagesizes="' + sizes + '">';
          html = html.replace('</head>', preload + '</head>');
        }
      }

    }
    if (language === '' && ['index.html','presentation-opportunites-affaires.html'].includes(name)) {
      // Keep the cascade order. Only the ancillary styles go in this common block.
      const styles = [];
      html = html.replace(/<link rel="stylesheet" href="\/(projet-recrutement|recrutement-reperes|home-contact-clean)\.css[^"]*">/g,
        (_,file) => { styles.push(readFileSync(join(root,file+'.css'),'utf8')); return ''; });
      if (styles.length) html = html.replace('</head>', () => '<style data-home-forms>'+styles.join('\n')+'</style></head>');
    }
    html = html.replace(/<(?:script|link|source|img|video)\b[^>]*>/gi, tag => {
      return tag.replace(/(\b(?:src|href|srcset|imagesrcset)=)(["'])([^"']+)\2/gi, (whole, attr, quote, value) => {
        const rewritten = attr.toLowerCase().endsWith('srcset=')
          ? value.split(',').map(candidate => candidate.replace(/^(\s*)(\/\S+)/, (_, spaces, url) => spaces + fingerprint(url))).join(',')
          : fingerprint(value);
        return attr + quote + rewritten + quote;
      });
    });
    if (html !== source) writeFileSync(file, html);
  }
}
console.log('Assets: ' + assetUrl.size + ' immutable script, style and media URLs prepared.');
