// ------------------------------------------------------------------
// Login.jsx  -  Page "Connexion"
// ------------------------------------------------------------------
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { MessageErreur } from '../components/Etats.jsx';
import PanneauAuth from '../components/PanneauAuth.jsx';

const CHAMP =
  'mt-1 w-full rounded-xl border border-black/10 bg-cream px-4 py-3 text-sm outline-none transition focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/20';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [erreur, setErreur] = useState(null);
  const [envoi, setEnvoi] = useState(false);

  async function envoyer(event) {
    event.preventDefault();
    setErreur(null);

    if (!email || !motDePasse) {
      setErreur('Veuillez remplir tous les champs.');
      return;
    }

    setEnvoi(true);
    try {
      const user = await login(email, motDePasse);
      const retour = location.state?.depuis;
      if (retour) navigate(retour);
      else if (user.role === 'prestataire') navigate('/espace');
      else navigate('/');
    } catch (e) {
      setErreur(e.message);
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 lg:grid-cols-2 lg:py-16">
      {/* Panneau décoratif (grand écran) */}
      <PanneauAuth
        titre="Content de vous revoir"
        texte="Connectez-vous pour retrouver vos favoris, vos demandes de réservation et votre tableau de bord."
      />

      {/* Formulaire */}
      <section className="flex items-center">
        <div className="w-full rounded-3xl bg-white p-6 shadow-xl ring-1 ring-black/5 sm:p-8">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-gold">Espace membre</p>
          <h1 className="mt-1 font-display text-3xl font-bold">Connexion</h1>

          <form onSubmit={envoyer} className="mt-6 space-y-4">
            <div>
              <label htmlFor="email" className="text-sm font-semibold">Adresse e-mail</label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="exemple@mail.ma"
                className={CHAMP}
              />
            </div>

            <div>
              <label htmlFor="mdp" className="text-sm font-semibold">Mot de passe</label>
              <input
                id="mdp"
                type="password"
                autoComplete="current-password"
                value={motDePasse}
                onChange={(e) => setMotDePasse(e.target.value)}
                placeholder="••••••••"
                className={CHAMP}
              />
            </div>

            <MessageErreur message={erreur} />

            <button
              type="submit"
              disabled={envoi}
              className="w-full rounded-xl bg-primary py-3.5 font-semibold text-white shadow-lg shadow-primary/20 transition hover:bg-primary-dark active:scale-[0.99] disabled:opacity-60"
            >
              {envoi ? 'Connexion…' : 'Se connecter'}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-ink/60">
            Pas encore de compte ?{' '}
            <Link to="/inscription" className="font-semibold text-primary hover:underline">
              Créer un compte
            </Link>
          </p>

          {/* Aide pour la demonstration (jeu de donnees) */}
          <div className="mt-6 rounded-2xl border border-dashed border-gold/60 bg-gold/10 p-4 text-xs leading-relaxed text-ink/70">
            <b className="text-ink">Comptes de démonstration</b><br />
            🙋 Client : <b>client@wedding.ma</b> / Client2026!<br />
            💼 Prestataire : <b>contact@el-andalous.ma</b> / Presta2026!
          </div>
        </div>
      </section>
    </div>
  );
}
