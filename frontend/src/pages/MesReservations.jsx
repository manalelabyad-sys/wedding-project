// ------------------------------------------------------------------
// MesReservations.jsx  -  Espace client : mes demandes de reservation
//   - liste des demandes envoyees + leur statut (cycle de vie)
//   - proposition d'une autre date faite par le prestataire
//   - annulation (tant que c'est possible)
//   - depot d'un APRES une reservation terminee (avis verifie)
//   - historique de chaque demande
// ------------------------------------------------------------------
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';
import RequireRole from '../components/RequireRole.jsx';
import StatutReservation from '../components/StatutReservation.jsx';
import RatingStars from '../components/RatingStars.jsx';
import FilMessages from '../components/FilMessages.jsx';
import { Chargement, MessageErreur, Vide } from '../components/Etats.jsx';
import { formatDate } from '../lib/format.js';

/** Petit bloc "etoiles cliquables" pour saisir la note (1 a 5). */
function ChoixNote({ note, setNote }) {
  return (
    <span className="text-2xl text-gold">
      {[1, 2, 3, 4, 5].map((i) => (
        <button
          key={i}
          type="button"
          onClick={() => setNote(i)}
          aria-label={`Note ${i}`}
          className={i <= note ? '' : 'opacity-25 hover:opacity-60'}
        >
          ★
        </button>
      ))}
    </span>
  );
}

