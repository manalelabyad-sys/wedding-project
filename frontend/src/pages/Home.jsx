// ------------------------------------------------------------------
// Home.jsx  -  Page d'accueil PUBLIQUE
//   1. Hero + recherche rapide (categorie, ville, budget)
//   2. Les 4 categories
//   3. Comment ca marche (3 etapes)
//   4. Pourquoi la plateforme (confiance)
//   5. Prestataires les mieux notes
// ------------------------------------------------------------------
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api.js';
import ProviderCard from '../components/ProviderCard.jsx';
import { Chargement, MessageErreur } from '../components/Etats.jsx';

const ETAPES = [
  { n: '01', t: 'Recherchez', d: 'Filtrez par ville, catégorie, budget et disponibilité.' },
  { n: '02', t: 'Comparez', d: 'Consultez la galerie, les tarifs et les avis vérifiés.' },
  { n: '03', t: 'Réservez', d: 'Envoyez une demande et suivez son statut jusqu’au jour J.' },
];

const CONFIANCE = [
  { i: '🛡️', t: 'Prestataires vérifiés', d: 'Chaque professionnel est validé par notre équipe avant publication.' },
  { i: '⭐', t: 'Avis vérifiés', d: 'Seuls les clients ayant réellement réservé peuvent laisser un avis.' },
  { i: '📅', t: 'Disponibilités réelles', d: 'Le calendrier de chaque prestataire est mis à jour en temps réel.' },
];

