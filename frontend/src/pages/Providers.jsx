// ------------------------------------------------------------------
// Providers.jsx  -  Liste PUBLIQUE des prestataires + recherche/filtres
//
// Les filtres sont stockes dans l'URL (useSearchParams) :
//   /prestataires?ville=Meknès&categorie=2&prix=10000&q=photo&tri=prix&page=2
// Avantage : on peut partager un lien de recherche et le bouton
// "retour" du navigateur fonctionne correctement.
// ------------------------------------------------------------------
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import ProviderCard from '../components/ProviderCard.jsx';
import { Chargement, MessageErreur, Vide } from '../components/Etats.jsx';

const BUDGETS = [
  { v: '2000', l: '2 000 MAD' },
  { v: '5000', l: '5 000 MAD' },
  { v: '10000', l: '10 000 MAD' },
  { v: '20000', l: '20 000 MAD' },
  { v: '50000', l: '50 000 MAD' },
];

export default function Providers() {
  const [searchParams, setSearchParams] = useSearchParams();

  const ville = searchParams.get('ville') || '';
  const categorie = searchParams.get('categorie') || '';
  const prix = searchParams.get('prix') || '';
  const q = searchParams.get('q') || '';
  const tri = searchParams.get('tri') || 'note';
  const page = Number(searchParams.get('page')) || 1;

  const [categories, setCategories] = useState([]);
  const [villes, setVilles] = useState([]);
  const [resultat, setResultat] = useState(null);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState(null);
  const [filtresOuverts, setFiltresOuverts] = useState(false);

  // Categories et villes : une seule fois
  useEffect(() => {
    api('/api/categories').then((d) => setCategories(d.categories)).catch(() => {});
    api('/api/prestataires/villes').then((d) => setVilles(d.villes)).catch(() => {});
  }, []);

  // Resultats : a chaque changement de filtre (donc d'URL)
  useEffect(() => {
    const params = new URLSearchParams({ tri, page: String(page), limit: '9' });
    if (ville) params.set('ville', ville);
    if (categorie) params.set('categorie', categorie);
    if (prix) params.set('prix', prix);
    if (q) params.set('q', q);

    setChargement(true);
    api(`/api/prestataires?${params.toString()}`)
      .then(setResultat)
      .catch((e) => setErreur(e.message))
      .finally(() => setChargement(false));
  }, [ville, categorie, prix, q, tri, page]);

  /** Modifie un filtre et remet la page a 1 */
  function majFiltre(nom, valeur) {
    const params = new URLSearchParams(searchParams);
    if (valeur) params.set(nom, valeur);
    else params.delete(nom);
    params.delete('page'); // un nouveau filtre repart a la page 1
    setSearchParams(params);
  }

  const total = resultat?.total ?? 0;

  return (
    <div>
      {/* Bandeau d'entête : le motif zellige est dans une couche SEPARÉE,
          sinon il remplacerait le dégradé (les deux sont "background-image") */}
      <div className="relative overflow-hidden bg-gradient-to-r from-primary to-ink">
        <div className="zellige absolute inset-0" aria-hidden="true" />
        <div className="relative mx-auto max-w-6xl px-4 py-10 text-white sm:py-14">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-gold-light">
            Annuaire des prestataires
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold sm:text-4xl">Nos prestataires</h1>
          <p className="mt-2 max-w-xl text-sm text-white/75">
            {resultat
              ? `${total} prestation${total > 1 ? 's' : ''} correspond${total > 1 ? 'ent' : ''} à votre recherche.`
              : 'Chargement des prestataires…'}
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 pb-12">
        {/* Barre de recherche */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            majFiltre('q', e.target.elements.q.value.trim());
          }}
          className="-mt-6 flex gap-2 shadow-xl"
        >
          <input
            name="q"
            defaultValue={q}
            placeholder="Rechercher : photographe, salle, déco…"
            className="w-full rounded-2xl border border-black/5 bg-white px-5 py-4 text-sm outline-none ring-1 ring-black/5 transition focus:border-primary focus:ring-2 focus:ring-primary/25"
          />
          <button
            type="submit"
            className="shrink-0 rounded-2xl bg-gold px-6 py-4 text-sm font-bold text-ink shadow-lg transition hover:bg-gold-light active:scale-95"
          >
            🔍 Rechercher
          </button>
        </form>

      {/* Bouton filtres (mobile) */}
      <button
        type="button"
        onClick={() => setFiltresOuverts((o) => !o)}
        className="mt-3 w-full rounded-xl border border-black/10 bg-white px-4 py-2.5 text-sm font-semibold md:hidden"
      >
        {filtresOuverts ? 'Masquer les filtres' : '⚙️ Afficher les filtres'}
      </button>

      <div className="mt-6 grid gap-6 md:grid-cols-[240px_1fr]">
        {/* ---------------- PANNEAU FILTRES ---------------- */}
        <aside className={`${filtresOuverts ? 'block' : 'hidden'} md:block`}>
          <div className="space-y-5 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
            <div>
              <label className="text-xs font-bold uppercase tracking-wide text-ink/50">Catégorie</label>
              <select
                value={categorie}
                onChange={(e) => majFiltre('categorie', e.target.value)}
                className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2 text-sm"
              >
                <option value="">Toutes</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.icone} {c.nom}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wide text-ink/50">Ville</label>
              <select
                value={ville}
                onChange={(e) => majFiltre('ville', e.target.value)}
                className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2 text-sm"
              >
                <option value="">Toutes</option>
                {villes.map((v) => <option key={v} value={v}>{v}</option>)}
              </select>
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wide text-ink/50">
                Budget maximum
              </label>
              <select
                value={prix}
                onChange={(e) => majFiltre('prix', e.target.value)}
                className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2 text-sm"
              >
                <option value="">Sans limite</option>
                {BUDGETS.map((b) => <option key={b.v} value={b.v}>{b.l}</option>)}
              </select>
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wide text-ink/50">Trier par</label>
              <select
                value={tri}
                onChange={(e) => majFiltre('tri', e.target.value)}
                className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2 text-sm"
              >
                <option value="note">Meilleures notes</option>
                <option value="prix">Prix croissant</option>
                <option value="nom">Nom (A → Z)</option>
              </select>
            </div>

            {(ville || categorie || prix || q) && (
              <button
                type="button"
                onClick={() => setSearchParams({ tri })}
                className="w-full rounded-lg border border-black/10 py-2 text-sm font-semibold text-ink/60 hover:bg-black/5"
              >
                Réinitialiser les filtres
              </button>
            )}
          </div>
        </aside>

        {/* ---------------- RESULTATS ---------------- */}
        <section>
          {chargement && <Chargement texte="Recherche en cours…" />}
          {erreur && <MessageErreur message={erreur} />}

          {!chargement && resultat && resultat.prestataires.length === 0 && (
            <Vide
              titre="Aucun prestataire ne correspond"
              texte="Essayez d'élargir le budget, de changer de ville ou de retirer la recherche."
            />
          )}

          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {resultat?.prestataires.map((p) => (
              <ProviderCard key={p.id} prestataire={p} />
            ))}
          </div>

          {/* Pagination */}
          {resultat && resultat.pages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-3 text-sm">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => majFiltre('page', String(page - 1))}
                className="rounded-lg border border-black/10 bg-white px-4 py-2 disabled:opacity-40"
              >
                ← Précédent
              </button>
              <span className="text-ink/60">Page {page} / {resultat.pages}</span>
              <button
                type="button"
                disabled={page >= resultat.pages}
                onClick={() => majFiltre('page', String(page + 1))}
                className="rounded-lg border border-black/10 bg-white px-4 py-2 disabled:opacity-40"
              >
                Suivant →
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
    </div>
  );
}
