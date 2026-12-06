// Formulaire « Proposer mon aide » (page Nous soutenir) : envoyé au script Google de suivi
// (onglet « Aides » du Sheet, remerciement à la personne, alerte à l'équipe).
import { envoyerAuSuivi } from '../lib/suivi.mjs';

const json = (ok, message, status = 200) =>
  new Response(JSON.stringify(message ? { ok, message } : { ok }), { status, headers: { 'Content-Type': 'application/json' } });

export default async (req) => {
  if (req.method !== 'POST') return json(false, 'Méthode non autorisée', 405);
  let r;
  try { r = await req.formData(); } catch { return json(false, 'Requête invalide', 400); }
  const v = (k, max = 2000) => String(r.get(k) ?? '').trim().slice(0, max);
  if (v('site_web') || (v('debut') && Date.now() / 1000 - Number(v('debut')) < 3)) return json(true); // robots
  const d = {
    prenom: v('prenom', 100), nom: v('nom', 100), email: v('email', 200), telephone: v('telephone', 50),
    aide: v('aide', 300), domaines: v('domaines', 500), parcours: v('parcours'), dispo: v('dispo', 100), message: v('message', 3000),
  };
  if (!d.prenom || !d.nom || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email) || !d.aide || !d.parcours) {
    return json(false, 'Il manque une réponse obligatoire, ou l’adresse e-mail n’est pas valide.', 400);
  }
  try {
    const recu = await envoyerAuSuivi('aide', d);
    if (!recu) return json(false, 'Le formulaire n’est pas encore activé. Écrivez-nous depuis la page Contact.', 503);
  } catch (e) {
    console.error(e);
    return json(false, 'Votre proposition n’a pas pu être envoyée. Réessayez dans un instant, ou écrivez-nous depuis la page Contact.', 502);
  }
  return json(true);
};

export const config = { path: '/api/aide' };
