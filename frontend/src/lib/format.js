// ------------------------------------------------------------------
// format.js  -  Petites aides d'affichage (prix, image de remplacement)
// ------------------------------------------------------------------

/** Affiche un prix en dirhams : 12000 -> "12 000 MAD" */
export function formatPrix(valeur) {
  if (valeur === null || valeur === undefined) return '—';
  const arrondi = Math.round(valeur);
  const chaine = arrondi
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${chaine} MAD`;
}

/** Met la premiere lettre en majuscule */
export function capitale(texte) {
  if (!texte) return '';
  return texte.charAt(0).toUpperCase() + texte.slice(1);
}

/** Date "2026-06-20" -> "20 juin 2026" */
export function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
}

/** Image de remplacement si une photo ne se charge pas */
const PLACEHOLDER_SVG =
  `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600">` +
  `<rect width="900" height="600" fill="#7a1f3d"/>` +
  `<text x="450" y="310" fill="#e8cf7a" font-size="40" text-anchor="middle" ` +
  `font-family="Georgia, serif">Wedding Project</text></svg>`;

export const IMAGE_PLACEHOLDER = `data:image/svg+xml;utf8,${encodeURIComponent(PLACEHOLDER_SVG)}`;

/** Gere les images cassees : on affiche le placeholder */
export function onImageErreur(event) {
  if (event.currentTarget.src !== IMAGE_PLACEHOLDER) {
    event.currentTarget.src = IMAGE_PLACEHOLDER;
  }
}
