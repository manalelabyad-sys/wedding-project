// ------------------------------------------------------------------
// NotFound.jsx  -  Page 404
// ------------------------------------------------------------------
import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <p className="font-display text-6xl font-bold text-primary">404</p>
      <h1 className="mt-4 font-display text-2xl font-bold">Page introuvable</h1>
      <p className="mt-2 text-ink/60">
        La page que vous cherchez n'existe pas ou a été déplacée.
      </p>
      <Link
        to="/"
        className="mt-6 inline-block rounded-xl bg-primary px-6 py-3 font-semibold text-white hover:bg-primary-dark"
      >
        Retour à l'accueil
      </Link>
    </div>
  );
}
