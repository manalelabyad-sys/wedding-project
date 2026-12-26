// ------------------------------------------------------------------
// Navbar.jsx  -  Barre de navigation (responsive, mobile en priorite)
// ------------------------------------------------------------------
import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const LIENS = [
  { to: '/', label: 'Accueil', exact: true },
  { to: '/prestataires', label: 'Prestataires' },
];

export default function Navbar() {
  const [ouvert, setOuvert] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const fermer = () => setOuvert(false);

  function deconnexion() {
    logout();
    fermer();
    navigate('/');
  }

  const classeLien = ({ isActive }) =>
    `block rounded-lg px-3 py-2 text-sm font-semibold transition ${
      isActive
        ? 'bg-primary/10 text-primary'
        : 'text-ink/70 hover:bg-black/5 hover:text-primary'
    }`;

  const prenom = user ? user.nom.split(' ')[0] : '';

  return (
    <header className="sticky top-0 z-40 border-b border-black/5 bg-white/95 backdrop-blur">
      <nav className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2" onClick={fermer}>
          <img src="/logo.svg" alt="" className="h-10 w-10" />
          <span className="font-display text-lg font-bold text-primary sm:text-xl">
            Wedding <span className="text-gold">Project</span>
          </span>
        </Link>

        {/* Liens (desktop) */}
        <div className="hidden items-center gap-1 md:flex">
          {LIENS.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.exact} className={classeLien}>
              {l.label}
            </NavLink>
          ))}
          {user?.role === 'prestataire' && (
            <NavLink to="/espace" className={classeLien}>
              Mon espace
            </NavLink>
          )}
          {user?.role === 'client' && (
            <>
              <NavLink to="/mes-reservations" className={classeLien}>
                Mes réservations
              </NavLink>
              <NavLink to="/mon-projet" className={classeLien}>
                Mon projet
              </NavLink>
              <NavLink to="/favoris" className={classeLien}>
                Favoris
              </NavLink>
            </>
          )}
          {user?.role === 'admin' && (
            <NavLink to="/admin" className={classeLien}>
              Admin
            </NavLink>
          )}
        </div>

        {/* Compte (desktop) */}
        <div className="hidden items-center gap-2 md:flex">
          {user ? (
            <>
              <span className="max-w-[10rem] truncate text-sm text-ink/70">
                Bonjour <b className="text-ink">{prenom}</b>
              </span>
              <button
                onClick={deconnexion}
                className="rounded-lg border border-primary/30 px-3 py-2 text-sm font-semibold text-primary hover:bg-primary hover:text-white"
              >
                Déconnexion
              </button>
            </>
          ) : (
            <>
              <Link
                to="/connexion"
                className="rounded-lg px-3 py-2 text-sm font-semibold text-primary hover:bg-black/5"
              >
                Connexion
              </Link>
              <Link
                to="/inscription"
                className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark"
              >
                Créer un compte
              </Link>
            </>
          )}
        </div>

        {/* Bouton burger (mobile) */}
        <button
          type="button"
          onClick={() => setOuvert((o) => !o)}
          aria-label="Ouvrir le menu"
          className="rounded-lg border border-black/10 p-2 text-xl leading-none md:hidden"
        >
          {ouvert ? '✕' : '☰'}
        </button>
      </nav>

      {/* Menu deroulant (mobile) */}
      {ouvert && (
        <div className="space-y-1 border-t border-black/5 bg-white px-4 py-3 md:hidden">
          {LIENS.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.exact} className={classeLien} onClick={fermer}>
              {l.label}
            </NavLink>
          ))}
          {user?.role === 'prestataire' && (
            <NavLink to="/espace" className={classeLien} onClick={fermer}>
              Mon espace
            </NavLink>
          )}
          {user?.role === 'client' && (
            <>
              <NavLink to="/mes-reservations" className={classeLien} onClick={fermer}>
                Mes réservations
              </NavLink>
              <NavLink to="/mon-projet" className={classeLien} onClick={fermer}>
                Mon projet
              </NavLink>
              <NavLink to="/favoris" className={classeLien} onClick={fermer}>
                Favoris
              </NavLink>
            </>
          )}
          {user?.role === 'admin' && (
            <NavLink to="/admin" className={classeLien} onClick={fermer}>
              Admin
            </NavLink>
          )}
          <div className="border-t border-black/5 pt-2">
            {user ? (
              <div className="flex items-center justify-between">
                <span className="text-sm text-ink/70">Bonjour <b>{prenom}</b></span>
                <button
                  onClick={deconnexion}
                  className="rounded-lg border border-primary/30 px-3 py-2 text-sm font-semibold text-primary"
                >
                  Déconnexion
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <Link
                  to="/connexion"
                  onClick={fermer}
                  className="flex-1 rounded-lg border border-primary/30 py-2 text-center text-sm font-semibold text-primary"
                >
                  Connexion
                </Link>
                <Link
                  to="/inscription"
                  onClick={fermer}
                  className="flex-1 rounded-lg bg-primary py-2 text-center text-sm font-semibold text-white"
                >
                  Créer un compte
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
