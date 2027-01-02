// Espace de gestion (réservé au propriétaire).
import { all, get, reglages, photosDe } from './db.js';
import * as c from './commun.js';
import { t, enLangue, adresse, LANGUES } from './langues.js';
const { e, euros, champ, choix, texte, coche } = c;
const page = (titre, actif, corps) => c.gabarit({ titre, actif, corps: `<section class="page">${corps}</section>`, noindex: true, gestion: true });
const ok = m => m ? `<p class="message ok" role="status">${e(m)}</p>` : '';
const pastille = (s, o) => `<span class="pastille s-${s}">${o[s]}</span>`;

export const connexion = ({ creation, distant, err }) => c.gabarit({ titre: 'Gestion', noindex: true, corps: `<section class="page etroite"><h1>${creation ? 'Créez votre mot de passe' : 'Espace de gestion'}</h1>${creation ? '<p class="chapeau">Il protège vos annonces et les coordonnées de vos clients. 10 caractères au moins.</p>' : ''}${c.erreur(err)}
<form method="post" action="/gestion/${creation ? 'creer' : 'connexion'}" class="formulaire"><input type="text" name="u" value="gestion" autocomplete="username" hidden>${creation && distant ? champ('Code d’installation', 'code', { requis: true, aide: 'Celui que vous avez enregistré chez Cloudflare sous le nom CODE_INSTALLATION.', attrs: 'autocomplete="off"' }) : ''}${champ('Mot de passe', 'mdp', { type: 'password', requis: true, attrs: `autocomplete="${creation ? 'new' : 'current'}-password" ${creation ? 'minlength="10"' : ''}` })}<button class="bouton">${creation ? 'Créer et entrer' : 'Entrer'}</button></form></section>` });

export function tableau(msg) {
  const n = s => get(s).n, r = reglages();
  const stock = get("SELECT COUNT(*) n, COALESCE(SUM(prix),0) t FROM montres WHERE statut IN ('en-vente','reservee') AND exemple=0");
  const ex = n('SELECT COUNT(*) n FROM montres WHERE exemple=1');
  const manque = [!r.email && 'e-mail', !r.raison && 'nom ou raison sociale', !r.siret && 'SIRET', !r.adresse && 'adresse', !r.hebergeur && 'hébergeur'].filter(Boolean);
  return page('Vue d’ensemble', '/gestion', `<div class="titre-ligne"><h1>Vue d’ensemble</h1><form method="post" action="/gestion/sortir"><button class="lien">Se déconnecter</button></form></div>${ok(msg)}
<div class="chiffres"><a href="/gestion/propositions"><strong>${n("SELECT COUNT(*) n FROM propositions WHERE statut='nouvelle'")}</strong>propositions à étudier</a><a href="/gestion/propositions"><strong>${n("SELECT COUNT(*) n FROM propositions WHERE statut='acceptee'")}</strong>offres acceptées, à conclure</a><a href="/gestion/demandes"><strong>${n('SELECT COUNT(*) n FROM demandes WHERE traitee=0')}</strong>demandes à traiter</a><a href="/gestion/montres"><strong>${stock.n}</strong>montres en vente ou réservées, ${euros(stock.t)}</a></div>
${ex ? `<div class="message"><p>${ex} fiches d’exemple sont visibles sur le site. Retirez-les avant d’ouvrir au public.</p><form method="post" action="/gestion/exemples" data-confirmer="Supprimer toutes les fiches d’exemple ?"><button class="bouton petit">Supprimer les exemples</button></form></div>` : ''}
${manque.length ? `<p class="message">Il manque dans vos réglages : ${manque.join(', ')}. <a href="/gestion/reglages">Compléter</a></p>` : ''}
<div class="actions"><a class="bouton" href="/gestion/montres/nouvelle">Ajouter une montre</a><a class="bouton clair" href="/">Voir le site</a></div>`);
}

