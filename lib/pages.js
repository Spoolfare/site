// Pages publiques.
import { all, get, reglages, photosDe } from './db.js';
import { montreSvg } from './montre-svg.js';
import * as c from './commun.js';
import { liensGuides, essayage } from './guides.js';
import { encart } from './revision.js';
import { t, libre, langue } from './langues.js';
import { QUESTIONS, TYPES, questions, styleVoulu, complet, profil, recommander, resume, effet, apparence, depart } from './conseil.js';
const { e, euros, nb, gabarit, champ, choix, texte, coche, etape } = c;

// Choix chiffrés du plus petit au plus grand, « sans limite » ou « je ne sais pas » à la fin.
const ordre = (a, b) => (+a[0] || 1e9) - (+b[0] || 1e9);

export const carte = (m, extra = '') => `<article class="carte">${c.visuel(m)}<div class="carte-txt">
<h3><a href="/montres/${m.id}"><span>${e(m.marque)}</span> ${e(m.modele)}</a></h3>
<p>${[m.annee, m.diametre && nb(m.diametre) + ' mm', m.mouvement && t(c.MOUVEMENTS[m.mouvement]).split(' ')[0]].filter(Boolean).map(e).join(', ')}</p>
<p class="prix">${euros(m.prix)}${m.statut === 'reservee' ? ` <em>${t`Réservée`}</em>` : ''}${m.exemple ? ` <em>${t`Exemple`}</em>` : ''}</p>${extra}</div></article>`;

// Montre de l'accueil : modèle générique, sans marque.
const VITRINE = { cadran: 'argent', bracelet: 'cuir noir', style: 'habillee', mouvement: 'manuel' };
const ETAPES = [
  ['Le verre et le cadran', 'Un verre rayé se polit ou se remplace. Un cadran repeint ou des aiguilles changées pèsent bien plus sur le prix.'],
  ['Le fond et le mouvement', 'Le numéro de série doit correspondre au modèle. La date de la dernière révision compte autant que l’état du boîtier.'],
];
// Les cinq styles, montrés tant que la vitrine est vide : modèles génériques, pas des montres à vendre.
const FAMILLES = [
  ['plongee', 'Lunette tournante, index lumineux, bonne étanchéité. Elle ne craint pas le quotidien.'],
  ['habillee', 'Boîtier fin et cadran épuré. Elle se glisse sous une manche de chemise.'],
  ['chronographe', 'Des compteurs pour mesurer un temps. Souvent plus épaisse, et plus chère à réviser.'],
  ['terrain', 'De grands chiffres, lus d’un coup d’œil. Un héritage des montres militaires.'],
  ['sport', 'Bracelet acier et boîtier robuste. À l’aise au bureau comme le week-end.'],
];
const familles = () => `<section class="familles"><div class="titre-ligne"><h2>${t`Cinq styles pour se repérer`}</h2><a href="/conseil">${t`Trouver le mien en quatre questions`}</a></div>
<ul>${FAMILLES.map(([k, x]) => `<li><div class="visuel" data-rendu="${c.fiche3d(TYPES[k])}" data-nom="${e(reglages().nom)}">${c.rendu(TYPES[k]) + c.rendu(TYPES[k], 'biais') || montreSvg(TYPES[k])}</div><div><h3><a href="/conseil?style=${k}">${t(c.STYLES[k])}</a></h3><p>${t(x)}</p><p class="vers" aria-hidden="true">${t`Choisir ce style`}</p></div></li>`).join('')}</ul><p class="note">${t`Modèles 3D d’illustration. Ces montres ne sont pas à vendre.`}</p></section>`;
const attente = () => `<section class="attente"><div><h2>${t`Aucune montre en vente pour le moment`}</h2><p>${t`Dites-nous ce que vous cherchez : un modèle, un budget, une taille. Nous vous répondrons personnellement.`}</p></div><div class="actions"><a class="bouton" href="/contact">${t`Décrire ma recherche`}</a><a class="bouton clair" href="/vendre">${t`Vendre ma montre`}</a></div></section>`;
const DEROULE = () => `<li>${t`<strong>Vous la décrivez</strong>Marque, modèle, état, quelques photos et le prix que vous en attendez.`}</li><li>${t`<strong>Nous l’étudions</strong>Notre offre s’affiche sur votre lien de suivi personnel.`}</li><li>${t`<strong>Vous décidez</strong>Vous acceptez ou refusez en un clic. Rien n’est engagé avant.`}</li>`;

