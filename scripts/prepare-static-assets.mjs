import { adviserGuide } from "./adviser-guide.mjs";
import { addFeatureVideo } from "./feature-video.mjs";
import {destinations,migrate} from './navigation.mjs';
import { pictures } from './pictures.mjs';
import { discovery } from './discovery.mjs';
import { performance } from './performance.mjs';
import { edit } from './editorial.mjs';
import { onPage } from './on-page.mjs';
// Run at build time. Keep stable source URLs in the repository and give each
// deployed CSS, script and selected visual an immutable, content-addressed URL.
import {generateGuides} from './guides.mjs';
generateGuides();
destinations();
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
  // Servir le MP4 original sur les deux pages : sa copie dans optimized/site renvoie 404.
  if (source === '/assets/videos/tribu-immo-au-dela-des-frontieres.mp4') return url;
  const isScriptOrStyle = /^\/[\w-]+\.(?:css|js)$/.test(source);
  const isOwnVisual = /^\/assets\/(?:iad-icons\/[\w-]+\.svg|tribu-immo-couts-revenus(?:-mobile)?\.svg|videos\/[\w/-]+\.mp4)$/.test(source);
  if (!isScriptOrStyle && !isOwnVisual && !['/propertips-logo.svg','/favicon.ico','/favicon-tribu-immo.png','/tribu-immo-logo.png','/photo-guillaume-avatar.webp','/photo-guillaume-800.webp'].includes(source)) return url;

  if (!assetUrl.has(source)) {
    let bytes = readFileSync(join(root, source));
    // Include the fingerprints of dynamically imported scripts in the parent hash.
    if (source === '/redesign.css') {
      bytes = Buffer.from(bytes.toString().replace(/\/assets\/iad-icons\/[\w-]+\.svg/g, icon=>fingerprint(icon)));
    }
    if (source === '/consent.js') {
      bytes = Buffer.from(bytes.toString().replace(/\/(?:analytics|propertips(?:-media)?)\.js(?:\?v=[\w-]+)?/g, url => fingerprint(url)));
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
  html=html.replace(/href="\/(en|es|de|it|pt)\/article-reconversion-2026(?:\.html|\/)?(?=[?#"])/g,'href="/$1/parcours-reconversion');
  if(name==='parcours-reconversion.html' && !language) html=html.replace(/<nav class="language-bar"[\s\S]*?<\/nav>/,n=>n.replace(/href="\/(en|es|de|it|pt)\/"/g,'href="/$1/parcours-reconversion"'));
  const notice = {fr:'Les inscriptions ferment une heure avant le début de chaque présentation.',en:'Registration closes one hour before each session starts.',es:'La inscripción se cierra una hora antes de cada sesión.',de:'Die Anmeldung endet eine Stunde vor Veranstaltungsbeginn.',it:'Le iscrizioni chiudono un’ora prima di ogni incontro.',pt:'As inscrições encerram uma hora antes de cada sessão.'};
  html=html.replaceAll('https://www.google.com/maps?cid=10249811500579735043','https://maps.app.goo.gl/7YMDYy23162RHRKC7')
    .replace(/(\/presentation-opportunites-affaires)\?session=(\d{4}-\d{2}-\d{2})(?:#inscription)?/g,'$1#session-$2')
    .replace(/<article\b[^>]*data-poa-start="(\d{4}-\d{2}-\d{2})[^"]*"[^>]*>/g,(tag,day)=>tag.includes(' id=')?tag:tag.replace('<article ','<article id="session-'+day+'" '))
    .replace(/(<select\b[^>]*(?:id="presentation-session"|data-home-meeting-select)[^>]*>)/,'<small class="deadline">'+notice[lang]+'</small>$1')
    .replace(/href="(?:https:\/\/tribu-immo\.com)?\/(en|es|de|it|pt)(?=[?#"])/g,'href="/$1/')
    .replace(/href="(?:https:\/\/tribu-immo\.com)?\/article-reconversion-2026(?:\.html|\/)?(?=[?#"])/g,'href="/parcours-reconversion');
  if(language)html=html.replace(/href="\/(?:(?:en|es|it|pt|de)\/)?decouvrir-iad(?:\.html)?(?:#[^"]+)?"/g,'href="/'+language+'/devenir-conseiller-immobilier-iad"');
  if (!language) html=html.replace(/href="(?:https:\/\/tribu-immo\.com)?\/article-reconversion-2026(?:\.html)?(?=[?#"])/g,'href="/parcours-reconversion');
  if (lang==='es') html=html.replace(/\b([Cc])onsejer(o|a)(s?)\b/g,(_,c,g,s)=>(c==='C'?'A':'a')+'sesor'+(g==='a'?'a'+s:s?'es':''));
  if (lang==='pt') html=html.replace(/\b([Cc])onselheir(o|a)(s?)\b/g,(_,c,g,s)=>c+'onsultor'+(g==='a'?'a'+s:s?'es':''));
  html=html.replace(/\b[Ll]a Tribu Immo\b/g,'Tribu Immo')
    .replace(/<img\b[^>]*src="\/photo-guillaume-portrait-800\.webp"[^>]*>/gi,img=>img.includes('srcset=')?img:
      img.replace('<img ','<img srcset="/photo-guillaume-portrait-480.webp 480w, /photo-guillaume-portrait-800.webp 800w" sizes="(max-width: 380px) 85vw, 330px" '))
    .replace(/<a\b[^>]*href="[^"]*(?:[?&](?:session|profil)=|\/agenda\/[^"]+\.ics)[^"]*"[^>]*>/gi,a=>
      a.includes('nofollow') ? a : a.includes('rel="') ? a.replace('rel="','rel="nofollow ') : a.slice(0,-1)+' rel="nofollow">');
  // One common team mark, kept separate from the iad logo.
  if (!html.includes('class="team-mark"')) html=html.replace('<div class="footer-bottom">',
    '<div class="footer-bottom"><img class="team-mark" src="/assets/optimized/IAD_ICONS-09-v1.png" width="56" height="56" alt="" aria-hidden="true" loading="lazy">');
  // Three older page templates still embed an old copy of the stylesheet.
  // Use the same versioned CSS as the rest of the site on every route.
  html = html.replace(/<style data-inline-css="redesign">[\s\S]*?<\/style>/,
    '<link rel="stylesheet" href="/redesign.css">');
  const labelsByLanguage = {
    en: [['How long to live real estate?', 'When do property sales start paying the bills?'],['How long before you live real estate?', 'When do property sales start paying the bills?'],['Also to read','Related guides'],['Become an iad advisor','Become an iad adviser'],['Withdraw my consent to the hearing','Withdraw analytics consent'],['Consent to hearing','Analytics consent'],['Change real estate network','Switch property networks'],['Preparing for conversion','Plan a career change'],['Understand everything about iad','About iad (in French)'],['>Reconversion<','>Career change<'],['Consult customer reviews','Read client reviews'],['You want to sell a property?', 'Selling your property?'],['This tool stores cookies and transmits data to Google. It only triggers with your consent','Google only receives data and stores cookies with your consent'],['independent real estate advisor iad France','independent property adviser with iad France'],['Independent website, unofficial iad France.', 'Independent website. This is not the official iad France website.']],
    de: [['Meine Zustimmung zur Anhörungsmaßnahme zurücknehmen','Einwilligung zur Webanalyse widerrufen'],['Vorbereitung der Umstellung','Berufswechsel planen'],['Ändern von Immobiliennetzwerk','Immobiliennetzwerk wechseln'],['Wollen Sie etwas verkaufen?', 'Möchten Sie Ihre Immobilie verkaufen?'],['wie seine Seiten','wie die Seiten'],['Alles über iad verstehen','Über iad (Französisch)']],
    it: [["Ritiro il mio consenso all'udienza",'Revoca il consenso ai cookie di analisi'],['Preparazione per la conversione','Preparare il cambio di professione'],['Si innesca solo','Si attiva solo'],['Cambiare la rete immobiliare','Cambiare rete immobiliare'],['Sito web indipendente, iad non ufficiale Francia.', 'Sito indipendente da quello ufficiale di iad France.']],
    es: [['Retirar mi consentimiento a la medida de audiencia','Retirar mi consentimiento al análisis de visitas'], ['Convertirse en consejero de iad','Trabajar como asesor iad'],['Preparar su reconversión','Preparar tu cambio profesional'],['Contáctenos','Contacta con nosotros'],['Cambiar la red inmobiliaria','Cambiar de red inmobiliaria'],['consejero inmobiliario independiente iad France','asesor inmobiliario independiente de iad France']],
    pt: [['Retire o meu consentimento para a audiência','Retirar o consentimento para a análise de visitas'],['Preparação para a conversão','Preparar a mudança de profissão'],['Contate-nos','Contacte-nos'],['Torne-se um conselheiro da iad','Torne-se consultor da iad'],['Mudar a rede imobiliária','Mudar de rede imobiliária'],['Desenvolvimento de equipes','Desenvolvimento de equipas'],['conselheiro imobiliário independente iad France','consultor imobiliário independente da iad France']]
  };
  for (const [from,to] of labelsByLanguage[lang] || []) html = html.replaceAll(from,to);
  const headcountLabels = {
  "fr": "membres sur cinq niveaux au 13 décembre 2026",
  "en": "members across five levels on 13 December 2026",
  "es": "miembros en cinco niveles a 13 de diciembre de 2026",
  "it": "membri su cinque livelli al 13 dicembre 2026",
  "de": "Mitglieder auf fünf Ebenen am 13. Dezember 2026",
  "pt": "membros em cinco níveis a 13 de dezembro de 2026"
};
  // Playiad genealogy, 13 December 2026. All five levels, including managers.
  html = html.replace(/<strong>130\+<\/strong><span>[^<]*<\/span>/g,
    '<strong>130</strong><span>'+headcountLabels[lang]+' (Playiad)</span>');
  const bio = {
    fr:'Conseiller immobilier indépendant et manager iad depuis 2013, à Narbonne, dans l’Aude et l’Hérault.',
    en:'Independent property adviser and team manager with iad since 2013, based in Narbonne, France.',
    it:'Consulente immobiliare indipendente e manager iad dal 2013 a Narbonne, in Francia.',
    de:'Selbstständiger Immobilienberater und Teamleiter bei iad seit 2013 in Narbonne, Frankreich.',
    es:'Asesor inmobiliario independiente y responsable de equipo en iad desde 2013 en Narbona, Francia.',
    pt:'Consultor imobiliário independente e líder de equipa na iad desde 2013, em Narbonne, França.'
  };
  html=html.replace(/<span>([^<>]*(?:<br\s*\/?>[^<>]*)*)<\/span>/gi,(tag,body)=>
    /\b130\b/.test(body) && /2013/.test(body) ? '<span>'+bio[lang]+'</span>' : tag);
  html=html.replace(/plus de\s+130 conseillers/g,'conseillers')
    .replace(/more than\s+130 (?:independent )?(?:councillors|advisors|advisers)/g,'independent property advisers')
    .replace(/más de 130 (?:consejeros|asesores)/g,'asesores')
    .replace(/mais de 130 (?:conselheiros|consultores)/g,'consultores')
    .replace(/oltre 130 (?:consiglieri|consulenti)/g,'consulenti')
    .replace(/mehr als 130 (unabhängigen )?Beratern/g,'$1Beratern');
  html = html.replace(/href="\/(de|en|pt|es|it)(?=[?#"])/g,'href="/$1/')
    .replace(/tribu-logo-(160|220|380)-v1\.webp/g,'tribu-logo-$1-v2.webp');
  const endHeader=html.indexOf('</header>');
  if (endHeader!==-1) {
    let candidate = true;
    const body = html.slice(endHeader).replace(/<img\b[^>]*>/gi, img => {
      if (/class="[^"]*footer-/.test(img)) return img;
      const first=candidate;
      candidate=false;
      if (first && !img.includes('class="local-plan"')) return img.replace(/\sloading="lazy"/i,' loading="eager"');
      if (!/\s(?:loading|fetchpriority)=/.test(img) && !img.includes('data:image/')) return img.replace('<img ','<img loading="lazy" ');
      return img;
    });
    html = html.slice(0,endHeader)+body;
  }
  const cookie = {
    fr:['Acceptez-vous les cookies de Google Analytics pour mesurer les visites du site ?', 'Détails et confidentialité'],
    en:['Allow Google Analytics cookies to measure visits to this site?', 'Cookie policy'],
    es:['¿Aceptas las cookies de Google Analytics para medir las visitas?', 'Política de cookies'],
    de:['Darf Google Analytics mit Cookies die Besuche dieser Website messen?', 'Cookie-Hinweise'],
    it:['Accetti i cookie di Google Analytics per misurare le visite al sito?', 'Informativa sui cookie'],
    pt:['Aceita os cookies do Google Analytics para medir as visitas ao site?', 'Política de cookies']
  }[lang];
  html = html.replace(/(<div class="bc-txt">\s*<strong>[^<]+<\/strong>\s*)<p>[\s\S]*?<\/p>/, (_,prefix)=>
    prefix+'<p>'+cookie[0]+' <a href="'+(language?'/'+language:'')+'/mentions-legales#cookies">'+cookie[1]+'</a></p>');
  html = html.replace(/<span>[^<>]*Platinum[^<>]*<\/span>/gi, '<span>'+teamRoles[lang]+'</span>');
  html = html.replace(/<nav class="language-bar"[^>]*>[\s\S]*?<\/nav>/g, bar =>
    bar.replace(/<a ([^>]*\blang="([a-z]{2})"[^>]*)>([^<]+)<\/a>/g,
      (_,attrs,code,label) => '<a '+attrs+' aria-label="'+label+'"><span class="lang-name">'+label+'</span><span class="lang-code" aria-hidden="true">'+code.toUpperCase()+'</span></a>'));
  if (name==='presentation-opportunites-affaires.html' && !html.includes('class="btn poa-choose"')) {
    html = html.replace(/(<h1 id="poa-title">[\s\S]*?<\/h1>)/, '$1<a class="btn poa-choose" href="#poa-dates">'+labels[lang]+'</a>');
  }
  return html
    .replace(/<img\b[^>]*src="\/assets\/iad-icons\/[^"]+"[^>]*alt=""[^>]*>/gi, img=>img.includes('aria-hidden') ? img : img.slice(0,-1)+' aria-hidden="true">');
}

