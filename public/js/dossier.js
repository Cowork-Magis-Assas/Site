/* Dossier de candidature en ligne (/dossier/?d=JETON)
 * Charge les réponses déjà enregistrées, enregistre au fur et à mesure (toutes les quelques secondes),
 * permet de s'arrêter et de revenir avec le même lien, puis envoie le dossier. */
(function () {
	var racine = document.querySelector('.cm-dos');
	if (!racine) { return; }
	var form = racine.querySelector('.cm-dos__form');
	var jeton = (location.search.match(/[?&]d=([a-f0-9]{32})/) || [])[1];
	var etapes = Array.prototype.slice.call(form.querySelectorAll('.cm-cand__etape'));
	var retour = form.querySelector('.cm-cand__bouton--retour');
	var suivant = form.querySelector('.cm-cand__bouton--suivant');
	var envoyer = form.querySelector('.cm-cand__bouton--envoyer');
	var plusTard = form.querySelector('.cm-dos__plus-tard');
	var barre = form.querySelector('.cm-cand__progression span');
	var num = form.querySelector('.cm-cand__etape-num');
	var statut = form.querySelector('.cm-dos__statut');
	var erreur = form.querySelector('.cm-cand__erreur');
	var i = 0, minuterie = null, modifie = false, enCours = null, fini = false;
	var CLE_LOCALE = 'cm-dossier-' + jeton;

	function montrerMessage(classe) {
		racine.querySelectorAll('.cm-dos__message').forEach(function (m) { m.hidden = !m.classList.contains(classe); });
		form.hidden = classe !== null;
		var m = classe && racine.querySelector('.' + classe);
		if (m && m.hasAttribute('tabindex')) { m.focus(); m.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
	}

	function appel(action, reponses) {
		return fetch('/api/dossier', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ action: action, jeton: jeton, reponses: reponses || {} })
		}).then(function (r) { return r.json().catch(function () { return { ok: false }; }); });
	}

	/* Lecture et remplissage des champs */
	function valeurs() {
		var v = {};
		form.querySelectorAll('input[name], textarea[name]').forEach(function (c) {
			if (c.type === 'checkbox') {
				if (!(c.name in v)) { v[c.name] = ''; }
				if (c.checked) { v[c.name] = v[c.name] ? v[c.name] + ', ' + c.value : c.value; }
			} else if (c.type === 'radio') {
				if (!(c.name in v)) { v[c.name] = ''; }
				if (c.checked) { v[c.name] = c.value; }
			} else {
				v[c.name] = c.value;
			}
		});
		return v;
	}
	function remplir(v) {
		form.querySelectorAll('input[name], textarea[name]').forEach(function (c) {
			var x = v[c.name];
			if (x === undefined || x === null) { return; }
			if (c.type === 'checkbox') { c.checked = String(x).split(', ').indexOf(c.value) !== -1; }
			else if (c.type === 'radio') { c.checked = c.value === x; }
			else { c.value = x; }
		});
	}
	function heure(d) { return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); }
	function memoLocal(v) { try { localStorage.setItem(CLE_LOCALE, JSON.stringify(v)); } catch (e) { /* stockage indisponible */ } }

	/* Enregistrement */
	function enregistrer() {
		clearTimeout(minuterie);
		if (!modifie && !enCours) { return Promise.resolve(true); }
		if (enCours) { return enCours.then(function () { return modifie ? enregistrer() : true; }); }
		modifie = false;
		var v = valeurs();
		memoLocal(v);
		statut.textContent = 'Enregistrement…';
		statut.className = 'cm-dos__statut';
		enCours = appel('enregistrer', v).then(function (r) {
			enCours = null;
			if (r && r.ok) { statut.textContent = 'Enregistré à ' + heure(new Date()); statut.className = 'cm-dos__statut is-ok'; return true; }
			modifie = true;
			statut.textContent = r && r.envoye ? 'Ce dossier a déjà été envoyé.' : 'Pas encore enregistré : vérifiez votre connexion.';
			statut.className = 'cm-dos__statut is-erreur';
			return false;
		}).catch(function () {
			enCours = null; modifie = true;
			statut.textContent = 'Pas encore enregistré : vérifiez votre connexion.';
			statut.className = 'cm-dos__statut is-erreur';
			return false;
		});
		return enCours;
	}
	function aEnregistrer() {
		modifie = true;
		statut.textContent = 'Modifications en cours…';
		statut.className = 'cm-dos__statut';
		clearTimeout(minuterie);
		minuterie = setTimeout(enregistrer, 2500);
	}
	form.addEventListener('input', aEnregistrer);
	form.addEventListener('change', aEnregistrer);
	window.addEventListener('beforeunload', function (e) {
		if ((modifie || enCours) && !fini) { enregistrer(); e.preventDefault(); e.returnValue = ''; }
	});
	document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') { enregistrer(); } });

	/* Étapes */
	function montrer(n, focus) {
		i = n;
		etapes.forEach(function (e, k) { e.hidden = k !== n; });
		retour.hidden = n === 0;
		suivant.hidden = n === etapes.length - 1;
		envoyer.hidden = n !== etapes.length - 1;
		barre.style.width = ((n + 1) / etapes.length * 100) + '%';
		num.textContent = 'Étape ' + (n + 1) + ' sur ' + etapes.length + ' · ' + etapes[n].dataset.titre;
		erreur.hidden = true;
		if (focus) { form.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
	}
	suivant.addEventListener('click', function () { enregistrer(); montrer(i + 1, true); });
	retour.addEventListener('click', function () { enregistrer(); montrer(i - 1, true); });
	form.addEventListener('keydown', function (e) {
		if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type !== 'checkbox') { e.preventDefault(); }
	});

	plusTard.addEventListener('click', function () {
		plusTard.disabled = true;
		modifie = true;
		enregistrer().then(function (ok) {
			plusTard.disabled = false;
			if (ok) { montrerMessage('cm-dos__pause'); }
			else { erreur.textContent = 'L’enregistrement n’a pas fonctionné. Vérifiez votre connexion et réessayez.'; erreur.hidden = false; }
		});
	});
	racine.querySelector('.cm-dos__reprendre').addEventListener('click', function () { montrerMessage(null); montrer(i, true); });

	/* Envoi */
	form.addEventListener('submit', function (e) {
		e.preventDefault();
		var manquants = Array.prototype.filter.call(form.querySelectorAll('[data-obligatoire]'), function (c) {
			return c.type === 'checkbox' ? !c.checked : !c.value.trim();
		});
		if (manquants.length) {
			erreur.textContent = 'Pour envoyer votre dossier, cochez les deux engagements et tapez votre nom en guise de signature.';
			erreur.hidden = false;
			manquants[0].focus();
			return;
		}
		envoyer.disabled = true;
		envoyer.textContent = 'Envoi en cours…';
		clearTimeout(minuterie);
		var go = function () {
			return appel('envoyer', valeurs()).then(function (r) {
				if (!r || !r.ok) { throw new Error(r && r.erreur); }
				fini = true; modifie = false;
				try { localStorage.removeItem(CLE_LOCALE); } catch (e2) { /* rien */ }
				montrerMessage('cm-dos__fini');
			});
		};
		(enCours || Promise.resolve()).then(go).catch(function () {
			erreur.textContent = 'Votre dossier n’a pas pu être envoyé. Vos réponses sont enregistrées : réessayez dans un instant.';
			erreur.hidden = false;
			envoyer.disabled = false;
			envoyer.textContent = 'Envoyer mon dossier';
		});
	});

	/* Démarrage */
	if (!jeton) { montrerMessage('cm-dos__erreur-lien'); return; }
	appel('charger').then(function (r) {
		if (!r || !r.ok) { throw new Error(r && r.erreur); }
		if (r.envoye) {
			var f = racine.querySelector('.cm-dos__fini');
			f.querySelector('.cm-cand__merci-titre').textContent = 'Votre dossier a déjà été envoyé.';
			fini = true;
			montrerMessage('cm-dos__fini');
			return;
		}
		var v = r.reponses || {};
		// Si une saisie locale plus récente n'a pas pu être enregistrée, on la reprend.
		try { var local = JSON.parse(localStorage.getItem(CLE_LOCALE) || 'null'); if (local) { Object.keys(local).forEach(function (k) { if (local[k] && !v[k]) { v[k] = local[k]; } }); } } catch (e) { /* rien */ }
		remplir(v);
		if (r.identite && r.identite.prenom) {
			var b = document.querySelector('.cm-dos__bonjour');
			if (b) { b.textContent = 'Bonjour ' + r.identite.prenom + ', dernière étape avant notre rencontre : quelques questions pour mieux connaître votre projet. Vos réponses sont enregistrées au fur et à mesure, vous pouvez vous arrêter et revenir quand vous voulez avec le lien reçu par e-mail.'; }
		}
		if (!form.querySelector('[name="signature"]').value && r.identite) {
			form.querySelector('[name="signature"]').placeholder = (r.identite.prenom || '') + ' ' + (r.identite.nom || '');
		}
		statut.textContent = r.majLe ? 'Dernier enregistrement : ' + new Date(r.majLe).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : 'Enregistrement automatique';
		montrerMessage(null);
		montrer(0);
	}).catch(function (err) {
		var msg = String(err && err.message || '');
		if (/introuvable|invalide/.test(msg)) { racine.querySelector('.cm-dos__erreur-texte').textContent = 'Ce lien ne correspond à aucun dossier. Utilisez le bouton « Compléter mon dossier » du mail que vous avez reçu après votre candidature.'; }
		else { racine.querySelector('.cm-dos__erreur-lien .cm-cand__merci-titre').textContent = 'Impossible de charger votre dossier pour le moment'; racine.querySelector('.cm-dos__erreur-texte').textContent = 'Réessayez dans quelques instants. Si le problème continue, écrivez-nous depuis la page Contact.'; }
		montrerMessage('cm-dos__erreur-lien');
	});
})();
