// ------------------------------------------------------------------
// Etats.jsx  -  Petits composants d'etat : chargement, erreur, vide
// (reutilises dans toutes les pages pour un rendu coherent)
// ------------------------------------------------------------------

/** Cercle de chargement anime */
export function Chargement({ texte = 'Chargement…' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-14 text-ink/60">
      <span className="h-8 w-8 animate-spin rounded-full border-4 border-primary/20 border-t-primary" />
      <span className="text-sm">{texte}</span>
    </div>
  );
}

/** Message d'erreur rouge */
export function MessageErreur({ message }) {
  if (!message) return null;
  return (
    <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
      {message}
    </div>
  );
}

/** Message de succes vert */
export function MessageSucces({ message }) {
  if (!message) return null;
  return (
    <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
      {message}
    </div>
  );
}

/** Etat "aucun resultat" */
export function Vide({ titre = 'Aucun résultat', texte }) {
  return (
    <div className="rounded-2xl border border-dashed border-black/15 bg-white px-6 py-12 text-center">
      <p className="font-display text-lg font-bold text-ink/80">{titre}</p>
      {texte && <p className="mt-2 text-sm text-ink/60">{texte}</p>}
    </div>
  );
}