export default function Home() {
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [villes, setVilles] = useState([]);
  const [prestataires, setPrestataires] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState(null);

  // Recherche rapide (formulaire du hero)
  const [ville, setVille] = useState('');
  const [categorie, setCategorie] = useState('');
  const [prix, setPrix] = useState('');

  useEffect(() => {
    Promise.all([
      api('/api/categories'),
      api('/api/prestataires/villes'),
      api('/api/prestataires?tri=note&limit=6'),
    ])
      .then(([c, v, p]) => {
        setCategories(c.categories);
        setVilles(v.villes);
        setPrestataires(p.prestataires);
      })
      .catch((e) => setErreur(e.message))
      .finally(() => setChargement(false));
  }, []);

  function rechercher(event) {
    event.preventDefault();
    const params = new URLSearchParams();
    if (ville) params.set('ville', ville);
    if (categorie) params.set('categorie', categorie);
    if (prix) params.set('prix', prix);
    navigate(`/prestataires?${params.toString()}`);
  }

  const nbPrestataires = categories.reduce((n, c) => n + c.nb_prestataires, 0);

  return (
    <div>
      {/* ================= HERO ================= */}
      <section className="relative overflow-hidden bg-gradient-to-br from-primary via-primary-dark to-ink text-white">
        {/* Motif zellige de fond */}
        <div className="zellige absolute inset-0" aria-hidden="true" />

        {/* Deux bagues de mariage (avec pierre) :
            - sur mobile : toutes les deux cote a cote au centre du hero
            - sur grand ecran (lg) : chacune part sur son cote (gauche / droite)
              et l'embleme du mariage apparait au centre */}
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          {/* Bague doree — cote gauche */}
          <svg
            viewBox="0 0 120 120"
            fill="none"
            className="absolute left-1/2 top-2 h-32 w-32 -translate-x-[92%] opacity-25 transition-all duration-500 lg:left-0 lg:top-1/2 lg:h-80 lg:w-80 lg:-translate-x-[32%] lg:-translate-y-1/2 lg:opacity-40"
          >
            <circle cx="60" cy="68" r="42" stroke="#c9a227" strokeWidth="8" />
            <path d="M52 14 L56 6 H64 L68 14 Z M52 14 L60 26 L68 14 Z" fill="#e8cf7a" />
          </svg>

          {/* Bague blanche — cote droit (miroir de la premiere) */}
          <svg
            viewBox="0 0 120 120"
            fill="none"
            className="absolute left-1/2 top-2 h-32 w-32 -translate-x-[8%] opacity-25 transition-all duration-500 lg:left-auto lg:right-0 lg:top-1/2 lg:h-80 lg:w-80 lg:translate-x-[32%] lg:-translate-y-1/2 lg:opacity-40"
          >
            <circle cx="60" cy="68" r="42" stroke="#ffffff" strokeWidth="8" />
            <path d="M52 14 L56 6 H64 L68 14 Z M52 14 L60 26 L68 14 Z" fill="#ffffff" />
          </svg>

          {/* Embleme central (deux alliances entrelacees + pierre) :
              visible uniquement en grand ecran, quand les bagues
              s'ecartent sur les cotes */}
          <img
            src="/logo-clair.svg"
            alt=""
            className="absolute left-1/2 top-1/2 hidden h-[26rem] w-[26rem] -translate-x-1/2 -translate-y-1/2 opacity-[0.15] lg:block"
          />
        </div>

        <div className="relative mx-auto max-w-6xl px-4 py-16 sm:py-24">
          <span className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-white/10 px-4 py-1.5 text-xs font-semibold tracking-wide text-gold-light backdrop-blur">
            <span aria-hidden="true">💍</span> Mariages & événements au Maroc
          </span>

          <h1 className="mt-5 max-w-3xl font-display text-4xl font-bold leading-[1.1] sm:text-5xl lg:text-6xl">
            Le plus beau jour,
            <span className="block text-gold-light">entre de bonnes mains.</span>
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-white/80 sm:text-lg">
            Salles, photographes, décoration et pâtisserie — comparez les tarifs,
            les avis et les disponibilités à Meknès, Fès et Casablanca.
          </p>

          {/* Recherche rapide */}
          <form
            onSubmit={rechercher}
            className="mt-9 grid gap-3 rounded-3xl bg-white/95 p-4 shadow-2xl ring-1 ring-white/30 backdrop-blur sm:grid-cols-2 lg:grid-cols-4"
          >
            <div className="rounded-xl bg-cream px-3 py-1 ring-1 ring-black/5">
              <select
                value={categorie}
                onChange={(e) => setCategorie(e.target.value)}
                aria-label="Catégorie"
                className="w-full bg-transparent py-2 text-sm text-ink outline-none"
              >
                <option value="">Toutes les catégories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.icone} {c.nom}</option>
                ))}
              </select>
            </div>

            <div className="rounded-xl bg-cream px-3 py-1 ring-1 ring-black/5">
              <select
                value={ville}
                onChange={(e) => setVille(e.target.value)}
                aria-label="Ville"
                className="w-full bg-transparent py-2 text-sm text-ink outline-none"
              >
                <option value="">Toutes les villes</option>
                {villes.map((v) => <option key={v} value={v}>{v}</option>)}
              </select>
            </div>

            <div className="rounded-xl bg-cream px-3 py-1 ring-1 ring-black/5">
              <select
                value={prix}
                onChange={(e) => setPrix(e.target.value)}
                aria-label="Budget maximum"
                className="w-full bg-transparent py-2 text-sm text-ink outline-none"
              >
                <option value="">Budget maximum</option>
                <option value="2000">2 000 MAD</option>
                <option value="5000">5 000 MAD</option>
                <option value="10000">10 000 MAD</option>
                <option value="20000">20 000 MAD</option>
                <option value="50000">50 000 MAD</option>
              </select>
            </div>

            <button
              type="submit"
              className="rounded-xl bg-gold px-4 py-3 font-semibold text-ink shadow-lg transition hover:bg-gold-light active:scale-[0.98]"
            >
              🔍 Rechercher
            </button>
          </form>

          {/* Bandeau de chiffres */}
          <dl className="mt-10 flex flex-wrap gap-x-10 gap-y-4 text-sm">
            <div>
              <dt className="text-white/60">Catégories</dt>
              <dd className="font-display text-2xl font-bold text-gold-light">{categories.length}</dd>
            </div>
            <div>
              <dt className="text-white/60">Prestataires</dt>
              <dd className="font-display text-2xl font-bold text-gold-light">{nbPrestataires}+</dd>
            </div>
            <div>
              <dt className="text-white/60">Villes couvertes</dt>
              <dd className="font-display text-2xl font-bold text-gold-light">{villes.length}</dd>
            </div>
          </dl>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4">
        {erreur && <div className="mt-6"><MessageErreur message={erreur} /></div>}
        {chargement && <Chargement texte="Chargement du contenu…" />}

        {/* ================= CATEGORIES ================= */}
        <section className="py-14">
          <div className="filet-or">
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-gold">Découvrir</p>
            <h2 className="mt-1 font-display text-3xl font-bold sm:text-4xl">Nos catégories</h2>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((c) => (
              <button
                key={c.id}
                onClick={() => navigate(`/prestataires?categorie=${c.id}`)}
                className="group relative overflow-hidden rounded-3xl bg-white p-6 text-left shadow-sm ring-1 ring-black/5 transition hover:-translate-y-1.5 hover:shadow-xl"
              >
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/10 to-gold/25 text-3xl ring-1 ring-black/5">
                  {c.icone}
                </span>
                <p className="mt-4 font-display text-xl font-bold group-hover:text-primary">{c.nom}</p>
                <p className="mt-1 text-sm leading-relaxed text-ink/55">{c.description}</p>
                <p className="mt-3 text-sm font-semibold text-primary">
                  {c.nb_prestataires} prestataire{c.nb_prestataires > 1 ? 's' : ''} · Voir →
                </p>
              </button>
            ))}
          </div>
        </section>

        {/* ================= COMMENT CA MARCHE ================= */}
        <section className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-black/5">
          <div className="zellige-or bg-primary px-6 py-8 text-center text-white sm:px-10">
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-gold-light">Simple & rapide</p>
            <h2 className="mt-2 font-display text-2xl font-bold sm:text-3xl">Comment ça marche ?</h2>
          </div>

          <div className="grid gap-8 p-6 sm:p-10 sm:grid-cols-3">
            {ETAPES.map((e) => (
              <div key={e.n} className="text-center sm:text-left">
                <span className="font-display text-4xl font-bold text-gold">{e.n}</span>
                <p className="mt-2 font-display text-lg font-bold">{e.t}</p>
                <p className="mt-1 text-sm leading-relaxed text-ink/60">{e.d}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ================= CONFIANCE ================= */}
        <section className="py-14">
          <div className="grid gap-5 sm:grid-cols-3">
            {CONFIANCE.map((c) => (
              <div key={c.t} className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/5">
                <span className="text-3xl" aria-hidden="true">{c.i}</span>
                <p className="mt-3 font-display text-lg font-bold">{c.t}</p>
                <p className="mt-1 text-sm leading-relaxed text-ink/60">{c.d}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ================= PRESTATAIRES A LA UNE ================= */}
        <section className="pb-14">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="filet-or">
              <p className="text-xs font-bold uppercase tracking-[0.25em] text-gold">Sélection</p>
              <h2 className="mt-1 font-display text-3xl font-bold sm:text-4xl">
                Prestataires à la une
              </h2>
            </div>
            <button
              onClick={() => navigate('/prestataires')}
              className="rounded-xl border border-primary/30 px-5 py-2.5 text-sm font-semibold text-primary transition hover:bg-primary hover:text-white"
            >
              Voir tous les prestataires →
            </button>
          </div>

          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {prestataires.map((p) => (
              <ProviderCard key={p.id} prestataire={p} />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
