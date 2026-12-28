const TEXTES = JSON.parse(document.body.dataset.textes || '{}'), t = (s, v) => (TEXTES[s] || s).replace('{0}', v);
const garder = (k, v) => { try { localStorage.setItem(k, v); } catch { /* stockage refusé : le choix vaut pour cette page */ } };

// Mode clair ou sombre
const bt = document.querySelector('.theme'), sombre = () => document.documentElement.dataset.theme === 'sombre', etat = () => bt.setAttribute('aria-pressed', sombre());
new MutationObserver(etat).observe(document.documentElement, { attributeFilter: ['data-theme'] }); etat();
bt.addEventListener('click', () => {
  const f = () => { const v = sombre() ? 'clair' : 'sombre'; document.documentElement.dataset.theme = v; garder('theme', v); };
  document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches ? document.startViewTransition(f) : f();
});

// Langue : le choix est retenu, le menu se ferme au clic ailleurs ou avec Échap
document.querySelectorAll('[data-langue]').forEach(a => ['click', 'auxclick'].forEach(n => a.addEventListener(n, () => garder('langue', a.dataset.langue))));
const ml = document.querySelector('.langues');
if (ml) { addEventListener('click', e => { if (!ml.contains(e.target)) ml.open = false; }); ml.addEventListener('keydown', e => { if (e.key === 'Escape') { ml.open = false; ml.firstElementChild.focus(); } }); }

// Horloge de l'accueil : vraie heure, trotteuse à 8 battements par seconde comme un calibre mécanique.
const h = document.querySelector('[data-horloge]');
if (h) {
  const a = s => h.querySelector(s), calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const regler = () => {
    const d = new Date(), s = d.getSeconds() + (calme ? 0 : Math.floor(d.getMilliseconds() / 125) / 8), m = d.getMinutes() + s / 60, r = v => `rotate(${v} 200 200)`;
    a('[data-s]').setAttribute('transform', r(s * 6)); a('[data-m]').setAttribute('transform', r(m * 6)); a('[data-h]').setAttribute('transform', r((d.getHours() % 12 + m / 60) * 30));
  };
  regler(); setInterval(regler, calme ? 1000 : 125);
}

// Galerie
document.querySelectorAll('[data-photo]').forEach(b => b.addEventListener('click', () => {
  document.getElementById('principale').src = b.dataset.photo;
  document.querySelectorAll('[data-photo]').forEach(x => x.toggleAttribute('aria-current', x === b));
}));

// Filtres du catalogue
document.querySelectorAll('form[data-auto] select').forEach(s => s.addEventListener('change', () => s.form.requestSubmit()));
document.querySelectorAll('form[method="get"], form[data-auto]').forEach(f => f.addEventListener('formdata', e => { for (const [k, v] of [...e.formData]) if (!v) e.formData.delete(k); }));

document.querySelectorAll('[data-confirmer]').forEach(f => f.addEventListener('submit', e => { if (!confirm(f.dataset.confirmer)) e.preventDefault(); }));
document.querySelectorAll('[data-copier]').forEach(b => b.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(location.origin + location.pathname); b.textContent = t('Lien copié'); } catch { b.textContent = t('Copiez l’adresse de la page'); }
}));

