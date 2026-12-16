import fs from 'node:fs';
import {createHash} from 'node:crypto';
const files=JSON.parse(fs.readFileSync(new URL('../i18n/images.json',import.meta.url)));
const checked=new Map();
function version(path){
 if(!files[path])return undefined;
 if(!checked.has(path)){
   const src=new URL('..'+path,import.meta.url), dst=new URL('..'+files[path].target,import.meta.url);
   const usable=fs.existsSync(src) && fs.existsSync(dst) && createHash('sha256').update(fs.readFileSync(src)).digest('hex')===files[path].source;
   checked.set(path,usable?files[path].target:undefined);
 }
 return checked.get(path);
}
function srcset(value){
 const parts=value.split(',').map(p=>p.trim().split(/\s+/));
 const candidates=parts.map(([src,w])=>[version(src),w]);
 return candidates.every(([src])=>src)?candidates.map(pair=>pair.filter(Boolean).join(' ')).join(', '):null;
}
export function pictures(html){
 const attr=(s,k)=>s.match(new RegExp(' '+k+'="([^"]*)"'))?.[1];
 html=html.replace(/<link\b[^>]*as="image"[^>]*>/gi,tag=>{
    const candidates=attr(tag,'imagesrcset');
    const avif=candidates&&srcset(candidates);
    return avif?tag.replace(candidates,avif).replace('<link ','<link type="image/avif" '):tag;
 });
 let inPicture=false;
 return html.replace(/<\/?picture\b[^>]*>|<img\b[^>]*>/gi,tag=>{
   if(!tag.startsWith('<img')){inPicture=!tag.startsWith('</');return tag;}
   const source=attr(tag,'src');
   if(!source || source.startsWith('$'))return tag;
   if(!attr(tag,'decoding'))tag=tag.replace('<img ','<img decoding="async" ');
   if(!attr(tag,'width')||!attr(tag,'height')||!/\salt="/i.test(tag))console.warn('Review image metadata:',source.slice(0,100));
   if(inPicture || !version(source))return tag;
   const avif=srcset(attr(tag,'srcset')||source);
   if(!avif)return tag;
   const sizes=attr(tag,'sizes');
   // Keep the manager portrait as a single grid item: Chromium can otherwise
   // lay out the flattened <source> as an extra, empty grid item.
   const isManagerPortrait=(attr(tag,'class')||'').split(/\s+/).includes('manager-photo');
   const display=isManagerPortrait?'block':'contents';
   return '<picture style="display:'+display+'"><source type="image/avif" srcset="'+avif+'"'+(sizes?' sizes="'+sizes+'"':'')+'>'+tag+'</picture>';
 });
}
