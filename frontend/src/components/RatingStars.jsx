// ------------------------------------------------------------------
// RatingStars.jsx  -  Affichage d'une note (1 a 5 etoiles)
// ------------------------------------------------------------------
export default function RatingStars({ note, nb, taille = 'text-base' }) {
  const arrondi = Math.round(Number(note) || 0);

  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap" title={note ? `Note : ${note}/5` : 'Pas encore d’avis'}>
      <span aria-hidden="true" className={`${taille} tracking-tight text-gold`}>
        {[1, 2, 3, 4, 5].map((i) => (
          <span key={i} className={i <= arrondi ? '' : 'opacity-25'}>
            ★
          </span>
        ))}
      </span>
      <span className="text-xs font-medium text-ink/60">
        {note ? `${note}/5` : 'Nouveau'}
        {nb !== undefined && nb !== null ? ` (${nb})` : ''}
      </span>
    </span>
  );
}
