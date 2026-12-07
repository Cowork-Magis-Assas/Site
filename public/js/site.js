/* Cowork Magis — scripts ajoutés pour le site statique */

// Menu sur téléphone et tablette (remplace le script WordPress de la navigation)
(function () {
	var nav = document.querySelector('.cm-menu.wp-block-navigation');
	if (!nav) { return; }
	var ouvrir = nav.querySelector('.wp-block-navigation__responsive-container-open');
	var fermer = nav.querySelector('.wp-block-navigation__responsive-container-close');
	var conteneur = nav.querySelector('.wp-block-navigation__responsive-container');
	var dialogue = nav.querySelector('.wp-block-navigation__responsive-dialog');
	if (!ouvrir || !fermer || !conteneur || !dialogue) { return; }
	function etat(ouvert) {
		conteneur.classList.toggle('has-modal-open', ouvert);
		conteneur.classList.toggle('is-menu-open', ouvert);
		document.documentElement.classList.toggle('has-modal-open', ouvert);
		if (ouvert) {
			dialogue.setAttribute('aria-modal', 'true');
			dialogue.setAttribute('role', 'dialog');
			dialogue.setAttribute('aria-label', 'Menu');
			fermer.focus();
		} else {
			dialogue.removeAttribute('aria-modal');
			dialogue.removeAttribute('role');
			dialogue.removeAttribute('aria-label');
		}
	}
	ouvrir.addEventListener('click', function () { etat(true); });
	fermer.addEventListener('click', function () { etat(false); ouvrir.focus(); });
	conteneur.addEventListener('keydown', function (e) { if (e.key === 'Escape') { etat(false); ouvrir.focus(); } });
	conteneur.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { etat(false); }); });
})();

// Formulaire de candidature : heure d'ouverture de la page (anti-robots)
(function () {
	var d = document.querySelector('.cm-cand__form input[name="debut"]');
	if (d) { d.value = Math.floor(Date.now() / 1000); }
})();

/* Scripts repris de l'ancien thème WordPress (inc/interactions.php, finitions.php, vie-au-cowork.php, startups.php, candidature.php) */
(function () {
		var entete = document.querySelector('.cm-header');
		if (entete) {
			var maj = function () { entete.classList.toggle('is-scrolled', window.scrollY > 12); };
			maj();
			window.addEventListener('scroll', maj, { passive: true });
		}
		if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { return; }
		document.querySelectorAll('[data-cm-compteur]').forEach(function (el) {
			var cible = parseInt(el.textContent, 10);
			if (!cible || cible < 2) { return; }
			var debut = null, duree = 1100;
			el.style.minWidth = el.offsetWidth + 'px';
			el.textContent = '0';
			function pas(t) {
				if (!debut) { debut = t; }
				var p = Math.min((t - debut) / duree, 1);
				el.textContent = Math.round(cible * (1 - Math.pow(1 - p, 3)));
				if (p < 1) { requestAnimationFrame(pas); }
			}
			setTimeout(function () { requestAnimationFrame(pas); }, 350);
		});
	})();

(function () {
		if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { return; }
		var cibles = document.querySelectorAll('.wp-block-post-content > *:not(:first-child), .cm-bandeau-startups, .cm-trombi__carte, .cm-equipe__section');
		if (!cibles.length) { return; }
		document.documentElement.classList.add('cm-js-apparition');
		var obs = new IntersectionObserver(function (entrees) {
			entrees.forEach(function (e) {
				if (e.isIntersecting) { e.target.classList.add('cm-visible'); obs.unobserve(e.target); }
			});
		}, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
		cibles.forEach(function (c) {
			var r = c.getBoundingClientRect();
			if (r.top < window.innerHeight) { c.classList.add('cm-visible'); } else { c.classList.add('cm-apparait'); obs.observe(c); }
		});
	})();

(function () {
		var rdvs = document.querySelectorAll('.cm-cal__rdv');
		function fermer(sauf) {
			rdvs.forEach(function (r) { if (r !== sauf) { r.classList.remove('is-ouvert'); r.querySelector('.cm-cal__nom').setAttribute('aria-expanded', 'false'); } });
		}
		rdvs.forEach(function (r) {
			var b = r.querySelector('.cm-cal__nom');
			b.addEventListener('click', function (e) {
				e.stopPropagation();
				var ouvert = !r.classList.contains('is-ouvert');
				fermer(r);
				r.classList.toggle('is-ouvert', ouvert);
				b.setAttribute('aria-expanded', ouvert ? 'true' : 'false');
			});
		});
		document.addEventListener('click', function () { fermer(null); });
		document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { fermer(null); } });
	})();

