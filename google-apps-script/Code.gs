/**
 * Cowork Magis — suivi des demandes du site
 *
 * Ce script reçoit tout ce que le site envoie et :
 *   - Contact : ajoute une ligne dans l'onglet « Contacts », remercie la personne, prévient l'équipe ;
 *   - Candidature : ajoute une ligne dans « Candidatures », vérifie l'âge, puis
 *       · hors critères → mail de refus poli ;
 *       · sinon → mail avec un lien personnel vers le dossier de candidature en ligne ;
 *   - Proposer mon aide : ligne dans « Aides », remerciement, alerte à l'équipe ;
 *   - Dossier : enregistre les réponses au fur et à mesure dans « Dossiers » (le candidat peut revenir
 *     plus tard avec son lien), puis prévient l'équipe quand il l'envoie.
 *
 * Les e-mails partent du compte Google qui installe le script.
 * Mode d'emploi : google-apps-script/MODE-EMPLOI.md dans le dépôt GitHub.
 */

// ===================== RÉGLAGES (à adapter) =====================

/** Mot de passe partagé avec le site : le même que SUIVI_CLE dans Netlify. */
const CLE = 'A-REMPLACER';

/** Qui reçoit les alertes (plusieurs adresses : séparer par des virgules). */
const EQUIPE = 'antoineclaire@outlook.com';

/** Nom affiché comme expéditeur des e-mails. */
const EXPEDITEUR = 'Cowork Magis';

/** Adresse à laquelle les personnes répondent si elles cliquent sur « Répondre ». */
const REPONDRE_A = 'antoineclaire@outlook.com';

/** Adresse du site (logo, liens et lien du dossier dans les e-mails). */
const SITE = 'https://cowork-magis.netlify.app';

/**
 * Dossier Google Drive où ranger les documents des dossiers complets :
 * identifiant du dossier (dans son adresse : …/folders/IDENTIFIANT). Laisser vide '' pour qu'un dossier
 * « Dossiers de candidature – Cowork Magis » soit créé automatiquement dans votre Drive.
 */
const DOSSIER_DRIVE = '';

/** Âges acceptés (inclus). */
const AGE_MIN = 20;
const AGE_MAX = 40;

/** Textes des e-mails envoyés aux personnes. {prenom} est remplacé par leur prénom. */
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
    sujet: 'Votre candidature au Cowork Magis : la suite',
    surtitre: 'Candidature',
    titre: 'Merci pour votre intérêt, {prenom} !',
    paragraphes: [
      'Nous avons bien reçu votre candidature et nous vous remercions de votre intérêt pour le Cowork Magis.',
      'Afin de finaliser votre candidature, merci de compléter votre dossier en ligne. Vos réponses sont enregistrées au fur et à mesure : vous pouvez vous arrêter et revenir plus tard avec ce même lien.',
      'Une fois votre dossier envoyé, nous vous recontacterons pour nous rencontrer autour d’un café, puis vous pourrez tester le lieu gratuitement pendant une journée.',
    ],
    bouton: { texte: 'Compléter mon dossier', lien: '{lien}' },
    note: 'Gardez ce mail : le bouton vous ramène à votre dossier à tout moment.',
  },
  refus: {
    sujet: 'Votre candidature au Cowork Magis',
    surtitre: 'Candidature',
    titre: 'Merci pour votre intérêt, {prenom}',
    paragraphes: [
      'Nous avons bien reçu votre candidature et nous vous remercions de l’intérêt que vous portez au Cowork Magis.',
      'Le Cowork Magis est réservé aux jeunes entrepreneurs de ' + AGE_MIN + ' à ' + AGE_MAX + ' ans. Nous ne pouvons donc malheureusement pas donner suite à votre candidature.',
      'Nous vous souhaitons beaucoup de réussite dans votre projet.',
    ],
    bouton: null,
  },
  aide: {
    sujet: 'Merci pour votre proposition d’aide',
    surtitre: 'Nous soutenir',
    titre: 'Merci {prenom} !',
    paragraphes: [
      'Nous avons bien reçu votre proposition d’aide et nous vous en remercions chaleureusement.',
      'Les jeunes entrepreneurs du Cowork Magis avancent grâce à des personnes comme vous. L’équipe revient vers vous rapidement pour faire connaissance et voir ensemble comment vous pourriez les accompagner.',
    ],
    bouton: { texte: 'Découvrir les projets accompagnés', lien: '/startups/' },
  },
  dossier: {
    sujet: 'Nous avons bien reçu votre dossier',
    surtitre: 'Dossier de candidature',
    titre: 'Merci {prenom}, votre dossier est complet !',
    paragraphes: [
      'Nous avons bien reçu votre dossier de candidature.',
      'L’équipe du Cowork Magis l’étudie et vous recontacte rapidement pour vous proposer une rencontre, autour d’un café ou d’un thé.',
    ],
    bouton: { texte: 'Découvrir la vie au cowork', lien: '/la-vie-au-cowork/' },
  },
};

