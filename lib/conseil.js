// Moteur de conseil : note chaque montre en stock selon les réponses et explique pourquoi.
import { MOUVEMENTS, STYLES, euros, nb } from './commun.js';
import { t, minuscule } from './langues.js';

export const QUESTIONS = [
  { cle: 'budget', titre: 'Quel budget ?', choix: { 300: 'Jusqu’à 300 €', 800: 'Jusqu’à 800 €', 2000: 'Jusqu’à 2 000 €', 5000: 'Jusqu’à 5 000 €', 0: 'Pas de limite fixée' }, aide: 'C’est un plafond, pas un objectif.' },
  { cle: 'usage', titre: 'Pour quels moments ?', choix: { quotidien: 'Tous les jours', bureau: 'Bureau et cérémonies', eau: 'Sport, mer et piscine', plaisir: 'Pour le plaisir de la mécanique' }, aide: 'La montre change selon votre réponse.', notes: { quotidien: 'Solide et facile à porter', bureau: 'Fine et discrète', eau: 'Faite pour être mouillée', plaisir: 'Un beau calibre avant tout' } },
  { cle: 'entretien', titre: 'Quel entretien vous convient ?', choix: { aucun: 'Le moins possible', auto: 'Mécanique, sans la remonter', rituel: 'La remonter me plaît', egal: 'Peu importe' }, aide: 'Pile, mouvements du bras ou couronne : à chacun son rythme.', notes: { aucun: 'Quartz : une pile de temps en temps', auto: 'Elle se remonte quand vous la portez', rituel: 'Quelques tours de couronne', egal: 'Le style d’abord' } },
  { cle: 'poignet', titre: 'Votre tour de poignet ?', choix: { 15: 'Moins de 16 cm', 16.5: '16 à 17,5 cm', 18: '17,5 à 19 cm', 20: 'Plus de 19 cm', 0: 'Je ne sais pas' }, aide: 'Mesurez avec un ruban ou une ficelle, juste au-dessus de l’os.' },
];
export const TAILLES = { 15: [34, 38], 16.5: [36, 40], 18: [38, 42], 20: [40, 45] };
const USAGES = {
  quotidien: { styles: ['sport', 'terrain', 'plongee'], eau: 50, conseil: 'Cherchez une montre sport, terrain ou plongée, étanche à 50 m au moins.' },
  bureau: { styles: ['habillee', 'sport'], eau: 0, conseil: 'Cherchez une montre habillée, assez fine pour passer sous une manche.' },
  eau: { styles: ['plongee', 'sport'], eau: 100, conseil: 'Cherchez une étanchéité de 100 m au moins, contrôlée avant de nager avec.' },
  plaisir: { styles: ['chronographe', 'habillee', 'terrain'], eau: 0, meca: true, conseil: 'Cherchez un calibre mécanique, plutôt un chronographe ou une montre à remontage manuel.' },
};
// Style choisi sur l'accueil (/conseil?style=plongee) : il remplace la question sur l'usage.
const VOULUS = {
  plongee: { eau: 100, conseil: 'Cherchez une plongeuse étanche à 100 m au moins, contrôlée avant de nager avec.' },
  habillee: { eau: 0, conseil: 'Cherchez une montre habillée, assez fine pour passer sous une manche.' },
  chronographe: { eau: 0, conseil: 'Cherchez un chronographe dont les compteurs démarrent, s’arrêtent et reviennent bien à zéro.' },
  terrain: { eau: 0, conseil: 'Cherchez une montre terrain lisible d’un coup d’œil, avec de grands chiffres et un boîtier simple.' },
  sport: { eau: 50, conseil: 'Cherchez une montre sport en acier, étanche à 50 m au moins.' },
};
export const styleVoulu = r => Object.hasOwn(VOULUS, r.style ?? '') ? r.style : null;
export const questions = r => styleVoulu(r) ? QUESTIONS.filter(q => q.cle !== 'usage') : QUESTIONS;
const besoin = r => styleVoulu(r) ? { ...VOULUS[r.style], styles: [r.style] } : USAGES[r.usage];
const ENTRETIEN = { aucun: ['quartz'], auto: ['automatique'], rituel: ['manuel'], egal: null };

