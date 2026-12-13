// Generate once at build time. The deployed Worker never loads the drawing library.
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
const root = fileURLToPath(new URL('../', import.meta.url));
const require = createRequire(import.meta.url);
const dir = join(root, 'assets/optimized/share');
mkdirSync(dir, {recursive:true});

async function renderer() {
  const {createCanvas, GlobalFonts, loadImage} = require('@napi-rs/canvas');
  if (!GlobalFonts.registerFromPath(join(root, 'assets/fonts/montserrat-latin-v31.woff2'), 'Tribu')) throw Error('Missing Montserrat');
  const portrait = await loadImage(join(root,'photo-guillaume-800.webp'));
  const logo = await loadImage(join(root,'tribu-immo-logo.png'));
  const canvas = createCanvas(1200,630), ctx = canvas.getContext('2d');
  ctx.fillStyle = '#f2fbff';
  ctx.fillRect(0,0,1200,630);
  ctx.drawImage(portrait,727,0,473,630);
  ctx.fillStyle = '#00B4EC';
  ctx.fillRect(716,0,11,630);
  ctx.drawImage(logo,52,22,132,132);
  ctx.fillStyle = '#0b344b';
  ctx.font = 'bold 26px Tribu';
  ctx.fillText('Guillaume Roque',204,85);
  ctx.font = '22px Tribu';
  ctx.fillStyle = '#00567a';
  ctx.font = 'bold 22px Tribu';ctx.fillText('iad France  ·  Narbonne',204,118);
  ctx.fillStyle = '#00B4EC';
  ctx.beginPath(); ctx.roundRect(64,534,80,15,8); ctx.fill();
  ctx.fillStyle = '#EA584A';
  ctx.beginPath(); ctx.arc(164,541,8,0,Math.PI*2); ctx.fill();
  ctx.font = 'bold 25px Tribu';ctx.fillStyle = '#00567a';
  ctx.fillText('tribu-immo.com',191,550);
  return function render(label,article=false) {
    ctx.fillStyle='#f2fbff';ctx.fillRect(0,155,716,360);
    ctx.fillStyle='#082d43';
    let lines, size;
    for (size=60;size>=24;size-=2) {
      ctx.font='bold '+size+'px Tribu';
      lines=[''];
      for (const word of label.replace(/\s+\| (La )?Tribu Immo$/i,'').replace(/\s+([?!:])/g,'\u00a0$1').split(/ +/)) {
        const last=lines.length-1, candidate=(lines[last]+' '+word).trim();
        if (lines[last] && ctx.measureText(candidate).width>602) lines.push(word);
        else lines[last]=candidate;
      }
      if (lines.length*size*1.15<327 && lines.every(l=>ctx.measureText(l).width<=602)) break;
    }
    const y=334-(lines.length-1)*size*.575+size*.32;
    ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=size*.031;ctx.lineJoin='round';
    lines.forEach((line,i)=>{const pos=y+i*size*1.15;ctx.fillText(line,62,pos,603);ctx.strokeText(line,62,pos,603);});
    const data=canvas.toBuffer('image/jpeg',87);
    const file=createHash('sha256').update(data).digest('hex').slice(0,20)+'.jpg';
    writeFileSync(join(dir,file),data);
    const url='https://tribu-immo.com/assets/optimized/share/'+file;
    if(!article)return url;
    // Keep the entire approved composition, using the source background for margins.
    const variants=[1200,900,675].map(h=>{
      const out=createCanvas(1200,h),brush=out.getContext('2d');
      brush.fillStyle='#f2fbff';brush.fillRect(0,0,1200,h);
      brush.drawImage(canvas,0,Math.floor((h-630)/2));
      const bytes=out.toBuffer('image/jpeg',88);
      const filename=createHash('sha256').update(bytes).digest('hex').slice(0,20)+'.jpg';
      writeFileSync(join(dir,filename),bytes);
      return 'https://tribu-immo.com/assets/optimized/share/'+filename;
    });
    return {url,variants};
  };
}

export async function makeCover() {
  try {
    try { require.resolve('@napi-rs/canvas'); }
    catch {
      // Install in the excluded scripts directory, never in the published assets.
      execFileSync('npm',['install','--prefix',join(root,'scripts'),'--no-audit','--no-fund','--ignore-scripts','--no-save','--package-lock=false','--fetch-retries=1','@napi-rs/canvas@0.1.100'], {timeout:90000,stdio:'inherit'});
    }
    return await renderer();
  } catch (error) {
    // A package registry outage must never break publication or produce a missing image.
    console.warn('Using the pre-rendered team cover:',error.message);
    const backup='tribu-immo-v1.jpg';
    writeFileSync(join(dir,backup),readFileSync(join(root,'scripts',backup)));
    return ()=>'https://tribu-immo.com/assets/optimized/share/'+backup;
  }
}
