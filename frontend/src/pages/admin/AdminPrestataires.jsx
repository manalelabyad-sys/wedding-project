// ------------------------------------------------------------------
// AdminPrestataires.jsx  -  Validation des inscriptions (module 4.7)
// Liste des prestataires par statut : valider ou refuser une page
// professionnelle avant qu'elle n'apparaisse dans la recherche.
// ------------------------------------------------------------------
import { useEffect, useState } from 'react';
import { api } from '../../lib/api.js';
import { Chargement, MessageErreur, Vide } from '../../components/Etats.jsx';
import { formatDate } from '../../lib/format.js';

const STATUTS = {
  en_attente: { label: 'En attente', classe: 'bg-amber-100 text-amber-800' },
  valide: { label: 'Validé', classe: 'bg-emerald-100 text-emerald-800' },
  refuse: { label: 'Refusé', classe: 'bg-red-100 text-red-700' },
};

export default function AdminPrestataires() {
  const [prestataires, setPrestataires] = useState(null);
  const [erreur, setErreur] = useState(null);
  const [filtre, setFiltre] = useState('en_attente');

  function charger() {
    const url = filtre === 'tous'
      ? '/api/admin/prestataires'
      : `/api/admin/prestataires?statut=${filtre}`;
    api(url)
      .then((d) => setPrestataires(d.prestataires))
      .catch((e) => setErreur(e.message));
  }

  useEffect(charger, [filtre]); // recharge a chaque changement de filtre

  async function changerStatut(id, statut) {
    setErreur(null);
    try {
      await api(`/api/admin/prestataires/${id}/statut`, {
        method: 'POST',
        body: { statut },
      });
      charger();
    } catch (err) {
      setErreur(err.message);
    }
  }

  const FILTRES = [
    { cle: 'en_attente', label: 'En attente' },
    { cle: 'valide', label: 'Validés' },
    { cle: 'refuse', label: 'Refusés' },
    { cle: 'tous', label: 'Tous' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold">Inscriptions prestataires</h2>
          <p className="text-sm text-ink/60">
            Une page n'apparaît publiquement qu'après validation.
          </p>
        </div>
        <div className="flex gap-1">
          {FILTRES.map((f) => (
            <button
              key={f.cle}
              onClick={() => setFiltre(f.cle)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                filtre === f.cle ? 'bg-primary text-white' : 'bg-white text-ink/60 ring-1 ring-black/10'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {erreur && <MessageErreur message={erreur} />}
      {!prestataires && !erreur && <Chargement />}

      {prestataires?.length === 0 && (
        <Vide titre="Aucun prestataire" texte="Rien dans ce filtre pour le moment." />
      )}

      <div className="space-y-3">
        {prestataires?.map((p) => {
          const s = STATUTS[p.statut] || STATUTS.en_attente;
          return (
            <article key={p.id} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-display font-bold">
                    {p.nom_commercial}{' '}
                    <span className={`ml-1 rounded-full px-2 py-0.5 text-xs font-bold ${s.classe}`}>
                      {s.label}
                    </span>
                  </p>
                  <p className="text-sm text-ink/60">
                    {p.categorie_nom} · 📍 {p.ville}
                  </p>
                  <p className="text-xs text-ink/50">
                    👤 {p.contact_nom} · ✉️ {p.email} · inscrit le {formatDate(p.date_creation)}
                  </p>
                </div>

                {/* Actions selon le statut */}
                <div className="flex gap-2">
                  {p.statut !== 'valide' && (
                    <button
                      onClick={() => changerStatut(p.id, 'valide')}
                      className="rounded-lg border border-emerald-300 px-3 py-1.5 text-sm font-semibold text-emerald-700 hover:bg-emerald-50"
                    >
                      ✓ Valider
                    </button>
                  )}
                  {p.statut !== 'refuse' && (
                    <button
                      onClick={() => changerStatut(p.id, 'refuse')}
                      className="rounded-lg border border-red-200 px-3 py-1.5 text-sm font-semibold text-red-600 hover:bg-red-50"
                    >
                      ✕ Refuser
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
