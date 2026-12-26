import {reviews} from './editorial-review.mjs';
// Editorial dates come from committed content, not generated HTML or the build clock.
// A snapshot is kept for deployments where Git history is shallow/unavailable.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const root=fileURLToPath(new URL('../',import.meta.url));
const snapshotFile=path.join(root,'i18n/content-dates.json');
const read=n=>JSON.parse(fs.readFileSync(path.join(root,'i18n',n+'.json'),'utf8'));
const git=(...args)=>{try{return execFileSync('git',args,{cwd:root,encoding:'utf8',stdio:['ignore','pipe','ignore'],maxBuffer:16*1024*1024}).trimEnd();}catch{return undefined;}};
const sha=s=>createHash('sha256').update(s).digest('hex');
const history=git('rev-parse','--is-shallow-repository')==='false';
const hasGit=git('rev-parse','HEAD')!==undefined;
const snapshots=fs.existsSync(snapshotFile)?JSON.parse(fs.readFileSync(snapshotFile,'utf8')):{};
const logCache=new Map(), blobCache=new Map();
const generated=read('guides-2026-12');
const json=(name,...keys)=>({file:'i18n/'+name+'.json',keys});
// Compare visible editorial material only. Updating SEO tags, styling, navigation,
// an author byline or a previous modification stamp is not a content revision.
function htmlText(raw){
  const body=raw.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1];
  if(!body)return undefined;
  return body.replace(/<div\b[^>]*class="article-meta"[^>]*>[\s\S]*?<\/div>/gi,'')
    .replace(/<(?:script|style|nav)\b[^>]*>[\s\S]*?<\/(?:script|style|nav)>/gi,'')
    .replace(/<p\b[^>]*class="wrap source-note"[^>]*>[\s\S]*?itemprop="dateModified"[\s\S]*?<\/p>/gi,'')
    .replace(/<time\b[^>]*itemprop="dateModified"[^>]*>[^<]*<\/time>/gi,'')
    .replace(/<[^>]+>/g,' ').replace(/&(?:nbsp|#160);/gi,' ').replace(/&amp;/gi,'&')
    .replace(/&quot;/gi,'"').replace(/&#(?:39|x27);/gi,"'").replace(/\s+/g,' ').trim();
}
function signature(raw, source){
  if(raw===undefined)return undefined;
  if(source.keys){try{let value=JSON.parse(raw);for(const key of source.keys)value=value[key];return value===undefined?undefined:sha(JSON.stringify(value));}catch{return undefined;}}
  if(source.match){const value=raw.match(new RegExp(source.match,'m'))?.[0];return value?sha(value):undefined;}
  if(source.file.startsWith('scripts/articles/'))return sha(raw);
  const value=htmlText(raw);return value?sha(value):undefined;
}
const html=(file)=>({file});
// Editorial JSON records are the source, not the generated copy on disk.
// For pages with additional build-time editorial material include only the
// exact record(s) that contribute to that page, not all changes to a dictionary.
export function sourcesFor(name,lang){
 const slug=name.slice(0,-5), prefix=lang==='fr'?'':lang+'/';
 if(lang!=='fr' && slug==='devenir-conseiller-immobilier-iad')return [html('scripts/articles/devenir-conseiller-'+lang+'.md')];
 if(['la-tribu','recommander'].includes(slug))return [json('navigation',lang)];
 if(Object.hasOwn(generated,slug)){
   const records=[json('guides-2026-12',slug,lang)];
   if(lang==='fr')records.push(html('scripts/articles/'+slug+'.html'));
   return records;
 }
 if(lang!=='fr' && slug==='parcours-reconversion')return [json('reconversion',lang),json('navigation',lang)];
 if(lang!=='fr' && slug==='iad-narbonne-aude')return [json('local-guides',lang,'area'),json('local-guides',lang,'map')];
 if(lang!=='fr' && slug==='iad-vs-autres-reseaux-mandataires')return ['networks','table','extra'].map(k=>json('local-guides',lang,k));
 const result=[html(prefix+name)];
 if(slug==='index')result.push(json('seo-december',lang,'home'));
 if(reviews[lang]?.[slug])result.push(json('editorial-review',lang,slug));
 if(['index','ressources'].includes(slug)||lang==='fr'&&(slug.startsWith('parcours-')||slug==='couts-et-revenus'))result.push(json('navigation',lang));
 if(['article-parrainage','rejoindre-iad-france-international'].includes(slug))result.push(json('merged-guides',slug,lang));
 const section=(file,match)=>result.push({file,match});
 if(lang!=='fr'){
   if(slug==='combien-gagne-mandataire-iad')result.push(json('navigation',lang),json('budgets',lang),json('local-guides',lang,'tool'),json('local-guides',lang,'cta'));
   if(slug==='article-delai-revenus')result.push(json('careers',lang,'delay'));
   if(slug==='guillaume-roque')result.push(json('careers',lang,'bio'),json('local-guides',lang,'area',0));
   if(slug.startsWith('article-indicateurs-'))result.push(json('careers',lang,'delay',7));
   if(slug.startsWith('article-integration-'))result.push(json('careers',lang,'delay',8));
   if(slug==='mandataire-iad-ou-agent-immobilier')result.push(json('comparisons',lang),json('local-guides',lang,'method'),json('local-guides',lang,'desc'));
   if(slug==='statut-demarches-mandataire-immobilier')result.push(json('titles',slug,['en','es','it','de','pt'].indexOf(lang)));
 }
 if(lang==='fr' && slug==='mandataire-iad-ou-agent-immobilier'){
   // The French comparison now has its own editorial section and example.
   section('scripts/editorial.mjs', "^ if\\(fr && slug==='mandataire-iad-ou-agent-immobilier'\\)[^\x60]*\x60[^\x60]+\x60");
   result.push(json('seo-december','fr','exampleTitle'),json('seo-december','fr','case'));
 }
 if(lang==='fr' && slug==='iad-vs-autres-reseaux-mandataires')result.push(json('comparisons','extra'),json('comparisons','method'));
 if(slug==='ressources'){
   for(const guide of Object.keys(generated))result.push(json('guides-2026-12',guide,lang,0));
   if(lang!=='fr')result.push(json('local-guides',lang,'area',0),json('local-guides',lang,'networks',0));
 }
 if(slug==='dispositifs')section('scripts/editorial.mjs',`^ ${lang}:'[^\\n]*`);
 if(slug==='simulateur'||slug==='couts-et-revenus')section('scripts/editorial.mjs',`^ if\\(slug==='${slug}'\\)[^\\n]*`);
 if(lang==='fr' && slug==='combien-gagne-mandataire-iad')section('scripts/editorial.mjs',"^ if\\(fr && slug==='combien-gagne-mandataire-iad'\\)[^\\n]*");
 if(lang==='fr' && slug==='iad-narbonne-aude')section('scripts/on-page.mjs',"^ if\\(name==='iad-narbonne-aude.html' && lang==='fr'\\)\\{[\\s\\S]*?^ \\}");
 return result;
}
function blob(commit,file){const k=commit+':'+file;if(!blobCache.has(k))blobCache.set(k,git('show',k));return blobCache.get(k);}
function dateAt(iso){return new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(iso));}
function revision(source){
 if(!logCache.has(source.file))logCache.set(source.file,(git('log','--first-parent','--format=%H%x09%cI','--',source.file)||'').split('\n').filter(Boolean).map(s=>s.split('\t')));
 const revisions=logCache.get(source.file), current=signature(blob('HEAD',source.file),source);
 if(!current)return undefined;
 let last;
 for(const [commit,iso] of revisions){
  const hash=signature(blob(commit,source.file),source);
  if(hash!==current)break;
  last={file:source.file,...(source.keys?{keys:source.keys}:source.match?{match:source.match}:{}),sha256:current,day:dateAt(iso)};
 }
 return last;
}
const calculated={};
export function contentDate(name,lang){
 const key=(lang==='fr'?'':lang+'/')+name;
 const sources=sourcesFor(name,lang);
 if(history){
   const records=sources.map(revision).filter(Boolean);
   if(records.length){const day=records.map(r=>r.day).sort().at(-1);calculated[key]={day,sources:records};return day;}
 }
 // In a shallow checkout, only reuse a snapshot whose committed source records
 // still match. No date is guessed for an unknown or newly modified file.
 const saved=snapshots[key];
 if(saved && (!hasGit || saved.sources.every(record=>signature(blob('HEAD',record.file),record)===record.sha256)))return saved.day;
 return undefined;
}
// Run after update-indexing has visited all canonical pages, in a full Git checkout.
// Optional explicit maintenance command is invoked by setting SEO_WRITE_DATE_SNAPSHOT=1.
export function writeDateSnapshot(){
 if(process.env.SEO_WRITE_DATE_SNAPSHOT==='1'){
   if(!history)throw Error('Full Git history required to refresh editorial date snapshot');
   fs.writeFileSync(snapshotFile,JSON.stringify(Object.fromEntries(Object.entries(calculated).sort(([a],[b])=>a.localeCompare(b))),null,2)+'\n');
 }
}
