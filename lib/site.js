// Le site lui-même : adresses, formulaires, connexion. Commun à server.js (Node) et worker.js (Cloudflare).
import { randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
import * as D from './db.js';
import * as P from './pages.js';
import * as G from './gestion.js';
import * as C from './commun.js';
import * as R from './revision.js';
import { complet } from './conseil.js';
import { t, avec, langue, adresse, separer, LANGUES } from './langues.js';

// proxy : derrière un proxy HTTPS de confiance. code : secret qui autorise la création du mot de passe à distance.
const reglage = { proxy: false, code: '' };
export const configurer = o => Object.assign(reglage, o);

class Stop extends Error { constructor(code, m) { super(m); this.code = code; } }
class Saisie extends Error {}

// ---- Réponses
export const ENTETES = {
  'Content-Security-Policy': "default-src 'none'; style-src 'self'; script-src 'self'; font-src 'self'; img-src 'self' blob:; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin',
};
const html = (res, corps, code = 200, h = {}) => { res.writeHead(code, { ...ENTETES, 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', ...h }); res.end(corps); };
const vers = (res, url, h = {}) => { res.writeHead(303, { ...ENTETES, Location: adresse(url), ...h }); res.end(); };
// ---- Requêtes
const ip = req => req.ip || (reglage.proxy && req.headers['x-forwarded-for']?.split(',').at(-1).trim()) || req.socket.remoteAddress;
const https = req => req.https ?? (reglage.proxy && req.headers['x-forwarded-proto'] === 'https');
const base = req => `${https(req) ? 'https' : 'http'}://${req.headers.host}`;
const local = req => !req.ip && /^(::1|127\.|::ffff:127\.)/.test(req.socket.remoteAddress) && !req.headers['x-forwarded-for'] && /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host || '');

// Compteur d'envois par visiteur, gardé une heure au plus. L'adresse IP est hachée.
function limiter(req, quoi, max, minutes) {
  const k = quoi + empreinte(ip(req)).slice(0, 24), maintenant = Date.now();
  D.run('DELETE FROM essais WHERE t<?', maintenant - 36e5);
  if (D.get('SELECT COUNT(*) n FROM essais WHERE cle=? AND t>?', k, maintenant - minutes * 6e4).n >= max) throw new Stop(429, 'Trop d’envois en peu de temps. Réessayez un peu plus tard.');
  D.run('INSERT INTO essais VALUES (?,?)', k, maintenant);
}

async function formulaire(req, max) {
  if (+req.headers['content-length'] > max) throw new Stop(413, 'Envoi trop lourd. Réduisez le nombre de photos.');
  const bouts = []; let n = 0;
  for await (const b of req) { if ((n += b.length) > max) throw new Stop(413, 'Envoi trop lourd. Réduisez le nombre de photos.'); bouts.push(b); }
  let f;
  try { f = await new Response(Buffer.concat(bouts), { headers: { 'content-type': req.headers['content-type'] || '' } }).formData(); }
  catch { throw new Stop(400, 'Formulaire illisible.'); }
  const v = {}; for (const [k, x] of f) if (typeof x === 'string') v[k] = x.trim().slice(0, 4000);
  return { v, photos: f.getAll('photos') };
}
const court = s => (s || '').slice(0, 200);
const parmi = (o, k) => Object.hasOwn(o, k ?? '') ? k : null;
function entier(s, nom, { min = 0, max = 1e7 } = {}) {
  if (s === '' || s == null) return null;
  const n = Math.round(Number(s.replace(/\s/g, '').replace(',', '.')));
  if (!Number.isFinite(n) || n < min || n > max) throw new Saisie(`${nom} : nombre invalide.`);
  return n;
}
function personne(v) {
  if (!v.nom) throw new Saisie('Indiquez votre nom.');
  if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(v.email || '')) throw new Saisie('Vérifiez votre adresse e-mail.');
  return { nom: court(v.nom), email: court(v.email), telephone: court(v.telephone) };
}

// ---- Connexion
const hacher = mdp => { const s = randomBytes(16); return s.toString('hex') + ':' + scryptSync(mdp, s, 64).toString('hex'); };
const verifier = mdp => { const [s, h] = (D.lire('mdp') || '').split(':'); return !!h && timingSafeEqual(scryptSync(mdp || '', Buffer.from(s, 'hex'), 64), Buffer.from(h, 'hex')); };
const empreinte = j => createHash('sha256').update(j).digest('hex');
const jeton = req => /(?:^|;\s*)session=([a-f0-9]{64})/.exec(req.headers.cookie || '')?.[1];
const connecte = req => { const j = jeton(req); return !!j && !!D.get('SELECT 1 x FROM sessions WHERE jeton=? AND expire>?', empreinte(j), Date.now()); };
const cookie = (req, j, age) => ({ 'Set-Cookie': `session=${j}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${https(req) ? '; Secure' : ''}` });
function ouvrir(req, res) {
  const j = randomBytes(32).toString('hex'), jours = 14;
  D.run('DELETE FROM sessions WHERE expire<?', Date.now());
  D.run('INSERT INTO sessions VALUES (?,?)', empreinte(j), Date.now() + jours * 864e5);
  vers(res, '/gestion', cookie(req, j, jours * 86400));
}

const demander = (type, v, plus = {}) => D.insert('demandes', { type, ...personne(v), message: v.message || '', langue: langue(), ...plus });
const code = () => { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; return Array.from(randomBytes(12), b => a[b % 32]).join('').replace(/(.{4})(?=.)/g, '$1-'); };

// ---- Site public
// Plan du site pour les moteurs de recherche : chaque page dans chaque langue, sans les brouillons ni les exemples.
function plan(origine) {
  const pages = ['/', '/montres', '/vendre', '/revision', '/conseil', '/a-propos', '/guides/acheter-occasion', '/guides/taille', '/contact', ...D.all("SELECT id FROM montres WHERE statut IN ('en-vente','reservee') AND exemple=0 ORDER BY id").map(m => '/montres/' + m.id)];
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + pages.flatMap(p => Object.keys(LANGUES).map(k => `<url><loc>${C.e(origine + adresse(p, k))}</loc></url>\n`)).join('') + '</urlset>\n';
}
async function publique(req, res, url, chemin, q) {
  const post = req.method === 'POST';
  let m;
  if (!post) {
    if (chemin === '/') return html(res, P.accueil());
    if (chemin === '/montres') return html(res, P.catalogue(q));
    if (chemin === '/vendre') return html(res, P.vendre());
    if (chemin === '/revision') return html(res, R.page({ v: { service: q.service } }));
    if (chemin === '/conseil') return html(res, P.conseil(q));
    if (chemin === '/a-propos') return html(res, P.aPropos());
    if (chemin === '/guides/acheter-occasion') return html(res, P.guideOccasion());
    if (chemin === '/guides/taille') return html(res, P.guideTaille());
    if (chemin === '/contact') return html(res, P.contact());
    if (chemin === '/merci') return html(res, P.merci());
    if (chemin === '/mentions-legales') return html(res, P.mentions());
    if (chemin === '/robots.txt') { res.writeHead(200, { 'Content-Type': 'text/plain' }); return res.end('User-agent: *\nDisallow: /gestion\nDisallow: /suivi\nDisallow: /*/suivi\n\nSitemap: ' + base(req) + '/sitemap.xml\n'); }
    if (chemin === '/sitemap.xml' && langue() === 'fr') { res.writeHead(200, { ...ENTETES, 'Content-Type': 'application/xml; charset=utf-8' }); return res.end(plan(base(req))); }
    if (chemin === '/suivi') return q.code ? vers(res, '/suivi/' + encodeURIComponent(q.code.trim().toUpperCase())) : html(res, P.suivi());
  }
  if (m = /^\/montres\/(\d+)(\/demande)?$/.exec(chemin)) {
    const w = D.get("SELECT * FROM montres WHERE id=? AND (statut<>'brouillon' OR ?)", +m[1], connecte(req) ? 1 : 0);
    if (!w) throw new Stop(404);
    if (!post && !m[2]) return html(res, P.fiche(w));
    if (post && m[2]) return envoyer(req, res, 1e5, (v, err) => P.fiche(w, { v, err }), v => {
      if (w.statut === 'vendue') throw new Saisie('Cette montre vient d’être vendue.');
      demander('montre', v, { montre_id: w.id }); return '/merci';
    });
  }
  if (m = /^\/suivi\/([A-Z0-9-]{1,30})$/.exec(chemin)) {
    if (!post) limiter(req, 'suivi', 60, 10);
    const p = D.get('SELECT * FROM propositions WHERE code=?', m[1]);
    if (!p) return html(res, P.suivi(null, { err: t`Aucune proposition ne correspond à ce code.` }), 404);
    if (!post) return html(res, P.suivi(p, { nouveau: q.nouveau === '1' }));
    const { v } = await formulaire(req, 1e4);
    if (['acceptee', 'refusee'].includes(v.reponse)) D.run("UPDATE propositions SET statut=? WHERE id=? AND statut='offre'", v.reponse, p.id);
    return vers(res, '/suivi/' + p.code);
  }
  if (post && chemin === '/contact') return envoyer(req, res, 1e5, (v, err) => P.contact({ v, err }), v => {
    if (!v.message) throw new Saisie('Écrivez votre message.');
    demander('contact', v); return '/merci';
  });
  if (post && chemin === '/conseil') return envoyer(req, res, 1e5, (v, err) => P.conseil(v, { v, err }), v => {
    if (!complet(v)) throw new Saisie('Répondez d’abord aux quatre questions.');
    demander('conseil', v, { contexte: P.resume(v) }); return '/merci';
  });
  if (post && chemin === '/revision') return envoyer(req, res, 3.5e7, (v, err) => R.page({ v, err }), async (v, photos) => {
    if (!R.service(v.service)) throw new Saisie('Choisissez un service.');
    if (!v.marque) throw new Saisie('Indiquez la marque de la montre.');
    const qui = personne(v); let lues; try { lues = await D.lirePhotos(photos, 4); } catch (x) { throw new Saisie(x.message); }
    D.ajouterPhotos('demande', demander('revision', { ...v, ...qui }, { contexte: R.resumeDevis(v) }), lues); return '/merci';
  });
  if (post && chemin === '/vendre') return envoyer(req, res, 5e7, (v, err) => P.vendre({ v, err }), async (v, photos) => {
    if (!v.marque || !v.modele) throw new Saisie('Indiquez la marque et le modèle.');
    if (!parmi(C.ETATS, v.etat)) throw new Saisie('Indiquez l’état de la montre.');
    const o = { marque: court(v.marque), modele: court(v.modele), reference: court(v.reference), annee: court(v.annee), etat: v.etat, boite: v.boite ? 1 : 0, papiers: v.papiers ? 1 : 0, prix_souhaite: entier(v.prix_souhaite, 'Prix souhaité', { min: 1 }), description: v.description || '', ...personne(v), langue: langue(), code: code() };
    let lues; try { lues = await D.lirePhotos(photos, 6); } catch (x) { throw new Saisie(x.message); }
    D.ajouterPhotos('proposition', D.insert('propositions', o), lues);
    return `/suivi/${o.code}?nouveau=1`;
  });
  throw new Stop(404);
}
// Traite un formulaire public : limite, piège à robots, réaffichage avec l'erreur et la saisie.
async function envoyer(req, res, max, page, action) {
  limiter(req, 'envoi', reglage.envois || 12, 60);
  const { v, photos } = await formulaire(req, max);
  if (v.site_web) return vers(res, '/merci');
  try { vers(res, await action(v, photos)); }
  catch (x) { if (!(x instanceof Saisie)) throw x; html(res, page(v, t(x.message)), 422); }
}

// ---- Gestion
async function gestion(req, res, url, chemin, q) {
  const post = req.method === 'POST', cree = !!D.lire('mdp');
  if (post && chemin === '/gestion/creer') {
    if (cree || !(local(req) || reglage.code)) throw new Stop(403, 'Pour créer le mot de passe à distance, ajoutez d’abord un secret nommé CODE_INSTALLATION chez votre hébergeur.');
    if (!local(req)) limiter(req, 'connexion', 8, 15);
    const { v } = await formulaire(req, 1e4), distant = !local(req);
    if (distant && !timingSafeEqual(Buffer.from(empreinte(v.code || '')), Buffer.from(empreinte(reglage.code)))) return html(res, G.connexion({ creation: true, distant, err: 'Code d’installation incorrect.' }), 403);
    if ((v.mdp || '').length < 10) return html(res, G.connexion({ creation: true, distant, err: '10 caractères au moins.' }), 422);
    D.ecrire('mdp', hacher(v.mdp)); return ouvrir(req, res);
  }
  if (post && chemin === '/gestion/connexion') {
    limiter(req, 'connexion', 8, 15);
    const { v } = await formulaire(req, 1e4);
    return verifier(v.mdp) ? ouvrir(req, res) : html(res, G.connexion({ err: 'Mot de passe incorrect.' }), 401);
  }
  if (!connecte(req)) {
    if (post) return vers(res, '/gestion');
    if (!cree && !local(req) && !reglage.code) throw new Stop(403, 'Pour créer le mot de passe à distance, ajoutez d’abord un secret nommé CODE_INSTALLATION chez votre hébergeur.');
    return html(res, G.connexion({ creation: !cree, distant: !local(req) }));
  }
  const msg = { enregistre: 'Enregistré.', supprime: 'Supprimé.', publie: 'Votre réponse est visible par le vendeur.', cree: 'Fiche créée en brouillon. Fixez le prix de vente, puis passez-la en vente.', mdp: 'Mot de passe changé.' }[q.ok];
  let m;
  if (!post) {
    if (chemin === '/gestion') return html(res, G.tableau(msg));
    if (chemin === '/gestion/montres') return html(res, G.montres(msg));
    if (chemin === '/gestion/montres/nouvelle') return html(res, G.montre({}));
    if (chemin === '/gestion/propositions') return html(res, G.propositions(msg));
    if (chemin === '/gestion/demandes') return html(res, G.demandes(msg));
    if (chemin === '/gestion/reglages') return html(res, G.pageReglages({ msg }));
  }
  if (post && chemin === '/gestion/sortir') { D.run('DELETE FROM sessions WHERE jeton=?', empreinte(jeton(req))); return vers(res, '/', cookie(req, '', 0)); }
  if (post && chemin === '/gestion/exemples') { for (const x of D.all('SELECT id FROM montres WHERE exemple=1')) D.supprimer('montres', 'montre', x.id); return vers(res, '/gestion?ok=supprime'); }
  if (post && chemin === '/gestion/reglages') {
    const { v } = await formulaire(req, 1e5);
    if (!v.nom) return html(res, G.pageReglages({ err: 'Indiquez le nom de la boutique.' }), 422);
    for (const k of Object.keys(D.reglages())) if (k in v) D.ecrire(k, court(v[k]));
    return vers(res, '/gestion/reglages?ok=enregistre');
  }
  if (post && chemin === '/gestion/mot-de-passe') {
    const { v } = await formulaire(req, 1e4);
    if (!verifier(v.ancien)) return html(res, G.pageReglages({ err: 'Mot de passe actuel incorrect.' }), 422);
    if ((v.mdp || '').length < 10) return html(res, G.pageReglages({ err: 'Le nouveau mot de passe doit faire 10 caractères au moins.' }), 422);
    D.ecrire('mdp', hacher(v.mdp)); D.run('DELETE FROM sessions WHERE jeton<>?', empreinte(jeton(req)));
    return vers(res, '/gestion/reglages?ok=mdp');
  }
  if (m = /^\/gestion\/montres\/(\d+|nouvelle)(\/supprimer)?$/.exec(chemin)) {
    const w = m[1] === 'nouvelle' ? {} : D.get('SELECT * FROM montres WHERE id=?', +m[1]);
    if (!w) throw new Stop(404);
    if (!post) return html(res, G.montre(w, { msg }));
    if (m[2]) { D.supprimer('montres', 'montre', w.id); return vers(res, '/gestion/montres?ok=supprime'); }
    const { v, photos } = await formulaire(req, 9e7);
    try {
      if (!v.marque || !v.modele) throw new Saisie('Indiquez la marque et le modèle.');
      const diametre = v.diametre ? Number(v.diametre.replace(',', '.')) : null;
      if (diametre !== null && !(diametre >= 10 && diametre <= 70)) throw new Saisie('Diamètre : entre 10 et 70 mm.');
      const o = { marque: court(v.marque), modele: court(v.modele), reference: court(v.reference), annee: court(v.annee), prix: entier(v.prix, 'Prix de vente'), prix_achat: entier(v.prix_achat, 'Prix d’achat'), statut: parmi(C.STATUTS, v.statut) || 'brouillon', etat: parmi(C.ETATS, v.etat), style: parmi(C.STYLES, v.style), mouvement: parmi(C.MOUVEMENTS, v.mouvement), diametre, etancheite: entier(v.etancheite, 'Étanchéité'), cadran: court(v.cadran), bracelet: court(v.bracelet), boite: v.boite ? 1 : 0, papiers: v.papiers ? 1 : 0, description: v.description || '', exemple: 0 };
      if (o.prix == null) throw new Saisie('Indiquez le prix de vente.');
      if (!o.prix && o.statut === 'en-vente') throw new Saisie('Fixez un prix avant de mettre en vente.');
      let lues; try { lues = await D.lirePhotos(photos, 10); } catch (x) { throw new Saisie(x.message); }
      const id = w.id || D.insert('montres', o);
      if (w.id) D.update('montres', id, o);
      D.ajouterPhotos('montre', id, lues);
      return vers(res, `/gestion/montres/${id}?ok=enregistre`);
    } catch (x) { if (!(x instanceof Saisie)) throw x; return html(res, G.montre({ ...v, id: w.id }, { err: x.message }), 422); }
  }
  if (post && (m = /^\/gestion\/photos\/(\d+)$/.exec(chemin))) {
    const p = D.get("SELECT * FROM photos WHERE id=? AND proprio='montre'", +m[1]); if (!p) throw new Stop(404);
    const { v } = await formulaire(req, 1e4);
    if (v.action === 'supprimer') D.supprimerPhoto(p);
    if (v.action === 'premiere') D.run("UPDATE photos SET ordre=(SELECT MIN(ordre)-1 FROM photos WHERE proprio='montre' AND proprio_id=?) WHERE id=?", p.proprio_id, p.id);
    return vers(res, `/gestion/montres/${p.proprio_id}?ok=enregistre`);
  }
  if (m = /^\/gestion\/propositions\/(\d+)$/.exec(chemin)) {
    const p = D.get('SELECT * FROM propositions WHERE id=?', +m[1]); if (!p) throw new Stop(404);
    if (!post) return html(res, G.proposition(p, { base: base(req), msg }));
    const { v } = await formulaire(req, 1e5), ici = `/gestion/propositions/${p.id}`;
    const conclue = ['acceptee', 'achetee'].includes(p.statut);
    if (v.action === 'note') { D.update('propositions', p.id, { note: v.note || '' }); return vers(res, ici + '?ok=enregistre'); }
    if (v.action === 'supprimer') { D.supprimer('propositions', 'proposition', p.id); return vers(res, '/gestion/propositions?ok=supprime'); }
    if (v.action === 'offre' && !conclue) {
      try {
        const offre = entier(v.offre, 'Offre', { min: 1 }); if (!offre) throw new Saisie('Indiquez le montant de votre offre.');
        D.update('propositions', p.id, { offre, message: v.message || '', statut: 'offre' }); return vers(res, ici + '?ok=publie');
      } catch (x) { if (!(x instanceof Saisie)) throw x; return html(res, G.proposition({ ...p, message: v.message }, { base: base(req), err: x.message }), 422); }
    }
    if (v.action === 'decliner' && !conclue) { D.update('propositions', p.id, { message: v.message || '', statut: 'declinee' }); return vers(res, ici + '?ok=publie'); }
    if (v.action === 'acheter' && p.statut === 'acceptee') {
      const id = D.insert('montres', { marque: p.marque, modele: p.modele, reference: p.reference, annee: p.annee, etat: p.etat, boite: p.boite, papiers: p.papiers, prix: 0, prix_achat: p.offre, statut: 'brouillon' });
      D.copierPhotos('proposition', p.id, 'montre', id);
      D.update('propositions', p.id, { statut: 'achetee', montre_id: id });
      return vers(res, `/gestion/montres/${id}?ok=cree`);
    }
    return vers(res, ici);
  }
  if (post && (m = /^\/gestion\/demandes\/(\d+)$/.exec(chemin))) {
    const { v } = await formulaire(req, 1e4);
    if (v.action === 'basculer') D.run('UPDATE demandes SET traitee=1-traitee WHERE id=?', +m[1]);
    if (v.action === 'supprimer') D.supprimer('demandes', 'demande', +m[1]);
    return vers(res, '/gestion/demandes?ok=' + (v.action === 'supprimer' ? 'supprime' : 'enregistre'));
  }
  throw new Stop(404);
}

export function repondre(req, res) {
  const u = URL.canParse(req.url, 'http://x') ? new URL(req.url, 'http://x') : new URL('http://x/introuvable');
  const s = separer(u.pathname.replace(/(.)\/$/, '$1'));
  // Page à rouvrir si l'on change de langue (après un envoi en erreur, celle du formulaire).
  return avec({ langue: s.langue, chemin: s.chemin.replace(/\/demande$/, ''), recherche: u.search, origine: base(req) }, () => traiter(req, res, u, s.chemin));
}
async function traiter(req, res, url, chemin) {
  try {
    const q = Object.fromEntries(url.searchParams);
    if (req.method === 'POST') {
      // Protection CSRF : un formulaire ne peut venir que du site lui-même.
      const o = req.headers.origin;
      if (req.headers['sec-fetch-site'] ? req.headers['sec-fetch-site'] !== 'same-origin' : !o || !URL.canParse(o) || new URL(o).host !== req.headers.host) throw new Stop(403, 'Envoi refusé : le formulaire ne vient pas de ce site.');
    } else if (req.method !== 'GET' && req.method !== 'HEAD') throw new Stop(405, 'Méthode non prise en charge.');
    else {
      if (/^\/photos\/[a-f0-9]{32}\.(jpg|png|webp)$/.test(chemin)) {
        const b = D.lirePhoto(chemin.slice(8)); if (!b) throw new Stop(404);
        res.writeHead(200, { ...ENTETES, 'Content-Type': { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }[chemin.split('.')[1]], 'Cache-Control': 'private, max-age=86400' }); return res.end(b);
      }
    }
    if (langue() !== 'fr' && /^\/gestion(\/|$)/.test(chemin)) throw new Stop(404);
    await (/^\/gestion(\/|$)/.test(chemin) ? gestion : publique)(req, res, url, chemin, q);
  } catch (x) {
    if (!(x instanceof Stop)) console.error(req.method, req.url.split('?')[0], x);
    if (res.headersSent) return res.end();
    const c = x instanceof Stop ? x.code : 500;
    html(res, c === 404 ? P.perdu() : P.perdu(c === 500 ? t`Une erreur est survenue` : t`Action impossible`, c === 500 ? t`Réessayez dans un instant.` : t(x.message)), c, c === 413 ? { Connection: 'close' } : {});
  }
}
