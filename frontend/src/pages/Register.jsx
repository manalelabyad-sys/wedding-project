// ------------------------------------------------------------------
// Register.jsx  -  Page "Inscription"
// Choix du role : client ou prestataire.
// Un compte prestataire est cree "en attente" : il n'apparait pas dans
// la recherche publique tant que l'admin ne l'a pas valide (phase 4).
// ------------------------------------------------------------------
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { MessageErreur } from '../components/Etats.jsx';
import PanneauAuth from '../components/PanneauAuth.jsx';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState('client');
  const [form, setForm] = useState({
    nom: '',
    email: '',
    telephone: '',
    motDePasse: '',
    nomCommercial: '',
    ville: '',
    categorie: '',
  });
  const [categories, setCategories] = useState([]);
  const [erreur, setErreur] = useState(null);
  const [envoi, setEnvoi] = useState(false);

  // Liste des categories (champ affiche uniquement pour un prestataire)
  useEffect(() => {
    api('/api/categories')
      .then((d) => setCategories(d.categories))
      .catch(() => {});
  }, []);

  function maj(champ, valeur) {
    setForm((f) => ({ ...f, [champ]: valeur }));
  }

  async function envoyer(event) {
    event.preventDefault();
    setErreur(null);

    // --- Validation cote client (le serveur revérifie de toute facon) ---
    if (form.nom.trim().length < 2) return setErreur('Veuillez saisir votre nom complet.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) return setErreur('Adresse e-mail invalide.');
    if (form.motDePasse.length < 8)
      return setErreur('Le mot de passe doit contenir au moins 8 caractères.');

    if (role === 'prestataire') {
      if (!form.nomCommercial.trim()) return setErreur('Le nom commercial est obligatoire.');
      if (!form.ville) return setErreur('La ville est obligatoire.');
      if (!form.categorie) return setErreur('La catégorie est obligatoire.');
    }

    const payload = {
      nom: form.nom.trim(),
      email: form.email.trim(),
      telephone: form.telephone.trim(),
      motDePasse: form.motDePasse,
      role,
    };
    if (role === 'prestataire') {
      payload.nomCommercial = form.nomCommercial.trim();
      payload.ville = form.ville;
      payload.categorieId = Number(form.categorie);
    }

    setEnvoi(true);
    try {
      const user = await register(payload);
      navigate(user.role === 'prestataire' ? '/espace' : '/');
    } catch (e) {
      setErreur(e.message);
    } finally {
      setEnvoi(false);
    }
  }

  const champ =
    'mt-1 w-full rounded-xl border border-black/10 px-4 py-3 text-sm outline-none focus:border-primary';

  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 lg:grid-cols-2 lg:py-16">
      {/* Panneau decoratif (grand ecran) */}
      <PanneauAuth
        titre="Rejoignez la plateforme"
        texte="Créez votre compte client pour rechercher, comparer et réserver vos prestataires — ou créez votre vitrine professionnelle."
      />

      <section className="flex items-center">
      <div className="w-full rounded-3xl bg-white p-6 shadow-xl ring-1 ring-black/5 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.25em] text-gold">Inscription gratuite</p>
        <h1 className="mt-1 font-display text-3xl font-bold">Créer un compte</h1>
        <p className="mt-1 text-sm text-ink/60">
          Rejoignez la plateforme en tant que client ou prestataire.
        </p>

        {/* Choix du role */}
        <div className="mt-6 grid grid-cols-2 gap-3">
          {[
            { v: 'client', t: '🙋 Client', d: 'Je cherche des prestataires' },
            { v: 'prestataire', t: '💼 Prestataire', d: 'Je propose mes services' },
          ].map((r) => (
            <button
              key={r.v}
              type="button"
              onClick={() => setRole(r.v)}
              className={`rounded-xl border p-3 text-left transition ${
                role === r.v
                  ? 'border-primary bg-primary/5 ring-2 ring-primary/30'
                  : 'border-black/10 hover:border-primary/40'
              }`}
            >
              <span className="block font-semibold">{r.t}</span>
              <span className="mt-1 block text-xs text-ink/50">{r.d}</span>
            </button>
          ))}
        </div>

        <form onSubmit={envoyer} className="mt-6 space-y-4">
          <div>
            <label htmlFor="nom" className="text-sm font-semibold">Nom complet</label>
            <input id="nom" value={form.nom} onChange={(e) => maj('nom', e.target.value)}
              placeholder="Salma Bennani" className={champ} />
          </div>

          <div>
            <label htmlFor="email" className="text-sm font-semibold">Adresse e-mail</label>
            <input id="email" type="email" value={form.email}
              onChange={(e) => maj('email', e.target.value)}
              placeholder="exemple@mail.ma" className={champ} />
          </div>

          <div>
            <label htmlFor="tel" className="text-sm font-semibold">
              Téléphone <span className="font-normal text-ink/40">(facultatif)</span>
            </label>
            <input id="tel" value={form.telephone}
              onChange={(e) => maj('telephone', e.target.value)}
              placeholder="06 12 34 56 78" className={champ} />
          </div>

          {/* --- Champs specifiques au prestataire --- */}
          {role === 'prestataire' && (
            <>
              <div>
                <label htmlFor="nc" className="text-sm font-semibold">Nom commercial</label>
                <input id="nc" value={form.nomCommercial}
                  onChange={(e) => maj('nomCommercial', e.target.value)}
                  placeholder="Salle El Andalous" className={champ} />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="ville" className="text-sm font-semibold">Ville</label>
                  <input id="ville" list="villes" value={form.ville}
                    onChange={(e) => maj('ville', e.target.value)}
                    placeholder="Meknès" className={champ} />
                  <datalist id="villes">
                    <option value="Meknès" /><option value="Fès" /><option value="Casablanca" />
                  </datalist>
                </div>
                <div>
                  <label htmlFor="cat" className="text-sm font-semibold">Catégorie</label>
                  <select id="cat" value={form.categorie}
                    onChange={(e) => maj('categorie', e.target.value)} className={champ}>
                    <option value="">Choisir…</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.icone} {c.nom}</option>
                    ))}
                  </select>
                </div>
              </div>

              <p className="rounded-xl bg-cream p-3 text-xs leading-relaxed text-ink/60 ring-1 ring-black/5">
                Votre page professionnelle sera créée <b>en attente de validation</b> :
                elle n'apparaîtra publiquement qu'après validation par l'administrateur.
              </p>
            </>
          )}

          <div>
            <label htmlFor="mdp" className="text-sm font-semibold">Mot de passe</label>
            <input id="mdp" type="password" autoComplete="new-password" value={form.motDePasse}
              onChange={(e) => maj('motDePasse', e.target.value)}
              placeholder="8 caractères minimum" className={champ} />
          </div>

          <MessageErreur message={erreur} />

          <button
            type="submit"
            disabled={envoi}
            className="w-full rounded-xl bg-primary py-3 font-semibold text-white transition hover:bg-primary-dark disabled:opacity-60"
          >
            {envoi ? 'Création…' : 'Créer mon compte'}
          </button>
        </form>

        <p className="mt-4 text-center text-sm text-ink/60">
          Déjà inscrit ?{' '}
          <Link to="/connexion" className="font-semibold text-primary hover:underline">
            Se connecter
          </Link>
        </p>
      </div>
      </section>
    </div>
  );
}
