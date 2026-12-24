const endpoint='https://c3c1ab51.sibforms.com/serve/MUIFANjjJwUkvqvsV2q_v02q6oH_FyGWDluf6eySyNJFiqnuApYcjI6ucH9D7UzErHmAdZQPW_1cCFUP5uVuNOAFi_t-F8KO6FcLVRW7nuaO51w_FhL-3wGSvehNwiZhrVAxTAktn51KFsQ200yQbP9uueNt3KD6ywCV9o7wanNvKNrX90LAHPL85VoL-m-2bXUMxhnzXpagOjc6';
// Only the dedicated newsletter form posts here. Never relay contact or simulator data.
const messages={
 fr:['Merci ! Vérifiez votre boîte mail pour confirmer votre inscription.','Inscription non confirmée. Veuillez réessayer.','Retour au site'],
 en:['Thank you! Check your inbox to confirm your subscription.','Sign-up not confirmed. Please try again.','Back to the site'],
 de:['Vielen Dank! Bitte bestätigen Sie Ihre Anmeldung per E-Mail.','Anmeldung nicht bestätigt. Bitte versuchen Sie es erneut.','Zurück zur Website'],
 es:['¡Gracias! Revisa tu correo para confirmar la suscripción.','Inscripción sin confirmar. Inténtalo de nuevo.','Volver al sitio'],
 it:['Grazie! Controlla la posta per confermare l’iscrizione.','Iscrizione non confermata. Riprova.','Torna al sito'],
 pt:['Obrigado! Consulte o seu e-mail para confirmar a inscrição.','Inscrição não confirmada. Tente novamente.','Voltar ao site']
};
export async function newsletter(request,send=fetch){
 const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'; base-uri 'none'"};
 if(request.method!=='POST')return new Response(null,{status:405,headers:{...headers,Allow:'POST'}});
 let lang='fr';
 function reply(status,message){
  const success=status===200;
  message=message||messages[lang][success?0:1];
  if(request.headers.get('Accept')?.includes('application/json'))return Response.json({success,message},{status,headers});
  const safe=message.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const home=lang==='fr'?'/':'/'+lang+'/';
  return new Response('<!doctype html><html lang="'+lang+'"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Tribu Immo</title><p>'+safe+'</p><a href="'+home+'#newsletter">'+messages[lang][2]+'</a></html>',{status,headers:{...headers,'Content-Type':'text/html; charset=utf-8'}});
 }
 if(request.headers.get('Origin')!==new URL(request.url).origin)return reply(403);
 if(!request.headers.get('Content-Type')?.startsWith('application/x-www-form-urlencoded'))return reply(415);
 if(Number(request.headers.get('Content-Length'))>4096)return reply(413);
 try{
  const raw=await request.text();
  if(raw.length>4096)return reply(413);
  const fields=new URLSearchParams(raw),locale=fields.get('locale');
  if(!Object.hasOwn(messages,locale))return reply(400);
  lang=locale;
  const EMAIL=fields.get('EMAIL')?.trim();
  if(!EMAIL||EMAIL.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(EMAIL)||fields.get('email_address_check')!==''||fields.getAll('EMAIL').length!==1||fields.has('action'))return reply(400);
  const body=new URLSearchParams({EMAIL,locale,email_address_check:'',html_type:'simple'});
  const res=await send(endpoint,{method:'POST',headers:{Accept:'application/json'},body,redirect:'error',signal:AbortSignal.timeout(14000)});
  const data=await res.json();
  const success=res.ok&&data.success===true;
  let message=typeof data.message==='string'?data.message.trim().slice(0,1000):'';
  if(!success&&data.success!==false)message='';
  if(lang!=='fr'&&/^merci\s*!?\s*vérifiez/i.test(message))message='';
  return reply(success?200:422,message);
 }catch{return reply(502);}
}