/** Formulaire d'avis : affiche uniquement si la reservation est terminee. */
function FormulaireAvis({ reservation, onEnvoye }) {
  const [note, setNote] = useState(5);
  const [commentaire, setCommentaire] = useState('');
  const [erreur, setErreur] = useState(null);
  const [envoi, setEnvoi] = useState(false);

  async function envoyer(e) {
    e.preventDefault();
    setErreur(null);
    setEnvoi(true);
    try {
      await api(`/api/reservations/${reservation.id}/avis`, {
        method: 'POST',
        body: { note, commentaire },
      });
      onEnvoye();
    } catch (err) {
      setErreur(err.message);
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <form onSubmit={envoyer} className="mt-3 rounded-xl bg-cream p-4 ring-1 ring-black/5">
      <p className="text-sm font-bold">Donnez votre avis (vérifié) :</p>
      <div className="mt-2 flex items-center gap-3">
        <ChoixNote note={note} setNote={setNote} />
        <span className="text-xs text-ink/50">{note}/5</span>
      </div>
      <textarea
        value={commentaire}
        onChange={(e) => setCommentaire(e.target.value)}
        rows={3}
        maxLength={2000}
        placeholder="Votre expérience avec ce prestataire…"
        className="mt-2 w-full rounded-lg border border-black/10 bg-white px-3 py-2 text-sm focus:border-primary focus:outline-none"
      />
      <MessageErreur message={erreur} />
      <button
        type="submit"
        disabled={envoi}
        className="mt-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-50"
      >
        {envoi ? 'Envoi…' : 'Publier mon avis'}
      </button>
    </form>
  );
}

function CarteReservation({ r, onChanger }) {
  const [erreur, setErreur] = useState(null);
  const [discussion, setDiscussion] = useState(false); // fil de messages ouvert ?

  async function annuler() {
    if (!window.confirm('Annuler cette demande ?')) return;
    setErreur(null);
    try {
      await api(`/api/reservations/${r.id}/annuler`, { method: 'POST' });
      onChanger();
    } catch (err) {
      setErreur(err.message);
    }
  }

  const annulable = ['en_attente', 'acceptee'].includes(r.statut);

  return (
    <article className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
      {/* En-tete : prestataire + statut */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          to={`/prestataires/${r.prestataire_id}`}
          className="font-display text-lg font-bold text-primary hover:underline"
        >
          {r.nom_commercial}
        </Link>
        <StatutReservation statut={r.statut} />
      </div>

      {/* Details de la demande */}
      <dl className="mt-3 grid gap-1 text-sm text-ink/70 sm:grid-cols-2">
        <div>📅 Date demandée : <b>{formatDate(r.date_evement)}</b></div>
        {r.nb_invites !== null && <div>👥 {r.nb_invites} invité(s)</div>}
        {r.service_titre && <div>🧾 Service : {r.service_titre}</div>}
        <div>📤 Envoyée le {formatDate(r.date_creation)}</div>
      </dl>

      {/* Le prestataire propose une autre date */}
      {r.date_proposee && r.statut === 'en_attente' && (
        <p className="mt-3 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          ⏳ Le prestataire propose une autre date : <b>{formatDate(r.date_proposee)}</b>
        </p>
      )}

      {r.message && (
        <p className="mt-3 rounded-xl bg-cream px-3 py-2 text-sm text-ink/70 ring-1 ring-black/5">
          💬 {r.message}
        </p>
      )}

      {/* Avis : soit deja depose, soit formulaire si terminee */}
      {r.avis_id ? (
        <div className="mt-3 rounded-xl bg-cream p-3 ring-1 ring-black/5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-bold">Votre avis :</p>
            <RatingStars note={r.avis_note} taille="text-sm" />
          </div>
          {r.avis_commentaire && (
            <p className="mt-1 text-sm text-ink/70">{r.avis_commentaire}</p>
          )}
        </div>
      ) : (
        r.statut === 'terminee' && <FormulaireAvis reservation={r} onEnvoye={onChanger} />
      )}

      {/* Historique du cycle de vie */}
      {r.historique?.length > 0 && (
        <details className="mt-3 text-xs text-ink/50">
          <summary className="cursor-pointer font-semibold hover:text-primary">
            Voir l’historique ({r.historique.length})
          </summary>
          <ul className="mt-2 space-y-1 border-l-2 border-primary/20 pl-3">
            {r.historique.map((h) => (
              <li key={h.id}>
                <b className="text-ink/70">{h.commentaire}</b> — {formatDate(h.date_creation)}
              </li>
            ))}
          </ul>
        </details>
      )}

      {/* Phase 5 : discussion interne liee a la demande */}
      <div className="mt-3">
        <button
          type="button"
          onClick={() => setDiscussion((o) => !o)}
          className="rounded-lg border border-black/10 px-3 py-1.5 text-sm font-semibold hover:border-primary/40 hover:text-primary"
        >
          {discussion ? 'Masquer la discussion' : '💬 Discuter'}
        </button>
        {discussion && <FilMessages reservationId={r.id} />}
      </div>

      <MessageErreur message={erreur} />

      {/* Actions */}
      <div className="mt-3 flex flex-wrap gap-2">
        {annulable && (
          <button
            onClick={annuler}
            className="rounded-lg border border-red-200 px-3 py-1.5 text-sm font-semibold text-red-600 hover:bg-red-50"
          >
            Annuler la demande
          </button>
        )}
        <Link
          to={`/prestataires/${r.prestataire_id}`}
          className="rounded-lg border border-black/10 px-3 py-1.5 text-sm font-semibold hover:border-primary/40 hover:text-primary"
        >
          Voir la fiche
        </Link>
      </div>
    </article>
  );
}

export default function MesReservations() {
  const [reservations, setReservations] = useState(null);
  const [erreur, setErreur] = useState(null);

  function charger() {
    api('/api/reservations')
      .then((d) => setReservations(d.reservations))
      .catch((e) => setErreur(e.message));
  }

  useEffect(charger, []);

  return (
    <RequireRole role="client">
      <div className="mx-auto max-w-3xl px-4 py-8">
        <h1 className="font-display text-2xl font-bold sm:text-3xl">Mes réservations</h1>
        <p className="mt-1 text-sm text-ink/60">
          Suivez vos demandes : en attente, acceptée, refusée, terminée ou annulée.
        </p>

        <div className="mt-6 space-y-4">
          {erreur && <MessageErreur message={erreur} />}
          {!reservations && !erreur && <Chargement texte="Chargement de vos demandes…" />}
          {reservations?.length === 0 && (
            <Vide
              titre="Aucune demande pour le moment"
              texte="Trouvez un prestataire et envoyez votre première demande de réservation."
            />
          )}
          {reservations?.map((r) => (
            <CarteReservation key={r.id} r={r} onChanger={charger} />
          ))}
        </div>

        {reservations?.length > 0 && (
          <p className="mt-6 text-center text-sm text-ink/50">
            💡 Une réservation <b>terminée</b> vous permet de déposer un avis vérifié.
          </p>
        )}
      </div>
    </RequireRole>
  );
}
