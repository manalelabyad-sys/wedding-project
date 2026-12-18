// ------------------------------------------------------------------
// EspaceProfil.jsx  -  Modifier ma page professionnelle
// Nom commercial, categorie, description, ville, zone, coordonnees.
// ------------------------------------------------------------------
import { useEffect, useState } from 'react';
import { api } from '../../lib/api.js';
import { Chargement, MessageErreur, MessageSucces } from '../../components/Etats.jsx';

const CHAMP = 'mt-1 w-full rounded-xl border border-black/10 px-4 py-3 text-sm outline-none focus:border-primary';

export default function EspaceProfil() {
  const [form, setForm] = useState(null);
  const [categories, setCategories] = useState([]);
  const [erreur, setErreur] = useState(null);
  const [succes, setSucces] = useState(null);
  const [envoi, setEnvoi] = useState(false);

  // Chargement initial : ma fiche + la liste des categories
  useEffect(() => {
    api('/api/espace/profil')
      .then((d) =>
        setForm({
          nomCommercial: d.fiche.nom_commercial || '',
          categorieId: d.fiche.categorie_id || '',
          description: d.fiche.description || '',
          ville: d.fiche.ville || '',
          zone: d.fiche.zone || '',
          telephone: d.compte.telephone || '',
          email: d.compte.email || '',
        })
      )
      .catch((e) => setErreur(e.message));

    api('/api/categories')
      .then((d) => setCategories(d.categories))
      .catch(() => {});
  }, []);

  function maj(champ, valeur) {
    setSucces(null);
    setForm((f) => ({ ...f, [champ]: valeur }));
  }

  async function enregistrer(event) {
    event.preventDefault();
    setErreur(null);
    setSucces(null);
    setEnvoi(true);
    try {
      await api('/api/espace/profil', { method: 'PUT', body: form });
      setSucces('Votre page professionnelle a été enregistrée.');
    } catch (e) {
      setErreur(e.message);
    } finally {
      setEnvoi(false);
    }
  }

  if (!form) return <Chargement />;

  return (
    <form onSubmit={enregistrer} className="max-w-2xl space-y-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5 sm:p-6">
      <MessageErreur message={erreur} />
      <MessageSucces message={succes} />

      <div>
        <label className="text-sm font-semibold">Nom commercial *</label>
        <input value={form.nomCommercial} onChange={(e) => maj('nomCommercial', e.target.value)} className={CHAMP} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="text-sm font-semibold">Catégorie</label>
          <select value={form.categorieId} onChange={(e) => maj('categorieId', e.target.value)} className={CHAMP}>
            <option value="">— Choisir —</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.icone} {c.nom}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-sm font-semibold">Ville *</label>
          <input value={form.ville} onChange={(e) => maj('ville', e.target.value)} className={CHAMP} />
        </div>
      </div>

      <div>
        <label className="text-sm font-semibold">
          Zone d'intervention <span className="font-normal text-ink/40">(facultatif)</span>
        </label>
        <input
          value={form.zone}
          onChange={(e) => maj('zone', e.target.value)}
          placeholder="Meknès, Fès, Rabat…"
          className={CHAMP}
        />
      </div>

      <div>
        <label className="text-sm font-semibold">Description</label>
        <textarea
          rows="5"
          value={form.description}
          onChange={(e) => maj('description', e.target.value)}
          placeholder="Présentez votre activité, votre expérience, votre savoir-faire…"
          className={CHAMP}
        />
        <p className="mt-1 text-xs text-ink/40">{form.description.length} / 2000 caractères</p>
      </div>

      <div className="border-t border-black/5 pt-4">
        <p className="text-xs font-bold uppercase tracking-wide text-ink/50">Coordonnées</p>
        <div className="mt-2 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-sm font-semibold">Téléphone</label>
            <input value={form.telephone} onChange={(e) => maj('telephone', e.target.value)} className={CHAMP} />
          </div>
          <div>
            <label className="text-sm font-semibold">E-mail</label>
            <input type="email" value={form.email} onChange={(e) => maj('email', e.target.value)} className={CHAMP} />
          </div>
        </div>
      </div>

      <button
        type="submit"
        disabled={envoi}
        className="rounded-xl bg-primary px-6 py-3 font-semibold text-white hover:bg-primary-dark disabled:opacity-60"
      >
        {envoi ? 'Enregistrement…' : 'Enregistrer les modifications'}
      </button>
    </form>
  );
}
