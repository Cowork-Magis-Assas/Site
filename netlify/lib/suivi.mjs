// Envoi d'une demande (candidature ou contact) au script Google de suivi :
// il l'ajoute au Google Sheet, écrit à la personne et prévient l'équipe.
// Réglages Netlify (Project configuration → Environment variables) :
//   SUIVI_URL : adresse « Application Web » du script Google (…/exec)
//   SUIVI_CLE : le même mot de passe que CLE dans le script
export async function envoyerAuSuivi(type, donnees) {
  const url = process.env.SUIVI_URL;
  if (!url) return false; // pas encore branché : on ne fait rien
  const rep = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ cle: process.env.SUIVI_CLE || '', type, ...donnees }),
    redirect: 'follow',
    signal: AbortSignal.timeout(20000),
  });
  const texte = await rep.text();
  let j = {};
  try { j = JSON.parse(texte); } catch { /* réponse non JSON */ }
  if (!rep.ok || !j.ok) throw new Error(`Suivi Google : ${rep.status} ${texte.slice(0, 200)}`);
  return true;
}

// Variante qui renvoie la réponse du script (pour le dossier : charger, enregistrer, envoyer).
export async function appelerSuivi(donnees) {
  const url = process.env.SUIVI_URL;
  if (!url) return { ok: false, erreur: 'suivi non branché' };
  const rep = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ cle: process.env.SUIVI_CLE || '', ...donnees }),
    redirect: 'follow',
    signal: AbortSignal.timeout(25000),
  });
  const texte = await rep.text();
  try { return JSON.parse(texte); } catch { return { ok: false, erreur: `réponse inattendue (${rep.status})` }; }
}