/**
 * Questions du dossier en ligne, dans l'ordre des colonnes de l'onglet « Dossiers ».
 * Le nom (à gauche) doit correspondre au formulaire du site ; le libellé (à droite) est le titre de colonne.
 */
const QUESTIONS = [
  ['arrivee', 'Date d’arrivée souhaitée'],
  ['depart', 'Date de départ estimée'],
  ['telephone', 'Téléphone'],
  ['adresse', 'Adresse'],
  ['situation_emploi', 'Situation actuelle'],
  ['allocations', 'Allocations perçues'],
  ['societe_nom', 'Société : nom'],
  ['societe_site', 'Société : site'],
  ['siren', 'SIREN / SIRET'],
  ['societe_adresse', 'Société : adresse'],
  ['date_creation', 'Date de création'],
  ['date_lancement', 'Date de lancement commercial'],
  ['ca_2025', 'CA réel 2025'], ['ca_2026', 'CA prévu 2026'], ['ca_2029', 'CA prévu 2029'],
  ['res_2025', 'Résultat réel 2025'], ['res_2026', 'Résultat prévu 2026'], ['res_2029', 'Résultat prévu 2029'],
  ['autres_2025', 'Autres revenus/charges 2025'], ['autres_2026', 'Autres revenus/charges 2026'], ['autres_2029', 'Autres revenus/charges 2029'],
  ['formation', 'Formation'],
  ['parcours', 'Parcours professionnel'],
  ['q_pourquoi', 'Pourquoi créer plutôt que rester salarié'],
  ['q_valeur', 'Proposition de valeur'],
  ['q_talents', 'Talents'],
  ['q_risque', 'Rapport au risque'],
  ['q_cible', 'Cible'],
  ['q_validation', 'Validation du problème'],
  ['q_modele', 'Modèle économique'],
  ['q_impact', 'Dimension sociale ou écologique'],
  ['q_produit', 'Produit et clients'],
  ['q_concurrents', 'Concurrents'],
  ['q_ressources', 'Personnes et réseaux ressources'],
  ['q_historique', 'Historique et dates clés'],
  ['q_equipe', 'Besoin de constituer une équipe'],
  ['q_ambition', 'Ambition à terme'],
  ['formule', 'Formule envisagée'],
  ['duree', 'Durée envisagée'],
  ['accompagnement', 'Accompagnement souhaité'],
  ['besoins', 'Besoins précis'],
  ['equipe_service', 'Équipe de service'],
  ['spi', 'Dimension spirituelle'],
  ['charte', 'Engagement charte'],
  ['droit_image', 'Droit à l’image accepté'],
  ['signature', 'Signature (nom)'],
];

