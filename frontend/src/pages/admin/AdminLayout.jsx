// ------------------------------------------------------------------
// AdminLayout.jsx  -  Gabarit de l'espace administrateur (phase 4)
// Titre + onglets, puis la page demandee (Outlet).
// Seul un compte "admin" connecte peut entrer (RequireRole).
// ------------------------------------------------------------------
import { NavLink, Outlet } from 'react-router-dom';
import RequireRole from '../../components/RequireRole.jsx';

const ONGLETS = [
  { to: '/admin', label: '📊 Vue d’ensemble', end: true },
  { to: '/admin/prestataires', label: '✅ Prestataires' },
  { to: '/admin/categories', label: '🏷️ Catégories' },
  { to: '/admin/utilisateurs', label: '👥 Comptes' },
  { to: '/admin/avis', label: '⭐ Avis' },
];

export default function AdminLayout() {
  return (
    <RequireRole role="admin">
      <div className="mx-auto max-w-6xl px-4 py-8">
        <h1 className="font-display text-2xl font-bold sm:text-3xl">
          Administration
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
