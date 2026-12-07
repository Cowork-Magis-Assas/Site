// Parties dynamiques des pages, générées à partir des contenus (src/content).
// Le balisage reprend exactement celui de l'ancien thème WordPress pour garder le même style.
import { projets, actuelles, alumni, equipe, rendezVous, postsLinkedin, chiffres, esc, monogramme, estCarre } from './data.js';

// Ancre de chaque carte (ex. /startups/#projet-propyo), utilisée par le tableau des fiches projets.
export const ancreProjet = (nom) => 'projet-' + String(nom).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function carteProjet(p, niveau = 'h3') {
  const logo = p.logo
    ? `<span class="cm-trombi__logo${estCarre(p.logo) ? '' : ' cm-trombi__logo--large'}"><img src="${esc(p.logo)}" alt="" loading="lazy" decoding="async"></span>`
    : monogramme(p.nom);
  let titre = esc(p.nom);
  if (p.lien) {
    titre = `<a class="cm-trombi__lien" href="${esc(p.lien)}" target="_blank" rel="noopener noreferrer">${titre}<span class="cm-trombi__fleche" aria-hidden="true">↗</span><span class="screen-reader-text"> (site web, nouvel onglet)</span></a>`;
  }
  const meta = [];
  if (p.secteur) meta.push(esc(p.secteur));
  if (p.depuis) meta.push(esc((p.au_cowork ? 'depuis ' : 'promo ') + p.depuis));
  let h = `<li id="${ancreProjet(p.nom)}" class="cm-trombi__carte${p.au_cowork ? ' cm-trombi__carte--au-cowork' : ' cm-trombi__carte--alumni'}${p.lien ? ' cm-trombi__carte--lien' : ''}">`;
  h += `<div class="cm-trombi__haut">${logo}`;
  if (p.au_cowork) h += '<span class="cm-trombi__statut">au cowork</span>';
  h += '</div>';
  h += `<${niveau} class="cm-trombi__nom">${titre}</${niveau}>`;
  if (meta.length) h += `<p class="cm-trombi__meta">${meta.join('<span aria-hidden="true"> · </span>')}</p>`;
  if (p.proposition) h += `<p class="cm-trombi__proposition">${esc(p.proposition)}</p>`;
  return h + '</li>';
}
const grille = (liste) => `<ul class="cm-trombi__grille">${liste.map((p) => carteProjet(p)).join('')}</ul>`;

export function TROMBI() {
  let h = '<div class="cm-trombi cm-trombi--complet">';
  h += '<div class="cm-trombi__onglets" role="tablist" aria-label="Projets" hidden>';
  h += `<button type="button" role="tab" id="cm-onglet-actuelles" aria-controls="au-cowork" aria-selected="true">Au cowork <span>${actuelles.length}</span></button>`;
  h += `<button type="button" role="tab" id="cm-onglet-alumni" aria-controls="alumni" aria-selected="false" tabindex="-1">Alumni <span>${alumni.length}</span></button>`;
  h += '</div>';
  h += `<section id="au-cowork" class="cm-trombi__section" role="tabpanel" aria-labelledby="cm-onglet-actuelles"><h2 class="cm-trombi__titre">Au cowork en ce moment</h2>${grille(actuelles)}</section>`;
  if (alumni.length) {
    h += `<section id="alumni" class="cm-trombi__section" role="tabpanel" aria-labelledby="cm-onglet-alumni"><h2 class="cm-trombi__titre">Ils ont grandi ici</h2>${grille(alumni)}</section>`;
  }
  return h + '</div>';
}

export function DEFILE() {
  const liste = [...actuelles].sort((a, b) => Number(!!b.logo) - Number(!!a.logo));
  if (!liste.length) return '';
  const puces = liste
    .map((p) => {
      let logo;
      if (p.logo) {
        const carre = estCarre(p.logo);
        logo = `<span class="cm-defile__logo${carre ? '' : ' cm-defile__logo--large'}"><img src="${esc(p.logo)}" alt="" loading="eager" decoding="async"></span>`;
      } else {
        logo = monogramme(p.nom, 'cm-defile__mono');
      }
      return `<li class="cm-defile__puce">${logo}<span class="cm-defile__texte"><span class="cm-defile__nom">${esc(p.nom)}</span>${p.secteur ? `<span class="cm-defile__secteur">${esc(p.secteur)}</span>` : ''}</span></li>`;
    })
    .join('');
  return `<div class="cm-defile" role="region" aria-label="Projets présents au cowork"><div class="cm-defile__piste"><ul class="cm-defile__liste">${puces}</ul><ul class="cm-defile__liste" aria-hidden="true">${puces}</ul></div></div>`;
}