// Une question du conseil, en cartes ; et la montre 3D qui l'accompagne.
const question = (q, i, n, r, ouverte) => `<fieldset data-etape${ouverte ? ' data-ici' : ''}><legend tabindex="-1" data-titre><small>${t`Question ${i + 1} sur ${n}`}</small>${t(q.titre)}</legend><p>${t(q.aide)}</p>${c.cartes(q.cle, Object.entries(q.choix).sort(ordre), { v: r[q.cle], notes: q.notes, attrs: k => ` data-effet="${e(JSON.stringify(effet(q.cle, k)))}"` })}</fieldset>`;
const guide3d = r => `<div class="guide-montre" data-guide="${e(JSON.stringify(apparence(r)))}" data-depart="${e(JSON.stringify(depart(r)))}" data-nom="${e(reglages().nom)}" aria-hidden="true">${montreSvg(apparence(r))}</div>`;

export function accueil() {
  const m = all("SELECT * FROM montres WHERE statut='en-vente' ORDER BY id DESC LIMIT 4");
  return gabarit({
    titre: '', classe: 'accueil', description: t`Montres d’occasion à vendre, rachat sur photos, révision et entretien, aide pour choisir.`,
    corps: `<div class="scene" data-scene="${e(JSON.stringify(VITRINE))}" data-nom="${e(reglages().nom)}"><div class="scene-fond"><div class="scene-fixe"><img class="affiche" src="/rendus/accueil.webp" srcset="/rendus/accueil-petit.webp 1000w, /rendus/accueil.webp 1800w" sizes="(orientation:portrait) 109svh, 173svh" width="1800" height="1980" alt="" fetchpriority="high"><canvas aria-hidden="true"></canvas><a class="passer" href="#suite">${t`Passer l’animation`}</a></div></div>
<section class="hero"><h1>${t`Votre prochaine montre a déjà vécu.`}</h1><p>${t`Montres d’occasion : achat, vente, révision et conseil.`}</p>
<ul class="confiance">${[t`Contrôle visuel`, t`Précision mesurée`, t`Envoi suivi et assuré`, t`Un seul interlocuteur`].map(x => `<li>${x}</li>`).join('')}</ul>
<div class="actions">${m.length ? `<a class="bouton" href="/montres">${t`Voir les montres`}</a><a class="bouton clair" href="/vendre">${t`Vendre ma montre`}</a>` : `<a class="bouton" href="/vendre">${t`Vendre ma montre`}</a><a class="bouton clair" href="/conseil">${t`Trouver ma montre`}</a>`}</div></section>
${ETAPES.map(([titre, x], i) => `<section class="etape"><div><h2>${t(titre)}</h2><p>${t(x)}</p>${i === 1 ? `<a class="bouton blanc" href="/conseil">${t`Bien choisir sa montre`}</a>` : ''}</div></section>`).join('')}</div>
${m.length ? `<section class="bloc" id="suite"><div class="titre-ligne"><h2>${t`Dernières arrivées`}</h2><a href="/montres">${t`Toutes les montres`}</a></div>
<div class="grille quatre">${m.map(x => carte(x)).join('')}</div></section>` : `<div class="bloc" id="suite">${familles()}</div>`}
<section class="rachat"><div class="rachat-img" data-rendu="${c.fiche3d({ cadran: 'bleu', bracelet: 'acier', style: 'plongee', mouvement: 'automatique', etancheite: 200 })}" data-pose="grand" data-nom="${e(reglages().nom)}">${c.rendu({ cadran: 'bleu', bracelet: 'acier', style: 'plongee', mouvement: 'automatique', etancheite: 200 }, 'grand')}</div><div class="rachat-txt"><h2>${t`Vendez-nous votre montre`}</h2>
<ol class="etapes">${DEROULE()}</ol><a class="bouton" href="/vendre">${t`Demander une offre`}</a></div></section>
${encart()}
<section class="parcours"><form class="quiz" action="/conseil" data-etapes data-direct><h2 class="quiz-titre">${t`Vous hésitez ? Quatre questions suffisent.`}</h2>${c.progres(QUESTIONS.length, 0)}
${question(QUESTIONS[0], 0, QUESTIONS.length, {}, true)}${c.suite(t`Continuer`)}</form>${guide3d({})}</section>
<section class="bloc taille"><div class="titre-ligne"><h2 id="titre-essayage">${t`Quelle taille pour votre poignet ?`}</h2><a href="/guides/taille">${t`Lire le guide des tailles`}</a></div>${essayage(false)}</section>
<section class="final">${[[t`Vous vendez ?`, t`Quelques photos suffisent pour recevoir une offre. Rien n’est engagé avant votre accord.`, '/vendre', t`Demander une offre`, VITRINE], [t`Vous cherchez ?`, t`Décrivez la montre que vous avez en tête. Nous vous répondrons personnellement.`, '/contact', t`Décrire ma recherche`, { cadran: 'vert', bracelet: 'cuir brun', style: 'terrain', mouvement: 'manuel' }]].map(([h, x, u, b, m]) => `<div><div class="final-txt"><h2>${h}</h2><p>${x}</p><a class="bouton" href="${u}">${b}</a></div><div class="final-img" data-rendu="${c.fiche3d(m)}" data-pose="debout" data-nom="${e(reglages().nom)}">${c.rendu(m, 'debout')}</div></div>`).join('')}</section>`,
  });
}

