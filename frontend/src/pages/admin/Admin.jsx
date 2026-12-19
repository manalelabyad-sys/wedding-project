// ------------------------------------------------------------------
// Admin.jsx  -  Tableau de bord administrateur (statistiques)
//   - comptes, prestataires, reservations, avis
//   - categories les plus demandees
//   - raccourcis vers les onglets
// ------------------------------------------------------------------
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { Chargement, MessageErreur } from '../../components/Etats.jsx';

export default function Admin() {
  const [donnees, setDonnees] = useState(null);
  const [erreur, setErreur] = useState(null);

  useEffect(() => {
    api('/api/admin/resume')
      .then(setDonnees)
      .catch((e) => setErreur(e.message));
  }, []);

  if (erreur) return <MessageErreur message={erreur} />;
  if (!donnees) return <Chargement />;

  const { comptes: c, prestas: p, reservations: r, avis: a, topCategories } = donnees;

  const cartes = [
    { valeur: c.total, label: 'Comptes', icone: '👥', detail: `${c.clients} clients · ${c.prestataires} prestataires` },
    { valeur: p.en_attente, label: 'À valider', icone: '⏳', detail: `${p.valides} validés · ${p.refuses} refusés` },
    { valeur: r.total, label: 'Réservations', icone: '📅', detail: `${r.en_attente} en attente · ${r.terminees} terminées` },
    { valeur: a.total, label: 'Avis', icone: '⭐', detail: `${a.masques || 0} masqués` },
  ];

  return (
    <div className="space-y-6">
      {/* Statistiques */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cartes.map((k) => (
          <div key={k.label} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
            <span className="text-2xl">{k.icone}</span>
            <p className="mt-2 font-display text-3xl font-bold text-primary">{k.valeur}</p>
            <p className="text-sm font-semibold text-ink/70">{k.label}</p>
            <p className="text-xs text-ink/50">{k.detail}</p>
          </div>
        ))}
      </div>

      {/* Categories les plus demandees */}
      <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
        <h2 className="font-display text-xl font-bold">Catégories les plus demandées</h2>
        <p className="mt-1 text-sm text-ink/50">Classement selon le nombre de réservations reçues.</p>
        <ul className="mt-4 space-y-3">
          {topCategories.map((cat, i) => {
            const max = topCategories[0].nb || 1;
            return (
              <li key={cat.nom}>
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold">
                    {i + 1}. {cat.nom}
                  </span>
                  <span className="text-ink/50">{cat.nb} réservation(s)</span>
                </div>
                {/* Barre de proportion */}
                <div className="mt-1 h-2 rounded-full bg-cream">
                  <div
                    className="h-2 rounded-full bg-gradient-to-r from-primary to-gold"
                    style={{ width: `${Math.round((cat.nb / max) * 100)}%` }}
                  />
                </div>
              </li>
            );
          })}
          {topCategories.length === 0 && (
            <li className="text-sm text-ink/50">Aucune réservation pour le moment.</li>
          )}
        </ul>
      </div>

      {/* Raccourcis */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { to: '/admin/prestataires', label: 'Valider les prestataires', icone: '✅' },
          { to: '/admin/categories', label: 'Gérer les catégories', icone: '🏷️' },
          { to: '/admin/utilisateurs', label: 'Gérer les comptes', icone: '👥' },
          { to: '/admin/avis', label: 'Modérer les avis', icone: '⭐' },
        ].map((racc) => (
          <Link
            key={racc.to}
            to={racc.to}
            className="rounded-xl border border-black/10 bg-white px-4 py-3 text-sm font-semibold hover:border-primary/40 hover:text-primary"
          >
            {racc.icone} {racc.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
