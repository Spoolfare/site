// Page « Révision et entretien » : services, déroulé et demande de devis.
// Confirmé par le propriétaire (02/01/2027) : révision mécanique et quartz, pile, bracelet, joints et test d'étanchéité, polissage et verre, réglage ; sur devis ; par envoi postal.
import { reglages } from './db.js';
import { e, gabarit, bandeau, fiche3d, rendu, champ, texte, champPhotos, coordonnees, rgpd, erreur, cartes, progres, suite, etape, legende, ETOILE } from './commun.js';
import { t } from './langues.js';

// clé : [nom, précision du formulaire, texte de la page]
export const SERVICES = {
  revision: ['Révision complète', 'Mécanique ou quartz', 'Le mouvement est démonté, nettoyé, huilé puis réglé. Montres automatiques, à remontage manuel et à quartz.'],
  pile: ['Changement de pile', 'La montre à quartz s’est arrêtée', 'Nous remplaçons la pile de votre montre à quartz et vérifions qu’elle repart à l’heure.'],
  reglage: ['Réglage de la précision', 'Elle avance ou elle retarde', 'Nous mesurons les secondes prises ou perdues chaque jour, puis nous réglons le mouvement mécanique.'],
  etancheite: ['Joints et étanchéité', 'Avant la baignade, ou après de la buée', 'Les joints sont remplacés, puis l’étanchéité est contrôlée avec un appareil de test.'],
  polissage: ['Polissage et verre', 'Rayures, verre abîmé ou cassé', 'Boîtier et bracelet polis, verre poli ou remplacé. Polir enlève un peu de métal : nous en parlons avant.'],
  bracelet: ['Bracelet', 'À changer, raccourcir ou réparer', 'Nous changeons le bracelet, le mettons à votre taille ou remplaçons une barrette.'],
};
const CHOIX = { ...SERVICES, inconnu: ['Je ne sais pas', 'Décrivez le problème, nous vous dirons'] };
export const service = k => Object.hasOwn(CHOIX, k ?? '') ? k : null;
// Ce que la gestion affiche (toujours en français).
export const resumeDevis = v => [`Service : ${CHOIX[v.service][0]}`, `Montre : ${[v.marque, v.modele].filter(Boolean).join(' ').slice(0, 400)}`].join('\n');

const OUVERTE = { cadran: 'argent', bracelet: 'cuir noir', style: 'habillee', mouvement: 'manuel' };
export const mouvement = (corps, classe = '') => `<section class="rachat ${classe}"><div class="rachat-img" data-rendu="${fiche3d(OUVERTE)}" data-pose="mouvement" data-nom="${e(reglages().nom)}">${rendu(OUVERTE, 'mouvement')}</div><div class="rachat-txt">${corps}</div></section>`;

// Encart de l'accueil
export const encart = () => mouvement(`<h2>${t`Nous révisons aussi votre montre`}</h2>
<ul class="etapes"><li>${t`<strong>Révision complète</strong>Mouvement démonté, nettoyé, huilé et réglé, mécanique ou quartz.`}</li><li>${t`<strong>Changement de pile</strong>Pour les montres à quartz arrêtées.`}</li><li>${t`<strong>Étanchéité, polissage, verre, bracelet</strong>L’entretien courant, sur devis.`}</li></ul><a class="bouton" href="/revision">${t`Faire réviser ma montre`}</a>`, 'inverse');

export const page = ({ v = {}, err, pas = !err ? (service(v.service) ? 1 : 0) : !service(v.service) ? 0 : v.marque && [t`Vérifiez votre adresse e-mail.`, t`Indiquez votre nom.`].includes(err) ? 2 : 1 } = {}) => gabarit({
  titre: t`Révision et entretien de montres`, actif: '/revision', description: t`Révision de montres mécaniques et à quartz, changement de pile, étanchéité, polissage, verre et bracelet. Sur devis, par envoi postal.`,
  corps: `${bandeau(t`Révision et entretien`, t`De la pile à la révision complète. Vous connaissez le prix avant tout travail.`, { cadran: 'bleu', bracelet: 'cuir brun', style: 'habillee', mouvement: 'manuel' })}
<section class="page"><h2 class="titre-services">${t`Ce que nous faisons`}</h2><ul class="conseils services">${Object.entries(SERVICES).map(([k, [nom, , x]]) => `<li><strong><a href="/revision?service=${k}#devis">${t(nom)}</a></strong>${t(x)}</li>`).join('')}</ul></section>
${mouvement(`<h2>${t`Quand faire réviser une montre ?`}</h2><ul class="points"><li>${t`Elle s’arrête alors qu’elle est portée ou remontée`}</li><li>${t`Elle prend ou perd de plus en plus de temps`}</li><li>${t`La couronne force, ou le remontage accroche`}</li><li>${t`Une pile neuve ne la fait pas repartir`}</li><li>${t`De la buée apparaît sous le verre`}</li><li>${t`La dernière révision est inconnue`}</li></ul><p class="note">${t`De la buée ou de l’eau sous le verre ? N’attendez pas : la rouille s’installe vite.`}</p>`)}
<section class="page duo" id="devis"><div><h2>${t`Demander un devis`}</h2>${erreur(err)}
<form method="post" action="/revision" enctype="multipart/form-data" class="etapes-form" data-etapes>${progres(3, pas)}
${etape(0, pas, t`De quoi votre montre a-t-elle besoin ?` + ETOILE)}<div class="large" role="radiogroup" aria-label="${t`Service`}">${cartes('service', Object.entries(CHOIX).map(([k, [nom]]) => [k, nom]), { v: service(v.service), notes: Object.fromEntries(Object.entries(CHOIX).map(([k, [, n]]) => [k, n])) })}</div>
</fieldset>${etape(1, pas, t`Quelle montre ?`)}${champ(t`Marque`, 'marque', { v: v.marque, requis: true })}${champ(t`Modèle ou référence`, 'modele', { v: v.modele })}${texte(t`Que se passe-t-il ?`, 'message', { v: v.message, aide: t`Panne, rayures, date de la dernière révision : tout ce que vous savez.` })}
${champPhotos(4, t`Jusqu’à 4 : cadran, dos, et ce qui ne va pas. Elles sont réduites avant l’envoi.`)}</fieldset>${etape(2, pas, t`Où vous répondre ?`)}${coordonnees(v)}${rgpd()}</fieldset>${legende()}${suite(t`Demander mon devis`)}</form></div>
<aside><h2>${t`Comment ça se passe`}</h2><ol class="etapes"><li>${t`<strong>Vous décrivez la montre</strong>Le service voulu, le modèle, et des photos si vous en avez.`}</li><li>${t`<strong>Vous recevez un devis</strong>Aucun travail ne commence sans votre accord.`}</li><li>${t`<strong>Vous nous l’envoyez</strong>Nous vous donnons l’adresse après votre accord. Choisissez un envoi suivi et assuré.`}</li><li>${t`<strong>Nous vous la renvoyons</strong>En envoi suivi et assuré, en France et dans l’Union européenne.`}</li></ol></aside></section>`,
});
