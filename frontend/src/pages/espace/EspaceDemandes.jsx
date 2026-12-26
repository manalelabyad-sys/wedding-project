// ------------------------------------------------------------------
// EspaceDemandes.jsx  -  Espace prestataire : demandes recues
//   - liste des demandes des clients (+ historique)
//   - repondre : accepter / refuser / marquer terminee
//   - proposer une autre date au client
// (Les transitions sont egalement verifiees cote serveur.)
// ------------------------------------------------------------------
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api.js';
import StatutReservation from '../../components/StatutReservation.jsx';
import FilMessages from '../../components/FilMessages.jsx';
import { Chargement, MessageErreur, Vide } from '../../components/Etats.jsx';
import { formatDate } from '../../lib/format.js';

/** Un bouton d'action (accepter, refuser, terminer…). */
function Bouton({ children, onClick, couleur = 'neutre', disabled }) {
  const couleurs = {
    vert: 'border-emerald-300 text-emerald-700 hover:bg-emerald-50',
    rouge: 'border-red-200 text-red-600 hover:bg-red-50',
    or: 'border-gold/50 text-gold hover:bg-gold/10',
    neutre: 'border-black/10 text-ink/70 hover:border-primary/40 hover:text-primary',
  };
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`rounded-lg border px-3 py-1.5 text-sm font-semibold transition disabled:opacity-50 ${couleurs[couleur]}`}
    >
      {children}
    </button>
  );
}

