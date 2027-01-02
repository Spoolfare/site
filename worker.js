// Version Cloudflare : le site tourne dans un seul « Durable Object », avec sa base SQLite, gardé dans l'Union européenne.
// Les fichiers de public/ sont servis directement par Cloudflare.
import { DurableObject } from 'cloudflare:workers';
import textes from './lib/textes.txt';
import { brancher } from './lib/db.js';
import { chargerTextes } from './lib/langues.js';
import { configurer, repondre } from './lib/site.js';

export default {
  async fetch(req, env) {
    const u = new URL(req.url), local = !!env.ESSAI; // simulateur (test/parcours.mjs) : il ne connaît pas la zone « eu »
    if (!local && (u.protocol === 'http:' || u.hostname.startsWith('www.'))) { u.protocol = 'https:'; u.hostname = u.hostname.replace(/^www\./, ''); return Response.redirect(u.href, 301); }
    const ns = local ? env.BOUTIQUE : env.BOUTIQUE.jurisdiction('eu');
    return ns.get(ns.idFromName('boutique')).fetch(req);
  },
};

const PART = 1e6; // photos découpées : une ligne de la base est limitée en taille
export class Boutique extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    const sql = ctx.storage.sql, all = (s, ...p) => sql.exec(s, ...p).toArray();
    const base = { exec: s => { sql.exec(s); }, all, get: (s, ...p) => all(s, ...p)[0], run: (s, ...p) => { all(s, ...p); return { lastInsertRowid: all('SELECT last_insert_rowid() id')[0].id }; } };
    sql.exec('CREATE TABLE IF NOT EXISTS fichiers (nom TEXT NOT NULL, n INTEGER NOT NULL, octets BLOB NOT NULL, PRIMARY KEY (nom, n))');
    chargerTextes(textes); configurer({ code: env.CODE_INSTALLATION || '', envois: env.ESSAI ? 40 : 0 });
    brancher(base, {
      ecrire(nom, b) { for (let i = 0; i * PART < b.length; i++) sql.exec('INSERT INTO fichiers VALUES (?,?,?)', nom, i, new Uint8Array(b.subarray(i * PART, (i + 1) * PART))); },
      lire(nom) { const l = all('SELECT octets FROM fichiers WHERE nom=? ORDER BY n', nom); return l.length ? Buffer.concat(l.map(x => Buffer.from(x.octets))) : null; },
      supprimer(nom) { sql.exec('DELETE FROM fichiers WHERE nom=?', nom); },
    }, { avecExemples: env.ESSAI === 'exemples' });
  }

  // Présente la requête Cloudflare au site sous la forme qu'il connaît (celle de Node).
  fetch(r) {
    const u = new URL(r.url);
    const req = {
      method: r.method, url: u.pathname + u.search, headers: { ...Object.fromEntries(r.headers), host: u.host }, socket: { remoteAddress: '' },
      ip: r.headers.get('cf-connecting-ip') || 'inconnue', https: u.protocol === 'https:',
      async *[Symbol.asyncIterator]() { if (r.body) yield* r.body; },
    };
    return new Promise((ok, ko) => {
      let code = 200, h = {};
      const res = { headersSent: false, writeHead(c, e = {}) { code = c; h = e; res.headersSent = true; }, end(b) { ok(new Response(r.method === 'HEAD' || code === 303 ? null : b, { status: code, headers: h })); } };
      Promise.resolve(repondre(req, res)).catch(ko);
    });
  }
}
