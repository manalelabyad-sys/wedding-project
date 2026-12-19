// ------------------------------------------------------------------
// AdminAvis.jsx  -  Moderation des avis (module 4.7)
// Un avis "masque" n'apparait plus sur les fiches publiques
// (et n'est plus compte dans les notes).
// ------------------------------------------------------------------
import { useEffect, useState } from 'react';
import { api } from '../../lib/api.js';
import { Chargement, MessageErreur, Vide } from '../../components/Etats.jsx';
import RatingStars from '../../components/RatingStars.jsx';
import { formatDate } from '../../lib/format.js';

export default function AdminAvis() {
  const [avis, setAvis] = useState(null);
  const [erreur, setErreur] = useState(null);

  function charger() {
    api('/api/admin/avis')
      .then((d) => setAvis(d.avis))
      .catch((e) => setErreur(e.message));
  }

  useEffect(charger, []);

  async function changerStatut(a) {
    const nouveau = a.statut_moderation === 'publie' ? 'masque' : 'publie';
    setErreur(null);
    try {
      await api(`/api/admin/avis/${a.id}/statut`, {
        method: 'POST',
        body: { statut_moderation: nouveau },
      });
      charger();
    } catch (err) {
      setErreur(err.message);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-xl font-bold">Modération des avis</h2>
        <p className="text-sm text-ink/60">
          Les avis masqués disparaissent des fiches publiques et des notes.
        </p>
      </div>

      {erreur && <MessageErreur message={erreur} />}
      {!avis && !erreur && <Chargement />}
      {avis?.length === 0 && (
        <Vide titre="Aucun avis" texte="Les avis déposés par les clients apparaîtront ici." />
      )}

      <div className="space-y-3">
        {avis?.map((a) => {
          const masque = a.statut_moderation === 'masque';
          return (
            <article
              key={a.id}
              className={`rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5 ${
                masque ? 'opacity-70' : ''
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold">{a.client_nom}</p>
                    <span className="text-sm text-ink/40">→ {a.nom_commercial}</span>
                    <RatingStars note={a.note} taille="text-sm" />
                    {masque && (
                      <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-bold text-red-700">
                        Masqué
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-ink/70">{a.commentaire || '— (sans commentaire)'}</p>
                  <p className="mt-1 text-xs text-ink/40">{formatDate(a.date_creation)}</p>
                </div>

                <button
                  onClick={() => changerStatut(a)}
                  className={`shrink-0 rounded-lg border px-3 py-1.5 text-sm font-semibold ${
                    masque
                      ? 'border-emerald-300 text-emerald-700 hover:bg-emerald-50'
                      : 'border-red-200 text-red-600 hover:bg-red-50'
                  }`}
                >
                  {masque ? '✓ Réafficher' : '🙈 Masquer'}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