const PRIX = { 500: 'Moins de 500 €', 1000: 'Moins de 1 000 €', 3000: 'Moins de 3 000 €', 5000: 'Moins de 5 000 €' };
const TRIS = { recent: 'Plus récentes', prix: 'Prix croissant', prixdesc: 'Prix décroissant' };
export function catalogue(q) {
  const w = ["statut IN ('en-vente','reservee')"], p = [];
  if (q.q) for (const mot of q.q.slice(0, 80).split(/\s+/).filter(Boolean)) { w.push("(marque||' '||modele||' '||reference) LIKE ? ESCAPE '!'"); p.push('%' + [...mot].slice(0, 12).join('').replace(/[!%_]/g, '') + '%'); } // Cloudflare limite ce motif à 50 octets
  if (q.marque) { w.push('marque=?'); p.push(q.marque); }
  if (q.style in c.STYLES) { w.push('style=?'); p.push(q.style); }
  if (q.mouvement in c.MOUVEMENTS) { w.push('mouvement=?'); p.push(q.mouvement); }
  if (q.max in PRIX) { w.push('prix<=?'); p.push(+q.max); }
  const tri = { prix: 'prix', prixdesc: 'prix DESC' }[q.tri] || 'id DESC';
  const l = all(`SELECT * FROM montres WHERE ${w.join(' AND ')} ORDER BY ${tri}`, ...p);
  const marques = Object.fromEntries(all("SELECT DISTINCT marque FROM montres WHERE statut IN ('en-vente','reservee') ORDER BY marque").map(x => [x.marque, x.marque]));
  const vide = !Object.keys(marques).length;
  const s = (n, lab, o, vide) => `<label><span>${lab}</span><select name="${n}">${c.options(o, q[n], vide, n === 'marque')}</select></label>`;
  return gabarit({
    titre: t`Montres en vente`, actif: '/montres', description: t`Toutes les montres d’occasion en vente.`,
    corps: `${c.bandeau(t`Montres en vente`, t`Chaque fiche précise l’état, la taille et ce qui accompagne la montre.`, { cadran: 'noir', bracelet: 'acier', style: 'chronographe', mouvement: 'automatique' })}<section class="page">${vide ? attente() + familles() : `<form class="filtres" data-auto><label><span>${t`Recherche`}</span><input type="search" name="q" value="${e(q.q)}" placeholder="${t`Modèle, référence`}"></label>
${s('marque', t`Marque`, marques, t`Toutes`)}${s('style', t`Style`, c.STYLES, t`Tous`)}${s('mouvement', t`Mouvement`, c.MOUVEMENTS, t`Tous`)}${s('max', t`Prix`, PRIX, t`Tous`)}${s('tri', t`Trier par`, TRIS)}<button class="bouton">${t`Filtrer`}</button></form>
<div class="compte"><p>${l.length > 1 ? t`${l.length} montres` : l.length ? t`1 montre` : t`0 montre`}</p>${l.length && w.length > 1 ? `<a href="/montres">${t`Effacer les filtres`}</a>` : ''}</div>
${l.length ? `<div class="grille">${l.map(x => carte(x)).join('')}</div>` : `<p class="vide">${t`Aucune montre ne correspond. <a href="/montres">Effacer les filtres</a> ou <a href="/contact">dites-nous ce que vous cherchez</a>.`}</p>`}`}</section>`,
  });
}

