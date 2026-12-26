// ------------------------------------------------------------------
// ProviderCard.jsx  -  Carte d'un prestataire (utilisee partout :
// accueil, liste de recherche, favoris plus tard...)
// ------------------------------------------------------------------
import { Link } from 'react-router-dom';
import RatingStars from './RatingStars.jsx';
import BoutonFavori from './BoutonFavori.jsx';
import BoutonComparer from './BoutonComparer.jsx';
import { formatPrix, onImageErreur } from '../lib/format.js';

export default function ProviderCard({ prestataire: p }) {
  return (
    <Link
      to={`/prestataires/${p.id}`}
      className="group flex flex-col overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-black/5 transition duration-300 hover:-translate-y-1 hover:shadow-2xl"
    >
      {/* Photo */}
      <div className="relative aspect-[3/2] overflow-hidden bg-gradient-to-br from-primary to-ink">
        <img
          src={p.photo || '/favicon.svg'}
          alt={p.nom_commercial}
          loading="lazy"
          onError={onImageErreur}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/45 to-transparent" />
        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-primary shadow-sm">
          {p.categorie_icone} {p.categorie_nom}
        </span>
        {p.niveau_verification >= 2 && (
          <span className="absolute right-3 top-3 rounded-full bg-leaf px-2.5 py-1 text-xs font-bold text-white shadow-sm">
            ✓ Vérifié
          </span>
        )}

        {/* Phase 5 : favori (coeur) + comparateur, en bas a droite de la photo.
            Les deux boutons sont dans le lien <Link> de la carte : leur
            onClick empeche la navigation (voir BoutonFavori / BoutonComparer). */}
        <div className="absolute bottom-3 right-3 flex gap-2">
          <BoutonFavori prestataireId={p.id} />
          <BoutonComparer prestataireId={p.id} nom={p.nom_commercial} />
        </div>
      </div>

      {/* Infos */}
      <div className="flex flex-1 flex-col p-5">
        <h3 className="line-clamp-2 font-display text-lg font-bold leading-tight text-ink transition group-hover:text-primary">
          {p.nom_commercial}
        </h3>

        <div className="mt-1.5">
          <RatingStars note={p.note_moyenne} nb={p.nb_avis} taille="text-sm" />
        </div>

        <p className="mt-1.5 flex items-center gap-1 text-sm text-ink/50">
          <span aria-hidden="true">📍</span> {p.ville}
        </p>

        <p className="mt-2 line-clamp-2 flex-1 text-sm leading-relaxed text-ink/65">
          {p.description}
        </p>

        <div className="mt-4 flex items-center justify-between border-t border-black/5 pt-3">
          <span className="text-sm text-ink/50">
            Dès <b className="font-display text-base text-primary">{formatPrix(p.prix_min)}</b>
          </span>
          <span className="text-xs font-bold text-primary opacity-0 transition group-hover:opacity-100">
            Voir la fiche →
          </span>
        </div>
      </div>
    </Link>
  );
}
