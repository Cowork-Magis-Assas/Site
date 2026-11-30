// Contenus gérés depuis l'administration (Decap CMS) : src/content/*
import { crc32 } from 'node:zlib';
import { imageSize } from 'image-size';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const charger = (mods) =>
  Object.entries(mods)
    .map(([fichier, m]) => ({ id: fichier.split('/').pop().replace(/\.md$/, ''), ...m.frontmatter }))
    .sort((a, b) => (a.ordre ?? 999) - (b.ordre ?? 999) || String(a.nom).localeCompare(String(b.nom), 'fr'));

export const projets = charger(import.meta.glob('../content/projets/*.md', { eager: true }));
export const equipe = charger(import.meta.glob('../content/equipe/*.md', { eager: true }));
export const rendezVous = charger(import.meta.glob('../content/rendez-vous/*.md', { eager: true }));
export const postsLinkedin = Object.entries(import.meta.glob('../content/linkedin/*.md', { eager: true }))
  .map(([f, m]) => ({ id: f, ...m.frontmatter }))
  .sort((a, b) => String(b.date).localeCompare(String(a.date)));

export const actuelles = projets.filter((p) => p.au_cowork);
export const alumni = projets.filter((p) => !p.au_cowork);
const annees = projets.map((p) => Number(p.depuis)).filter(Boolean);
export const chiffres = {
  actuelles: actuelles.length,
  toutes: projets.length,
  depuis: annees.length ? Math.min(...annees) : '',
};

export const esc = (s) =>
  String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Initiales colorées quand il n'y a pas de logo / de photo (même calcul que l'ancien thème).
export function monogramme(nom, classe = '') {
  const mots = String(nom).trim().split(/[\s\-’']+/u).filter(Boolean);
  const ignores = ['de', 'des', 'du', 'la', 'le', 'les', 'l', 'et'];
  let ini = '';
  for (const mot of mots) {
    if (ignores.includes(mot.toLowerCase()) && mots.length > 1) continue;
    ini += [...mot][0].toUpperCase();
    if ([...ini].length >= 2) break;
  }
  if (!ini) ini = [...String(nom)][0]?.toUpperCase() ?? '';
  const teinte = crc32(Buffer.from(String(nom), 'utf8')) % 5;
  return `<span class="cm-trombi__monogramme${classe ? ' ' + classe : ''} cm-trombi__monogramme--${teinte}" aria-hidden="true">${esc(ini)}</span>`;
}

// Logo carré (icône) : plein cadre ; logo en longueur : contenu, sur fond blanc.
const racinePublic = join(process.cwd(), 'public');
export function estCarre(chemin) {
  try {
    const f = racinePublic + decodeURI(chemin);
    if (!existsSync(f)) return true;
    const { width, height } = imageSize(readFileSync(f));
    return !width || !height || Math.abs(width / height - 1) < 0.15;
  } catch {
    return true;
  }
}
