// ------------------------------------------------------------------
// BarreComparateur.jsx  -  Phase 5 : barre fixe en bas de l'ecran
//
// Elle apparaît des qu'on coche au moins un prestataire dans
// l'annuaire. Elle montre les pastilles selectionnees et mene vers
// la page /comparateur (2 ou 3 fiches, regle du cahier des charges).
// ------------------------------------------------------------------
import { useNavigate } from 'react-router-dom';
import { useCompare } from '../context/CompareContext.jsx';

export default function BarreComparateur() {
  const { selection, MAX, retirer, vider } = useCompare();
  const navigate = useNavigate();

  // Rien de selectionne => pas de barre
  if (selection.length === 0) return null;

  const ids = selection.map((e) => e.id).join(',');
  const pret = selection.length >= 2; // minimum 2 pour comparer

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-black/10 bg-white/95 px-4 py-3 shadow-[0_-8px_30px_rgba(0,0,0,0.12)] backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3">
        {/* Pastilles des prestataires choisis */}
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wide text-ink/50">
            Comparer ({selection.length}/{MAX})
          </span>
          {selection.map((e) => (
            <span
              key={e.id}
              className="flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary"
            >
              <span className="max-w-[10rem] truncate">{e.nom}</span>
              <button
                type="button"
                onClick={() => retirer(e.id)}
                aria-label={`Retirer ${e.nom}`}
                className="text-primary/60 hover:text-primary"
              >
                ✕
              </button>
            </span>
          ))}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={vider}
            className="rounded-lg border border-black/10 px-3 py-2 text-xs font-semibold text-ink/60 hover:bg-black/5"
          >
            Vider
          </button>
          <button
            type="button"
            disabled={!pret}
            onClick={() => navigate(`/comparateur?ids=${ids}`)}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-bold text-white transition hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-40"
          >
            {pret ? `Comparer ${selection.length} prestataires` : 'Choisissez-en 2 au moins'}
          </button>
        </div>
      </div>
    </div>
  );
}
