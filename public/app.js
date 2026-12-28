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
