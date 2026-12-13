import { entities } from './entities.mjs';
export function discovery(html,lang,name){
 const [sentence,disclaimer]=entities[lang];
 const formLabels={
  fr:'Préparer une demande de participation à une présentation iad. Vérifier la date et les coordonnées avant de confirmer l’envoi.',
  en:'Prepare a request to attend an iad presentation. Review the date and contact details before confirming.',
  es:'Preparar la inscripción a una presentación de iad. Revisar la fecha y los datos antes de confirmar.',
  it:'Preparare la richiesta di iscrizione a una presentazione iad. Controllare data e recapiti prima della conferma.',
  de:'Anmeldung zur iad-Präsentation vorbereiten. Vor der Bestätigung Termin und Kontaktdaten prüfen.',
  pt:'Preparar o pedido de inscrição numa apresentação da iad. Rever a data e os contactos antes de confirmar.'
 };
 if(name==='presentation-opportunites-affaires.html')html=html.replace(/<form\b[^>]*data-presentation="true"[^>]*>/,form=>form.slice(0,-1)+' toolname="prepare_iad_registration" tooldescription="'+formLabels[lang]+'">');
 if(name==='simulateur-outil.html')html=html.replace('<form id="sq-lead-form">','<form id="sq-lead-form" toolname="prepare_iad_simulation_contact" tooldescription="Préparer les coordonnées demandées pour afficher une simulation gratuite. La confirmation envoie les coordonnées à Guillaume Roque.">');
 return html.replace('<div class="footer-bottom">','<p class="wrap" style="font-size:.875rem;line-height:1.55;padding-block:1rem">'+sentence+' '+disclaimer+'</p><div class="footer-bottom">');
}