/** Organisation du document créé pour chaque dossier complet (titres de parties et questions complètes). */
const SECTIONS_DOC = [
  ['Vous et votre arrivée', [
    ['arrivee', 'Date d’arrivée souhaitée'], ['depart', 'Date de départ estimée'], ['telephone', 'Téléphone'], ['adresse', 'Adresse'],
    ['situation_emploi', 'Situation actuelle vis-à-vis de l’emploi'], ['allocations', 'Allocations perçues']]],
  ['Votre entreprise', [
    ['societe_nom', 'Nom de la société'], ['societe_site', 'Site internet'], ['siren', 'SIREN ou SIRET'], ['societe_adresse', 'Adresse de la société'],
    ['date_creation', 'Date de création'], ['date_lancement', 'Date de lancement commercial'], ['#chiffres', 'Chiffres (en euros)']]],
  ['Votre parcours', [['formation', 'Formation'], ['parcours', 'Parcours professionnel']]],
  ['Votre projet', [
    ['q_pourquoi', '1. Pourquoi créer votre entreprise plutôt que rester salarié ?'],
    ['q_valeur', '2. Votre proposition de valeur en deux phrases : quelle promesse portez-vous ?'],
    ['q_talents', '3. Quels talents vous font croire que votre projet trouvera sa place ?'],
    ['q_risque', '4. Comment vivriez-vous une période plus difficile que prévu ? Êtes-vous prêt à en assumer le risque ?'],
    ['q_cible', '5. Qui est votre cible ?'],
    ['q_validation', '6. Comment avez-vous validé le problème ? Combien de clients potentiels avez-vous interrogés ?'],
    ['q_modele', '7. Quel est votre modèle économique ?'],
    ['q_impact', '8. Votre projet a-t-il une dimension sociale ou écologique ? Comment ?'],
    ['q_produit', '9. Avez-vous un produit ou un service qui fonctionne, et de vrais clients (hors proches) ? Sinon, comment comptez-vous les trouver ?'],
    ['q_concurrents', '10. Quels concurrents connaissez-vous ?'],
    ['q_ressources', '11. Qui vous aide (équipe, associés, mentors, conseillers) ? Et quels réseaux pourraient vous aider ?'],
    ['q_historique', '12. L’historique du projet et ses dates clés sur les 2 dernières années'],
    ['q_equipe', '13. Aurez-vous besoin de constituer une équipe ?'],
    ['q_ambition', '14. Quelle est votre ambition à terme ?']]],
  ['Votre vie au cowork', [
    ['formule', 'Formule envisagée'], ['duree', 'Durée envisagée'], ['accompagnement', 'Accompagnement souhaité'], ['besoins', 'Besoins précis'],
    ['equipe_service', 'Équipe de service'], ['spi', 'Intérêt pour la dimension spirituelle catholique']]],
  ['Engagements', [
    ['charte', 'Engagement à respecter la charte du Cowork Magis'], ['droit_image', 'Autorisation et cession de droit à l’image'], ['signature', 'Signature']]],
];

// ================================================================

const COL_CANDIDATURE = ['Date', 'Prénom', 'Nom', 'E-mail', 'Téléphone', 'Date de naissance', 'Âge', 'Situation', 'Projet', 'Connu par', 'Suite donnée'];
const COL_CONTACT = ['Date', 'Prénom', 'Nom', 'E-mail', 'Projet', 'Message'];
const COL_AIDE = ['Date', 'Prénom', 'Nom', 'E-mail', 'Téléphone', 'Type d’aide', 'Domaines', 'Métier et parcours', 'Disponibilité', 'Message'];
const COL_DOSSIER = ['Jeton', 'Prénom', 'Nom', 'E-mail', 'Statut', 'Lien envoyé le', 'Mis à jour le', 'Envoyé le', 'Document']
  .concat(QUESTIONS.map((q) => q[1]), ['Réponses (technique)']);
const N_FIXES = 9; // colonnes avant les questions

/** Point d'entrée appelé par le site (fonctions Netlify). */
function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.cle !== CLE) return repondre({ ok: false, erreur: 'clé invalide' });
    if (d.type === 'contact') return repondre(traiterContact(d));
    if (d.type === 'candidature') return repondre(traiterCandidature(d));
    if (d.type === 'dossier') return repondre(traiterDossier(d));
    if (d.type === 'aide') return repondre(traiterAide(d));
    return repondre({ ok: false, erreur: 'type inconnu' });
  } catch (err) {
    console.error(err);
    return repondre({ ok: false, erreur: String(err) });
  }
}

// ----------------------------- Contact -----------------------------

function traiterContact(d) {
  onglet('Contacts', COL_CONTACT).appendRow([new Date(), d.prenom, d.nom, d.email, d.projet || '', d.message]);
  mailPersonne('contact', d);
  alerte('Nouvelle demande de contact : ' + d.prenom + ' ' + d.nom, 'Vous avez une nouvelle demande de contact',
    [['Prénom', d.prenom], ['Nom', d.nom], ['E-mail', d.email], ['Projet', d.projet], ['Message', d.message]],
    d, 'Re : votre message au Cowork Magis');
  return { ok: true };
}

// ------------------------- Proposer mon aide -------------------------

