// ------------------------------------------------------------------
// EspaceServices.jsx  -  Ajouter / modifier / supprimer mes services
// ------------------------------------------------------------------
import { useEffect, useState } from 'react';
import { api } from '../../lib/api.js';
import { Chargement, MessageErreur, MessageSucces, Vide } from '../../components/Etats.jsx';
import { formatPrix } from '../../lib/format.js';

const CHAMP = 'mt-1 w-full rounded-xl border border-black/10 px-4 py-3 text-sm outline-none focus:border-primary';
const VIDE = { titre: '', description: '', prixMin: '', prixMax: '' };

export default function EspaceServices() {
  const [services, setServices] = useState(null);
  const [form, setForm] = useState(VIDE);
  const [editionId, setEditionId] = useState(null); // null = ajout
  const [erreur, setErreur] = useState(null);
  const [succes, setSucces] = useState(null);

  function charger() {
    api('/api/espace/services')
      .then((d) => setServices(d.services))
      .catch((e) => setErreur(e.message));
  }

  useEffect(charger, []);

  function maj(champ, valeur) {
    setSucces(null);
    setForm((f) => ({ ...f, [champ]: valeur }));
  }

  function annulerEdition() {
    setForm(VIDE);
    setEditionId(null);
    setErreur(null);
  }

  async function envoyer(event) {
    event.preventDefault();
    setErreur(null);
    setSucces(null);

    const corps = {
      titre: form.titre,
      description: form.description,
      prixMin: form.prixMin,
      prixMax: form.prixMax === '' ? null : form.prixMax,
    };

    try {
      if (editionId) {
        await api(`/api/espace/services/${editionId}`, { method: 'PUT', body: corps });
        setSucces('Service modifié.');
      } else {
        await api('/api/espace/services', { method: 'POST', body: corps });
        setSucces('Service ajouté.');
      }
      setForm(VIDE);
      setEditionId(null);
      charger();
    } catch (e) {
      setErreur(e.message);
    }
  }

  async function supprimer(service) {
    if (!window.confirm(`Supprimer le service « ${service.titre} » ?`)) return;
    setErreur(null);
    try {
      await api(`/api/espace/services/${service.id}`, { method: 'DELETE' });
      charger();
    } catch (e) {
      setErreur(e.message);
    }
  }

  if (!services) return <Chargement />;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* -------- Formulaire (ajout ou edition) -------- */}
      <form onSubmit={envoyer} className="h-fit space-y-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
        <h2 className="font-display text-lg font-bold">
          {editionId ? '✏️ Modifier le service' : '➕ Ajouter un service'}
        </h2>

        <MessageErreur message={erreur} />
        <MessageSucces message={succes} />

        <div>
          <label className="text-sm font-semibold">Titre *</label>
          <input
            value={form.titre}
            onChange={(e) => maj('titre', e.target.value)}
            placeholder="Reportage mariage — 8 h"
            className={CHAMP}
          />
        </div>

        <div>
          <label className="text-sm font-semibold">Description</label>
          <textarea
            rows="3"
            value={form.description}
            onChange={(e) => maj('description', e.target.value)}
            placeholder="Ce qui est compris dans la prestation…"
            className={CHAMP}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-semibold">Prix minimum (MAD) *</label>
            <input
              type="number" min="0" step="1"
              value={form.prixMin}
              onChange={(e) => maj('prixMin', e.target.value)}
              className={CHAMP}
            />
          </div>
          <div>
            <label className="text-sm font-semibold">Prix maximum (MAD)</label>
            <input
              type="number" min="0" step="1"
              value={form.prixMax}
              onChange={(e) => maj('prixMax', e.target.value)}
              placeholder="facultatif"
              className={CHAMP}
            />
          </div>
        </div>

        <div className="flex gap-2">
          <button
            type="submit"
            className="flex-1 rounded-xl bg-primary px-4 py-3 font-semibold text-white hover:bg-primary-dark"
          >
            {editionId ? 'Enregistrer' : 'Ajouter le service'}
          </button>
          {editionId && (
            <button
              type="button"
              onClick={annulerEdition}
              className="rounded-xl border border-black/10 px-4 py-3 font-semibold text-ink/60"
            >
              Annuler
            </button>
          )}
        </div>
      </form>

      {/* -------- Liste des services -------- */}
      <div className="space-y-3">
        <h2 className="font-display text-lg font-bold">
          Mes services ({services.length})
        </h2>

        {services.length === 0 && (
          <Vide titre="Aucun service" texte="Ajoutez votre première prestation avec son tarif." />
        )}

        {services.map((s) => (
          <article key={s.id} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold">{s.titre}</p>
                {s.description && <p className="mt-1 text-sm text-ink/60">{s.description}</p>}
                <p className="mt-2 font-display font-bold text-primary">
                  {formatPrix(s.prix_min)}
                  {s.prix_max ? ` — ${formatPrix(s.prix_max)}` : ''}
                </p>
              </div>
              <div className="flex shrink-0 gap-2 text-sm">
                <button
                  type="button"
                  onClick={() => {
                    setEditionId(s.id);
                    setForm({
                      titre: s.titre,
                      description: s.description || '',
                      prixMin: s.prix_min,
                      prixMax: s.prix_max ?? '',
                    });
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="rounded-lg border border-black/10 px-3 py-1.5 hover:border-primary/40 hover:text-primary"
                >
                  ✏️
                </button>
                <button
                  type="button"
                  onClick={() => supprimer(s)}
                  className="rounded-lg border border-black/10 px-3 py-1.5 text-red-600 hover:border-red-300 hover:bg-red-50"
                >
                  🗑️
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
