// ------------------------------------------------------------------
// BoutonFavori.jsx  -  Phase 5 : ajouter / retirer un favori (coeur)
//
// Visible sur les cartes de l'annuaire et sur la fiche d'un
// prestataire. Seul un "client" connecte peut en avoir : un visiteur
// est redirige vers la page de connexion.
//
// L'etat vient du cache partage (lib/favoris.js) : tous les coeurs de
// la page se mettent a jour en meme temps, avec une seule requete.
// ------------------------------------------------------------------
import { useLocation, useNavigate } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useFavoris } from '../lib/favoris.js';

export default function BoutonFavori({ prestataireId }) {
  const { user } = useAuth();
  const { ids, basculer } = useFavoris();
  const navigate = useNavigate();
  const location = useLocation();

  const favori = ids.has(prestataireId);
  const autorise = user?.role === 'client';

  async function cliquer(e) {
    // Ce bouton est place DANS un lien <Link> : on empeche la
    // navigation vers la fiche quand on clique sur le coeur.
    e.preventDefault();
    e.stopPropagation();

    // Visiteur non connecte : on lui demande de se connecter d'abord
    if (!autorise) {
      navigate('/connexion', { state: { from: location.pathname } });
      return;
    }

    try {
      if (favori) {
        await api(`/api/favoris/${prestataireId}`, { method: 'DELETE' });
        basculer(prestataireId, false);
      } else {
        await api('/api/favoris', {
          method: 'POST',
          body: { prestataire_id: prestataireId },
        });
        basculer(prestataireId, true);
      }
    } catch (erreur) {
      // 409 = deja favori (deux fenetres ouvertes par exemple)
      if (erreur.status === 409) basculer(prestataireId, true);
    }
  }

  return (
    <button
      type="button"
      onClick={cliquer}
      title={favori ? 'Retirer des favoris' : 'Ajouter aux favoris'}
      aria-label={favori ? 'Retirer des favoris' : 'Ajouter aux favoris'}
      className={`grid h-9 w-9 place-items-center rounded-full bg-white/95 text-lg shadow-sm ring-1 ring-black/5 transition hover:scale-110 ${
        favori ? 'text-primary' : 'text-ink/50'
      }`}
    >
      {favori ? '♥' : '♡'}
    </button>
  );
}
