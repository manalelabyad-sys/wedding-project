// ------------------------------------------------------------------
// Favoris.jsx  -  Phase 5 : mes prestataires favoris (module 4.3)
//
// Liste les coeurs enregistres par le client, avec le meme rendu que
// l'annuaire (ProviderCard) pour qu'on puisse les rouvrir d'un clic.
// ------------------------------------------------------------------
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';
import RequireRole from '../components/RequireRole.jsx';
import ProviderCard from '../components/ProviderCard.jsx';
import { Chargement, MessageErreur, Vide } from '../components/Etats.jsx';

export default function Favoris() {
  const [favoris, setFavoris] = useState(null);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState(null);

  useEffect(() => {
    let vivant = true;
    api('/api/favoris')
      .then((d) => vivant && setFavoris(d.favoris))
      .catch((e) => vivant && setErreur(e.message))
      .finally(() => vivant && setChargement(false));
    return () => {
      vivant = false;
    };
  }, []);

  return (
    // Reservé aux clients : un prestataire ou un visiteur est redirige
    <RequireRole role="client">
    <div>
      {/* Bandeau d'entête (meme style que l'annuaire) */}
      <div className="relative overflow-hidden bg-gradient-to-r from-primary to-ink">
        <div className="zellige absolute inset-0" aria-hidden="true" />
        <div className="relative mx-auto max-w-6xl px-4 py-10 text-white sm:py-14">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-gold-light">
            Votre sélection
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold sm:text-4xl">Mes favoris</h1>
          <p className="mt-2 max-w-xl text-sm text-white/75">
            Retrouvez d'un coup d'œil les prestataires que vous avez mis de côté.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 py-10">
        {chargement && <Chargement texte="Chargement de vos favoris…" />}
        {erreur && <MessageErreur message={erreur} />}

        {!chargement && !erreur && favoris && favoris.length === 0 && (
          <Vide
            titre="Aucun favori pour l'instant"
            texte="Cliquez sur le coeur ♡ d'une fiche dans l'annuaire pour l'ajouter ici."
          />
        )}

        {!chargement && favoris && favoris.length > 0 && (
          <>
            <p className="mb-5 text-sm text-ink/60">
              <b className="text-ink">{favoris.length}</b> prestation
              {favoris.length > 1 ? 's' : ''} enregistrée{favoris.length > 1 ? 's' : ''}.
            </p>
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {favoris.map((p) => (
                <ProviderCard key={p.id} prestataire={p} />
              ))}
            </div>
          </>
        )}

        {/* Rappel du comparateur, juste en dessous */}
        <div className="mt-10 rounded-2xl bg-cream p-5 text-center ring-1 ring-black/5">
          <p className="font-display text-lg font-bold text-ink">
            Hésitez entre plusieurs prestataires ?
          </p>
          <p className="mt-1 text-sm text-ink/60">
            Cochez le bouton ⇄ sur les cartes pour les comparer 2 à 3.
          </p>
          <Link
            to="/comparateur"
            className="mt-3 inline-block rounded-lg bg-primary px-5 py-2.5 text-sm font-bold text-white hover:bg-primary-dark"
          >
            Ouvrir le comparateur
          </Link>
        </div>
      </div>
    </div>
    </RequireRole>
  );
}