export function fiche(m, { v = {}, err } = {}) {
  const ph = photosDe('montre', m.id);
  const nom = `${m.marque} ${m.modele}`;
  const lignes = [[t`Référence`, m.reference], [t`Année`, m.annee], [t`Diamètre`, m.diametre && nb(m.diametre) + ' mm'], [t`Mouvement`, m.mouvement && t(c.MOUVEMENTS[m.mouvement])], [t`Style`, m.style && t(c.STYLES[m.style])],
    [t`Étanchéité d’origine`, m.etancheite ? m.etancheite + ' m' : ''], [t`Cadran`, libre(m.cadran)], [t`Bracelet`, libre(m.bracelet)], [t`État`, m.etat && t(c.ETATS[m.etat])], [t`Boîte`, m.boite ? t`Oui` : t`Non`], [t`Papiers`, m.papiers ? t`Oui` : t`Non`]].filter(x => x[1]);
  const dispo = m.statut === 'en-vente';
  return gabarit({
    titre: nom, actif: '/montres', description: t`${nom} d’occasion, ${euros(m.prix)}.`,
    corps: `<section class="page fiche"><p class="retour"><a href="/montres">${t`Toutes les montres`}</a></p><div class="fiche-col"><div class="galerie">${ph.length
      ? `<div class="visuel grand"><img id="principale" src="/photos/${ph[0].fichier}" alt="${e(nom)}"></div>${ph.length > 1 ? `<div class="vignettes">${ph.map((p, i) => `<button type="button" data-photo="/photos/${p.fichier}" aria-label="${t`Photo ${i + 1}`}"${i ? '' : ' aria-current="true"'}><img src="/photos/${p.fichier}" alt=""></button>`).join('')}</div>` : ''}`
      : `<div class="visuel grand tourne" data-vue="${c.fiche3d(m)}" role="img" aria-label="${t`Modèle 3D d’illustration`}">${montreSvg(m)}</div><p class="note">${t`Modèle 3D d’illustration, à faire tourner. Ce n’est pas une photo de la montre vendue.`}</p>`}</div>
<div class="fiche-txt"><h1><span>${e(m.marque)}</span> ${e(m.modele)}</h1><p class="prix grand">${euros(m.prix)} ${dispo ? '' : `<em>${t(c.STATUTS[m.statut])}</em>`}${m.exemple ? `<em>${t`Exemple`}</em>` : ''}</p>
${m.description ? `<p class="desc"${m.exemple ? '' : ' lang="fr"'}>${e(m.exemple ? libre(m.description) : m.description)}</p>` : ''}<dl>${lignes.map(([a, b]) => `<div><dt>${a}</dt><dd>${e(b)}</dd></div>`).join('')}</dl></div></div>
${m.statut === 'vendue' ? `<p class="message">${t`Cette montre est vendue. <a href="/contact">Dites-nous si vous cherchez la même</a>.`}</p>` : `<div class="demande" id="demande"><h2>${dispo ? t`Cette montre vous plaît ?` : t`Elle est réservée, mais tout n’est pas joué`}</h2><p>${dispo ? t`Laissez vos coordonnées. Nous vous répondons pour convenir du paiement et de la remise. Rien n’est payé en ligne.` : t`Laissez vos coordonnées : nous vous écrirons si elle redevient disponible.`}</p>
${c.erreur(err)}<form method="post" action="/montres/${m.id}/demande#demande" class="formulaire">${c.legende()}${c.coordonnees(v)}${texte(t`Votre message`, 'message', { v: v.message, aide: t`Une question, ou le mode de remise souhaité.` })}<button class="bouton">${dispo ? t`Demander cette montre` : t`Me prévenir`}</button>${c.rgpd()}</form></div>`}</section>`,
  });
}