// Montre 3D du parcours : ce que chaque réponse y change.
const APPARENCE = {
  usage: { quotidien: { style: 'sport', cadran: 'bleu', bracelet: 'acier' }, bureau: { style: 'habillee', cadran: 'blanc', bracelet: 'cuir brun' }, eau: { style: 'plongee', cadran: 'noir', bracelet: 'acier', etancheite: 200 }, plaisir: { style: 'chronographe', cadran: 'noir', bracelet: 'cuir noir' } },
  entretien: { aucun: { mouvement: 'quartz' }, auto: { mouvement: 'automatique' }, rituel: { mouvement: 'manuel' }, egal: {} },
  poignet: { 15: { taille: .86 }, 16.5: { taille: .93 }, 18: { taille: 1 }, 20: { taille: 1.08 }, 0: { taille: .96 } },
};
// Montre type de chaque style, sur l'accueil et dans le parcours.
export const TYPES = {
  plongee: { style: 'plongee', cadran: 'noir', bracelet: 'acier', mouvement: 'automatique', etancheite: 200 },
  habillee: { style: 'habillee', cadran: 'blanc', bracelet: 'cuir brun', mouvement: 'manuel' },
  chronographe: { style: 'chronographe', cadran: 'noir', bracelet: 'cuir noir', mouvement: 'automatique' },
  terrain: { style: 'terrain', cadran: 'creme', bracelet: 'nato vert', mouvement: 'manuel' },
  sport: { style: 'sport', cadran: 'bleu', bracelet: 'acier', mouvement: 'automatique', etancheite: 100 },
};
export const DEPART = { style: 'terrain', cadran: 'vert', bracelet: 'cuir brun', mouvement: 'manuel' };
export const effet = (q, k) => APPARENCE[q]?.[k] || {};
export const depart = r => TYPES[styleVoulu(r)] || DEPART;
export const apparence = r => Object.assign({}, depart(r), ...questions(r).map(q => effet(q.cle, r[q.cle])));

export const complet = r => questions(r).every(q => Object.hasOwn(q.choix, r[q.cle] ?? ''));

export function profil(r) {
  const taille = TAILLES[r.poignet];
  const l = [t(besoin(r).conseil)];
  l.push(t({ aucun: 'Prenez un quartz : une pile à changer tous les deux à cinq ans, et l’heure reste juste.', auto: 'Prenez une automatique : elle se remonte en la portant. Prévoyez une révision de temps en temps.', rituel: 'Prenez un remontage manuel : quelques tours de couronne, souvent chaque jour. Prévoyez une révision de temps en temps.', egal: 'Le mouvement vous est égal : regardez d’abord le style et la taille.' }[r.entretien]));
  l.push(taille ? t`Visez un boîtier de ${taille[0]} à ${taille[1]} mm. C’est un repère : la longueur entre les cornes compte autant.` : t`Mesurez votre poignet avec un ruban, juste au-dessus de l’os. Entre 36 et 40 mm, un boîtier va à la plupart des poignets.`);
  if (+r.budget && +r.budget <= 800 && r.entretien !== 'aucun') l.push(t`À ce budget, demandez la date de la dernière révision : la refaire peut coûter une bonne part du prix de la montre.`);
  return l;
}

export function noter(m, r) {
  const plus = [], moins = []; let n = 0;
  const b = +r.budget, u = besoin(r), voulu = styleVoulu(r), mv = ENTRETIEN[r.entretien], taille = TAILLES[r.poignet];
  if (b && m.prix > b * 1.1) return null;
  if (b && m.prix > b) { n -= 1; moins.push(t`dépasse votre budget de ${euros(m.prix - b)}`); }
  const rang = u.styles.indexOf(m.style);
  if (rang >= 0) { n += 3 - rang * .5; plus.push(voulu ? t`style ${minuscule(t(STYLES[m.style]))}, comme demandé` : t`style ${minuscule(t(STYLES[m.style]))} adapté à cet usage`); }
  else if (voulu) { n -= 2; moins.push(t`autre style que celui demandé`); }
  if (u.eau) {
    if (m.etancheite >= u.eau) { n += 2; plus.push(t`étanche à ${m.etancheite} m`); }
    else { n -= u.eau >= 100 ? 5 : 1.5; moins.push(m.etancheite ? t`étanchéité limitée à ${m.etancheite} m` : t`étanchéité non garantie : à garder loin de l’eau`); }
  }
  if (u.meca && m.mouvement === 'quartz') { n -= 3; moins.push(t`mouvement à quartz, donc sans mécanique à admirer`); }
  if (mv) {
    if (mv.includes(m.mouvement)) { n += 2.5; plus.push(t({ quartz: 'quartz, presque sans entretien', automatique: 'se remonte en la portant', manuel: 'se remonte à la main' }[m.mouvement])); }
    else { n -= 2; const nom = m.mouvement in MOUVEMENTS ? minuscule(t(MOUVEMENTS[m.mouvement])) : t`non précisé`; moins.push(t`mouvement ${nom}`); }
  }
  if (taille && m.diametre) {
    if (m.diametre >= taille[0] && m.diametre <= taille[1]) { n += 2; plus.push(t`${nb(m.diametre)} mm, bonne taille pour votre poignet`); }
    else { n -= 1.5; moins.push(m.diametre < taille[0] ? t`${nb(m.diametre)} mm, plutôt petite pour votre poignet` : t`${nb(m.diametre)} mm, plutôt grande pour votre poignet`); }
  }
  return { m, n, plus, moins };
}
export const recommander = (montres, r) => montres.map(m => noter(m, r)).filter(x => x && x.n >= 2).sort((a, b) => b.n - a.n).slice(0, 3);
export const resume = r => (styleVoulu(r) ? `Style voulu : ${STYLES[r.style]}\n` : '') + questions(r).map(q => `${q.titre.replace(' ?', '')} : ${q.choix[r[q.cle]]}`).join('\n');
