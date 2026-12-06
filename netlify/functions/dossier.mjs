// Dossier de candidature en ligne : relaie au script Google les demandes de la page /dossier/
// (charger le dossier, enregistrer un brouillon, envoyer le dossier).
import { appelerSuivi } from '../lib/suivi.mjs';

const json = (objet, status = 200) =>
  new Response(JSON.stringify(objet), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

export default async (req) => {
  if (req.method !== 'POST') return json({ ok: false, erreur: 'Méthode non autorisée' }, 405);
  let d;
  try { d = await req.json(); } catch { return json({ ok: false, erreur: 'Requête invalide' }, 400); }
  const jeton = String(d.jeton || '');
  if (!/^[a-f0-9]{32}$/.test(jeton)) return json({ ok: false, erreur: 'Ce lien n’est pas valide.' }, 400);
  if (!['charger', 'enregistrer', 'envoyer'].includes(d.action)) return json({ ok: false, erreur: 'Action inconnue' }, 400);
  const reponses = {};
  if (d.reponses && typeof d.reponses === 'object') {
    for (const [k, v] of Object.entries(d.reponses).slice(0, 100)) {
      if (/^[a-z0-9_]{1,40}$/.test(k)) reponses[k] = String(v ?? '').slice(0, 5000);
    }
  }
  try {
    const r = await appelerSuivi({ type: 'dossier', action: d.action, jeton, reponses });
    return json(r, r.ok ? 200 : (r.envoye ? 409 : 502));
  } catch (e) {
    console.error(e);
    return json({ ok: false, erreur: 'Le serveur ne répond pas, réessayez dans un instant.' }, 502);
  }
};

export const config = { path: '/api/dossier' };
