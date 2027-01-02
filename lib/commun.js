// Outils partagés par toutes les pages : échappement, listes de choix, champs, gabarit.
import RENDUS from './rendus.js';
import { reglages, photosDe } from './db.js';
import { montreSvg } from './montre-svg.js';
import { t, ctx, langue, adresse, adresses, euros, nb, jour, LANGUES } from './langues.js';
export { euros, nb, jour };

export const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export const MOUVEMENTS = { automatique: 'Automatique', manuel: 'Mécanique à remontage manuel', quartz: 'Quartz' };
export const STYLES = { sport: 'Sport', plongee: 'Plongée', habillee: 'Habillée', chronographe: 'Chronographe', terrain: 'Terrain' };
export const ETATS = { 'comme-neuf': 'Comme neuf', 'tres-bon': 'Très bon', bon: 'Bon, traces d’usage', correct: 'Correct, à réviser', 'hors-service': 'Ne fonctionne pas' };
export const STATUTS = { brouillon: 'Brouillon', 'en-vente': 'En vente', reservee: 'Réservée', vendue: 'Vendue' };
export const STATUTS_PROP = { nouvelle: 'À étudier', offre: 'Offre envoyée', acceptee: 'Offre acceptée', refusee: 'Offre refusée par le vendeur', declinee: 'Déclinée', achetee: 'Achetée' };

export const options = (o, v, vide, brut) => (vide != null ? `<option value="">${vide}</option>` : '') +
  Object.entries(o).map(([k, l]) => `<option value="${e(k)}"${String(v ?? '') === k ? ' selected' : ''}>${e(brut ? l : t(l))}</option>`).join('');
// Champ obligatoire : étoile pour l'œil, « required » pour les lecteurs d'écran.
export const ETOILE = '\u00a0<b class="oblige" aria-hidden="true">*</b>';
export const legende = () => `<p class="note legende">${ETOILE.trim()} ${t`Champ obligatoire`}</p>`;
export const champ = (label, name, { v = '', type = 'text', aide = '', requis = false, attrs = '' } = {}) =>
  `<label class="champ"><span>${label}${requis ? ETOILE : ` <i>${t`facultatif`}</i>`}</span><input type="${type}" name="${name}" value="${e(v)}" ${requis ? 'required' : ''} ${type === 'text' ? 'maxlength="200"' : ''} ${attrs}>${aide ? `<small>${aide}</small>` : ''}</label>`;
export const choix = (label, name, o, { v = '', requis = false, vide = t`Choisir` } = {}) =>
  `<label class="champ"><span>${label}${requis ? ETOILE : ` <i>${t`facultatif`}</i>`}</span><select name="${name}" ${requis ? 'required' : ''}>${options(o, v, vide)}</select></label>`;
export const texte = (label, name, { v = '', aide = '', requis = false, lignes = 4 } = {}) =>
  `<label class="champ large"><span>${label}${requis ? ETOILE : ` <i>${t`facultatif`}</i>`}</span><textarea name="${name}" rows="${lignes}" maxlength="4000" ${requis ? 'required' : ''}>${e(v)}</textarea>${aide ? `<small>${aide}</small>` : ''}</label>`;
