// ------------------------------------------------------------------
// App.jsx  -  Definition des routes de l'application
// ------------------------------------------------------------------
import { useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import BarreComparateur from './components/BarreComparateur.jsx';
import { CompareProvider } from './context/CompareContext.jsx';
import RequireRole from './components/RequireRole.jsx';
import Home from './pages/Home.jsx';
import Providers from './pages/Providers.jsx';
import ProviderDetail from './pages/ProviderDetail.jsx';
import Comparateur from './pages/Comparateur.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import NotFound from './pages/NotFound.jsx';
import EspaceLayout from './pages/espace/EspaceLayout.jsx';
import Espace from './pages/espace/Espace.jsx';
import EspaceProfil from './pages/espace/EspaceProfil.jsx';
import EspaceServices from './pages/espace/EspaceServices.jsx';
import EspaceGalerie from './pages/espace/EspaceGalerie.jsx';
import EspaceCalendrier from './pages/espace/EspaceCalendrier.jsx';
import EspaceDemandes from './pages/espace/EspaceDemandes.jsx';
import MesReservations from './pages/MesReservations.jsx';
import MonProjet from './pages/MonProjet.jsx';
import Favoris from './pages/Favoris.jsx';
import AdminLayout from './pages/admin/AdminLayout.jsx';
import Admin from './pages/admin/Admin.jsx';
import AdminPrestataires from './pages/admin/AdminPrestataires.jsx';
import AdminCategories from './pages/admin/AdminCategories.jsx';
import AdminUtilisateurs from './pages/admin/AdminUtilisateurs.jsx';
import AdminAvis from './pages/admin/AdminAvis.jsx';

/** Remonte en haut de page a chaque changement d'URL */
function HautDePage() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    // CompareProvider : selection des prestataires a comparer (phase 5),
    // partagee par toutes les pages + memorisee dans le navigateur.
    <CompareProvider>
      <div className="flex min-h-screen flex-col">
        <HautDePage />
        <Navbar />

        <main className="flex-1">
          <Routes>
            {/* --- Pages publiques (Phase 1) --- */}
            <Route path="/" element={<Home />} />
            <Route path="/prestataires" element={<Providers />} />
            <Route path="/prestataires/:id" element={<ProviderDetail />} />
            <Route path="/comparateur" element={<Comparateur />} />
            <Route path="/connexion" element={<Login />} />
            <Route path="/inscription" element={<Register />} />

            {/* --- Espace client (Phase 3 + 5) --- */}
            <Route path="/mes-reservations" element={<MesReservations />} />
            <Route
              path="/mon-projet"
              element={
                <RequireRole role="client">
                  <MonProjet />
                </RequireRole>
              }
            />
            <Route path="/favoris" element={<Favoris />} />

            {/* --- Espace prestataire (Phase 2) : routes imbriquees ---
                EspaceLayout fournit les onglets, Outlet affiche la page */}
            <Route path="/espace" element={<EspaceLayout />}>
              <Route index element={<Espace />} />
              <Route path="profil" element={<EspaceProfil />} />
              <Route path="services" element={<EspaceServices />} />
              <Route path="galerie" element={<EspaceGalerie />} />
              <Route path="calendrier" element={<EspaceCalendrier />} />
              <Route path="demandes" element={<EspaceDemandes />} />
            </Route>

            {/* --- Administration (Phase 4) : routes imbriquees --- */}
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<Admin />} />
              <Route path="prestataires" element={<AdminPrestataires />} />
              <Route path="categories" element={<AdminCategories />} />
              <Route path="utilisateurs" element={<AdminUtilisateurs />} />
              <Route path="avis" element={<AdminAvis />} />
            </Route>

            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>

        {/* Barre fixe de comparaison (phase 5) : elle ne s'affiche que
            si l'utilisateur a coche au moins un prestataire. */}
        <BarreComparateur />

        <Footer />
      </div>
    </CompareProvider>
  );
}