// Étape à rouvrir après une erreur : l'e-mail est à la dernière, le reste à la deuxième.
export const vendre = ({ v = {}, err, pas = !err ? 0 : v.marque && v.modele ? ([t`Vérifiez votre adresse e-mail.`, t`Indiquez votre nom.`].includes(err) ? 2 : 1) : 0 } = {}) => gabarit({
  titre: t`Vendre ma montre`, actif: '/vendre', description: t`Proposez votre montre d’occasion sur photos et recevez une offre.`,
  corps: `${c.bandeau(t`Proposez votre montre`, t`Remplissez ce que vous savez. Une référence manquante ou une montre en panne ne sont pas un problème.`, { cadran: 'argent', bracelet: 'cuir brun', style: 'habillee', mouvement: 'manuel' })}<section class="page duo"><div>${c.erreur(err)}
<form method="post" action="/vendre" enctype="multipart/form-data" class="etapes-form" data-etapes>${c.progres(3, pas)}
${etape(0, pas, t`Quelle montre ?`)}${champ(t`Marque`, 'marque', { v: v.marque, requis: true })}${champ(t`Modèle`, 'modele', { v: v.modele, requis: true, aide: t`Ce qui est écrit sur le cadran suffit.` })}${champ(t`Référence`, 'reference', { v: v.reference, aide: t`Souvent au dos du boîtier ou sur les papiers.` })}${champ(t`Année d’achat ou de fabrication`, 'annee', { v: v.annee, attrs: 'placeholder="' + t`2018, ou vers 1970` + '"' })}
</fieldset>${etape(1, pas, t`Dans quel état ?` + c.ETOILE)}<div class="large" role="radiogroup" aria-label="${t`État`}">${c.cartes('etat', Object.entries(c.ETATS), { v: v.etat })}</div>
${c.champPhotos(6, t`Jusqu’à 6 : cadran, dos, bracelet, défauts. Elles sont réduites avant l’envoi.`)}${champ(t`Prix souhaité en euros`, 'prix_souhaite', { v: v.prix_souhaite, type: 'number', attrs: 'min="1" max="1000000" step="1" inputmode="numeric"' })}
<div class="coches">${coche(t`J’ai la boîte`, 'boite', v.boite)}${coche(t`J’ai les papiers`, 'papiers', v.papiers)}</div>
${texte(t`Détails utiles`, 'description', { v: v.description, aide: t`Rayures, réparations, dernière révision, histoire de la montre.` })}</fieldset>${etape(2, pas, t`Où vous répondre ?`)}${c.coordonnees(v)}${c.rgpd()}</fieldset>${c.legende()}${c.suite(t`Envoyer ma proposition`)}</form></div>
<aside><h2>${t`Comment ça se passe`}</h2><ol class="etapes">${DEROULE()}</ol><h2>${t`Les photos utiles`}</h2><ul class="points"><li>${t`Le cadran de face, à la lumière du jour`}</li><li>${t`Le dos, avec les gravures lisibles`}</li><li>${t`La couronne et les côtés du boîtier`}</li><li>${t`Les défauts, de près`}</li></ul></aside></section>`,
});