export const montres = msg => {
  const l = all('SELECT * FROM montres ORDER BY id DESC');
  return page('Montres', '/gestion/montres', `<div class="titre-ligne"><h1>Montres</h1><a class="bouton" href="/gestion/montres/nouvelle">Ajouter une montre</a></div>${ok(msg)}
${l.length ? `<ul class="liste">${l.map(m => `<li>${c.visuel(m, 'mini')}<div><a href="/gestion/montres/${m.id}"><strong>${e(m.marque)} ${e(m.modele)}</strong></a><p>${e([m.reference, m.annee].filter(Boolean).join(', '))}${m.exemple ? ' Exemple' : ''}</p></div>${pastille(m.statut, c.STATUTS)}<div class="droite"><strong>${euros(m.prix)}</strong>${m.prix_achat != null ? `<p>marge ${euros(m.prix - m.prix_achat)}</p>` : ''}</div></li>`).join('')}</ul>` : '<p class="vide">Aucune montre. Ajoutez la première.</p>'}`);
};

export function montre(m, { err, msg } = {}) {
  const ph = m.id ? photosDe('montre', m.id) : [];
  const nombre = 'inputmode="numeric" min="0"';
  return page(m.id ? 'Modifier' : 'Nouvelle montre', '/gestion/montres', `<h1>${m.id ? `${e(m.marque)} ${e(m.modele)}` : 'Nouvelle montre'}</h1>${ok(msg)}${c.erreur(err)}
${ph.length ? `<div class="photos-edit">${ph.map((p, i) => `<form method="post" action="/gestion/photos/${p.id}"><img src="/photos/${p.fichier}" alt="Photo ${i + 1}"><div>${i ? '<button class="lien" name="action" value="premiere">Mettre en premier</button>' : '<span>Photo principale</span>'}<button class="lien rouge" name="action" value="supprimer">Supprimer</button></div></form>`).join('')}</div>` : ''}
<form method="post" action="/gestion/montres/${m.id || 'nouvelle'}" enctype="multipart/form-data" class="formulaire">
${champ('Marque', 'marque', { v: m.marque, requis: true })}${champ('Modèle', 'modele', { v: m.modele, requis: true })}${champ('Référence', 'reference', { v: m.reference })}${champ('Année', 'annee', { v: m.annee })}
${champ('Prix de vente en euros', 'prix', { v: m.prix, type: 'number', requis: true, attrs: nombre })}${champ('Prix d’achat en euros', 'prix_achat', { v: m.prix_achat, type: 'number', attrs: nombre, aide: 'Visible par vous seul.' })}
${choix('Statut', 'statut', c.STATUTS, { v: m.statut || 'brouillon', requis: true, vide: null })}${choix('État', 'etat', c.ETATS, { v: m.etat })}
${choix('Style', 'style', c.STYLES, { v: m.style, requis: true })}${choix('Mouvement', 'mouvement', c.MOUVEMENTS, { v: m.mouvement, requis: true })}
${champ('Diamètre en mm', 'diametre', { v: m.diametre, type: 'number', attrs: 'step="0.1" min="10" max="70"', aide: 'Utilisé par le conseil.' })}${champ('Étanchéité en mètres', 'etancheite', { v: m.etancheite, type: 'number', attrs: nombre, aide: 'Utilisée par le conseil.' })}
${champ('Cadran', 'cadran', { v: m.cadran, attrs: 'placeholder="bleu"' })}${champ('Bracelet', 'bracelet', { v: m.bracelet, attrs: 'placeholder="acier, cuir brun…"' })}
<div class="coches">${coche('Boîte', 'boite', m.boite)}${coche('Papiers', 'papiers', m.papiers)}</div>${texte('Description', 'description', { v: m.description, lignes: 6 })}
${c.champPhotos(10, 'Jusqu’à 10 à la fois. Sans photo, un dessin est affiché.')}<div class="actions"><button class="bouton">Enregistrer</button>${m.id ? `<a class="bouton clair" href="/montres/${m.id}">Voir l’annonce</a>` : ''}</div></form>
${m.id ? `<form method="post" action="/gestion/montres/${m.id}/supprimer" data-confirmer="Supprimer cette montre et ses photos ? C’est définitif."><button class="lien rouge">Supprimer cette montre</button></form>` : ''}`);
}