// Photos : réduites à 1600 px avant l'envoi (plus rapide, et retire la position GPS).
async function reduire(f) {
  try {
    const img = await createImageBitmap(f), k = Math.min(1, 1600 / Math.max(img.width, img.height));
    const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
    const b = await new Promise(r => c.toBlob(r, 'image/jpeg', .85));
    return b ? new File([b], 'photo.jpg', { type: 'image/jpeg' }) : null;
  } catch { return null; }
}
document.querySelectorAll('input[data-photos]').forEach(input => {
  const max = +input.dataset.photos, zone = input.parentElement.querySelector('.apercus');
  const bouton = [...input.form.querySelectorAll('button')].at(-1), texte = bouton.textContent;
  let liste = [];
  const poser = () => { const d = new DataTransfer(); liste.forEach(f => d.items.add(f)); input.files = d.files; };
  const dessiner = avis => {
    zone.replaceChildren(...liste.map((f, i) => {
      const b = document.createElement('button'), img = document.createElement('img');
      b.type = 'button'; b.setAttribute('aria-label', t('Retirer la photo {0}', i + 1)); img.alt = ''; img.src = URL.createObjectURL(f); img.onload = () => URL.revokeObjectURL(img.src);
      b.append(img); b.onclick = () => { liste.splice(i, 1); poser(); dessiner(); }; return b;
    }));
    if (avis) { const p = document.createElement('p'); p.textContent = avis; zone.append(p); }
  };
  input.addEventListener('change', async () => {
    const choisies = [...input.files]; if (!choisies.length) return poser();
    bouton.disabled = true; bouton.textContent = t('Préparation des photos…');
    const pretes = (await Promise.all(choisies.map(reduire)));
    const lisibles = pretes.filter(Boolean), total = liste.length + lisibles.length;
    liste = [...liste, ...lisibles].slice(0, max); poser();
    dessiner([lisibles.length < pretes.length && t('Une photo n’a pas pu être lue : utilisez JPEG, PNG ou WebP.'), total > max && t('Seules les {0} premières photos sont gardées.', max)].filter(Boolean).join(' '));
    bouton.disabled = false; bouton.textContent = texte;
  });
  input.form.addEventListener('submit', () => { setTimeout(() => { bouton.disabled = true; bouton.textContent = t('Envoi…'); }); });
  addEventListener('pageshow', () => { bouton.disabled = false; bouton.textContent = texte; });
});

// Formulaires en étapes : une étape à la fois, Entrée pour continuer. Avec data-direct, toucher une réponse suffit.
document.querySelectorAll('form[data-etapes]').forEach(f => {
  const pas = [...f.querySelectorAll('[data-etape]')], barre = f.querySelectorAll('.progres li'), direct = 'direct' in f.dataset;
  const retour = f.querySelector('[data-retour]'), suite = f.querySelector('[data-suite]'), montre = f.parentElement.querySelector('[data-guide]');
  let i = Math.max(0, pas.findIndex(p => 'ici' in p.dataset)), attente = 0, pointeur = false;
  const montrer = (n, bouge = true) => {
    clearTimeout(attente); f.classList.toggle('arriere', n < i); i = n;
    pas.forEach((p, j) => p.toggleAttribute('data-ici', j === i)); barre.forEach((b, j) => b.classList.toggle('fait', j <= i));
    f.classList.toggle('fin', i === pas.length - 1); retour.hidden = !i; suite.hidden = i === pas.length - 1;
    if (bouge) { pas[i].querySelector('[data-titre]').focus({ preventScroll: true }); if (f.getBoundingClientRect().top < 0) f.scrollIntoView(); }
  };
  const avancer = () => {
    clearTimeout(attente);
    if (![...pas[i].querySelectorAll('input,select,textarea')].every(x => x.reportValidity())) return;
    i === pas.length - 1 || (direct && f.checkValidity()) ? f.requestSubmit() : montrer(i + 1);
  };
  const habiller = () => { if (montre) montre.dataset.guide = JSON.stringify(Object.assign(JSON.parse(montre.dataset.depart), ...[...f.querySelectorAll('[data-effet]:checked')].map(x => JSON.parse(x.dataset.effet)))); };
  suite.addEventListener('click', avancer); retour.addEventListener('click', () => montrer(i - 1));
  f.addEventListener('change', habiller); addEventListener('pageshow', habiller);
  f.addEventListener('pointerdown', () => { pointeur = true; clearTimeout(attente); });
  f.addEventListener('keydown', e => { pointeur = false; if (e.key === 'Enter' && e.target.matches('input:not([type=file])')) { e.preventDefault(); avancer(); } });
  if (direct) f.addEventListener('click', e => { if (pointeur && e.target.type === 'radio') { clearTimeout(attente); attente = setTimeout(avancer, 650); } });
  montrer(i, false);
});

// Copier une liste de questions
document.querySelectorAll('[data-copier-liste]').forEach(b => b.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText([...document.getElementById(b.dataset.copierListe).children].map(x => '- ' + x.textContent).join('\n')); b.textContent = t('Questions copiées'); } catch { b.textContent = t('Sélectionnez la liste pour la copier'); }
}));