export function suivi(p, { nouveau, err } = {}) {
  const corps = !p
    ? `<h1>${t`Suivre ma proposition`}</h1><p class="chapeau">${t`Saisissez le code reçu à l’envoi de votre proposition.`}</p>${c.erreur(err)}<form class="formulaire" action="/suivi">${champ(t`Code de suivi`, 'code', { requis: true, attrs: 'autocomplete="off"' })}<button class="bouton">${t`Voir ma proposition`}</button></form>`
    : `${nouveau ? `<p class="message ok" role="status">${t`Proposition envoyée. Gardez bien cette page : son adresse est votre lien de suivi.`}</p>` : ''}
<h1>${e(p.marque)} ${e(p.modele)}</h1><p class="chapeau">${t`Proposition du ${c.jour(p.cree)}`}</p>
<div class="code"><span>${t`Code de suivi`}</span><strong>${p.code}</strong><button type="button" class="bouton petit" data-copier>${t`Copier le lien`}</button></div>
<div class="etat-prop">${{
      nouvelle: `<h2>${t`En cours d’étude`}</h2><p>${t`Nous regardons votre montre. Notre réponse s’affichera ici.`}</p>`,
      offre: `<h2>${t`Notre offre : ${euros(p.offre)}`}</h2>${p.message ? `<p class="desc">${e(p.message)}</p>` : ''}<p>${t`Sous réserve que la montre corresponde à la description. Après votre accord, nous vous contactons pour organiser la remise et le paiement.`}</p><form method="post" action="/suivi/${p.code}" class="actions"><button class="bouton" name="reponse" value="acceptee">${t`Accepter ${euros(p.offre)}`}</button><button class="bouton clair" name="reponse" value="refusee">${t`Refuser`}</button></form>`,
      acceptee: `<h2>${t`Offre acceptée : ${euros(p.offre)}`}</h2><p>${t`Merci. Nous vous contactons pour organiser la remise et le paiement.`}</p>`,
      refusee: `<h2>${t`Offre refusée`}</h2><p>${t`C’est noté. Si vous changez d’avis, <a href="/contact">écrivez-nous</a>.`}</p>`,
      declinee: `<h2>${t`Nous ne rachetons pas cette montre`}</h2>${p.message ? `<p class="desc">${e(p.message)}</p>` : `<p>${t`Merci de nous l’avoir proposée.`}</p>`}`,
      achetee: `<h2>${t`Vente conclue`}</h2><p>${t`Merci pour votre confiance.`}</p>`,
    }[p.statut]}</div>`;
  return gabarit({ titre: t`Suivi de proposition`, noindex: true, corps: `<section class="page etroite">${corps}</section>` });
}

