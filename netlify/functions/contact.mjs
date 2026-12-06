// Formulaire de contact : l'enregistre dans Netlify Forms (comme avant) et, si SUIVI_URL est réglé,
// l'envoie au script Google de suivi (Sheet + accusé de réception + alerte à l'équipe).
import { envoyerAuSuivi } from '../lib/suivi.mjs';

const retour = (chemin) => new Response(null, { status: 303, headers: { Location: chemin } });

export default async (req) => {
  if (req.method !== 'POST') return new Response('Méthode non autorisée', { status: 405 });
  let r;
  try { r = await req.formData(); } catch { return retour('/contact/?erreur=1'); }
  const v = (k) => String(r.get(k) ?? '').trim();
  if (v('site_web')) return retour('/merci/'); // piège à robots
  const d = { prenom: v('prenom'), nom: v('nom'), email: v('email'), projet: v('projet'), message: v('message').slice(0, 3000) };
  if (!d.prenom || !d.nom || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email) || !d.message) return retour('/contact/?erreur=1');

  let recu = false;
  try { recu = await envoyerAuSuivi('contact', d); } catch (e) { console.error(e); }

  // Copie dans Netlify Forms (onglet Forms du projet), avec ses notifications par e-mail.
  try {
    const base = process.env.URL || new URL(req.url).origin;
    const rep = await fetch(`${base}/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ 'form-name': 'contact', ...d }).toString(),
      signal: AbortSignal.timeout(15000),
    });
    if (rep.ok) recu = true;
  } catch (e) { console.error('Netlify Forms', e); }

  return retour(recu ? '/merci/' : '/contact/?erreur=1');
};

export const config = { path: '/api/contact' };
