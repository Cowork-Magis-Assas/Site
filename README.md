# Site du Cowork Magis

Site statique (Astro), hébergé sur Netlify, avec une administration (Decap CMS) pour modifier les contenus sans toucher au code. Il remplace le site WordPress : même design, mêmes pages, mêmes adresses.

## Modifier le contenu (Pauline)

Allez sur **https://cowork-magis.org/admin/** et connectez-vous avec votre e-mail. Il faut d'abord avoir reçu une invitation.

| Pour… | Dans l'administration |
|---|---|
| Ajouter ou modifier un projet, faire passer un projet en alumni | **Projets** (décocher « Au cowork en ce moment ») |
| Ajouter ou modifier une personne, ajouter les mentors | **Équipe** (groupe « Les mentors ») |
| Changer le calendrier « Un mois type » | **Un mois type** |
| Afficher un post LinkedIn sur l'accueil et sur Actualités | **Posts LinkedIn** : lien du post, début du texte, image |

Chaque enregistrement met le site à jour en 1 à 2 minutes. Les chiffres clés (projets au cowork, projets accompagnés, « depuis 2017 ») se calculent tout seuls.

Les textes des pages (accueil, tarifs, etc.) sont dans le code, dans `src/fragments/*.html`. Pour les changer, il faut passer par Claire.

## Fonctionnement

- `src/fragments/` : le contenu HTML de chaque page, repris de WordPress. Les repères `<!--CM:XXX-->` sont remplacés par des parties générées :
  - `DEFILE` : le bandeau des projets
  - `TROMBI` : la page Projets
  - `EQUIPE` : l'équipe
  - `MOISTYPE` : le calendrier
  - `LINKEDIN3` et `LINKEDIN6` : les posts LinkedIn
  - `CONTACT` : le formulaire de contact
  - `CARTE` : le plan
- `src/content/` : les contenus modifiables depuis l'administration (un fichier par projet, par personne, etc.).
- `src/lib/rendus.js` : le code qui génère ces parties, avec le même balisage que l'ancien thème.
- `public/css/` : les styles de l'ancien thème. `complements.css` contient les ajouts (LinkedIn, contact, plan).
- `public/js/site.js` : le menu mobile, les compteurs, les apparitions, les onglets, le calendrier et le formulaire de candidature.
- `public/medias/` : les images et les vidéos.
- `netlify/functions/candidature.mjs` : il reçoit le formulaire **Candidater** et transmet les réponses au Google Form du cowork, comme avant.
- **Formulaire de contact** : il passe par Netlify Forms. Les messages se lisent dans Netlify (Forms) et sont envoyés par e-mail, une fois la notification réglée.
- `public/_redirects` : les anciennes adresses WordPress redirigent vers les nouvelles pages.

## En local

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # génère dist/
```

## Mise en ligne sur Netlify (une seule fois)

1. Mettre ce dossier sur GitHub (dépôt privé), puis dans Netlify : **Add new project → Import from Git**. Les réglages se lisent dans `netlify.toml`.
2. **Project configuration → Identity → Enable**. Dans **Registration**, choisir **Invite only**. Dans **Services → Git Gateway**, cliquer sur **Enable**.
3. **Identity → Invite users** : inviter Pauline (et Claire).
4. **Forms → Form notifications → Email** : formulaire `contact`, envoyer à pauline.velin@cowork-magis.org.
5. Tester sur l'adresse provisoire `xxx.netlify.app` :
   - une candidature test (puis supprimer la ligne du Google Sheet) ;
   - un message de contact ;
   - une modification dans `/admin/`.
6. **Domain management** : ajouter cowork-magis.org, puis faire pointer le DNS (aujourd'hui chez OVH) vers Netlify. Garder les enregistrements e-mail (MX, SPF, DKIM) à l'identique.