export function conseil(r, { v = {}, err } = {}) {
  const fini = complet(r), repondu = q => Object.hasOwn(q.choix, r[q.cle] ?? '');
  const reco = fini ? recommander(all("SELECT * FROM montres WHERE statut='en-vente'"), r) : [];
  // Première question sans réponse : on y revient aussi en cliquant sur une réponse du résumé.
  const qs = questions(r), style = styleVoulu(r), ici = qs.findIndex(q => !repondu(q));
  const sauf = q => [...(style && q ? [`style=${style}`] : []), ...qs.filter(x => x !== q).map(x => `${x.cle}=${r[x.cle]}`)].join('&');
  const parcours = () => `<section class="parcours"><form class="quiz" action="/conseil" data-etapes data-direct><h1>${t`Quelle montre pour vous ?`}</h1>${style ? `<p class="style-voulu"><input type="hidden" name="style" value="${style}">${t`Style choisi : ${t(c.STYLES[style])}`} <a href="/conseil">${t`Changer`}</a></p>` : ''}${c.progres(qs.length, ici)}
${qs.map((q, i) => question(q, i, qs.length, r, i === ici)).join('')}${c.suite(t`Voir mes conseils`)}</form>
${guide3d(r)}</section>`;
  return gabarit({
    titre: t`Choisir sa montre`, actif: '/conseil', description: t`Quatre questions pour savoir quelle montre d’occasion choisir.`,
    corps: `${fini ? c.bandeau(t`Ce qu’on vous conseille`, t`Voici ce qu’il faut chercher, d’après vos réponses.`, apparence(r)) : parcours()}<section class="page">
${fini ? `<div id="resultat" class="resultat"><ul class="reponses${style ? ' de-style' : ''}">${style ? `<li><a href="/conseil?${e(sauf(null))}"><span>${t`Style`}</span><strong>${t(c.STYLES[style])}</strong><em>${t`Modifier`}</em></a></li>` : ''}${qs.map(q => `<li><a href="/conseil?${e(sauf(q))}"><span>${t(q.titre)}</span><strong>${t(q.choix[r[q.cle]])}</strong><em>${t`Modifier`}</em></a></li>`).join('')}</ul>
<ul class="conseils">${profil(r).map(x => `<li>${x}</li>`).join('')}</ul><p class="refaire"><a href="/conseil">${t`Recommencer`}</a></p>
<h2>${t`Dans les montres en vente`}</h2>${reco.length ? `<div class="grille">${reco.map(x => carte(x.m, `<ul class="raisons">${x.plus.map(y => `<li class="plus">${e(y)}</li>`).join('')}${x.moins.map(y => `<li class="moins">${e(y)}</li>`).join('')}</ul>`)).join('')}</div>` : `<p class="vide">${t`Rien d’assez proche en ce moment. Laissez vos coordonnées ci-dessous : nous pouvons chercher pour vous.`}</p>`}
<div class="demande" id="demande"><h2>${t`Demander un avis personnel`}</h2><p>${t`Vos réponses sont jointes à votre message.`}</p>${c.erreur(err)}<form method="post" action="/conseil#demande" class="formulaire">${style ? `<input type="hidden" name="style" value="${style}">` : ''}${qs.map(q => `<input type="hidden" name="${q.cle}" value="${e(r[q.cle])}">`).join('')}${c.legende()}${c.coordonnees(v)}${texte(t`Ce que vous avez en tête`, 'message', { v: v.message, aide: t`Des modèles qui vous plaisent, une occasion particulière, un cadeau.` })}<button class="bouton">${t`Envoyer ma demande`}</button>${c.rgpd()}</form></div></div>` : ''}
<div class="reperes"><div><h2>${t`Les bases avant d’acheter d’occasion`}</h2><ul class="renvois">${liensGuides()}</ul></div><div>
<details><summary>${t`Quartz, automatique ou manuel ?`}</summary><p>${t`Un quartz fonctionne sur pile et reste très précis. Une automatique se remonte avec les mouvements du bras. Une manuelle se remonte à la couronne. Les deux dernières dérivent de quelques secondes par jour et demandent une révision périodique.`}</p></details>
<details><summary>${t`Que veut dire « étanche à 50 m » ?`}</summary><p>${t`C’est une pression de test, pas une profondeur. 30 m : éclaboussures. 50 m : baignade calme. 100 m : natation. 200 m : plongée. Les joints vieillissent : sur une occasion, faites contrôler l’étanchéité avant de l’immerger.`}</p></details>
<details><summary>${t`Boîte et papiers, est-ce important ?`}</summary><p>${t`Ils facilitent la revente et aident à confirmer l’origine, surtout sur les modèles chers. Leur absence fait baisser le prix, sans rien dire de l’état de la montre.`}</p></details>
<details><summary>${t`Que vérifier sur une occasion ?`}</summary><p>${t`Le numéro de série et sa cohérence avec le modèle, la date de la dernière révision, un boîtier trop poli aux arêtes arrondies, et les pièces remplacées (cadran, aiguilles, lunette).`}</p></details></div></div></section>`,
  });
}