// Essayage : montre et poignet vus de dessus, 1 unité du dessin = 1 mm
document.querySelectorAll('[data-essayage]').forEach(z => {
  const a = s => z.querySelector(s), ch = n => a(`[name=${n}]`), pose = (el, o) => { for (const k in o) el.setAttribute(k, o[k]); };
  const nombre = v => v.toLocaleString(document.documentElement.lang), cx = 90, cy = 52;
  a('[data-index]').innerHTML = Array.from({ length: 12 }, () => '<path/>').join('');
  const dessiner = () => {
    const [p, d, l] = ['poignet', 'diametre', 'cornes'].map(n => +ch(n).value), plat = p * 10 / 3, r = d / 2, w = d * .5, h = plat / 2;
    pose(a('[data-bras]'), { d: `M0 ${cy - h * 1.16}C50 ${cy - h * 1.06} 62 ${cy - h} ${cx} ${cy - h}S140 ${cy - h * 1.04} 180 ${cy - h * 1.24}V${cy + h * 1.24}C140 ${cy + h * 1.04} 118 ${cy + h} ${cx} ${cy + h}S50 ${cy + h * 1.06} 0 ${cy + h * 1.16}Z` });
    pose(a('[data-sangle]'), { x: cx - w / 2, y: cy - Math.max(h, l / 2 - 1), width: w, height: 2 * Math.max(h, l / 2 - 1), rx: 1 });
    z.querySelectorAll('[data-corne]').forEach((c, i) => pose(c, { x: i ? cx + w / 2 - .4 : cx - w / 2 - d * .07 + .4, y: cy - l / 2, width: d * .07, height: l, rx: 1.2 }));
    pose(a('[data-couronne]'), { x: cx + r - .5, y: cy - d * .06, width: d * .08 + .5, height: d * .12, rx: .6 });
    pose(a('[data-boitier]'), { r }); pose(a('[data-cadran]'), { r: r * .87 });
    a('[data-index]').childNodes.forEach((x, i) => pose(x, { d: `M${cx} ${cy - r * .78}v${r * (i % 3 ? .1 : .17)}`, transform: `rotate(${i * 30} ${cx} ${cy})` }));
    const but = (g, q) => `M${cx} ${cy}L${cx + Math.sin(g) * r * q} ${cy - Math.cos(g) * r * q}`; pose(a('[data-aiguilles]'), { d: but(-.96, .44) + but(1.02, .66) });
    const cote = (x, m) => `M${x - 2} ${cy - m}h4M${x} ${cy - m}V${cy + m}M${x - 2} ${cy + m}h4`;
    pose(a('[data-cote-bras]'), { d: cote(34, h) }); pose(a('[data-cote-montre]'), { d: cote(138, l / 2) });
    [['bras', 30, plat, 'end'], ['montre', 142, l, 'start']].forEach(([n, x, v, ancre]) => { const e = a(`[data-texte-${n}]`); pose(e, { x, y: cy + 1.8, 'text-anchor': ancre }); e.textContent = `${Math.round(v)} mm`; });
    z.querySelectorAll('input').forEach(x => { a(`[data-val=${x.name}]`).textContent = `${nombre(+x.value)} ${x.dataset.unite}`; });
    const q = l / plat, k = q < .75 ? 'petite' : q <= .88 ? 'juste' : q <= .95 ? 'grande' : 'trop';
    z.querySelectorAll('[data-verdict]').forEach(x => { const non = x.dataset.verdict !== k; if (x.hidden !== non) x.hidden = non; });
  };
  // Changer le diamètre propose une longueur courante ; la longueur reste réglable, sans passer sous le boîtier.
  ch('diametre').addEventListener('input', () => { ch('cornes').value = Math.round(ch('diametre').value * 1.2); });
  ch('cornes').addEventListener('input', () => { ch('cornes').value = Math.max(+ch('cornes').value, +ch('diametre').value + 2); });
  z.addEventListener('input', dessiner); addEventListener('pageshow', dessiner); dessiner();
});
