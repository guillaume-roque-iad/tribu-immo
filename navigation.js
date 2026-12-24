(()=>{
const one=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
const topbar=one('.ti-top'),nav=one('.ti-nav'),burger=one('.ti-burger');
one('footer .ti-withdraw')?.addEventListener('click',()=>window.tribuRetirerConsentement());
if(!nav||!burger)return;
function toggle(b,on){
 b.setAttribute('aria-expanded',String(on));
 if(b===burger)nav.classList.toggle('ti-show',on);
 else b.parentElement.classList.toggle('ti-open',on);
}
function close(except){
 all('.ti-zone button[aria-expanded=true]').forEach(b=>{if(b!==except && !(b===burger && nav.contains(except)))toggle(b,false)});
}
document.addEventListener('click',e=>{
 const b=e.target.closest('.ti-zone button[aria-expanded]');
 close(b);
 if(b)toggle(b,b.getAttribute('aria-expanded')!=='true');
});
document.addEventListener('focusin',e=>{
 for(const b of all('.ti-open>button'))if(!b.parentElement.contains(e.target))toggle(b,false);
 if(!nav.contains(e.target)&&e.target!==burger)toggle(burger,false);
});
document.addEventListener('keydown',e=>{
 const group=e.target.closest('.ti-item,.ti-lang');
 if(e.key==='Escape'&&(group||one('.ti-open>button')||nav.classList.contains('ti-show'))){
  const b=group?.querySelector('[aria-expanded=true]')||one('.ti-open>button')||burger;
  toggle(b,false);b.focus()
 }
 if(group&&['ArrowDown','ArrowUp'].includes(e.key)){
  e.preventDefault();toggle(group.querySelector('button'),true);
  const links=[...group.querySelectorAll('a')],i=links.indexOf(e.target);
  links[(i<0?(e.key==='ArrowDown'?0:links.length-1):(i+(e.key==='ArrowDown'?1:-1)+links.length)%links.length)].focus();
 }
});
const stick=one('.ti-stick');
function position(){
 topbar.classList.toggle('ti-small',scrollY>36);
 const visible=all('main a.ti-coral,form').some(x=>{const box=x.getBoundingClientRect();return box.bottom>64 && box.top<innerHeight && box.right>0 && box.left<innerWidth});
 if(stick)stick.hidden=visible||nav.classList.contains('ti-show');
}
position();
for(const e of ['scroll','resize','click','keydown','load'])window.addEventListener(e,()=>requestAnimationFrame(position),{passive:true,capture:true});
if(window.ResizeObserver)new ResizeObserver(position).observe(document.body);
const next=one('#ti-next'),zone=one('#ti-sessions');
function update(){
 if(!next)return;
 const cards=all('[data-poa-start]').filter(x=>Date.parse(x.dataset.poaStart)>Date.now()+3600000);
 if(zone)cards.forEach((card,i)=>card.hidden=i>=3);
 const first=cards[0];
 next.hidden=!first;
 if(!first)return;
 next.querySelector('b').textContent=next.dataset.title+' · '+first.querySelector('time').textContent;
 next.querySelector('span').textContent=first.querySelector('strong').textContent+' · '+first.dataset.place;
 next.href=first.querySelector('a').href;
}
update();
document.addEventListener('poa:closed',update);
document.addEventListener('DOMContentLoaded',update);
const filters=all('[data-filter]');
if(filters.length)one('.ti-filters').hidden=false;
filters.forEach(b=>b.onclick=()=>{
 filters.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
 all('[data-topic]').forEach(x=>x.hidden=b.dataset.filter!=='0'&&x.dataset.topic!==b.dataset.filter);
});
if(one('[data-ti-home]')){
 const moved={'vie-equipe':'la-tribu','seminaires-nationaux':'la-tribu',propertips:'recommander',remuneration:'couts-et-revenus',demarrage:'parcours-reconversion','projet-equipe':'parcours-equipe',international:'parcours-international','projet-durable':'parcours-equipe'};
 function jump(){
  const id=location.hash.slice(1);
  if(!Object.hasOwn(moved,id))return;
  if(id==='remuneration'&&document.documentElement.lang.slice(0,2)!=='fr')return location.replace('./combien-gagne-mandataire-iad'+location.search+location.hash);
  const local=['vie-equipe','seminaires-nationaux','propertips','demarrage'].includes(id);
  location.replace((local?location.pathname:'/')+moved[id]+location.search+location.hash);
 }
 jump();addEventListener('hashchange',jump);
}
})();

;(()=>{
 const form=document.querySelector('footer .newsletter-signup');
 if(!form)return;
 const status=form.querySelector('.ti-news-status'),button=form.querySelector('button[type=submit]');
 if(!status||!button)return;
 const errors={fr:'Inscription non confirmée. Veuillez réessayer.',en:'Sign-up not confirmed. Please try again.',es:'Inscripción sin confirmar. Inténtalo de nuevo.',it:'Iscrizione non confermata. Riprova.',pt:'Inscrição não confirmada. Tente novamente.',de:'Anmeldung nicht bestätigt. Bitte versuchen Sie es erneut.'};
 form.addEventListener('submit',async event=>{
  event.preventDefault();
  if(button.disabled)return;
  button.disabled=true;
  status.textContent='';
  const field=form.elements.EMAIL,email=field.value;
  try{
   const response=await fetch('/newsletter',{method:'POST',headers:{Accept:'application/json'},body:new URLSearchParams(new FormData(form)),signal:AbortSignal.timeout(18000)});
   const result=await response.json();
   if(typeof result.message!=='string'||!result.message.trim())throw Error();
   status.textContent=result.message;
   if(response.ok&&result.success===true&&field.value===email)field.value='';
  }catch{status.textContent=errors[form.elements.locale.value]||errors.fr;}
  finally{button.disabled=false;}
 });
})();