export const propositions = msg => {
  const l = all("SELECT * FROM propositions ORDER BY CASE statut WHEN 'acceptee' THEN 0 WHEN 'nouvelle' THEN 1 WHEN 'offre' THEN 2 ELSE 3 END, id DESC");
  return page('Propositions', '/gestion/propositions', `<h1>Propositions de rachat</h1>${ok(msg)}${l.length ? `<ul class="liste">${l.map(p => { const f = photosDe('proposition', p.id)[0]; return `<li><div class="visuel mini">${f ? `<img src="/photos/${f.fichier}" alt="">` : ''}</div><div><a href="/gestion/propositions/${p.id}"><strong>${e(p.marque)} ${e(p.modele)}</strong></a><p>${e(p.nom)}, ${c.jour(p.cree)}</p></div>${pastille(p.statut, c.STATUTS_PROP)}<div class="droite"><strong>${euros(p.prix_souhaite)}</strong><p>${p.offre ? `offre ${euros(p.offre)}` : 'demandé'}</p></div></li>`; }).join('')}</ul>` : '<p class="vide">Aucune proposition pour l’instant.</p>'}`);
};

export function proposition(p, { base, err, msg }) {
  const ph = photosDe('proposition', p.id), r = reglages();
  const lien = base + adresse('/suivi/' + p.code, p.langue), objet = `${p.marque} ${p.modele}`; // e-mail dans la langue du vendeur
  const [sujet, corps] = enLangue(p.langue, () => [t`Votre ${objet}`, `${t`Bonjour ${p.nom},`}\n\n${t`Nous avons étudié votre ${objet}. Notre réponse est ici :`}\n${lien}\n\n${r.nom}`]).map(encodeURIComponent);
  return page('Proposition', '/gestion/propositions', `<h1>${e(p.marque)} ${e(p.modele)}</h1><p>${pastille(p.statut, c.STATUTS_PROP)}</p>${ok(msg)}${c.erreur(err)}
${ph.length ? `<div class="photos-edit">${ph.map((f, i) => `<a href="/photos/${f.fichier}" target="_blank"><img src="/photos/${f.fichier}" alt="Photo ${i + 1}"></a>`).join('')}</div>` : '<p class="note">Aucune photo jointe.</p>'}
<dl class="infos">${[['Prix souhaité', euros(p.prix_souhaite)], ['Référence', p.reference], ['Année', p.annee], ['État', c.ETATS[p.etat]], ['Boîte', p.boite ? 'Oui' : 'Non'], ['Papiers', p.papiers ? 'Oui' : 'Non'], ['Vendeur', p.nom], ['E-mail', p.email], ['Téléphone', p.telephone], ['Langue', LANGUES[p.langue]], ['Reçue le', c.jour(p.cree)]].filter(x => x[1]).map(([a, b]) => `<div><dt>${a}</dt><dd>${e(b)}</dd></div>`).join('')}</dl>
${p.description ? `<p class="desc">${e(p.description)}</p>` : ''}
${['achetee', 'acceptee'].includes(p.statut) ? '' : `<h2>Votre réponse</h2><form method="post" action="/gestion/propositions/${p.id}" class="formulaire">${champ('Votre offre en euros', 'offre', { v: p.offre, type: 'number', attrs: 'min="1" inputmode="numeric"' })}${texte('Message au vendeur', 'message', { v: p.message, lignes: 3 })}<div class="actions"><button class="bouton" name="action" value="offre">Publier l’offre</button><button class="bouton clair" name="action" value="decliner">Décliner la montre</button></div></form>`}
${p.statut === 'nouvelle' ? '' : `<div class="message"><p>Le vendeur voit votre réponse sur son lien de suivi. Le site n’envoie pas d’e-mail : prévenez-le vous-même.</p><a class="bouton petit" href="mailto:${encodeURIComponent(p.email)}?subject=${sujet}&amp;body=${corps}">Préparer l’e-mail</a></div>`}
${p.statut === 'acceptee' ? `<h2>Conclure l’achat</h2><p>Une fois la montre reçue et payée, créez sa fiche : infos, photos et prix d’achat sont repris dans un brouillon.</p><form method="post" action="/gestion/propositions/${p.id}"><button class="bouton" name="action" value="acheter">Montre achetée, créer la fiche</button></form>` : ''}
${p.montre_id ? `<p><a href="/gestion/montres/${p.montre_id}">Voir la fiche de cette montre</a></p>` : ''}
<h2>Note privée</h2><form method="post" action="/gestion/propositions/${p.id}" class="formulaire">${texte('Visible par vous seul', 'note', { v: p.note, lignes: 3 })}<button class="bouton clair" name="action" value="note">Enregistrer la note</button></form>
<form method="post" action="/gestion/propositions/${p.id}" data-confirmer="Supprimer cette proposition et ses photos ? C’est définitif."><button class="lien rouge" name="action" value="supprimer">Supprimer cette proposition</button></form>`);
}