(function () {
		document.querySelectorAll('.cm-trombi--complet').forEach(function (racine) {
			var liste = racine.querySelector('.cm-trombi__onglets');
			var onglets = liste ? Array.prototype.slice.call(liste.querySelectorAll('[role="tab"]')) : [];
			if (onglets.length < 2) { return; }
			liste.hidden = false;
			racine.classList.add('cm-trombi--onglets');
			function choisir(onglet, focus) {
				onglets.forEach(function (o) {
					var actif = o === onglet;
					o.setAttribute('aria-selected', actif ? 'true' : 'false');
					o.tabIndex = actif ? 0 : -1;
					document.getElementById(o.getAttribute('aria-controls')).hidden = !actif;
				});
				if (focus) { onglet.focus(); }
			}
			onglets.forEach(function (onglet, i) {
				onglet.addEventListener('click', function () { choisir(onglet); });
				onglet.addEventListener('keydown', function (e) {
					var pas = e.key === 'ArrowRight' ? 1 : (e.key === 'ArrowLeft' ? -1 : 0);
					if (pas) { e.preventDefault(); choisir(onglets[(i + pas + onglets.length) % onglets.length], true); }
				});
			});
			// Lien direct vers une carte (/startups/#projet-propyo) : bon onglet, défilement et mise en évidence.
			var carte = /^#projet-/.test(location.hash) ? document.getElementById(location.hash.slice(1)) : null;
			var dansAlumni = location.hash === '#alumni' || (carte && carte.closest('#alumni'));
			choisir(dansAlumni ? onglets[1] : onglets[0]);
			if (carte) {
				carte.classList.add('cm-trombi__carte--ciblee');
				setTimeout(function () { carte.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 200);
			}
		});
	})();

(function () {
		var form = document.querySelector('.cm-cand__form');
		if (!form || !window.fetch) { return; }
		var etapes = Array.prototype.slice.call(form.querySelectorAll('.cm-cand__etape'));
		var retour = form.querySelector('.cm-cand__bouton--retour');
		var suivant = form.querySelector('.cm-cand__bouton--suivant');
		var envoyer = form.querySelector('.cm-cand__bouton--envoyer');
		var barre = form.querySelector('.cm-cand__progression span');
		var num = form.querySelector('.cm-cand__etape-num');
		var erreur = form.querySelector('.cm-cand__erreur[hidden], .cm-cand__erreur:last-of-type');
		var autre = form.querySelector('.cm-cand__autre');
		var i = 0;
		form.classList.add('cm-cand__form--etapes');

		function montrer(n, focus) {
			i = n;
			etapes.forEach(function (e, k) { e.hidden = k !== n; });
			retour.hidden = n === 0;
			suivant.hidden = n === etapes.length - 1;
			envoyer.hidden = n !== etapes.length - 1;
			barre.style.width = ((n + 1) / etapes.length * 100) + '%';
			num.textContent = 'Étape ' + (n + 1) + ' sur ' + etapes.length + ' · ' + etapes[n].dataset.titre;
			erreur.hidden = true;
			if (focus) { var f = etapes[n].querySelector('input, textarea'); if (f) { f.focus({ preventScroll: true }); } form.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
		}
		function valide(etape) {
			var champs = etape.querySelectorAll('input, textarea');
			for (var k = 0; k < champs.length; k++) {
				if (!champs[k].checkValidity()) {
					erreur.textContent = champs[k].type === 'radio' ? 'Choisissez une réponse pour continuer.' : (champs[k].type === 'email' && champs[k].value ? 'Cette adresse e-mail ne semble pas valide.' : 'Ce champ est obligatoire.');
					erreur.hidden = false;
					champs[k].focus();
					return false;
				}
			}
			return true;
		}
		function majAutre() {
			var coche = form.querySelector('input[name="connu"]:checked');
			autre.hidden = !(coche && coche.value === 'autre');
		}
		form.addEventListener('change', majAutre);
		majAutre();
		suivant.addEventListener('click', function () { if (valide(etapes[i])) { montrer(i + 1, true); } });
		retour.addEventListener('click', function () { montrer(i - 1, true); });
		form.addEventListener('keydown', function (e) {
			if (e.key === 'Enter' && e.target.tagName === 'INPUT' && i < etapes.length - 1) { e.preventDefault(); suivant.click(); }
		});
		form.addEventListener('submit', function (e) {
			e.preventDefault();
			for (var k = 0; k < etapes.length; k++) { if (!valide(etapes[k])) { montrer(k); valide(etapes[k]); return; } }
			envoyer.disabled = true;
			envoyer.textContent = 'Envoi en cours…';
			fetch(form.dataset.rest, { method: 'POST', body: new FormData(form) })
				.then(function (r) { return r.json().then(function (j) { return { ok: r.ok && j.ok, j: j }; }); })
				.then(function (res) {
					if (!res.ok) { throw new Error(res.j && res.j.message); }
					form.hidden = true;
					var merci = document.querySelector('.cm-cand__merci');
					merci.hidden = false;
					merci.focus();
				})
				.catch(function (err) {
					erreur.textContent = (err && err.message) || 'Votre demande n’a pas pu être envoyée. Réessayez dans un instant.';
					erreur.hidden = false;
					envoyer.disabled = false;
					envoyer.textContent = 'Envoyer ma candidature';
				});
		});
		montrer(0);
	})();

/* Formulaire de contact : message si l'envoi a échoué (/contact/?erreur=1) */
(function () {
	var form = document.querySelector('.cm-contact-form');
	if (!form || !/[?&]erreur=1/.test(location.search)) { return; }
	var p = document.createElement('p');
	p.className = 'cm-cand__erreur';
	p.setAttribute('role', 'alert');
	p.textContent = 'Votre message n’a pas pu être envoyé. Vérifiez les champs et réessayez, ou écrivez-nous directement par e-mail.';
	form.insertBefore(p, form.firstChild);
})();

/* « Proposer mon aide » (page Nous soutenir) : le bouton ouvre le formulaire, envoi sans quitter la page */
(function () {
	var bloc = document.getElementById('proposer-mon-aide');
	if (!bloc || !window.fetch) { return; }
	var form = bloc.querySelector('.cm-aide__form');
	var erreur = form.querySelector('.cm-cand__erreur');
	var bouton = form.querySelector('button[type="submit"]');
	var ouvrir = document.querySelector('.cm-aide__ouvrir');
	form.querySelector('[name="debut"]').value = Math.floor(Date.now() / 1000);
	if (location.hash !== '#proposer-mon-aide') { bloc.hidden = true; }
	if (ouvrir) {
		ouvrir.addEventListener('click', function (e) {
			e.preventDefault();
			bloc.hidden = false;
			bloc.scrollIntoView({ behavior: 'smooth', block: 'start' });
			var p = form.querySelector('input[name="prenom"]'); if (p) { setTimeout(function () { p.focus({ preventScroll: true }); }, 400); }
		});
	}
	form.addEventListener('submit', function (e) {
		e.preventDefault();
		var champs = form.querySelectorAll('input[required], textarea[required]');
		for (var k = 0; k < champs.length; k++) {
			if (!champs[k].checkValidity()) {
				erreur.textContent = champs[k].type === 'email' && champs[k].value ? 'Cette adresse e-mail ne semble pas valide.' : 'Merci de remplir les champs obligatoires.';
				erreur.hidden = false; champs[k].focus(); return;
			}
		}
		if (!form.querySelector('input[name="aide"]:checked')) {
			erreur.textContent = 'Choisissez au moins une façon d’aider.'; erreur.hidden = false; return;
		}
		var donnees = new FormData();
		['prenom', 'nom', 'email', 'telephone', 'parcours', 'message', 'site_web', 'debut'].forEach(function (n) { donnees.append(n, form.querySelector('[name="' + n + '"]').value); });
		['aide', 'domaines'].forEach(function (n) {
			donnees.append(n, Array.prototype.map.call(form.querySelectorAll('input[name="' + n + '"]:checked'), function (c) { return c.value; }).join(', '));
		});
		var d = form.querySelector('input[name="dispo"]:checked'); donnees.append('dispo', d ? d.value : '');
		bouton.disabled = true; bouton.textContent = 'Envoi en cours…'; erreur.hidden = true;
		fetch(form.action, { method: 'POST', body: donnees })
			.then(function (r) { return r.json().then(function (j) { return r.ok && j.ok ? j : Promise.reject(j); }); })
			.then(function () { form.hidden = true; var m = bloc.querySelector('.cm-aide__merci'); m.hidden = false; m.focus(); })
			.catch(function (j) {
				erreur.textContent = (j && j.message) || 'Votre proposition n’a pas pu être envoyée. Réessayez dans un instant.';
				erreur.hidden = false; bouton.disabled = false; bouton.textContent = 'Envoyer ma proposition';
			});
	});
})();

/* Vidéos YouTube : vignette cliquable, le lecteur (youtube-nocookie) ne se charge qu'au clic */
(function () {
	document.querySelectorAll('.cm-yt[data-yt]').forEach(function (b) {
		b.addEventListener('click', function () {
			var f = document.createElement('iframe');
			f.className = 'cm-yt-lecteur';
			f.src = 'https://www.youtube-nocookie.com/embed/' + b.dataset.yt + '?autoplay=1&rel=0';
			f.title = b.getAttribute('aria-label') || 'Vidéo';
			f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
			f.allowFullscreen = true;
			b.replaceWith(f);
			f.focus();
		});
	});
})();
