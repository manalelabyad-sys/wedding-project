// ------------------------------------------------------------------
// Espace.jsx  -  Tableau de bord prestataire (vue d'ensemble)
//   - statistiques : vues du profil, demandes recues, services, avis
//   - etat de validation du compte (en attente / valide)
//   - raccourcis vers les autres onglets
// ------------------------------------------------------------------
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { Chargement, MessageErreur } from '../../components/Etats.jsx';
import RatingStars from '../../components/RatingStars.jsx';

export default function Espace() {
  const [donnees, setDonnees] = useState(null);
  const [erreur, setErreur] = useState(null);

  useEffect(() => {
    api('/api/espace/resume')
      .then(setDonnees)
      .catch((e) => setErreur(e.message));
  }, []);

  if (erreur) return <MessageErreur message={erreur} />;
  if (!donnees) return <Chargement />;

  const { fiche, statistiques: s } = donnees;

  const bannieres = {
    en_attente: {
      classe: 'border-amber-300 bg-amber-50 text-amber-800',
      texte:
        "Votre page professionnelle est en attente de validation par l'administrateur. Elle n'apparaît pas encore dans la recherche publique.",
    },
    valide: {
      classe: 'border-emerald-300 bg-emerald-50 text-emerald-800',
      texte: 'Votre page est validée et visible publiquement. 🎉',
    },
    refuse: {
      classe: 'border-red-300 bg-red-50 text-red-800',
      texte: "Votre inscription a été refusée. Contactez l'administrateur pour plus d'informations.",
    },
  };
  const b = bannieres[fiche.statut] || bannieres.en_attente;

  const cartes = [
    { valeur: s.vues, label: 'Vues du profil', icone: '👀' },
    { valeur: s.demandes, label: 'Demandes reçues', icone: '📨' },
    { valeur: s.services, label: 'Services publiés', icone: '💰' },
    { valeur: s.avis, label: 'Avis reçus', icone: '⭐' },
  ];

  return (
    <div className="space-y-6">
      {/* Etat du compte */}
      <div className={`rounded-xl border px-4 py-3 text-sm ${b.classe}`}>{b.texte}</div>

      {/* Statistiques */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cartes.map((c) => (
          <div key={c.label} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
            <span className="text-2xl">{c.icone}</span>
            <p className="mt-2 font-display text-3xl font-bold text-primary">{c.valeur}</p>
            <p className="text-sm text-ink/50">{c.label}</p>
          </div>
        ))}
      </div>

      {/* Note moyenne */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
        <div>
          <p className="text-sm font-semibold">Note moyenne des avis</p>
          <p className="text-xs text-ink/50">
            Une note ne s'affiche qu'après au moins un avis vérifié.
          </p>
        </div>
        <RatingStars note={s.noteMoyenne} nb={s.avis} taille="text-xl" />
      </div>

      {/* Raccourcis */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { to: '/espace/demandes', label: 'Mes demandes', icone: '📨' },
          { to: '/espace/profil', label: 'Modifier ma page', icone: '🏢' },
          { to: '/espace/services', label: 'Gérer mes services', icone: '💰' },
          { to: '/espace/galerie', label: 'Ajouter des photos', icone: '🖼️' },
          { to: '/espace/calendrier', label: 'Mon calendrier', icone: '📅' },
        ].map((r) => (
          <Link
            key={r.to}
            to={r.to}
            className="rounded-xl border border-black/10 bg-white px-4 py-3 text-sm font-semibold hover:border-primary/40 hover:text-primary"
          >
            {r.icone} {r.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
