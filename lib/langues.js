// Langues du site public. Le français est la langue source ; les traductions sont dans textes.txt
// (blocs de 5 lignes : français, anglais, espagnol, allemand, italien).
import { AsyncLocalStorage } from 'node:async_hooks';

export const LANGUES = { fr: 'Français', en: 'English', es: 'Español', de: 'Deutsch', it: 'Italiano' };
const CODES = Object.keys(LANGUES), LOCALES = { fr: 'fr-FR', en: 'en-GB', es: 'es-ES', de: 'de-DE', it: 'it-IT' };
export let BLOCS = []; let TABLE = new Map();
export function chargerTextes(brut) { BLOCS = brut.replace(/\r/g, '').trim().split(/\n{2,}/).map(b => b.split('\n')); TABLE = new Map(BLOCS.map(b => [b[0], b])); }

// Contexte de la requête en cours : { langue, chemin, recherche, origine }
const contexte = new AsyncLocalStorage();
export const ctx = () => contexte.getStore() || { langue: 'fr', chemin: '/', recherche: '', origine: '' };
export const avec = (c, f) => contexte.run(c, f);
export const enLangue = (l, f) => avec({ ...ctx(), langue: CODES.includes(l) ? l : 'fr' }, f);
export const langue = () => ctx().langue;
export const locale = () => LOCALES[langue()];

export const euros = n => n == null || n === '' ? '–' : Number(n).toLocaleString(locale(), { style: 'currency', currency: 'EUR', maximumFractionDigits: 0, useGrouping: 'always' }).replace(/\s/g, '\u00a0');
export const nb = n => String(n).replace('.', langue() === 'en' ? '.' : ',');
export const jour = d => new Date(d.replace(' ', 'T') + 'Z').toLocaleDateString(locale(), { day: 'numeric', month: 'short', year: 'numeric' });
export const minuscule = s => langue() === 'de' ? s : s.toLowerCase(); // l'allemand garde la majuscule des noms

const signalees = new Set();
const remplir = (s, v) => s.replace(/\{(\d)\}/g, (_, i) => v[i]);
// t`Texte avec ${valeur}` ou t(variable). Un montant dans une variable (« Jusqu’à 300 € ») suit le format de la langue.
export function t(s, ...v) {
  if (s?.raw) s = s.reduce((a, x, i) => a + (i ? `{${i - 1}}` : '') + x, '');
  else if (langue() !== 'fr') s = String(s).replace(/\d[\d\s]*€/, m => `{${v.push(euros(+m.replace(/\D/g, ''))) - 1}}`);
  const l = TABLE.get(s)?.[CODES.indexOf(langue())];
  if (!l && langue() !== 'fr' && !signalees.has(s)) { signalees.add(s); console.error('Traduction manquante :', s); }
  return remplir(l || s, v);
}
// Texte saisi par le propriétaire (« cuir brun ») : traduit s'il est connu, sinon laissé tel quel.
export const libre = s => TABLE.get(String(s ?? '').trim().toLowerCase())?.[CODES.indexOf(langue())] ?? TABLE.get(s)?.[CODES.indexOf(langue())] ?? s;

// Adresse dans une langue : /montres → /en/montres. Gestion et fichiers ne changent pas.
export const adresse = (u, l = langue()) => l === 'fr' || !/^\/(?!\/|gestion|photos\/)/.test(u) ? u : `/${l}${u === '/' ? '' : u}`;
export const adresses = h => langue() === 'fr' ? h : h.replace(/ (href|action)="(\/[^"]*)"/g, (_, a, u) => ` ${a}="${adresse(u)}"`);
export function separer(chemin) {
  const m = /^\/(en|es|de|it)(\/.*)?$/.exec(chemin);
  return m ? { langue: m[1], chemin: m[2] || '/' } : { langue: 'fr', chemin };
}
