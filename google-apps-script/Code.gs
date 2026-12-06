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

/** Adresse du site (pour le logo et les liens des e-mails). */
const SITE = 'https://cowork-magis.netlify.app';

/**
 * Formulaires à joindre au mail de confirmation de candidature :
 * identifiants Google Drive des fichiers (dans l'adresse du fichier : …/d/IDENTIFIANT/…).
 * Laisser vide [] pour n'en joindre aucun.
 */
const PIECES_CANDIDATURE = [
  '1Jo6SVAmEsgBZ8pDCYRfWqS4fAcjrwqhg', // Candidature - Prénom NOM - v260827.docx
  '1VVRNUMNbNnJjbWkBdfCWRITU9w74BVlU', // Autorisation de droit à l'image Janv26.docx
];

/** Textes des e-mails. {prenom} est remplacé par le prénom de la personne. */
const TEXTES = {
  contact: {
    sujet: 'Merci pour votre message',
    surtitre: 'Prise de contact',
    titre: 'Merci {prenom} !',
    paragraphes: [
      'Nous avons bien reçu votre message et nous vous remercions de votre prise de contact.',
      'L’équipe du Cowork Magis vous recontacte le plus rapidement possible.',
    ],
    bouton: { texte: 'Découvrir la vie au cowork', lien: '/la-vie-au-cowork/' },
  },
  candidature: {
    sujet: 'Votre candidature au Cowork Magis',
    surtitre: 'Candidature',
    titre: 'Merci pour votre intérêt, {prenom} !',
    paragraphes: [
      'Nous avons bien reçu votre candidature et nous vous remercions de votre intérêt pour le Cowork Magis.',
      'Afin de finaliser votre candidature, merci de nous retourner remplis les deux documents joints à ce mail (le dossier de candidature et l’autorisation de droit à l’image), en répondant simplement à ce message.',
      'Nous vous recontacterons ensuite pour nous rencontrer autour d’un café, puis vous pourrez tester le lieu gratuitement pendant une journée.',
    ],
    bouton: { texte: 'Comment nous rejoindre', lien: '/concretement/#candidater' },
  },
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
  const m = TEXTES[d.type];
  const remplir = (s) => s.replace(/\{prenom\}/g, d.prenom || '');
  const pieces = d.type === 'candidature' ? PIECES_CANDIDATURE.map((id) => DriveApp.getFileById(id).getBlob()) : [];
  MailApp.sendEmail({
    to: d.email,
    subject: m.sujet,
    body: [remplir(m.titre)].concat(m.paragraphes.map(remplir), ['', 'L’équipe du Cowork Magis', '12 rue d’Assas, Paris 6e']).join('\n\n'),
    htmlBody: gabarit({
      surtitre: m.surtitre,
      titre: remplir(m.titre),
      corps: m.paragraphes.map((p) => '<p style="margin:0 0 16px">' + echapper(remplir(p)) + '</p>').join('')
        + (pieces.length ? '<p style="margin:0 0 16px"><strong>Pièces jointes :</strong> ' + pieces.map((p) => echapper(p.getName())).join(', ') + '</p>' : ''),
      bouton: { texte: m.bouton.texte, lien: SITE + m.bouton.lien },
      signature: true,
    }),
    attachments: pieces,
    name: EXPEDITEUR,
    replyTo: REPONDRE_A,
  });

  // 2. Alerte à l'équipe
  const titres = COLONNES[d.type];
  const details = titres.slice(1).map((t, i) => [t, ligne[i + 1]]);
  const estContact = d.type === 'contact';
  MailApp.sendEmail({
    to: EQUIPE,
    subject: (estContact ? 'Nouvelle demande de contact : ' : 'Nouvelle candidature : ') + d.prenom + ' ' + d.nom,
    body: details.map((x) => x[0] + ' : ' + (x[1] || '—')).join('\n') + '\n\nSuivi : ' + SpreadsheetApp.getActiveSpreadsheet().getUrl(),
    htmlBody: gabarit({
      surtitre: estContact ? 'Site du cowork' : 'Site du cowork',
      titre: estContact ? 'Vous avez une nouvelle demande de contact' : 'Vous avez une nouvelle candidature',
      corps: tableau(details),
      bouton: { texte: 'Répondre à ' + d.prenom, lien: 'mailto:' + d.email + '?subject=' + encodeURIComponent(estContact ? 'Re : votre message au Cowork Magis' : 'Votre candidature au Cowork Magis') },
      lienSecondaire: { texte: 'Voir toutes les demandes', lien: SpreadsheetApp.getActiveSpreadsheet().getUrl() },
    }),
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

/** Tableau des réponses (alerte à l'équipe). */
function tableau(lignes) {
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:0 0 8px">'
    + lignes.map((l) => '<tr><td style="padding:10px 12px 10px 0;border-bottom:1px solid #E6E4F0;color:#55546B;font-size:13px;width:38%;vertical-align:top">' + echapper(l[0])
      + '</td><td style="padding:10px 0;border-bottom:1px solid #E6E4F0;color:#1C1B2E;font-size:15px;vertical-align:top">' + echapper(String(l[1] || '—')).replace(/\n/g, '<br>') + '</td></tr>').join('')
    + '</table>';
}

/** Mise en page des e-mails, aux couleurs du site. */
function gabarit(o) {
  const police = "Manrope,'Segoe UI',Helvetica,Arial,sans-serif";
  const texte = "'Fira Sans','Segoe UI',Helvetica,Arial,sans-serif";
  return '<!DOCTYPE html><html lang="fr"><body style="margin:0;padding:0;background:#F6F5FB">'
    + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F6F5FB"><tr><td align="center" style="padding:32px 16px">'
    + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#FFFFFF;border-radius:16px;overflow:hidden">'
    // en-tête : logo
    + '<tr><td style="padding:24px 32px;background:#FFFFFF;border-bottom:3px solid #312783"><img src="' + SITE + '/medias/2025/09/cropped-Design-sans-titre-1.png" width="96" alt="Cowork Magis" style="display:block;border:0;height:auto"></td></tr>'
    // bandeau indigo
    + '<tr><td style="padding:36px 32px 32px;background:#1F1952">'
    + '<p style="margin:0 0 10px;font-family:' + texte + ';font-size:14px;font-weight:600;color:#00AFCB">' + echapper(o.surtitre) + '</p>'
    + '<h1 style="margin:0;font-family:' + police + ';font-size:28px;line-height:1.2;font-weight:800;color:#FFFFFF">' + echapper(o.titre) + '</h1>'
    + '</td></tr>'
    // corps
    + '<tr><td style="padding:32px;font-family:' + texte + ';font-size:16px;line-height:1.6;color:#1C1B2E">' + o.corps
    + (o.bouton ? '<table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0 8px"><tr><td style="border-radius:999px;background:#B31E56">'
      + '<a href="' + o.bouton.lien + '" style="display:inline-block;padding:13px 28px;font-family:' + police + ';font-size:15px;font-weight:700;color:#FFFFFF;text-decoration:none;border-radius:999px">' + echapper(o.bouton.texte) + '</a></td></tr></table>' : '')
    + (o.lienSecondaire ? '<p style="margin:16px 0 0;font-size:14px"><a href="' + o.lienSecondaire.lien + '" style="color:#006B7F">' + echapper(o.lienSecondaire.texte) + ' →</a></p>' : '')
    + (o.signature ? '<p style="margin:28px 0 0;font-family:' + police + ';font-weight:700;color:#312783">L’équipe du Cowork Magis</p>' : '')
    + '</td></tr>'
    // pied
    + '<tr><td style="padding:20px 32px;background:#F6F5FB;font-family:' + texte + ';font-size:13px;line-height:1.5;color:#55546B">'
    + 'Cowork Magis · La pépinière jésuite des jeunes professionnels<br>12 rue d’Assas, 75006 Paris · <a href="' + SITE + '" style="color:#006B7F">' + SITE.replace(/^https?:\/\//, '') + '</a>'
    + '</td></tr>'
    + '</table></td></tr></table></body></html>';
}

function echapper(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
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
