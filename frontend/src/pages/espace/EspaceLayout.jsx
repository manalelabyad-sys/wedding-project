// ------------------------------------------------------------------
// EspaceLayout.jsx  -  Gabarit de l'espace prestataire
// Affiche le titre + les onglets, puis la page demandee (Outlet).
// Seul un compte "prestataire" connecte peut entrer (RequireRole).
// ------------------------------------------------------------------
import { NavLink, Outlet } from 'react-router-dom';
import RequireRole from '../../components/RequireRole.jsx';

const ONGLETS = [
  { to: '/espace', label: '🏠 Vue d’ensemble', end: true },
  { to: '/espace/profil', label: '🏢 Ma page' },
  { to: '/espace/services', label: '💰 Mes services' },
  { to: '/espace/galerie', label: '🖼️ Ma galerie' },
  { to: '/espace/calendrier', label: '📅 Mon calendrier' },
  { to: '/espace/demandes', label: '📨 Demandes' },
];

export default function EspaceLayout() {
  return (
    <RequireRole role="prestataire">
      <div className="mx-auto max-w-6xl px-4 py-8">
        <h1 className="font-display text-2xl font-bold sm:text-3xl">
          Mon espace prestataire
        </h1>

        {/* Onglets : defilement horizontal sur mobile */}
        <nav className="mt-4 flex gap-1 overflow-x-auto border-b border-black/10 pb-px">
          {ONGLETS.map((o) => (
            <NavLink
              key={o.to}
              to={o.to}
              end={o.end}
              className={({ isActive }) =>
                `whitespace-nowrap rounded-t-lg px-4 py-2.5 text-sm font-semibold transition ${
                  isActive
                    ? 'bg-white text-primary shadow-sm ring-1 ring-black/5 ring-b-0'
                    : 'text-ink/60 hover:text-primary'
                }`
              }
            >
              {o.label}
            </NavLink>
          ))}
        </nav>

        <div className="mt-6">
          <Outlet />
        </div>
      </div>
    </RequireRole>
  );
}