export const coche = (label, name, v) => `<label class="coche"><input type="checkbox" name="${name}" value="1" ${v ? 'checked' : ''}> ${label}</label>`;
// Choix en cartes : une réponse à toucher, avec une précision facultative.
export const cartes = (name, o, { v = '', notes = {}, attrs = () => '' } = {}) => `<div class="cartes-choix">${o.map(([k, l]) => `<label><input type="radio" name="${name}" value="${e(k)}" required${String(v ?? '') === k ? ' checked' : ''}${attrs(k)}><span><strong>${t(l)}</strong>${notes[k] ? `<small>${t(notes[k])}</small>` : ''}</span></label>`).join('')}</div>`;
// Formulaire en étapes (public/app.js). Sans JavaScript, toutes les étapes s'affichent à la suite.
export const progres = (n, ici) => `<ol class="progres" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<li${i <= ici ? ' class="fait"' : ''}></li>`).join('')}</ol>`;
export const etape = (i, pas, titre) => `<fieldset class="formulaire" data-etape${i === pas ? ' data-ici' : ''}><legend tabindex="-1" data-titre><small>${t`Étape ${i + 1} sur 3`}</small>${titre}</legend>`;
export const suite = fin => `<div class="nav-etapes"><button type="button" class="bouton clair" data-retour hidden>${t`Retour`}</button><button type="button" class="bouton" data-suite hidden>${t`Continuer`}</button><button class="bouton" data-fin>${fin}</button></div>`;
export const champPhotos = (max, aide) => `<div class="champ large"><label for="photos"><span>${t`Photos`} <i>${t`facultatif`}</i></span><small>${aide}</small></label><input id="photos" type="file" name="photos" accept="image/jpeg,image/png,image/webp" multiple data-photos="${max}"><div class="apercus" aria-live="polite"></div></div>`;
export const coordonnees = (v = {}) => champ(t`Votre nom`, 'nom', { v: v.nom, requis: true, attrs: 'autocomplete="name"' })
  + champ(t`E-mail`, 'email', { v: v.email, type: 'email', requis: true, attrs: 'autocomplete="email" maxlength="200"' })
  + champ(t`Téléphone`, 'telephone', { v: v.telephone, type: 'tel', attrs: 'autocomplete="tel" maxlength="30"' })
  + `<div class="piege" aria-hidden="true"><label>${t`Ne pas remplir`}<input name="site_web" tabindex="-1" autocomplete="off"></label></div>`;
export const rgpd = () => `<p class="note">${t`Vos coordonnées servent uniquement à vous répondre. <a href="/mentions-legales#donnees">En savoir plus</a>`}</p>`;
export const erreur = m => m ? `<p class="message erreur" role="alert">${e(m)}</p>` : '';

// Ce que le moteur 3D a besoin de savoir pour dessiner une montre sans photo.
export const fiche3d = m => e(JSON.stringify({ cadran: m.cadran, bracelet: m.bracelet, style: m.style, mouvement: m.mouvement, etancheite: m.etancheite }));

// Montre d'illustration en image toute prête (outils/images.mjs). Vide si elle n'existe pas ou si la boutique a changé de nom : la 3D prend le relais.
export const rendu = (m, pose = 'face', tot = false) => { const r = reglages().nom === 'Voctra' && RENDUS[`${pose}|${fiche3d(m)}`]; return r ? `<img class="rendu r-${pose}" src="/rendus/${r}.webp" alt="" width="1000" height="1200" decoding="async"${tot ? '' : ' loading="lazy"'}>` : ''; };

export function visuel(m, classe = '') {
  const p = photosDe('montre', m.id)[0];
  return `<div class="visuel ${classe}"${p || classe === 'mini' ? '' : ` data-rendu="${fiche3d(m)}"`}>${p ? `<img src="/photos/${p.fichier}" alt="${e(m.marque + ' ' + m.modele)}" loading="lazy">` : montreSvg(m)}</div>`;
}

// En-tête des pages intérieures : titre, phrase d'introduction et montre 3D générique au nom de la boutique.
export const bandeau = (titre, intro, m) => `<header class="bandeau"><div class="bandeau-txt"><h1>${titre}</h1><p>${intro}</p></div><div class="bandeau-img" data-rendu="${fiche3d(m)}" data-pose="bandeau" data-nom="${e(reglages().nom)}">${rendu(m, 'bandeau')}</div></header>`;

// Logo : le V formé par l'aiguille des heures et celle des minutes.
export const LOGO = '<svg class="logo" viewBox="0 0 48 46" aria-hidden="true"><path d="M23 43L15 35 6 12 21.400 31.600z"/><path class="minute" d="M23 43L24.600 30.200 42 2 31.100 33.300z"/></svg>';

// Textes dont public/app.js a besoin.
const TEXTES_JS = ['Questions copiées', 'Sélectionnez la liste pour la copier', 'Lien copié', 'Copiez l’adresse de la page', 'Retirer la photo {0}', 'Préparation des photos…', 'Une photo n’a pas pu être lue : utilisez JPEG, PNG ou WebP.', 'Seules les {0} premières photos sont gardées.', 'Envoi…'];

// Boutons clair/sombre et langue, en haut à droite.
function outils(gestion) {
  const { chemin, recherche } = ctx();
  return `<div class="outils">${gestion || chemin.startsWith('/gestion') ? '' : `<details class="langues"><summary aria-label="${t`Choisir la langue`} (${LANGUES[langue()]})">${langue().toUpperCase()}</summary><ul>${Object.entries(LANGUES).map(([k, n]) => `<li><a href="${e(adresse(chemin, k) + recherche)}" lang="${k}" hreflang="${k}" data-langue="${k}"${k === langue() ? ' aria-current="true"' : ''}>${n}</a></li>`).join('')}</ul></details>`}<button type="button" class="theme" aria-pressed="false" aria-label="${t`Mode sombre`}" title="${t`Mode sombre`}"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="lune" d="M20 14.500A8.500 8.500 0 0 1 9.500 4 8.500 8.500 0 1 0 20 14.500z"/><g class="soleil"><circle cx="12" cy="12" r="4.200"/><path d="M12 2.500v2.500M12 19v2.500M2.500 12H5M19 12h2.500M5.300 5.300L7 7M17 17l1.700 1.700M5.300 18.700L7 17M17 7l1.700-1.700"/></g></svg></button></div>`;
}

export function gabarit({ titre, corps, actif = '', classe = '', description = '', noindex = false, gestion = false }) {
  const r = reglages(), { chemin, origine } = ctx();
  const lien = (h, x) => `<a href="${h}"${actif === h ? ' aria-current="page"' : ''}>${x}</a>`;
  const nav = gestion
    ? lien('/gestion', 'Vue d’ensemble') + lien('/gestion/montres', 'Montres') + lien('/gestion/propositions', 'Propositions') + lien('/gestion/demandes', 'Demandes') + lien('/gestion/reglages', 'Réglages')
    : lien('/montres', t`Acheter`) + lien('/vendre', t`Vendre`) + lien('/revision', t`Révision`) + lien('/conseil', t`Conseil`) + lien('/a-propos', t`À propos`) + lien('/contact', t`Contact`);
  const pied = gestion ? '' : `<footer class="pied"><p class="pied-nom">${LOGO}${e(r.nom)}</p><div class="pied-col">