const GROUPES = { equipe: 'L’équipe', ca: 'Le conseil d’administration', mentors: 'Les mentors' };
export function EQUIPE() {
  const anneaux = ['turquoise', 'indigo', 'rose', 'jaune'];
  let h = '<div class="cm-trombi cm-trombi--equipe">';
  for (const [cle, libelle] of Object.entries(GROUPES)) {
    const liste = equipe.filter((m) => (GROUPES[m.groupe] ? m.groupe : 'equipe') === cle);
    if (!liste.length && cle === 'mentors') continue; // section masquée tant qu'aucun mentor n'est saisi
    h += `<section id="${cle}" class="cm-trombi__section cm-equipe__section"><h2 class="cm-trombi__titre">${libelle}</h2>`;
    if (cle === 'mentors') h += '<p class="cm-equipe__intro">Entrepreneurs, juristes, experts-comptables, spécialistes du marketing… Des professionnels bénévoles que nous mobilisons selon les besoins de chaque projet.</p>';
    if (cle === 'ca' && liste.some((m) => m.comite)) h += '<p class="cm-equipe__intro">Il veille aux orientations du cowork. Une partie de ses membres forme le comité de candidatures, qui rencontre chaque projet avant son arrivée.</p>';
    h += '<ul class="cm-equipe">';
    liste.forEach((m, n) => {
      const photo = m.photo
        ? `<img src="${esc(m.photo)}" alt="" class="cm-equipe__photo" loading="lazy" decoding="async">`
        : monogramme(String(m.nom).replace(/^(P\.|Sr|Fr\.)\s+/u, ''), 'cm-equipe__photo');
      h += `<li class="cm-equipe__personne cm-equipe__personne--${anneaux[n % 4]}"><span class="cm-equipe__cadre">${photo}</span>`;
      h += `<h3 class="cm-equipe__nom">${esc(m.nom)}</h3>`;
      if (m.role) h += `<p class="cm-equipe__role">${esc(m.role).replace(/\n/g, '<br>\n')}</p>`;
      if (m.comite) h += '<p class="cm-equipe__badge">Comité de candidatures</p>';
      h += '</li>';
    });
    h += '</ul></section>';
  }
  return h + '</div>';
}

const FAMILLES = { entre: 'Entre entrepreneurs', pro: 'Côté pro', spi: 'Côté spi' };
const JOURS = { lundi: 'Lundi', mardi: 'Mardi', mercredi: 'Mercredi', jeudi: 'Jeudi', vendredi: 'Vendredi' };
export function MOISTYPE() {
  let n = 0;
  let h = '<div class="cm-cal"><ul class="cm-cal__legende">';
  for (const [cle, lib] of Object.entries(FAMILLES)) h += `<li class="cm-cal__legende-item cm-cal--${cle}">${lib}</li>`;
  h += '</ul><div class="cm-cal__grille" role="table" aria-label="Un mois type au cowork">';
  h += '<div class="cm-cal__ligne cm-cal__entete" role="row"><span class="cm-cal__sem" role="columnheader"></span>';
  for (const j of Object.values(JOURS)) h += `<span class="cm-cal__jour" role="columnheader">${j}</span>`;
  h += '</div>';
  for (let s = 1; s <= 4; s++) {
    h += `<div class="cm-cal__ligne" role="row"><span class="cm-cal__sem" role="rowheader">Semaine ${s}</span>`;
    for (const [jc, jl] of Object.entries(JOURS)) {
      h += `<div class="cm-cal__case" role="cell"><span class="cm-cal__jour-mobile">${jl}</span>`;
      for (const r of rendezVous) {
        if ((r.semaine === 'toutes' || String(r.semaine) === String(s)) && r.jour === jc) {
          const id = `cm-rdv-${++n}`;
          h += `<div class="cm-cal__rdv cm-cal--${esc(r.famille)}"><button type="button" class="cm-cal__nom" aria-describedby="${id}" aria-expanded="false">${esc(r.nom)}</button>`;
          h += `<span class="cm-cal__detail" id="${id}" role="tooltip"><strong>${esc(r.frequence)} · ${FAMILLES[r.famille] ?? ''}</strong>${esc(r.detail)}</span></div>`;
        }
      }
      h += '</div>';
    }
    h += '</div>';
  }
  h += '</div><p class="cm-cal__aussi"><strong>Et selon vos besoins :</strong> un mentor ou une équipe d’entraide (BAT) pour débloquer une étape de votre projet, et un accompagnement ignatien sur demande.</p></div>';
  return h;
}