function traiterAide(d) {
  onglet('Aides', COL_AIDE).appendRow([new Date(), d.prenom, d.nom, d.email, d.telephone || '', d.aide, d.domaines || '', d.parcours, d.dispo || '', d.message || '']);
  mailPersonne('aide', d);
  alerte('Nouvelle proposition d’aide : ' + d.prenom + ' ' + d.nom, 'Quelqu’un propose son aide',
    [['Prénom', d.prenom], ['Nom', d.nom], ['E-mail', d.email], ['Téléphone', d.telephone], ['Type d’aide', d.aide],
      ['Domaines', d.domaines], ['Métier et parcours', d.parcours], ['Disponibilité', d.dispo], ['Message', d.message]],
    d, 'Votre proposition d’aide au Cowork Magis');
  return { ok: true };
}

// --------------------------- Candidature ---------------------------

function traiterCandidature(d) {
  const age = calculerAge(d.naissance);
  const dansLesCriteres = age !== null && age >= AGE_MIN && age <= AGE_MAX;
  let suite;

  if (dansLesCriteres) {
    const jeton = Utilities.getUuid().replace(/-/g, '');
    const lien = SITE + '/dossier/?d=' + jeton;
    const reponses = { telephone: d.telephone || '' };
    const ligne = [jeton, d.prenom, d.nom, d.email, 'À compléter', new Date(), '', '', '']
      .concat(QUESTIONS.map((q) => reponses[q[0]] || ''), [JSON.stringify(reponses)]);
    onglet('Dossiers', COL_DOSSIER).appendRow(ligne);
    mailPersonne('candidature', d, { lien: lien });
    suite = 'Lien du dossier envoyé';
  } else {
    mailPersonne('refus', d);
    suite = 'Hors critères (âge) : refus envoyé';
  }

  onglet('Candidatures', COL_CANDIDATURE).appendRow([
    new Date(), d.prenom, d.nom, d.email, d.telephone || '', d.naissance, age === null ? '' : age,
    d.situation, d.projet, d.connu || '', suite,
  ]);

  alerte(
    (dansLesCriteres ? 'Nouvelle candidature : ' : 'Candidature hors critères : ') + d.prenom + ' ' + d.nom,
    dansLesCriteres ? 'Vous avez une nouvelle candidature' : 'Nouvelle candidature hors critères (âge)',
    [['Prénom', d.prenom], ['Nom', d.nom], ['E-mail', d.email], ['Téléphone', d.telephone], ['Âge', age === null ? '?' : age + ' ans'],
      ['Situation', d.situation], ['Projet', d.projet], ['Connu par', d.connu], ['Suite', suite]],
    d, 'Votre candidature au Cowork Magis');
  return { ok: true, dansLesCriteres: dansLesCriteres };
}