<div><h2>${t`La boutique`}</h2>${r.adresse ? `<p>${e(r.adresse)}</p>` : r.ville ? `<p>${e(r.ville)}</p>` : ''}${r.horaires ? `<p class="desc">${e(r.horaires)}</p>` : ''}${r.telephone ? `<a href="tel:${e(r.telephone.replace(/\s/g, ''))}">${e(r.telephone)}</a>` : ''}${r.email ? `<a href="mailto:${e(r.email)}">${e(r.email)}</a>` : ''}<a href="/a-propos">${t`À propos`}</a><a href="/contact">${t`Nous écrire`}</a></div>
<div><h2>${t`Services`}</h2><a href="/montres">${t`Montres en vente`}</a><a href="/vendre">${t`Vendre ma montre`}</a><a href="/revision">${t`Révision et entretien`}</a><a href="/conseil">${t`Choisir ma montre`}</a></div>
<div><h2>${t`Guides`}</h2><a href="/guides/acheter-occasion">${t`Acheter une montre d’occasion`}</a><a href="/guides/taille">${t`Choisir la bonne taille`}</a></div>
<div><h2>${t`Suivi`}</h2><a href="/suivi">${t`Suivre ma proposition`}</a><a href="/mentions-legales">${t`Mentions légales et données`}</a></div></div></footer>`;
  // Une adresse par langue, signalée aux moteurs de recherche.
  const versions = noindex || !origine ? '' : `<link rel="canonical" href="${e(origine + adresse(chemin))}">` + Object.keys(LANGUES).map(k => `<link rel="alternate" hreflang="${k}" href="${e(origine + adresse(chemin, k))}">`).join('') + `<link rel="alternate" hreflang="x-default" href="${e(origine + chemin)}">`;
  const textes = langue() === 'fr' ? '' : ` data-textes="${e(JSON.stringify(Object.fromEntries(TEXTES_JS.map(x => [x, t(x, '{0}')]))))}"`;
  return `<!doctype html><html lang="${langue()}" data-theme="clair"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${titre ? `${e(titre)} · ${e(r.nom)}` : t`${e(r.nom)} · montres d’occasion`}</title>
${description ? `<meta name="description" content="${e(description)}">` : ''}${noindex ? '<meta name="robots" content="noindex">' : ''}${versions}
<script src="/theme.js"></script><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="/style.css"><link rel="preload" href="/fonts/archivo.woff2" as="font" type="font/woff2" crossorigin><script src="/app.js" defer></script>${/ data-(scene|rendu|vue|guide)=/.test(corps) ? '<script type="module" src="/montre3d.js"></script>' : ''}</head>
<body class="${gestion ? 'gestion' : classe}"${textes}><a class="saut" href="#contenu">${t`Aller au contenu`}</a>
<header class="tete">${adresses(`<a class="marque" href="/">${LOGO}${e(r.nom)}</a><nav aria-label="${t`Menu principal`}">${nav}</nav>`)}${outils(gestion)}</header>
<main id="contenu">${adresses(corps)}</main>
${adresses(pied)}</body></html>`;
}