const dateFr = (d) => {
  const t = new Date(d);
  return isNaN(t) ? '' : t.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
};
function linkedin(nombre) {
  const posts = postsLinkedin.slice(0, nombre);
  const page = 'https://www.linkedin.com/company/cowork-magis/';
  if (!posts.length) {
    return `<p class="cm-linkedin__vide"><a href="${page}" target="_blank" rel="noopener noreferrer">Suivez nos actualités sur LinkedIn ↗</a></p>`;
  }
  const cartes = posts
    .map((p) => {
      const img = p.image ? `<span class="cm-linkedin__image"><img src="${esc(p.image)}" alt="" loading="lazy" decoding="async"></span>` : '';
      return `<li class="cm-linkedin__post${p.image ? '' : ' cm-linkedin__post--texte'}"><a href="${esc(p.lien || page)}" target="_blank" rel="noopener noreferrer">${img}<span class="cm-linkedin__corps"><time datetime="${esc(p.date)}">${dateFr(p.date)}</time><span class="cm-linkedin__texte">${esc(p.texte)}</span><span class="cm-linkedin__suite">Lire sur LinkedIn ↗</span></span></a></li>`;
    })
    .join('');
  return `<ul class="cm-linkedin cm-linkedin--${nombre}">${cartes}</ul>`;
}
export const LINKEDIN3 = () => linkedin(3);
export const LINKEDIN6 = () => linkedin(6);

export function CONTACT() {
  // Formulaire caché : sert seulement à déclarer « contact » à Netlify Forms (la fonction /api/contact y recopie chaque message).
  return `<form name="contact" data-netlify="true" netlify-honeypot="site_web" hidden><input name="prenom"><input name="nom"><input name="email"><input name="projet"><textarea name="message"></textarea><input name="site_web"></form>
<form class="cm-contact-form" method="POST" action="/api/contact">
<p class="cm-cand__piege" aria-hidden="true"><label>Site web <input type="text" name="site_web" tabindex="-1" autocomplete="off"></label></p>
<div class="cm-cand__duo">
<label class="cm-cand__champ"><span>Prénom</span><input type="text" name="prenom" autocomplete="given-name" required></label>
<label class="cm-cand__champ"><span>Nom</span><input type="text" name="nom" autocomplete="family-name" required></label>
</div>
<label class="cm-cand__champ"><span>Adresse e-mail</span><input type="email" name="email" autocomplete="email" required></label>
<label class="cm-cand__champ"><span>Projet professionnel <em>facultatif</em></span><input type="text" name="projet"></label>
<label class="cm-cand__champ"><span>Message</span><textarea name="message" rows="6" required></textarea></label>
<div class="wp-block-buttons"><div class="wp-block-button"><button type="submit" class="wp-block-button__link has-base-color has-rose-texte-background-color has-text-color has-background wp-element-button">Envoyer</button></div></div>
</form>`;
}

export function CARTE() {
  // 12 rue d'Assas, 75006 Paris (OpenStreetMap, sans cookie ni clé)
  return `<div class="cm-carte"><iframe title="Plan d’accès : 12 rue d’Assas, 75006 Paris" src="https://www.openstreetmap.org/export/embed.html?bbox=2.3232%2C48.8470%2C2.3332%2C48.8520&amp;layer=mapnik&amp;marker=48.84950%2C2.32827" loading="lazy"></iframe><p><a href="https://www.openstreetmap.org/?mlat=48.84950&amp;mlon=2.32827#map=17/48.84950/2.32827" target="_blank" rel="noopener noreferrer">Ouvrir le plan en grand ↗</a></p></div>`;
}

export const remplacerChiffres = (html) =>
  html.replace(/\{\{actuelles\}\}/g, chiffres.actuelles).replace(/\{\{toutes\}\}/g, chiffres.toutes).replace(/\{\{depuis\}\}/g, chiffres.depuis);

// Contenu d'une page : fragment HTML (src/fragments) dont les repères <!--CM:XXX--> sont remplacés
// par les parties générées depuis les contenus.
const fragments = import.meta.glob('../fragments/*.html', { query: '?raw', import: 'default', eager: true });
const parties = { TROMBI, DEFILE, EQUIPE, MOISTYPE, LINKEDIN3, LINKEDIN6, CONTACT, CARTE };
export const pageHtml = (nom) =>
  remplacerChiffres(fragments[`../fragments/${nom}.html`]).replace(/<!--CM:(\w+)-->/g, (_, cle) => (parties[cle] ? parties[cle]() : ''));
