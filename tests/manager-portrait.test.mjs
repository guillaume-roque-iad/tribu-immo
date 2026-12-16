import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pictures} from '../scripts/pictures.mjs';

const locales=['','en/','es/','it/','de/','pt/'];

test('the manager portrait occupies one grid item on every localized homepage',()=>{
 for(const locale of locales){
   const html=readFileSync(locale+'index.html','utf8');
   const section=html.match(/<section\b[^>]*id="guillaume"[^>]*>[\s\S]*?<\/section>/)?.[0];
   assert.ok(section,locale+' manager section');
   const rendered=pictures(section);
   assert.match(rendered,/<div class="manager-layout">\s*<picture style="display:block"><source type="image\/avif"[^>]*><img\b[^>]*class="manager-photo"[^>]*><\/picture>\s*<div class="manager-copy">/,locale+' portrait and text must be the two grid items');
 }
});

test('other AVIF pictures retain their existing layout wrapper',()=>{
 const html='<img class="other" src="/photo-guillaume-portrait-800.webp" width="800" height="1000" alt="Portrait">';
 assert.match(pictures(html),/^<picture style="display:contents"><source type="image\/avif"/);
});
