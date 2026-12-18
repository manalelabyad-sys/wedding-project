// ------------------------------------------------------------------
// PanneauAuth.jsx  -  Panneau décoratif affiché a cote des formulaires
// d'inscription et de connexion (grand ecran uniquement).
// ------------------------------------------------------------------
export default function PanneauAuth({ titre, texte }) {
  return (
    <aside className="relative hidden overflow-hidden rounded-3xl bg-gradient-to-br from-primary via-primary-dark to-ink p-8 text-white shadow-xl lg:flex lg:flex-col lg:justify-between">
      {/* Motif zellige */}
      <div className="zellige absolute inset-0" aria-hidden="true" />
      <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-gold/25 blur-3xl" aria-hidden="true" />

      <div className="relative">
        <p className="font-display text-2xl font-bold">
          Wedding <span className="text-gold-light">Project</span>
        </p>
        <span className="mt-1 block h-1 w-16 rounded-full bg-gold" />
        <h2 className="mt-6 font-display text-3xl font-bold leading-tight">{titre}</h2>
        <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/75">{texte}</p>
      </div>

      <ul className="relative space-y-3 text-sm text-white/85">
        <li className="flex gap-2"><span className="text-gold-light">✓</span> Compte gratuit et sécurisé (loi 09-08)</li>
        <li className="flex gap-2"><span className="text-gold-light">✓</span> Avis vérifiés, uniquement après réservation</li>
        <li className="flex gap-2"><span className="text-gold-light">✓</span> Prestataires des plus grandes villes du Maroc</li>
      </ul>
    </aside>
  );
}
