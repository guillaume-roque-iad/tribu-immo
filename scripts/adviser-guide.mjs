import { readFileSync } from 'node:fs';
import { parseNodes } from './structured-data.mjs';

const anchors = ['metier','profils','accompagnement','statut','occitanie','pas-pour-vous','etapes','faq'];
const escape = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const inline = s => escape(s).replace(/\[([^\]]+)\]\(((?:https:\/\/|\/)[^)]+)\)/g,'<a href="$2">$1</a>')
  .replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>');
const list = (items, render=inline) => items.split('\n').map((line,i) =>
  '<li>'+render(line.replace(/^(?:-|\d+\.) /,''),i)+'</li>').join('\n');

// The approved Markdown takes precedence over the generic translations on these routes.
export function adviserGuide(html, lang) {
  const raw = readFileSync(new URL('./articles/devenir-conseiller-'+lang+'.md',import.meta.url),'utf8');
  const blocks = raw.trim().split(/\r?\n\s*\r?\n/);
  if (blocks.shift() !== '<!-- /'+lang+'/devenir-conseiller-immobilier-iad -->') throw Error('Wrong guide language: '+lang);
  const fields = blocks.splice(0,6).map(line => line.match(/^\*\*[^*]+\*\* (.+)$/)[1]);
  const [title,description,notice,heading,button,byline] = fields;
  const sections = [];
  for (const block of blocks) {
    if (block.startsWith('### ')) sections.push({title:escape(block.slice(4)),parts:[]});
    else sections.at(-1).parts.push(block);
  }
  if (sections.length !== 14) throw Error('Unexpected guide sections: '+lang);
  const paragraph = s => s.startsWith('#### ') ? '<h3>'+escape(s.slice(5))+'</h3>' : '<p>'+inline(s)+'</p>';
  const faq = [];
  let body = '<p class="source-note">'+escape(notice).replace(/^(\S+)/,'<strong>$1</strong>')+'</p>';
  for (const {title,parts} of sections.slice(0,3)) {
    const first = parts.shift();
    body += '<section class="resume"><h2>'+title+'</h2>'+
      (first.startsWith('- ') ? '<ul>'+list(first)+'</ul>' : paragraph(first))+'</section>'+parts.map(paragraph).join('');
  }
  const toc = sections[3];
  body += '<div class="som"><h2 style="font:inherit;font-weight:700;margin:0">'+toc.title+'</h2><ol>'+
    list(toc.parts[0],(s,i)=>'<a href="#'+anchors[i]+'">'+escape(s)+'</a>')+'</ol></div>';
  for (const [i,id] of anchors.entries()) {
    const {title,parts} = sections[i+4];
    body += '<h2 id="'+id+'">'+title+'</h2>\n  <hr class="sep">\n';
    if (id==='faq') {
      body+='<div class="seo-faq">';
      const disclaimer=parts.pop();
      while (parts.length) {
        const name=parts.shift().match(/^\*\*(.+)\*\*$/)[1], text=parts.shift();
        faq.push({'@type':'Question',name,acceptedAnswer:{'@type':'Answer',text}});
        body+='<details><summary class="faq-q">'+escape(name)+'</summary>'+paragraph(text)+'</details>';
      }
      body+='</div><div class="encadre">'+paragraph(disclaimer)+'</div>';
    } else if (id==='etapes') {
      body+='<ol class="etapes">'+list(parts[0])+'</ol>';
    } else if (id==='pas-pour-vous') {
      body+=paragraph(parts[0])+'<div class="franc">'+inline(parts[1])+'<ul>'+list(parts[2])+'</ul></div>'+paragraph(parts[3]);
    } else {
      const note = ['accompagnement','statut'].includes(id) && parts.pop();
      body+=parts.map(paragraph).join('\n');
      if (note) body+=id==='statut' ? '<p class="src">'+inline(note).replaceAll('<a href=', '<a target="_blank" rel="noopener" href=')+'</p>' : '<div class="encadre">'+paragraph(note)+'</div>';
    }
  }
  const cta=sections[12], [book,career]=cta.parts[1].split(' · ');
  body+='<div class="cta"><h3>'+cta.title+'</h3>'+paragraph(cta.parts[0])+inline(book)+'</div>';
  const author=html.match(/<div class="auteur">[\s\S]*?(?=<\/article>)/)[0];
  body+=author.replace(/<a [^>]+>[^<]+<\/a>(?=\.?<\/span>)/,()=>inline(career));
  const related=sections[13], badge=html.match(/class="article-card"><span>[^<]+<\/span>/)[0];
  const cards=related.parts[0].split('\n').map(line=>{
    const [,label,url]=line.match(/^- \[(.+)\]\((.+)\)$/);
    return '<a href="'+escape(url)+'" '+badge+'<strong>'+escape(label)+'</strong></a>';
  }).join('');
  const meta=escape(byline).replace('Guillaume Roque','<strong>Guillaume Roque</strong>');
  const h1 = lang === 'en' ? escape(heading) : escape(heading).replace(/ (in Frankreich|in Francia|en Francia|em França) .+$/, s => ' <em>'+s.trim()+'</em>');
  html=html.replace(/<title>.*?<\/title>/,()=>'<title>'+escape(title)+'</title>')
    .replace(/<meta name="description" content="[^"]*">/,()=>'<meta name="description" content="'+escape(description)+'">')
    .replace(/<h1>[\s\S]*?(?=<\/main>)/,()=>'<h1>'+h1+'</h1>'+
      inline(button).replace('<a ','<a class="recruitment-hero-cta" ')+
      '<div class="article-meta"><span>'+meta+'</span><span>__TRIBU_EDITORIAL_REVISION__</span></div></div>'+
      '<article class="article-body">'+body+'</article><div class="articles-lies"><h2>'+related.title+
      '</h2><div class="articles-grid">'+cards+'</div></div>');
  const graph=parseNodes(html).filter(n=>!['Service','FAQPage','Article'].includes(n['@type']));
  graph.push({'@type':'Article',datePublished:'2026-08-12'},{'@type':'FAQPage',mainEntity:faq});
  return html.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g,'')
    .replace('</head>',()=>'<script type="application/ld+json">'+JSON.stringify({'@context':'https://schema.org','@graph':graph})+'</script></head>');
}
