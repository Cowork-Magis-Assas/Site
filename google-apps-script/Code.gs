/**
 * Cowork Magis — suivi des demandes du site (candidatures et messages de contact)
 *
 * À chaque demande envoyée depuis le site, ce script :
 *   1. ajoute une ligne dans l'onglet « Candidatures » ou « Contacts » de ce Google Sheet ;
 *   2. envoie un e-mail de confirmation à la personne ;
 *   3. envoie une alerte à l'équipe (adresses ci-dessous).
 *
 * Les e-mails partent du compte Google qui installe le script.
 * Mode d'emploi complet : google-apps-script/MODE-EMPLOI.md dans le dépôt GitHub.
 */

// ===================== RÉGLAGES (à adapter) =====================

/** Mot de passe partagé avec le site : le même que SUIVI_CLE dans Netlify. */
const CLE = 'A-REMPLACER';

/** Qui reçoit l'alerte à chaque nouvelle demande (plusieurs adresses : séparer par des virgules). */
const EQUIPE = 'antoineclaire@outlook.com';

/** Nom affiché comme expéditeur des e-mails. */
const EXPEDITEUR = 'Cowork Magis';

/** Adresse à laquelle la personne répond si elle clique sur « Répondre ». */
const REPONDRE_A = 'antoineclaire@outlook.com';

/** Textes des e-mails envoyés aux personnes. {prenom} est remplacé par leur prénom. */
const MAIL_CANDIDAT = {
  sujet: 'Votre candidature au Cowork Magis',
  texte: [
    'Bonjour {prenom},',
    '',
    'Merci pour votre candidature au Cowork Magis, nous l’avons bien reçue.',
    '',
    'La suite : un membre de l’équipe vous recontacte dans les prochains jours pour se rencontrer autour d’un café. Vous pourrez ensuite tester le lieu gratuitement pendant une journée, sans engagement.',
    '',
    'À très vite au 12 rue d’Assas,',
    'L’équipe du Cowork Magis',
  ],
};
const MAIL_CONTACT = {
  sujet: 'Nous avons bien reçu votre message',
  texte: [
    'Bonjour {prenom},',
    '',
    'Merci pour votre message, nous l’avons bien reçu et nous vous répondons rapidement.',
    '',
    'L’équipe du Cowork Magis',
    '12 rue d’Assas, Paris 6e',
  ],
};

// ================================================================

const COLONNES = {
  candidature: ['Date', 'Prénom', 'Nom', 'E-mail', 'Téléphone', 'Date de naissance', 'Situation', 'Projet', 'Connu par'],
  contact: ['Date', 'Prénom', 'Nom', 'E-mail', 'Projet', 'Message'],
};
const ONGLETS = { candidature: 'Candidatures', contact: 'Contacts' };

/** Point d'entrée appelé par le site (fonctions Netlify). */
function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.cle !== CLE) return repondre({ ok: false, erreur: 'clé invalide' });
    if (!COLONNES[d.type]) return repondre({ ok: false, erreur: 'type inconnu' });
    traiter(d);
    return repondre({ ok: true });
  } catch (err) {
    console.error(err);
    return repondre({ ok: false, erreur: String(err) });
  }
}

function traiter(d) {
  const maintenant = new Date();
  const ligne = d.type === 'candidature'
    ? [maintenant, d.prenom, d.nom, d.email, d.telephone, d.naissance, d.situation, d.projet, d.connu]
    : [maintenant, d.prenom, d.nom, d.email, d.projet, d.message];
  onglet(d.type).appendRow(ligne.map((x) => (x === undefined ? '' : x)));

  // 1. Confirmation à la personne
  const modele = d.type === 'candidature' ? MAIL_CANDIDAT : MAIL_CONTACT;
  const texte = modele.texte.join('\n').replace(/\{prenom\}/g, d.prenom || '');
  MailApp.sendEmail({
    to: d.email,
    subject: modele.sujet,
    body: texte,
    htmlBody: texte.split('\n').map(echapper).join('<br>'),
    name: EXPEDITEUR,
    replyTo: REPONDRE_A,
  });

  // 2. Alerte à l'équipe
  const titres = COLONNES[d.type];
  const lignesAlerte = titres.slice(1).map((t, i) => t + ' : ' + (ligne[i + 1] || '—'));
  MailApp.sendEmail({
    to: EQUIPE,
    subject: (d.type === 'candidature' ? 'Nouvelle candidature : ' : 'Nouveau message : ') + d.prenom + ' ' + d.nom,
    body: lignesAlerte.join('\n') + '\n\nTout le suivi : ' + SpreadsheetApp.getActiveSpreadsheet().getUrl(),
    name: 'Site du Cowork Magis',
    replyTo: d.email,
  });
}

/** Onglet du Sheet pour ce type de demande (créé avec ses titres s'il n'existe pas). */
function onglet(type) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let f = ss.getSheetByName(ONGLETS[type]);
  if (!f) {
    f = ss.insertSheet(ONGLETS[type]);
    f.appendRow(COLONNES[type]);
    f.getRange(1, 1, 1, COLONNES[type].length).setFontWeight('bold');
    f.setFrozenRows(1);
  }
  return f;
}

function repondre(objet) {
  return ContentService.createTextOutput(JSON.stringify(objet)).setMimeType(ContentService.MimeType.JSON);
}

function echapper(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/**
 * À lancer une fois depuis l'éditeur (bouton ▶ Exécuter) : demande les autorisations,
 * crée les deux onglets et envoie un e-mail de test à l'équipe, comme si quelqu'un avait écrit.
 */
function tester() {
  traiter({
    type: 'contact', prenom: 'Test', nom: 'Cowork', email: EQUIPE.split(',')[0].trim(),
    projet: '', message: 'Ceci est un test du script de suivi. Vous pouvez supprimer cette ligne.',
  });
  onglet('candidature');
}
