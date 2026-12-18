// ------------------------------------------------------------------
// RequireRole.jsx  -  Garde de route (protection par role)
//
// Si l'utilisateur n'est pas connecte -> redirection vers /connexion
// S'il n'a pas le bon role           -> page "acces refuse"
//
// C'est la protection COTE INTERFACE. Le serveur verifie egalement le
// role sur chaque route API (double verification = securite reelle).
// ------------------------------------------------------------------
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Chargement } from './Etats.jsx';

export default function RequireRole({ role, children }) {
  const { user, chargement } = useAuth();
  const location = useLocation();

  if (chargement) return <Chargement />;

  if (!user) {
    // On memorise l'ou pour y revenir apres la connexion
    return <Navigate to="/connexion" state={{ depuis: location.pathname }} replace />;
  }

  if (role && user.role !== role) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <p className="font-display text-3xl font-bold text-primary">Accès refusé</p>
        <p className="mt-3 text-ink/60">
          Cette page est réservée aux comptes <b>{role}</b>.
        </p>
      </div>
    );
  }

  return children;
}
