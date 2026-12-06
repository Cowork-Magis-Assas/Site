// Formulaire « Candidater » : vérifie les réponses, les envoie au script Google de suivi (Sheet + e-mails)
// si SUIVI_URL est réglé, et les transmet au Google Form du cowork sauf si GOOGLE_FORM vaut « non ».
import { envoyerAuSuivi } from '../lib/suivi.mjs';
// Correspondance relevée le 28/10/2026 (identifiants « entry.… » et valeurs exactes des choix).
const GFORM = 'https://docs.google.com/forms/d/e/1FAIpQLSeoceWZ-nuGbF9zqiF7GaGNAuCwh7BZqH-fXXzTpmXTwyOWpw/formResponse';
const C = {
  prenom: 'entry.918994302',
  nom: 'entry.1806485518',
  email: 'entry.1020219916',
  telephone: 'entry.984486116',
  naissance: 'entry.162259396',
  situation: 'entry.546918573',
  projet: 'entry.2073098752',
  connu: 'entry.1340501738',
};
const SITUATIONS = {
  'Je suis freelance': 'Je suis freelance ✍🏻',
  'Je me lance en tant qu’entrepreneur': 'Je me lance en tant qu’entrepreneur 🏃🏻',
  'Je suis déjà lancé·e': 'Je suis déjà lancé 😁',
  'Je suis salarié·e': 'Je suis salarié 🤑',
};
const CONNUS = {
  'Famille': 'Famille',
  'Des amis ou amis d’amis': "Par des amis ou amis d'amis",
  'Les réseaux sociaux': 'Réseaux sociaux',
  'Un réseau d’entrepreneurs': "Par un réseau d'entrepreneurs",
  'Des réseaux ou lieux jésuites': 'Réseaux ou lieux jésuites',
  'Des coworkers ou anciens coworkers': 'Par des Coworkers ou anciens Coworkers',
  'Une paroisse parisienne': 'Par une paroisse parisienne',
  'Un réseau de jeunes pros catholiques': 'Par un réseau de jeunes pro catholiques',
};
const json = (ok, message, status = 200) =>
  new Response(JSON.stringify(message ? { ok, message } : { ok }), { status, headers: { 'Content-Type': 'application/json' } });

export default async (req) => {
  if (req.method !== 'POST') return json(false, 'Méthode non autorisée', 405);
  let r;
  try { r = await req.formData(); } catch { return json(false, 'Requête invalide', 400); }
  const v = (k) => String(r.get(k) ?? '').trim();

  // Piège à robots : champ invisible rempli, ou formulaire envoyé en moins de 3 secondes.
  if (v('site_web') || (v('debut') && Date.now() / 1000 - Number(v('debut')) < 3)) return json(true);

  const prenom = v('prenom'), nom = v('nom'), email = v('email'), tel = v('telephone');
  const naiss = v('naissance'), situ = v('situation'), projet = v('projet').slice(0, 600), connu = v('connu'), autre = v('connu_autre');
  const d = naiss.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!prenom || !nom || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !d || !SITUATIONS[situ] || !projet) {
    return json(false, 'Il manque une réponse obligatoire, ou l’adresse e-mail n’est pas valide.', 400);
  }
  const corps = new URLSearchParams({
    [C.prenom]: prenom, [C.nom]: nom, [C.email]: email, [C.telephone]: tel,
    [`${C.naissance}_year`]: d[1], [`${C.naissance}_month`]: String(Number(d[2])), [`${C.naissance}_day`]: String(Number(d[3])),
    [C.situation]: SITUATIONS[situ], [C.projet]: projet,
  });
  if (CONNUS[connu]) corps.set(C.connu, CONNUS[connu]);
  else if (connu === 'autre' && autre) { corps.set(C.connu, '__other_option__'); corps.set(`${C.connu}.other_option_response`, autre); }

  const versGoogleForm = (process.env.GOOGLE_FORM || 'oui').toLowerCase() !== 'non';
  let recu = false;
  try {
    recu = await envoyerAuSuivi('candidature', {
      prenom, nom, email, telephone: tel, naissance: naiss, situation: situ, projet,
      connu: connu === 'autre' ? autre : connu,
    });
  } catch (e) {
    console.error(e);
    if (!versGoogleForm) {
      return json(false, 'Votre demande n’a pas pu être envoyée. Réessayez dans un instant, ou écrivez-nous depuis la page Contact.', 502);
    }
  }
  if (versGoogleForm) {
    try {
      const rep = await fetch(GFORM, { method: 'POST', body: corps, signal: AbortSignal.timeout(15000) });
      if (rep.status !== 200) throw new Error(String(rep.status));
      recu = true;
    } catch (e) {
      console.error('Envoi au Google Form impossible', e);
    }
  }
  if (!recu) return json(false, 'Votre demande n’a pas pu être envoyée. Réessayez dans un instant, ou écrivez-nous depuis la page Contact.', 502);
  return json(true);
};

export const config = { path: '/api/candidature' };
