// Données : tables, réglages, photos. Le moteur SQLite et le dépôt de photos sont fournis par
// l'hébergement : lib/hote-node.js (ordinateur, serveur Node) ou worker.js (Cloudflare).
import { randomBytes } from 'node:crypto';

let base, depot;
const SCHEMA = `
CREATE TABLE IF NOT EXISTS montres (
  id INTEGER PRIMARY KEY, marque TEXT NOT NULL, modele TEXT NOT NULL, reference TEXT DEFAULT '',
  annee TEXT DEFAULT '', diametre REAL, mouvement TEXT, style TEXT, etancheite INTEGER,
  cadran TEXT DEFAULT '', bracelet TEXT DEFAULT '', etat TEXT, boite INTEGER DEFAULT 0, papiers INTEGER DEFAULT 0,
  prix INTEGER NOT NULL, prix_achat INTEGER, description TEXT DEFAULT '', statut TEXT NOT NULL DEFAULT 'brouillon',
  exemple INTEGER DEFAULT 0, cree TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS propositions (
  id INTEGER PRIMARY KEY, code TEXT UNIQUE NOT NULL, marque TEXT NOT NULL, modele TEXT NOT NULL, reference TEXT DEFAULT '',
  annee TEXT DEFAULT '', etat TEXT, boite INTEGER DEFAULT 0, papiers INTEGER DEFAULT 0, prix_souhaite INTEGER,
  description TEXT DEFAULT '', nom TEXT NOT NULL, email TEXT NOT NULL, telephone TEXT DEFAULT '',
  statut TEXT NOT NULL DEFAULT 'nouvelle', offre INTEGER, message TEXT DEFAULT '', note TEXT DEFAULT '',
  montre_id INTEGER, cree TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS demandes (
  id INTEGER PRIMARY KEY, type TEXT NOT NULL, montre_id INTEGER, contexte TEXT DEFAULT '', nom TEXT NOT NULL,
  email TEXT NOT NULL, telephone TEXT DEFAULT '', message TEXT DEFAULT '', traitee INTEGER DEFAULT 0,
  cree TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS photos (
  id INTEGER PRIMARY KEY, proprio TEXT NOT NULL, proprio_id INTEGER NOT NULL, fichier TEXT NOT NULL, ordre INTEGER DEFAULT 0
);
CREATE INDEX IF NOT EXISTS photos_proprio ON photos (proprio, proprio_id, ordre);
CREATE TABLE IF NOT EXISTS sessions (jeton TEXT PRIMARY KEY, expire INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS reglages (cle TEXT PRIMARY KEY, valeur TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS essais (cle TEXT NOT NULL, t INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS essais_cle ON essais (cle, t);
`;
export function brancher(moteur, photos, { avecExemples = true } = {}) {
  base = moteur; depot = photos; base.exec(SCHEMA);
  // Langue du client, pour lui répondre dans la sienne (colonne ajoutée aux bases déjà créées).
  for (const table of ['propositions', 'demandes']) if (!all(`PRAGMA table_info(${table})`).some(c => c.name === 'langue')) base.exec(`ALTER TABLE ${table} ADD COLUMN langue TEXT DEFAULT 'fr'`);
  if (!lire('initialise')) { if (avecExemples) exemples(); ecrire('initialise', '1'); }
}

export const all = (sql, ...p) => base.all(sql, ...p);
export const get = (sql, ...p) => base.get(sql, ...p);
export const run = (sql, ...p) => base.run(sql, ...p);

export function insert(table, o) {
  const k = Object.keys(o);
  return Number(run(`INSERT INTO ${table} (${k}) VALUES (${k.map(() => '?')})`, ...Object.values(o)).lastInsertRowid);
}
export function update(table, id, o) {
  run(`UPDATE ${table} SET ${Object.keys(o).map(k => k + '=?')} WHERE id=?`, ...Object.values(o), id);
}

// ---- Réglages
const DEFAUTS = { nom: 'Voctra', email: '', telephone: '', ville: '', horaires: '', raison: '', siret: '', adresse: '', hebergeur: '' };
export function reglages() {
  const r = { ...DEFAUTS };
  for (const { cle, valeur } of all('SELECT * FROM reglages')) if (cle in DEFAUTS) r[cle] = valeur;
  return r;
}
export const lire = cle => get('SELECT valeur FROM reglages WHERE cle=?', cle)?.valeur;
export const ecrire = (cle, v) => run('INSERT INTO reglages VALUES (?,?) ON CONFLICT(cle) DO UPDATE SET valeur=excluded.valeur', cle, v);