function CarteDemande({ r, onChanger }) {
  const [erreur, setErreur] = useState(null);
  const [dateProposee, setDateProposee] = useState('');
  const [discussion, setDiscussion] = useState(false); // fil de messages ouvert ?

  /** Envoie l'action au serveur puis recharge la liste. */
  async function repondre(action, corps = {}) {
    setErreur(null);
    try {
      await api(`/api/espace/reservations/${r.id}/statut`, {
        method: 'POST',
        body: { action, ...corps },
      });
      onChanger();
    } catch (err) {
      setErreur(err.message);
    }
  }

  function confirmer(action, texte) {
    if (window.confirm(texte)) repondre(action);
  }

  return (
    <article className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
      {/* En-tete : client + statut */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-display text-lg font-bold">👤 {r.client_nom}</p>
          <p className="text-xs text-ink/50">✉️ {r.client_email}</p>
        </div>
        <StatutReservation statut={r.statut} />
      </div>

      {/* Details */}
      <dl className="mt-3 grid gap-1 text-sm text-ink/70 sm:grid-cols-2">
        <div>📅 Date demandée : <b>{formatDate(r.date_evement)}</b></div>
        {r.nb_invites !== null && <div>👥 {r.nb_invites} invité(s)</div>}
        {r.service_titre && <div>🧾 Service : {r.service_titre}</div>}
        <div>📤 Reçue le {formatDate(r.date_creation)}</div>
      </dl>

      {r.message && (
        <p className="mt-3 rounded-xl bg-cream px-3 py-2 text-sm text-ink/70 ring-1 ring-black/5">
          💬 {r.message}
        </p>
      )}

      {/* Date deja proposee */}
      {r.date_proposee && (
        <p className="mt-3 text-sm text-amber-800">
          ⏳ Vous avez proposé le <b>{formatDate(r.date_proposee)}</b>
        </p>
      )}

      {/* Phase 5 : discussion interne avec le client */}
      <div className="mt-3">
        <button
          type="button"
          onClick={() => setDiscussion((o) => !o)}
          className="rounded-lg border border-black/10 px-3 py-1.5 text-sm font-semibold hover:border-primary/40 hover:text-primary"
        >
          {discussion ? 'Masquer la discussion' : '💬 Discuter avec le client'}
        </button>
        {discussion && <FilMessages reservationId={r.id} />}
      </div>

      <MessageErreur message={erreur} />

      {/* Actions selon le statut (meme regles que le serveur) */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {r.statut === 'en_attente' && (
          <>
            <Bouton couleur="vert" onClick={() => confirmer('acceptee', 'Accepter cette demande ?')}>
              ✓ Accepter
            </Bouton>
            <Bouton couleur="rouge" onClick={() => confirmer('refusee', 'Refuser cette demande ?')}>
              ✕ Refuser
            </Bouton>
            {/* Proposition d'une autre date (module 4.2) */}
            <span className="flex items-center gap-1">
              <input
                type="date"
                value={dateProposee}
                onChange={(e) => setDateProposee(e.target.value)}
                className="rounded-lg border border-black/10 px-2 py-1.5 text-sm focus:border-primary focus:outline-none"
              />
              <Bouton
                couleur="or"
                disabled={!dateProposee}
                onClick={() =>
                  confirmer('proposer_date', `Proposer le ${formatDate(dateProposee)} ?`)
                }
              >
                Proposer cette date
              </Bouton>
            </span>
          </>
        )}

        {r.statut === 'acceptee' && (
          <>
            <Bouton
              couleur="vert"
              onClick={() => confirmer('terminee', 'Marquer la prestation comme terminée ?')}
            >
              🏁 Marquer terminée
            </Bouton>
            <Bouton couleur="rouge" onClick={() => confirmer('refusee', 'Annuler / refuser cette demande ?')}>
              ✕ Refuser
            </Bouton>
          </>
        )}

        {r.statut === 'terminee' && r.avis_id && (
          <span className="text-sm text-ink/50">
            ⭐ Client noté : {r.avis_note}/5 (avis déposé)
          </span>
        )}
        {r.statut === 'terminee' && !r.avis_id && (
          <span className="text-sm text-ink/50">En attente de l’avis du client…</span>
        )}
        {['refusee', 'annulee'].includes(r.statut) && (
          <span className="text-sm text-ink/40">Aucune action possible.</span>
        )}
      </div>

      {/* Historique */}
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
    </article>
  );
}

export default function EspaceDemandes() {
  const [reservations, setReservations] = useState(null);
  const [erreur, setErreur] = useState(null);
  const [filtre, setFiltre] = useState('toutes');

  function charger() {
    api('/api/espace/reservations')
      .then((d) => setReservations(d.reservations))
      .catch((e) => setErreur(e.message));
  }

  useEffect(charger, []);

  const FILTRES = [
    { cle: 'toutes', label: 'Toutes' },
    { cle: 'en_attente', label: 'En attente' },
    { cle: 'acceptee', label: 'Acceptées' },
    { cle: 'terminee', label: 'Terminées' },
  ];

  const liste = (reservations || []).filter(
    (r) => filtre === 'toutes' || r.statut === filtre
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold">Demandes reçues</h2>
          <p className="text-sm text-ink/60">
            Répondez aux demandes : acceptez, refusez ou proposez une autre date.
          </p>
        </div>
        {/* Filtres rapides par statut */}
        <div className="flex gap-1">
          {FILTRES.map((f) => (
            <button
              key={f.cle}
              onClick={() => setFiltre(f.cle)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                filtre === f.cle ? 'bg-primary text-white' : 'bg-white text-ink/60 ring-1 ring-black/10'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {erreur && <MessageErreur message={erreur} />}
      {!reservations && !erreur && <Chargement texte="Chargement des demandes…" />}
      {reservations?.length === 0 && (
        <Vide
          titre="Aucune demande reçue"
          texte="Les demandes des clients apparaîtront ici. Invitez-les depuis votre page publique."
        />
      )}
      {liste.length === 0 && reservations?.length > 0 && (
        <Vide titre="Rien dans ce filtre" texte="Changez de filtre pour voir les autres demandes." />
      )}
      {liste.map((r) => (
        <CarteDemande key={r.id} r={r} onChanger={charger} />
      ))}
    </div>
  );
}
