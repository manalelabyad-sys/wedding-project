// ------------------------------------------------------------------
// BoutonComparer.jsx  -  Phase 5 : cocher un prestataire pour le
// comparer a 1 ou 2 autres (comparateur de 2 a 3 fiches).
//
// La selection est dans CompareContext (partagee + memorisee dans le
// navigateur). Le bouton est desactive quand la selection est pleine.
// ------------------------------------------------------------------
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCompare } from '../context/CompareContext.jsx';

export default function BoutonComparer({ prestataireId, nom }) {
  const { user } = useAuth();
  const { estChoisi, peutAjouter, basculer } = useCompare();
  const navigate = useNavigate();
  const location = useLocation();

  const choisi = estChoisi(prestataireId);
  const bloque = !choisi && !peutAjouter; // deja 3 selectionnes

  function cliquer(e) {
    // Place DANS un lien <Link> : on n'a pas envie de changer de page
    e.preventDefault();
    e.stopPropagation();

    // Comparer n'importe qui : disponible sans compte (c'est public)
    if (!user) {
      navigate('/connexion', { state: { from: location.pathname } });
      return;
    }
    if (bloque) return;
    basculer({ id: prestataireId, nom: nom || `Prestataire #${prestataireId}` });
  }

  return (
    <button
      type="button"
      onClick={cliquer}
      disabled={bloque}
      title={bloque ? '3 prestataires maximum' : 'Comparer ce prestataire'}
      aria-label="Comparer ce prestataire"
      aria-pressed={choisi}
      className={`grid h-9 w-9 place-items-center rounded-full text-base shadow-sm ring-1 transition hover:scale-110 disabled:cursor-not-allowed disabled:opacity-40 ${
        // Une SEULE classe de fond selon l'etat (sinon Tailwind
        // ne saurait pas laquelle gagne entre bg-white et bg-primary)
        choisi
          ? 'bg-primary text-white ring-primary'
          : 'bg-white/95 text-ink/60 ring-black/5'
      }`}
    >
      {choisi ? '✓' : '⇄'}
    </button>
  );
}