function calculerAge(naissance) {
  const m = String(naissance || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const auj = new Date();
  let age = auj.getFullYear() - Number(m[1]);
  const mois = auj.getMonth() + 1, jour = auj.getDate();
  if (mois < Number(m[2]) || (mois === Number(m[2]) && jour < Number(m[3]))) age--;
  return age;
}

// ----------------------------- Dossier -----------------------------

function traiterDossier(d) {
  if (!/^[a-f0-9]{32}$/.test(String(d.jeton || ''))) return { ok: false, erreur: 'lien invalide' };
  const verrou = LockService.getScriptLock();
  verrou.waitLock(15000);
  try {
    const f = onglet('Dossiers', COL_DOSSIER);
    const cellule = f.getRange('A:A').createTextFinder(d.jeton).matchEntireCell(true).findNext();
    if (!cellule) return { ok: false, erreur: 'dossier introuvable' };
    const n = cellule.getRow();
    const ligne = f.getRange(n, 1, 1, COL_DOSSIER.length).getValues()[0];
    const identite = { prenom: ligne[1], nom: ligne[2], email: ligne[3] };
    let reponses = {};
    try { reponses = JSON.parse(ligne[COL_DOSSIER.length - 1] || '{}'); } catch (e) { reponses = {}; }
    const envoye = ligne[4] === 'Envoyé';

    if (d.action === 'charger') {
      return { ok: true, identite: identite, reponses: reponses, envoye: envoye, majLe: ligne[6] ? new Date(ligne[6]).toISOString() : '' };
    }
    if (envoye) return { ok: false, erreur: 'déjà envoyé', envoye: true };

    const nouvelles = d.reponses || {};
    QUESTIONS.forEach((q) => { if (q[0] in nouvelles) reponses[q[0]] = String(nouvelles[q[0]]).slice(0, 5000); });
    const maintenant = new Date();
    const statut = d.action === 'envoyer' ? 'Envoyé' : 'Brouillon';
    f.getRange(n, 5, 1, 4).setValues([[statut, ligne[5], maintenant, d.action === 'envoyer' ? maintenant : '']]);
    f.getRange(n, N_FIXES + 1, 1, QUESTIONS.length + 1)
      .setValues([QUESTIONS.map((q) => reponses[q[0]] || '').concat([JSON.stringify(reponses)])]);

    if (d.action === 'envoyer') {
      let urlDoc = '';
      try {
        urlDoc = creerDocument(identite, reponses, maintenant);
        f.getRange(n, 9).setValue(urlDoc);
      } catch (err) {
        console.error('Document non créé', err);
      }
      mailPersonne('dossier', identite);
      alerte('Dossier complet reçu : ' + identite.prenom + ' ' + identite.nom, 'Un dossier de candidature est complet',
        [['Prénom', identite.prenom], ['Nom', identite.nom], ['E-mail', identite.email]]
          .concat(urlDoc ? [['Document', urlDoc]] : [])
          .concat(QUESTIONS.map((q) => [q[1], reponses[q[0]]])),
        identite, 'Votre dossier de candidature au Cowork Magis',
        urlDoc || (SpreadsheetApp.getActiveSpreadsheet().getUrl() + '#gid=' + f.getSheetId() + '&range=A' + n),
        urlDoc ? 'Ouvrir le document du dossier' : '');
    }
    return { ok: true, majLe: maintenant.toISOString() };
  } finally {
    verrou.releaseLock();
  }
}

// ----------------------- Document du dossier -----------------------

/** Crée un Google Doc avec les questions et les réponses, le range dans le Drive et renvoie son adresse. */
function creerDocument(p, r, date) {
  const INDIGO = '#1F1952', ROSE = '#B31E56', GRIS = '#55546B';
  const jour = Utilities.formatDate(date, 'Europe/Paris', 'dd/MM/yyyy');
  const doc = DocumentApp.create('Dossier de candidature – ' + p.prenom + ' ' + String(p.nom).toUpperCase() + ' – ' + jour);
  const corps = doc.getBody();
  corps.setMarginTop(56).setMarginBottom(56).setMarginLeft(64).setMarginRight(64);
  const style = (el, taille, couleur, gras) => { el.editAsText().setFontFamily('Arial').setFontSize(taille).setForegroundColor(couleur).setBold(!!gras); return el; };

  style(corps.appendParagraph('COWORK MAGIS · DOSSIER DE CANDIDATURE'), 9, ROSE, true);
  style(corps.appendParagraph(p.prenom + ' ' + p.nom).setHeading(DocumentApp.ParagraphHeading.TITLE), 26, INDIGO, true);
  style(corps.appendParagraph(p.email + '  ·  dossier envoyé le ' + jour), 10, GRIS, false);
  style(corps.appendParagraph('Document confidentiel : réservé à l’équipe de direction et au comité de pilotage du Cowork Magis.'), 9, GRIS, false).editAsText().setItalic(true);

  SECTIONS_DOC.forEach(function (s) {
    style(corps.appendParagraph(s[0]).setHeading(DocumentApp.ParagraphHeading.HEADING1), 16, INDIGO, true)
      .setSpacingBefore(18).setSpacingAfter(6);
    s[1].forEach(function (q) {
      if (q[0] === '#chiffres') {
        style(corps.appendParagraph(q[1]), 10.5, INDIGO, true).setSpacingBefore(8);
        const t = corps.appendTable([
          ['', 'Réel 2025', 'Prévu 2026', 'Prévu 2029'],
          ['Chiffre d’affaires', r.ca_2025 || '', r.ca_2026 || '', r.ca_2029 || ''],
          ['Résultat', r.res_2025 || '', r.res_2026 || '', r.res_2029 || ''],
          ['Autres revenus ou charges hors projet', r.autres_2025 || '', r.autres_2026 || '', r.autres_2029 || ''],
        ]);
        t.setBorderColor('#D9D6EA');
        for (let i = 0; i < t.getNumRows(); i++) {
          for (let j = 0; j < 4; j++) {
            const c = t.getCell(i, j);
            c.editAsText().setFontFamily('Arial').setFontSize(10).setForegroundColor(i === 0 || j === 0 ? INDIGO : '#1C1B2E').setBold(i === 0 || j === 0);
            if (i === 0) c.setBackgroundColor('#F6F5FB');
          }
        }
        return;
      }
      style(corps.appendParagraph(q[1]), 10.5, INDIGO, true).setSpacingBefore(8).setSpacingAfter(2);
      const rep = r[q[0]] ? String(r[q[0]]).replace(/^(\d{4})-(\d{2})-(\d{2})$/, '$3/$2/$1') : '—';
      style(corps.appendParagraph(rep), 10.5, r[q[0]] ? '#1C1B2E' : GRIS, false).setSpacingAfter(4).setLineSpacing(1.15);
    });
  });
  doc.saveAndClose();

  const fichier = DriveApp.getFileById(doc.getId());
  fichier.moveTo(dossierDrive());
  return doc.getUrl();
}

function dossierDrive() {
  if (DOSSIER_DRIVE) return DriveApp.getFolderById(DOSSIER_DRIVE);
  const nom = 'Dossiers de candidature – Cowork Magis';
  const existants = DriveApp.getFoldersByName(nom);
  return existants.hasNext() ? existants.next() : DriveApp.createFolder(nom);
}

// ------------------------------ E-mails ------------------------------

function mailPersonne(modeleNom, d, extra) {
  const m = TEXTES[modeleNom];
  const lienDossier = (extra && extra.lien) || '';
  const remplir = (s) => s.replace(/\{prenom\}/g, d.prenom || '').replace(/\{lien\}/g, lienDossier);
  const lienBouton = m.bouton ? (m.bouton.lien === '{lien}' ? lienDossier : SITE + m.bouton.lien) : '';
  MailApp.sendEmail({
    to: d.email,
    subject: m.sujet,
    body: [remplir(m.titre)].concat(m.paragraphes.map(remplir), lienDossier ? [lienDossier] : [], ['', 'L’équipe du Cowork Magis', '12 rue d’Assas, Paris 6e']).join('\n\n'),
    htmlBody: gabarit({
      surtitre: m.surtitre,
      titre: remplir(m.titre),
      corps: m.paragraphes.map((p) => '<p style="margin:0 0 16px">' + echapper(remplir(p)) + '</p>').join(''),
      bouton: m.bouton ? { texte: m.bouton.texte, lien: lienBouton } : null,
      note: m.note || '',
      signature: true,
    }),
    name: EXPEDITEUR,
    replyTo: REPONDRE_A,
  });
}

function alerte(sujet, titre, details, personne, sujetReponse, lienSuivi, texteLien) {
  const suivi = lienSuivi || SpreadsheetApp.getActiveSpreadsheet().getUrl();
  MailApp.sendEmail({
    to: EQUIPE,
    subject: sujet,
    body: details.map((x) => x[0] + ' : ' + (x[1] || '—')).join('\n') + '\n\nSuivi : ' + suivi,
    htmlBody: gabarit({
      surtitre: 'Site du cowork',
      titre: titre,
      corps: tableau(details),
      bouton: { texte: 'Répondre à ' + personne.prenom, lien: 'mailto:' + personne.email + '?subject=' + encodeURIComponent(sujetReponse) },
      lienSecondaire: { texte: texteLien || 'Voir dans le Google Sheet', lien: suivi },
    }),
    name: 'Site du Cowork Magis',
    replyTo: personne.email,
  });
}

// ------------------------------ Outils ------------------------------

/** Onglet du Sheet (créé avec ses titres s'il n'existe pas). */
function onglet(nom, colonnes) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let f = ss.getSheetByName(nom);
  if (!f) {
    f = ss.insertSheet(nom);
    f.appendRow(colonnes);
    f.getRange(1, 1, 1, colonnes.length).setFontWeight('bold');
    f.setFrozenRows(1);
  }
  return f;
}

