// Dessine une montre à partir de sa fiche (utilisé tant qu'il n'y a pas de photo) et l'horloge de l'accueil.
const CADRANS = { noir: '#1c2224', bleu: '#1f4668', vert: '#24513f', blanc: '#f2f3ef', argent: '#d5dad9', gris: '#6b7577', brun: '#5b4032', rouge: '#8b2f2a', saumon: '#d9a58c', dore: '#c9ac6b', creme: '#ebe3cd', jaune: '#e3b93c', orange: '#d9662b' };
const BRACELETS = { acier: '#a9b3b5', titane: '#8d9596', cuir: '#6d4a35', caoutchouc: '#23292b', nato: '#5a6150', or: '#c9ac6b' };
const TEINTES = { noir: '#23292b', brun: '#6d4a35', vert: '#4d5b45', bleu: '#27445f', gris: '#70797b', beige: '#bba78a', rouge: '#8b2f2a' };
const net = s => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const trouve = (o, s, d) => { const t = net(s); for (const k in o) if (t.includes(k)) return o[k]; return d; };
const clair = h => { const n = parseInt(h.slice(1), 16); return (n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11 > 150; };

const traits = (n, r1, r2, w, c, saute = () => false) => Array.from({ length: n }, (_, i) => saute(i) ? '' :
  `<path d="M200 ${200 - r1}V${200 - r2}" stroke="${c}" stroke-width="${w}" transform="rotate(${i * 360 / n} 200 200)"/>`).join('');

export function montreSvg(m = {}, { vive = false, titre = '' } = {}) {
  const cadran = trouve(CADRANS, m.cadran, '#1c2224');
  const matiere = net(m.bracelet);
  const metal = /acier|titane|\bor\b/.test(matiere);
  const brac = metal ? trouve(BRACELETS, matiere, '#a9b3b5') : trouve(TEINTES, matiere, trouve(BRACELETS, matiere, '#6d4a35'));
  const encre = clair(cadran) ? '#1c2224' : '#f4f6f5';
  const lume = clair(cadran) ? '#1c2224' : '#dcefd2';
  const plongee = m.style === 'plongee', chrono = m.style === 'chronographe', fine = m.style === 'habillee', terrain = m.style === 'terrain';
  const R = plongee || chrono ? 100 : 114;
  const maillons = metal ? Array.from({ length: 13 }, (_, i) => `<path d="M140 ${i * 32 + 8}H260" stroke="#7d888a" stroke-width="2"/>`).join('')
    + '<path d="M176 0V400M224 0V400" stroke="#8b9698" stroke-width="2"/>' : `<path d="M149 0V400M251 0V400" stroke="#fff" stroke-opacity=".28" stroke-width="2" stroke-dasharray="7 5"/>`;
  const lunette = plongee || chrono
    ? `<circle cx="200" cy="200" r="126" fill="${plongee && !clair(cadran) ? cadran : '#1c2224'}"/>` + traits(plongee ? 12 : 60, 121, plongee ? 107 : 114, plongee ? 4 : 1.5, '#dfe6e4', i => plongee && !i)
      + (plongee ? '<path d="M200 92l-9-15h18z" fill="#dcefd2"/>' : '')
    : '';
  const chiffres = terrain ? [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((n, i) => {
    const a = i * Math.PI / 6; return `<text x="${(200 + 84 * Math.sin(a)).toFixed(1)}" y="${(207 - 84 * Math.cos(a)).toFixed(1)}" font-size="20" font-weight="700" text-anchor="middle" fill="${encre}">${n}</text>`;
  }).join('') : '';
  const sous = chrono ? [[156, 200], [244, 200], [200, 244]].map(([x, y]) =>
    `<circle cx="${x}" cy="${y}" r="22" fill="none" stroke="${encre}" stroke-opacity=".55" stroke-width="1.5"/><path d="M${x} ${y}v-15" stroke="${encre}" stroke-width="2"/>`).join('') : '';
  const lh = fine ? 5 : 9, lm = fine ? 4 : 7;
  const index = plongee
    ? Array.from({ length: 12 }, (_, i) => i % 3 ? `<circle cx="200" cy="${200 - R + 20}" r="6.5" fill="${lume}" transform="rotate(${i * 30} 200 200)"/>` : `<path d="M200 ${200 - R + 12}v20" stroke="${lume}" stroke-width="9" transform="rotate(${i * 30} 200 200)"/>`).join('')
    : terrain ? '' : traits(12, R - 11, R - (fine ? 30 : 28), fine ? 3 : 6, lume);
  return `<svg viewBox="0 0 400 400" class="montre-svg" ${vive ? 'data-horloge' : ''} ${titre ? `role="img" aria-label="${titre}"` : 'aria-hidden="true"'}>
<path d="M140 0h120v400H140z" fill="${brac}"/>${maillons}
<path d="M122 92h34l8 30h72l8-30h34l14 70v76l-14 70h-34l-8-30h-72l-8 30h-34l-14-70v-76z" fill="#97a3a5"/>
<rect x="326" y="187" width="20" height="26" rx="4" fill="#97a3a5"/>${chrono ? '<rect x="312" y="136" width="20" height="18" rx="4" fill="#97a3a5" transform="rotate(-28 322 145)"/><rect x="312" y="246" width="20" height="18" rx="4" fill="#97a3a5" transform="rotate(28 322 255)"/>' : ''}
<circle cx="200" cy="200" r="134" fill="#c3ccce"/><circle cx="200" cy="200" r="128" fill="#e6ebeb"/>${lunette}
<circle cx="200" cy="200" r="${R}" fill="${cadran}"/>
${traits(60, R - 3, R - 9, 1.2, encre, i => i % 5 === 0)}${index}${chiffres}${sous}
<g stroke-linecap="${fine ? 'butt' : 'round'}"><path data-h d="M200 212V${200 - R * .52}" stroke="${lume}" stroke-width="${lh}" transform="rotate(304 200 200)"/>
<path data-m d="M200 214V${200 - R * .8}" stroke="${lume}" stroke-width="${lm}" transform="rotate(48 200 200)"/></g>
<g data-s transform="rotate(${vive ? 0 : 204} 200 200)"><path d="M200 228V${200 - R * .88}" stroke="#2b4fc4" stroke-width="2.6"/><circle cx="200" cy="200" r="6.5" fill="#2b4fc4"/></g>
</svg>`;
}