for (const language of languages) {
  const directory = join(root, language);
  for (const name of readdirSync(directory).filter(name => name.endsWith('.html'))) {
    const file = join(directory, name);
    const source = readFileSync(file, 'utf8');
    let html = edit(onPage(prepareNavigation(source,language,name),language||'fr',name),language||'fr',name)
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
    html=migrate(html,language||"fr",name);
    if (language && name === "devenir-conseiller-immobilier-iad.html") html = adviserGuide(html, language);
    html = addFeatureVideo(html, name, language);
    html=pictures(html).replace(/src="\/analytics\.js(?:\?[^"]*)?"/g,'src="/consent.js"');
    // Provide withdrawal on pages without analytics, without enabling measurement.
    if(html.includes('</header>') && html.includes('</footer>') && !html.includes('src="/consent.js"') && !html.includes('window.tribuRetirerConsentement')){
      html=html.replace('</head>','<script defer data-withdraw-only src="/consent.js"></script></head>');
    }
    html=html.replace(/<img [^>]*src="\/assets\/optimized\/IAD_ICONS-09-v1\.png"[^>]*>/g,
      img=>'<picture><source type="image/webp" srcset="/assets/optimized/IAD_ICONS-09-v1.webp">'+img+'</picture>');
    html = html.replace(/<(?:script|link|source|img|video)\b[^>]*>/gi, tag => {
      return tag.replace(/(\b(?:src|href|srcset|imagesrcset)=)(["'])([^"']+)\2/gi, (whole, attr, quote, value) => {
        const rewritten = attr.toLowerCase().endsWith('srcset=')
          ? value.split(',').map(candidate => candidate.replace(/^(\s*)(\/\S+)/, (_, spaces, url) => spaces + fingerprint(url))).join(',')
          : fingerprint(value);
        return attr + quote + rewritten + quote;
      });
    });
    html=discovery(html,language||'fr',name);
    html=performance(html,root,name,language||'fr');
    // Add a stricter, cumulative policy to static home pages before serving them.
    // Hash only build-time scripts and the exact handlers used by the templates.
    if (name === 'index.html') {
      html = html.replace(/<meta data-home-csp [^>]+>/gi, '');
      const digest = code => "'sha256-" + createHash('sha256').update(code.replace(/\r\n?/g, '\n')).digest('base64') + "'";
      const scripts = [...html.matchAll(/<script\s*>([\s\S]*?)<\/script>/gi)].map(m => digest(m[1]));
      const handlers = ["this.media='all';this.onload=null", "envoyerFormulaire(event); return false;", "tribuRetirerConsentement()"];
      const attrs = handlers.filter(code => html.includes('="' + code + '"')).map(digest);
      const policy = [
        "script-src 'self' https://static.cloudflareinsights.com https://www.googletagmanager.com " + scripts.join(' '),
        "script-src-attr " + (attrs.length ? "'unsafe-hashes' " + attrs.join(' ') : "'none'")
      ].join('; ');
      html = html.replace(/<meta charset=["']utf-8["']\s*\/?>/i, tag =>
        tag + '<meta data-home-csp http-equiv="Content-Security-Policy" content="' + policy + '">');
    }
    if (html !== source) writeFileSync(file, html);
  }
}
console.log('Assets: ' + assetUrl.size + ' immutable script, style and media URLs prepared.');
