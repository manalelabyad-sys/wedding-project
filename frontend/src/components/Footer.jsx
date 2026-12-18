// ------------------------------------------------------------------
// Footer.jsx  -  Pied de page (fonce, avec filets or)
// ------------------------------------------------------------------
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="mt-16 bg-ink text-white/70">
      {/* Liseré or */}
      <div className="h-1 bg-gradient-to-r from-primary via-gold to-primary" />

      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div className="lg:col-span-2">
          <p className="flex items-center gap-2 font-display text-xl font-bold text-white">
            <img src="/logo-clair.svg" alt="" className="h-9 w-9" />
            Wedding <span className="text-gold">Project</span>
          </p>
          <p className="mt-3 max-w-md text-sm leading-relaxed">
            La plateforme marocaine de mise en relation pour l'organisation de
            mariages, fêtes et événements : salles, photographes, décoration et
            pâtisserie à Meknès, Fès et Casablanca.
          </p>
          <div className="mt-4 flex gap-3 text-lg" aria-hidden="true">
            <span>🏛️</span><span>📸</span><span>🌸</span><span>🍰</span>
          </div>
        </div>

        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold">
            Navigation
          </p>
          <ul className="mt-4 space-y-3 text-sm">
            <li><Link to="/" className="transition hover:text-white">Accueil</Link></li>
            <li><Link to="/prestataires" className="transition hover:text-white">Tous les prestataires</Link></li>
            <li><Link to="/inscription" className="transition hover:text-white">Créer un compte</Link></li>
            <li><Link to="/connexion" className="transition hover:text-white">Connexion</Link></li>
          </ul>
        </div>

        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold">Contact</p>
          <ul className="mt-4 space-y-3 text-sm">
            <li>📍 Meknès, Maroc</li>
            <li>✉️ contact@wedding-project.ma</li>
            <li>📞 +212 5 35 00 00 00</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10 py-5 text-center text-xs text-white/45">
        © {new Date().getFullYear()} Wedding Project — Projet de synthèse, ISTAG Bab
        Tizimi Meknès. Données protégées conformément à la loi marocaine 09-08.
      </div>
    </footer>
  );
}
