// ------------------------------------------------------------------
// AdminCategories.jsx  -  Gestion dynamique des categories (4.7)
// Ajouter / modifier / supprimer une categorie SANS toucher au code.
// ------------------------------------------------------------------
import { useEffect, useState } from 'react';
import { api } from '../../lib/api.js';
import { Chargement, MessageErreur, MessageSucces, Vide } from '../../components/Etats.jsx';

export default function AdminCategories() {
  const [categories, setCategories] = useState(null);
  const [erreur, setErreur] = useState(null);
  const [succes, setSucces] = useState(null);

  // Formulaire d'ajout
  const [nom, setNom] = useState('');
  const [icone, setIcone] = useState('🎉');
  const [description, setDescription] = useState('');

  // Edition en cours (id de la categorie ou null)
  const [edition, setEdition] = useState(null);

  function charger() {
    api('/api/admin/categories')
      .then((d) => setCategories(d.categories))
      .catch((e) => setErreur(e.message));
  }

  useEffect(charger, []);

  /** Affiche un message 3 secondes. */
  function dire(texte) {
    setSucces(texte);
    setErreur(null);
    setTimeout(() => setSucces(null), 3000);
  }

  async function ajouter(e) {
    e.preventDefault();
    setErreur(null);
    try {
      await api('/api/admin/categories', {
        method: 'POST',
        body: { nom, icone, description },
      });
      setNom(''); setIcone('🎉'); setDescription('');
      dire('Catégorie ajoutée.');
      charger();
    } catch (err) {
      setErreur(err.message);
    }
  }

  async function enregistrerEdition(id) {
    setErreur(null);
    try {
      await api(`/api/admin/categories/${id}`, {
        method: 'PUT',
        body: { nom: edition.nom, icone: edition.icone, description: edition.description },
      });
      setEdition(null);
      dire('Catégorie modifiée.');
      charger();
    } catch (err) {
      setErreur(err.message);
    }
  }

  async function supprimer(c) {
    if (!window.confirm(`Supprimer la catégorie « ${c.nom} » ?`)) return;
    setErreur(null);
    try {
      await api(`/api/admin/categories/${c.id}`, { method: 'DELETE' });
      dire('Catégorie supprimée.');
      charger();
    } catch (err) {
      setErreur(err.message);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold">Catégories de services</h2>
        <p className="text-sm text-ink/60">
          Ajoutez une catégorie et elle apparaît immédiatement dans les filtres et l'inscription.
        </p>
      </div>

      <MessageErreur message={erreur} />
      <MessageSucces message={succes} />

      {/* Formulaire d'ajout */}
      <form onSubmit={ajouter} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
        <p className="text-sm font-bold">Ajouter une catégorie</p>
        <div className="mt-3 flex flex-col gap-3 sm:flex-row">
          <input
            value={nom}
            onChange={(e) => setNom(e.target.value)}
            required
            placeholder="Nom (ex. Traiteur)"
            className="flex-1 rounded-lg border border-black/10 px-3 py-2 text-sm focus:border-primary focus:outline-none"
          />
          <input
            value={icone}
            onChange={(e) => setIcone(e.target.value)}
            maxLength={4}
            className="w-20 rounded-lg border border-black/10 px-3 py-2 text-center focus:border-primary focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark"
          >
            + Ajouter
          </button>
        </div>
        <input
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Description (facultative)"
          className="mt-2 w-full rounded-lg border border-black/10 px-3 py-2 text-sm focus:border-primary focus:outline-none"
        />
      </form>

      {/* Liste */}
      {!categories && !erreur && <Chargement />}
      {categories?.length === 0 && <Vide titre="Aucune catégorie" />}

      <div className="space-y-3">
        {categories?.map((c) => (
          <article key={c.id} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
            {edition?.id === c.id ? (
              /* Mode edition */
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <input
                  value={edition.nom}
                  onChange={(e) => setEdition({ ...edition, nom: e.target.value })}
                  className="flex-1 rounded-lg border border-black/10 px-3 py-2 text-sm"
                />
                <input
                  value={edition.icone}
                  onChange={(e) => setEdition({ ...edition, icone: e.target.value })}
                  maxLength={4}
                  className="w-20 rounded-lg border border-black/10 px-3 py-2 text-center text-sm"
                />
                <button
                  onClick={() => enregistrerEdition(c.id)}
                  className="rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-white"
                >
                  Enregistrer
                </button>
                <button
                  onClick={() => setEdition(null)}
                  className="rounded-lg border border-black/10 px-3 py-2 text-sm font-semibold"
                >
                  Annuler
                </button>
              </div>
            ) : (
              /* Mode affichage */
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold">
                    {c.icone} {c.nom}
                    <span className="ml-2 text-xs font-normal text-ink/50">
                      {c.nb_prestataires} prestataire(s)
                    </span>
                  </p>
                  {c.description && (
                    <p className="text-sm text-ink/60">{c.description}</p>
                  )}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setEdition({ ...c, description: c.description || '' })}
                    className="rounded-lg border border-black/10 px-3 py-1.5 text-sm font-semibold hover:border-primary/40 hover:text-primary"
                  >
                    ✏️ Modifier
                  </button>
                  <button
                    onClick={() => supprimer(c)}
                    className="rounded-lg border border-red-200 px-3 py-1.5 text-sm font-semibold text-red-600 hover:bg-red-50"
                  >
                    🗑️
                  </button>
                </div>
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
