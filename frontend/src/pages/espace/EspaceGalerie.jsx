// ------------------------------------------------------------------
// EspaceGalerie.jsx  -  Gerer mon portfolio
//   - upload de photos (type + taille verifies par le serveur, 5 Mo max)
//   - ajout de liens video (YouTube, Vimeo…)
//   - legende par media, suppression
// ------------------------------------------------------------------
import { useEffect, useState } from 'react';
import { api, getToken } from '../../lib/api.js';
import { Chargement, MessageErreur, MessageSucces, Vide } from '../../components/Etats.jsx';
import { onImageErreur } from '../../lib/format.js';

export default function EspaceGalerie() {
  const [medias, setMedias] = useState(null);
  const [fichier, setFichier] = useState(null);
  const [legendePhoto, setLegendePhoto] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [legendeVideo, setLegendeVideo] = useState('');
  const [erreur, setErreur] = useState(null);
  const [succes, setSucces] = useState(null);
  const [envoi, setEnvoi] = useState(false);

  function charger() {
    api('/api/espace/medias')
      .then((d) => setMedias(d.medias))
      .catch((e) => setErreur(e.message));
  }

  useEffect(charger, []);

  function signaler(message) {
    setSucces(message);
    setErreur(null);
    // Le message de succes disparait apres 4 secondes
    window.setTimeout(() => setSucces(null), 4000);
  }

  // --- Upload d'une photo (multipart/form-data) ------------------------
  async function envoyerPhoto(event) {
    event.preventDefault();
    setErreur(null);

    if (!fichier) return setErreur('Choisissez d’abord une image.');
    if (fichier.size > 5 * 1024 * 1024) {
      return setErreur('Image trop lourde : 5 Mo maximum.');
    }

    const donnees = new FormData();
    donnees.append('fichier', fichier);
    donnees.append('legende', legendePhoto);

    setEnvoi(true);
    try {
      // Requete "fetch" directe : on ne met PAS de header Content-Type,
      // c'est le navigateur qui ajoute le bon "boundary" pour FormData.
      const res = await fetch('/api/espace/medias/photo', {
        method: 'POST',
        headers: { Authorization: `Bearer ${getToken()}` },
        body: donnees,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "Erreur lors de l'envoi.");

      signaler(data.message || 'Photo ajoutée.');
      setFichier(null);
      setLegendePhoto('');
      event.target.reset(); // vide le champ fichier
      charger();
    } catch (e) {
      setErreur(e.message);
    } finally {
      setEnvoi(false);
    }
  }

  // --- Ajout d'un lien video ------------------------------------------
  async function envoyerVideo(event) {
    event.preventDefault();
    setErreur(null);
    try {
      const data = await api('/api/espace/medias/video', {
        method: 'POST',
        body: { url: videoUrl, legende: legendeVideo },
      });
      signaler(data.message);
      setVideoUrl('');
      setLegendeVideo('');
      charger();
    } catch (e) {
      setErreur(e.message);
    }
  }

  // --- Suppression -----------------------------------------------------
  async function supprimer(media) {
    if (!window.confirm('Supprimer ce média ?')) return;
    setErreur(null);
    try {
      await api(`/api/espace/medias/${media.id}`, { method: 'DELETE' });
      charger();
    } catch (e) {
      setErreur(e.message);
    }
  }

  if (!medias) return <Chargement />;

  return (
    <div className="space-y-6">
      <MessageErreur message={erreur} />
      <MessageSucces message={succes} />

      <div className="grid gap-6 lg:grid-cols-2">
        {/* -------- Upload photo -------- */}
        <form onSubmit={envoyerPhoto} className="space-y-3 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
          <h2 className="font-display text-lg font-bold">📷 Ajouter une photo</h2>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={(e) => setFichier(e.target.files?.[0] || null)}
            className="w-full text-sm"
          />
          <input
            value={legendePhoto}
            onChange={(e) => setLegendePhoto(e.target.value)}
            placeholder="Légende (facultatif) : Salle de réception…"
            className="w-full rounded-xl border border-black/10 px-4 py-3 text-sm outline-none focus:border-primary"
          />
          <p className="text-xs text-ink/40">
            Formats acceptés : JPG, PNG, WebP, GIF — 5 Mo maximum.
          </p>
          <button
            type="submit"
            disabled={envoi}
            className="w-full rounded-xl bg-primary px-4 py-3 font-semibold text-white hover:bg-primary-dark disabled:opacity-60"
          >
            {envoi ? 'Envoi en cours…' : 'Téléverser la photo'}
          </button>
        </form>

        {/* -------- Lien video -------- */}
        <form onSubmit={envoyerVideo} className="space-y-3 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
          <h2 className="font-display text-lg font-bold">🎬 Ajouter un lien vidéo</h2>
          <input
            type="url"
            value={videoUrl}
            onChange={(e) => setVideoUrl(e.target.value)}
            placeholder="https://www.youtube.com/watch?v=…"
            required
            className="w-full rounded-xl border border-black/10 px-4 py-3 text-sm outline-none focus:border-primary"
          />
          <input
            value={legendeVideo}
            onChange={(e) => setLegendeVideo(e.target.value)}
            placeholder="Légende (facultatif) : Highlight du mariage…"
            className="w-full rounded-xl border border-black/10 px-4 py-3 text-sm outline-none focus:border-primary"
          />
          <button
            type="submit"
            className="w-full rounded-xl border border-primary/30 px-4 py-3 font-semibold text-primary hover:bg-primary/5"
          >
            Ajouter le lien
          </button>
        </form>
      </div>

      {/* -------- Galerie -------- */}
      <div>
        <h2 className="font-display text-lg font-bold">Ma galerie ({medias.length})</h2>

        {medias.length === 0 && (
          <Vide titre="Galerie vide" texte="Ajoutez vos plus belles photos pour rassurer les clients." />
        )}

        <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {medias.map((m) => (
            <figure key={m.id} className="group relative overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-black/5">
              {m.type === 'photo' ? (
                <img
                  src={m.url}
                  alt={m.legende || 'Photo'}
                  onError={onImageErreur}
                  className="aspect-[3/2] w-full object-cover"
                />
              ) : (
                <a
                  href={m.url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex aspect-[3/2] w-full flex-col items-center justify-center bg-ink text-white"
                >
                  <span className="text-3xl">▶️</span>
                  <span className="mt-2 text-xs">Voir la vidéo</span>
                </a>
              )}

              <figcaption className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
                <span className="truncate text-ink/60">
                  {m.legende || (m.type === 'video' ? 'Vidéo' : 'Photo')}
                </span>
                <button
                  type="button"
                  onClick={() => supprimer(m)}
                  aria-label="Supprimer"
                  className="shrink-0 rounded-lg px-2 py-1 text-red-600 hover:bg-red-50"
                >
                  🗑️
                </button>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </div>
  );
}