function repondre(objet) {
  return ContentService.createTextOutput(JSON.stringify(objet)).setMimeType(ContentService.MimeType.JSON);
}

/** Tableau des réponses (alertes à l'équipe). */
function tableau(lignes) {
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:0 0 8px">'
    + lignes.map((l) => '<tr><td style="padding:10px 12px 10px 0;border-bottom:1px solid #E6E4F0;color:#55546B;font-size:13px;width:38%;vertical-align:top">' + echapper(l[0])
      + '</td><td style="padding:10px 0;border-bottom:1px solid #E6E4F0;color:#1C1B2E;font-size:15px;vertical-align:top">' + echapper(l[1] === undefined || l[1] === null || l[1] === '' ? '—' : l[1]).replace(/\n/g, '<br>') + '</td></tr>').join('')
    + '</table>';
}

/** Mise en page des e-mails, aux couleurs du site. */
function gabarit(o) {
  const police = "Manrope,'Segoe UI',Helvetica,Arial,sans-serif";
  const texte = "'Fira Sans','Segoe UI',Helvetica,Arial,sans-serif";
  return '<!DOCTYPE html><html lang="fr"><body style="margin:0;padding:0;background:#F6F5FB">'
    + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F6F5FB"><tr><td align="center" style="padding:32px 16px">'
    + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#FFFFFF;border-radius:16px;overflow:hidden">'
    + '<tr><td style="padding:24px 32px;background:#FFFFFF;border-bottom:3px solid #312783"><img src="' + SITE + '/medias/2025/09/cropped-Design-sans-titre-1.png" width="96" alt="Cowork Magis" style="display:block;border:0;height:auto"></td></tr>'
    + '<tr><td style="padding:36px 32px 32px;background:#1F1952">'
    + '<p style="margin:0 0 10px;font-family:' + texte + ';font-size:14px;font-weight:600;color:#00AFCB">' + echapper(o.surtitre) + '</p>'
    + '<h1 style="margin:0;font-family:' + police + ';font-size:28px;line-height:1.2;font-weight:800;color:#FFFFFF">' + echapper(o.titre) + '</h1>'
    + '</td></tr>'
    + '<tr><td style="padding:32px;font-family:' + texte + ';font-size:16px;line-height:1.6;color:#1C1B2E">' + o.corps
    + (o.bouton ? '<table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0 8px"><tr><td style="border-radius:999px;background:#B31E56">'
      + '<a href="' + o.bouton.lien + '" style="display:inline-block;padding:13px 28px;font-family:' + police + ';font-size:15px;font-weight:700;color:#FFFFFF;text-decoration:none;border-radius:999px">' + echapper(o.bouton.texte) + '</a></td></tr></table>' : '')
    + (o.note ? '<p style="margin:12px 0 0;font-size:13px;color:#55546B">' + echapper(o.note) + '</p>' : '')
    + (o.lienSecondaire ? '<p style="margin:16px 0 0;font-size:14px"><a href="' + o.lienSecondaire.lien + '" style="color:#006B7F">' + echapper(o.lienSecondaire.texte) + ' →</a></p>' : '')
    + (o.signature ? '<p style="margin:28px 0 0;font-family:' + police + ';font-weight:700;color:#312783">L’équipe du Cowork Magis</p>' : '')
    + '</td></tr>'
    + '<tr><td style="padding:20px 32px;background:#F6F5FB;font-family:' + texte + ';font-size:13px;line-height:1.5;color:#55546B">'
    + 'Cowork Magis · La pépinière jésuite des jeunes professionnels<br>12 rue d’Assas, 75006 Paris · <a href="' + SITE + '" style="color:#006B7F">' + SITE.replace(/^https?:\/\//, '') + '</a>'
    + '</td></tr>'
    + '</table></td></tr></table></body></html>';
}

function echapper(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/**
 * À lancer depuis l'éditeur (▶ Exécuter) après chaque copie du code : demande les autorisations,
 * crée les onglets et envoie un message de contact de test à l'équipe.
 */
function tester() {
  onglet('Candidatures', COL_CANDIDATURE);
  onglet('Dossiers', COL_DOSSIER);
  onglet('Aides', COL_AIDE);
  dossierDrive(); // crée le dossier Drive s'il n'existe pas (et demande l'autorisation Drive)
  DocumentApp.getActiveDocument; // demande l'autorisation Google Docs
  traiterContact({
    prenom: 'Test', nom: 'Cowork', email: EQUIPE.split(',')[0].trim(), projet: '',
    message: 'Ceci est un test du script de suivi. Vous pouvez supprimer cette ligne.',
  });
}
