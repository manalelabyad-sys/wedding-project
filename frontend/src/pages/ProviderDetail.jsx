// ------------------------------------------------------------------
// ProviderDetail.jsx  -  Fiche PUBLIQUE d'un prestataire
//   - galerie photo
//   - services et tarifs
//   - calendrier des disponibilites (lecture seule)
//   - avis verifies
//   - coordonnees de contact
// ------------------------------------------------------------------
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import RatingStars from '../components/RatingStars.jsx';
import Calendrier, { formatISOMois } from '../components/Calendrier.jsx';
import FormulaireReservation from '../components/FormulaireReservation.jsx';
import { Chargement, MessageErreur, Vide } from '../components/Etats.jsx';
import { formatPrix, formatDate, onImageErreur } from '../lib/format.js';

const NIVEAUX = [
  'Non vérifié',
  'Téléphone et pièce d’identité vérifiés',
  'Justificatif professionnel vérifié',
  'Activité confirmée par des avis vérifiés',
];

export default function ProviderDetail() {
  const { id } = useParams();
  const [donnees, setDonnees] = useState(null);
  const [erreur, setErreur] = useState(null);
  const [photoActuelle, setPhotoActuelle] = useState(null);
  const [mois, setMois] = useState(formatISOMois(new Date()));

  useEffect(() => {
    setDonnees(null);
    setErreur(null);
    api(`/api/prestataires/${id}`)
      .then((d) => {
        setDonnees(d);
        setPhotoActuelle(d.galerie.find((m) => m.type === 'photo')?.url || null);
      })
      .catch((e) => setErreur(e.message));
  }, [id]);

  if (erreur) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <MessageErreur message={erreur} />
        <Link to="/prestataires" className="mt-4 block text-sm font-semibold text-primary hover:underline">
          ← Retour à la liste
        </Link>
      </div>
    );
  }

  if (!donnees) return <Chargement texte="Chargement de la fiche…" />;

  const { prestataire: p, services, galerie, avis, stats, disponibilites } = donnees;
  const photos = galerie.filter((m) => m.type === 'photo');
  const videos = galerie.filter((m) => m.type === 'video');

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <Link to="/prestataires" className="text-sm font-semibold text-primary hover:underline">
        ← Tous les prestataires
      </Link>

      {/* ---------------- EN-TETE ---------------- */}
      <header className="mt-4">
        <span className="inline-block rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
          {p.categorie_icone} {p.categorie_nom}
        </span>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
          <h1 className="font-display text-3xl font-bold">{p.nom_commercial}</h1>
          <RatingStars note={stats.note_moyenne} nb={stats.nb_avis} />
        </div>
        <p className="mt-2 text-ink/60">
          📍 {p.ville}
          {p.zone ? ` · Zone d'intervention : ${p.zone}` : ''}
          {p.niveau_verification > 0 && (
            <span className="ml-3 inline-flex items-center gap-1 rounded-full bg-leaf/10 px-2 py-0.5 text-xs font-semibold text-leaf">
              ✓ {NIVEAUX[p.niveau_verification]}
            </span>
          )}
        </p>
      </header>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
        {/* ---------------- COLONNE PRINCIPALE ---------------- */}
        <div className="space-y-6">
          {/* Galerie */}
          <section className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-black/5">
            {photoActuelle ? (
              <img
                src={photoActuelle}
                alt={photos[0]?.legende || p.nom_commercial}
                onError={onImageErreur}
                className="aspect-[3/2] w-full object-cover"
              />
            ) : (
              <div className="flex aspect-[3/2] items-center justify-center text-ink/40">
                Aucune photo
              </div>
            )}
            {photos.length > 1 && (
              <div className="flex gap-2 overflow-x-auto p-3">
                {photos.map((m) => (
                  <img
                    key={m.id}
                    src={m.url}
                    alt={m.legende || ''}
                    onError={onImageErreur}
                    onClick={() => setPhotoActuelle(m.url)}
                    className={`h-20 w-28 shrink-0 cursor-pointer rounded-lg object-cover ring-2 transition ${
                      photoActuelle === m.url ? 'ring-primary' : 'ring-transparent hover:ring-primary/30'
                    }`}
                  />
                ))}
              </div>
            )}
          </section>

          {/* Liens videos */}
          {videos.length > 0 && (
            <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
              <h2 className="font-display text-xl font-bold">Vidéos</h2>
              <ul className="mt-3 space-y-2">
                {videos.map((v) => (
                  <li key={v.id}>
                    <a
                      href={v.url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
                    >
                      ▶️ {v.legende || 'Voir la vidéo'}
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Description */}
          <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
            <h2 className="font-display text-xl font-bold">À propos</h2>
            <p className="mt-2 leading-relaxed text-ink/70">{p.description}</p>
          </section>

          {/* Services */}
          <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
            <h2 className="font-display text-xl font-bold">Services et tarifs</h2>
            <ul className="mt-3 divide-y divide-black/5">
              {services.map((s) => (
                <li key={s.id} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-semibold">{s.titre}</p>
                    {s.description && (
                      <p className="text-sm text-ink/60">{s.description}</p>
                    )}
                  </div>
                  <p className="shrink-0 font-display font-bold text-primary">
                    {formatPrix(s.prix_min)}
                    {s.prix_max ? ` — ${formatPrix(s.prix_max)}` : ''}
                  </p>
                </li>
              ))}
              {services.length === 0 && (
                <li className="py-3 text-sm text-ink/50">Aucun service renseigné.</li>
              )}
            </ul>
          </section>

          {/* Disponibilites (lecture seule) */}
          <section>
            <h2 className="font-display text-xl font-bold">Disponibilités</h2>
            <p className="mb-3 mt-1 text-sm text-ink/60">
              Jours où le prestataire est disponible (vert ✓) ou déjà réservé (rouge ✕).
            </p>
            <Calendrier
              mois={mois}
              setMois={setMois}
              disponibilites={disponibilites || []}
              lectureSeule
            />
          </section>

          {/* Avis */}
          <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
            <h2 className="font-display text-xl font-bold">Avis vérifiés</h2>
            <p className="mt-1 text-sm text-ink/50">
              Un avis ne peut être déposé qu'après une réservation terminée.
            </p>

            <div className="mt-4 space-y-4">
              {avis.map((a) => (
                <article key={a.id} className="rounded-xl bg-cream p-4 ring-1 ring-black/5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold">{a.client_nom}</p>
                    <RatingStars note={a.note} taille="text-sm" />
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-ink/70">{a.commentaire}</p>
                  <p className="mt-2 text-xs text-ink/40">{formatDate(a.date_creation)}</p>
                </article>
              ))}
              {avis.length === 0 && (
                <Vide titre="Aucun avis pour le moment" texte="Soyez le premier à réserver et à donner votre avis." />
              )}
            </div>
          </section>
        </div>

        {/* ---------------- CARTE LATERALE ---------------- */}
        <aside className="lg:sticky lg:top-24 lg:h-fit">
          <div className="space-y-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-ink/50">Contact</p>
              <p className="mt-2 text-sm">👤 {p.contact_nom}</p>
              {p.telephone && <p className="text-sm">📞 {p.telephone}</p>}
              {p.email && <p className="break-all text-sm">✉️ {p.email}</p>}
            </div>

            <div className="border-t border-black/5 pt-4">
              <p className="text-xs font-bold uppercase tracking-wide text-ink/50">
                À partir de
              </p>
              <p className="font-display text-2xl font-bold text-primary">
                {formatPrix(Math.min(...services.map((s) => s.prix_min), Infinity) === Infinity
                  ? null
                  : Math.min(...services.map((s) => s.prix_min)))}
              </p>
              <p className="text-xs text-ink/40">{services.length} service(s) proposé(s)</p>
            </div>

            <FormulaireReservation prestataireId={p.id} />

            <div className="rounded-xl bg-cream p-3 text-xs leading-relaxed text-ink/60 ring-1 ring-black/5">
              Votre demande sera visible par le prestataire qui pourra
              l’accepter, la refuser ou proposer une autre date. Vous
              suivrez le statut depuis « Mes réservations ».
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