const TYPES = { montre: 'Montre demandée', conseil: 'Demande de conseil', contact: 'Message', revision: 'Devis de révision' };
export const demandes = msg => {
  const l = all('SELECT d.*, m.marque, m.modele FROM demandes d LEFT JOIN montres m ON m.id=d.montre_id ORDER BY traitee, d.id DESC');
  return page('Demandes', '/gestion/demandes', `<h1>Demandes</h1>${ok(msg)}${l.length ? l.map(d => `<article class="ticket${d.traitee ? ' fait' : ''}"><h2>${TYPES[d.type]}${d.marque ? ` : <a href="/gestion/montres/${d.montre_id}">${e(d.marque)} ${e(d.modele)}</a>` : ''}</h2><p>${e(d.nom)}, <a href="mailto:${encodeURIComponent(d.email)}">${e(d.email)}</a>${d.telephone ? `, <a href="tel:${e(d.telephone.replace(/\s/g, ''))}">${e(d.telephone)}</a>` : ''}, ${c.jour(d.cree)}${d.langue !== 'fr' ? `, langue : ${LANGUES[d.langue]}` : ''}</p>${d.contexte ? `<p class="desc note">${e(d.contexte)}</p>` : ''}${d.message ? `<p class="desc">${e(d.message)}</p>` : ''}${d.type === 'revision' ? (ph => ph.length ? `<div class="photos-edit">${ph.map((f, i) => `<a href="/photos/${f.fichier}" target="_blank"><img src="/photos/${f.fichier}" alt="Photo ${i + 1}"></a>`).join('')}</div>` : '')(photosDe('demande', d.id)) : ''}
<form method="post" action="/gestion/demandes/${d.id}" class="actions"><button class="bouton petit clair" name="action" value="basculer">${d.traitee ? 'Remettre à traiter' : 'Marquer comme traitée'}</button></form><form method="post" action="/gestion/demandes/${d.id}" data-confirmer="Supprimer cette demande ? C’est définitif."><button class="lien rouge" name="action" value="supprimer">Supprimer</button></form></article>`).join('') : '<p class="vide">Aucune demande pour l’instant.</p>'}`);
};

export function pageReglages({ msg, err } = {}) {
  const r = reglages(), f = (l, n, o = {}) => champ(l, n, { v: r[n], ...o });
  return page('Réglages', '/gestion/reglages', `<h1>Réglages</h1>${ok(msg)}${c.erreur(err)}<form method="post" action="/gestion/reglages" class="formulaire"><h2>Affiché sur le site</h2>${f('Nom de la boutique', 'nom', { requis: true })}${f('Ville', 'ville')}${f('Horaires', 'horaires', { attrs: 'placeholder="Sur rendez-vous, du mardi au samedi"' })}${f('E-mail de contact', 'email', { type: 'email' })}${f('Téléphone', 'telephone', { type: 'tel' })}
<h2>Mentions légales</h2>${f('Nom ou raison sociale', 'raison')}${f('SIRET', 'siret')}${f('Adresse', 'adresse')}${f('Hébergeur du site', 'hebergeur', { aide: 'Nom et adresse.' })}<button class="bouton">Enregistrer</button></form>
<h2>Mot de passe</h2><form method="post" action="/gestion/mot-de-passe" class="formulaire">${champ('Mot de passe actuel', 'ancien', { type: 'password', requis: true, attrs: 'autocomplete="current-password"' })}${champ('Nouveau mot de passe', 'mdp', { type: 'password', requis: true, attrs: 'minlength="10" autocomplete="new-password"' })}<button class="bouton clair">Changer</button></form>`);
}
