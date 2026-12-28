// Chargé avant l'affichage : applique le mode clair ou sombre sans clignotement, et la langue déjà choisie.
(() => {
  const h = document.documentElement, lire = k => { try { return localStorage.getItem(k); } catch { return null; } };
  const systeme = matchMedia('(prefers-color-scheme: dark)');
  const poser = () => { h.dataset.theme = lire('theme') || (systeme.matches ? 'sombre' : 'clair'); };
  poser(); systeme.addEventListener('change', poser); addEventListener('storage', poser);
  const l = lire('langue'); if (location.pathname === '/' && /^(en|es|de|it)$/.test(l)) location.replace('/' + l);
})();
