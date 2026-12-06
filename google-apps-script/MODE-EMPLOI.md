# Formulaires du site : suivi, e-mails automatiques et dossier de candidature

- **Contact** : ligne dans l'onglet « Contacts », e-mail de remerciement à la personne, alerte à l'équipe.
- **Candidater** : ligne dans « Candidatures », puis selon l'âge (réglable, 20 à 40 ans par défaut) :
  refus poli, ou e-mail avec un **lien personnel vers le dossier de candidature en ligne** (page /dossier/).
- **Dossier** : enregistré au fur et à mesure dans « Dossiers » (le candidat peut revenir avec son lien).
  Quand il l'envoie : confirmation au candidat, alerte à l'équipe, et **un Google Doc** avec ses réponses
  est créé dans le dossier Drive « Dossiers de candidature – Cowork Magis » (lien dans l'alerte et dans le Sheet).

Les e-mails partent du compte Google qui installe le script. Comptez 10 minutes.

## 1. Le Google Sheet et le script

1. Créer un Google Sheet vide, par exemple « Suivi des demandes – site Cowork Magis ».
2. Menu **Extensions → Apps Script**. Effacer le code présent et coller tout le contenu de `Code.gs`.
3. En haut du code, dans RÉGLAGES :
   - `CLE` : un mot de passe long, inventé (le même servira dans Netlify) ;
   - `EQUIPE` : les adresses qui reçoivent les alertes ;
   - `REPONDRE_A` : l'adresse à laquelle les personnes répondent ;
   - `SITE` : l'adresse du site (https://cowork-magis.org une fois le domaine branché) ;
   - `DOSSIER_DRIVE` : laisser vide, ou l'identifiant d'un dossier Drive existant pour y ranger les documents ;
   - `AGE_MIN` / `AGE_MAX` et les textes des e-mails si besoin.
4. Enregistrer (icône disquette).
5. Choisir la fonction **tester** dans la liste en haut, cliquer sur **▶ Exécuter**, puis autoriser
   (« Paramètres avancés → Accéder au projet (non sécurisé) » : c'est normal, le script est le vôtre).
   Résultat attendu : trois onglets (Candidatures, Contacts, Dossiers), une ligne de test dans Contacts,
   le dossier Drive créé, et deux e-mails reçus.
   Si vous recopiez une nouvelle version du code plus tard : relancez « tester » (de nouvelles autorisations
   peuvent être demandées), puis publiez une nouvelle version (étape 2).

## 2. Publier le script

1. **Déployer → Nouveau déploiement**. Roue crantée → **Application Web**.
2. Exécuter en tant que : **Moi**. Qui a accès : **Tout le monde**. **Déployer**.
3. Copier l'**URL de l'application Web** (elle finit par `/exec`).

Si vous modifiez le code plus tard : **Déployer → Gérer les déploiements → crayon → Version : Nouvelle version → Déployer**
(l'URL reste la même).

## 3. Brancher le site (Netlify)

Netlify → projet → **Project configuration → Environment variables → Add a variable** :

| Nom | Valeur |
|---|---|
| `SUIVI_URL` | l'URL `/exec` copiée à l'étape 2 |
| `SUIVI_CLE` | le même mot de passe que `CLE` dans le script |
| `GOOGLE_FORM` | `non` pour ne plus envoyer les candidatures à l'ancien Google Form (sinon, laisser vide : elles vont aux deux) |

Puis **Deploys → Trigger deploy → Deploy project**.

## 4. Tester

Envoyer une candidature et un message de contact depuis le site, avec votre propre adresse :
une ligne apparaît dans le Sheet, vous recevez la confirmation et l'alerte.