export function contact({ v = {}, err } = {}) {
  const r = reglages(), tel = `<a href="tel:${e(r.telephone.replace(/\s/g, ''))}">${e(r.telephone)}</a>`;
  return gabarit({ titre: t`Contact`, actif: '/contact', corps: `${c.bandeau(t`Nous écrire`, `${t`Une question, une montre que vous cherchez ?`} ${r.telephone ? t`Vous pouvez aussi appeler le ${tel}.` : ''}`, { cadran: 'bleu', bracelet: 'acier', style: 'sport', mouvement: 'automatique', etancheite: 100 })}<section class="page duo"><div>${c.erreur(err)}
<form method="post" action="/contact" class="formulaire">${c.legende()}${c.coordonnees(v)}${texte(t`Votre message`, 'message', { v: v.message, requis: true, lignes: 6 })}<button class="bouton">${t`Envoyer`}</button>${c.rgpd()}</form></div>
<aside>${r.adresse || r.horaires || r.email ? `<h2>${t`La boutique`}</h2><p class="desc">${[r.adresse, r.horaires, r.email].filter(Boolean).map(e).join('\n')}</p>` : ''}<h2>${t`Plus rapide pour votre demande`}</h2><ul class="renvois"><li><a href="/vendre">${t`Vendre ma montre`}</a><p>${t`Le formulaire de rachat accepte les photos et vous donne un lien de suivi.`}</p></li><li><a href="/revision">${t`Faire réviser ma montre`}</a><p>${t`Révision, pile, étanchéité, polissage : décrivez le besoin, recevez un devis.`}</p></li><li><a href="/conseil">${t`Choisir ma montre`}</a><p>${t`Quatre questions, et des repères tout de suite.`}</p></li><li><a href="/suivi">${t`Suivre ma proposition`}</a><p>${t`Votre code suffit pour voir notre réponse.`}</p></li></ul></aside></section>` });
}

export const merci = () => gabarit({ titre: t`Message envoyé`, noindex: true, corps: `<section class="page etroite"><h1>${t`C’est envoyé`}</h1><p class="chapeau">${t`Nous vous répondrons par e-mail ou par téléphone.`}</p><p><a class="bouton" href="/montres">${t`Voir les montres`}</a></p></section>` });

export function mentions() {
  const r = reglages(), x = v => v ? e(v) : `<mark>${t`à compléter`}</mark>`;
  return gabarit({ titre: t`Mentions légales et données`, corps: `<section class="page etroite prose"><h1>${t`Mentions légales et données`}</h1>${langue() === 'fr' ? '' : `<p class="note">${t`La version française de cette page fait foi.`}</p>`}
<h2>${t`Éditeur du site`}</h2><p>${x(r.raison)}<br>${t`Adresse : ${x(r.adresse)}`}<br>${t`SIRET : ${x(r.siret)}`}<br>${t`E-mail : ${x(r.email)}`}<br>${t`Téléphone : ${x(r.telephone)}`}</p><h2>${t`Hébergeur`}</h2><p>${x(r.hebergeur)}</p>
<h2 id="donnees">${t`Vos données`}</h2><p>${t`Les formulaires enregistrent ce que vous y écrivez : nom, e-mail, téléphone si vous le donnez, message, description et photos de votre montre, ainsi que la langue choisie sur le site. Ces informations servent à répondre à votre demande et à étudier votre proposition. Elles ne sont ni vendues ni utilisées pour de la publicité.`}</p>
<p>${t`Vous pouvez demander à les consulter, les corriger ou les supprimer en <a href="/contact">nous écrivant</a>. En cas de désaccord, vous pouvez saisir la CNIL.`}</p><p>${t`Le site n’utilise ni publicité ni mesure d’audience. Aucun cookie n’est déposé pendant votre visite. Si vous choisissez une langue ou un mode clair ou sombre, ce choix est gardé dans votre navigateur et ne nous est pas transmis.`}</p></section>` });
}
export const perdu = (titre = t`Page introuvable`, m = t`Le lien est peut-être ancien, ou la montre a été retirée.`) => gabarit({ titre, noindex: true, corps: `<section class="page etroite"><h1>${e(titre)}</h1><p class="chapeau">${e(m)}</p><p><a class="bouton" href="/montres">${t`Voir les montres`}</a></p></section>` });
export { resume };
export { aPropos, guideOccasion, guideTaille } from './guides.js';