// ---- Photos
export const lirePhoto = fichier => depot.lire(fichier);
export const photosDe = (proprio, id) => all('SELECT * FROM photos WHERE proprio=? AND proprio_id=? ORDER BY ordre, id', proprio, id);

// Le type est lu dans les octets du fichier, jamais dans le nom envoyé.
function extension(b) {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg';
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return 'webp';
  return null;
}
export async function lirePhotos(fichiers, max) {
  const out = [];
  for (const f of fichiers) {
    if (typeof f === 'string' || !f.size) continue;
    if (out.length >= max) throw new Error(`${max} photos au maximum.`);
    if (f.size > 8e6) throw new Error('Une photo dépasse 8 Mo.');
    const b = Buffer.from(await f.arrayBuffer());
    const ext = extension(b);
    if (!ext) throw new Error('Les photos doivent être au format JPEG, PNG ou WebP.');
    out.push({ b, ext });
  }
  return out;
}
const nomPhoto = ext => randomBytes(16).toString('hex') + '.' + ext;
const ordreSuivant = (p, id) => get('SELECT COALESCE(MAX(ordre),0)+1 n FROM photos WHERE proprio=? AND proprio_id=?', p, id).n;
export function ajouterPhotos(proprio, id, lues) {
  for (const { b, ext } of lues) {
    const fichier = nomPhoto(ext);
    depot.ecrire(fichier, b);
    insert('photos', { proprio, proprio_id: id, fichier, ordre: ordreSuivant(proprio, id) });
  }
}
export function copierPhotos(de, deId, vers, versId) {
  for (const p of photosDe(de, deId)) {
    const fichier = nomPhoto(p.fichier.split('.')[1]);
    depot.ecrire(fichier, depot.lire(p.fichier));
    insert('photos', { proprio: vers, proprio_id: versId, fichier, ordre: p.ordre });
  }
}
export function supprimerPhoto(p) {
  depot.supprimer(p.fichier);
  run('DELETE FROM photos WHERE id=?', p.id);
}
export function supprimer(table, proprio, id) {
  for (const p of photosDe(proprio, id)) supprimerPhoto(p);
  run(`DELETE FROM ${table} WHERE id=?`, id);
}

// ---- Fiches d'exemple au tout premier lancement
function exemples() {
  const ex = [
    ['Seiko', 'SKX007', 'SKX007K2', '2015', 42.5, 'automatique', 'plongee', 200, 'noir', 'caoutchouc', 'bon', 0, 0, 320],
    ['Tissot', 'PRX Powermatic 80', 'T137.407', '2022', 40, 'automatique', 'sport', 100, 'bleu', 'acier', 'tres-bon', 1, 1, 450],
    ['Omega', 'Speedmaster Professional', '3570.50', '2008', 42, 'manuel', 'chronographe', 50, 'noir', 'acier', 'tres-bon', 1, 1, 4200],
    ['Hamilton', 'Khaki Field Mechanical', 'H69439931', '2021', 38, 'manuel', 'terrain', 50, 'noir', 'nato vert', 'tres-bon', 1, 0, 340],
    ['Tudor', 'Black Bay 58', '79030B', '2021', 39, 'automatique', 'plongee', 200, 'bleu', 'acier', 'comme-neuf', 1, 1, 2850],
    ['Longines', 'Flagship', '', '1964', 35, 'manuel', 'habillee', 0, 'argent', 'cuir brun', 'bon', 0, 0, 690],
    ['Casio', 'Oceanus S100', 'OCW-S100', '2019', 41, 'quartz', 'sport', 100, 'bleu', 'acier', 'tres-bon', 1, 1, 380],
    ['Nomos', 'Tangente 38', '164', '2018', 37.5, 'manuel', 'habillee', 30, 'blanc', 'cuir noir', 'tres-bon', 1, 1, 1150],
  ];
  const cols = ['marque', 'modele', 'reference', 'annee', 'diametre', 'mouvement', 'style', 'etancheite', 'cadran', 'bracelet', 'etat', 'boite', 'papiers', 'prix'];
  for (const e of ex) insert('montres', {
    ...Object.fromEntries(cols.map((c, i) => [c, e[i]])), statut: 'en-vente', exemple: 1,
    description: "Fiche d'exemple : cette montre n'est pas réellement en vente. Elle montre à quoi ressemblera une annonce.",
  });
}
