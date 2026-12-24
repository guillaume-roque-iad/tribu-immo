// Projet « Script Google Sheet » uniquement. Aucun accès réseau ni écriture.
// Appeler sur une ligne complète A:AF, avant toute opération Brevo pour cette ligne.
// Conserver les autres contrôles (désinscription, doublons, statut, etc.).
function accordNewsletterBrevo_(ligne) {
  return Array.isArray(ligne) && ligne[23] === 'Oui';
}
