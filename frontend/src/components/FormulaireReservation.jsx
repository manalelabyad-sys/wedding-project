// ------------------------------------------------------------------
// FormulaireReservation.jsx  -  Envoyer une demande de reservation
// depuis la fiche publique d'un prestataire (module 4.3) :
// date de l'evenement, nombre d'invites, message.
//
// Seul un compte "client" connecte peut envoyer une demande.
// ------------------------------------------------------------------
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { MessageErreur, MessageSucces } from './Etats.jsx';

export default function FormulaireReservation({ prestataireId }) {
  const { user } = useAuth();
  const [date, setDate] = useState('');
  const [nbInvites, setNbInvites] = useState('');
  const [message, setMessage] = useState('');
  const [erreur, setErreur] = useState(null);
  const [succes, setSucces] = useState(false);
  const [envoi, setEnvoi] = useState(false);

  // Date minimale : aujourd'hui (pas de demande dans le passe)
  const aujourdhui = new Date().toISOString().slice(0, 10);

  async function envoyer(e) {
    e.preventDefault();
    setErreur(null);
    setSucces(false);

    if (!date) {
      setErreur("Choisissez la date de l'événement.");
      return;
    }

    setEnvoi(true);
    try {
      await api('/api/reservations', {
        method: 'POST',
        body: {
          prestataire_id: prestataireId,
          date_evement: date,
          nb_invites: nbInvites === '' ? null : Number(nbInvites),
          message,
        },
      });
      setSucces(true);
      setDate('');
      setNbInvites('');
      setMessage('');
    } catch (err) {
      setErreur(err.message);
    } finally {
      setEnvoi(false);
    }
  }

  // --- Cas 1 : pas connecte ---
  if (!user) {
    return (
      <div className="rounded-xl bg-cream p-4 text-sm ring-1 ring-black/5">
        <p className="font-semibold">Réserver en ligne</p>
        <p className="mt-1 text-ink/60">
          Connectez-vous avec un compte <b>client</b> pour envoyer une demande de réservation.
        </p>
        <Link
          to="/connexion"
          className="mt-3 block rounded-lg bg-primary px-4 py-2 text-center font-semibold text-white hover:bg-primary-dark"
        >
          Se connecter
        </Link>
      </div>
    );
  }

  // --- Cas 2 : connecte mais pas client ---
  if (user.role !== 'client') {
    return (
      <div className="rounded-xl bg-cream p-4 text-sm text-ink/60 ring-1 ring-black/5">
        Les demandes de réservation sont réservées aux comptes <b>client</b>.
        Vous êtes connecté en tant que <b>{user.role}</b>.
      </div>
    );
  }

  // --- Cas 3 : formulaire ---
  if (succes) {
    return (
      <div className="rounded-xl p-4">
        <MessageSucces message="Demande envoyée ! Vous suivrez son statut dans « Mes réservations »." />
        <button
          onClick={() => setSucces(false)}
          className="mt-3 text-sm font-semibold text-primary hover:underline"
        >
          Envoyer une autre demande
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={envoyer} className="rounded-xl bg-cream p-4 ring-1 ring-black/5">
      <p className="text-xs font-bold uppercase tracking-wide text-ink/50">
        Demander une réservation
      </p>

      <label className="mt-3 block text-sm font-semibold">
        Date de l’événement *
        <input
          type="date"
          min={aujourdhui}
          value={date}
          onChange={(e) => setDate(e.target.value)}
          required
          className="mt-1 w-full rounded-lg border border-black/10 bg-white px-3 py-2 text-sm focus:border-primary focus:outline-none"
        />
      </label>

      <label className="mt-2 block text-sm font-semibold">
        Nombre d’invités
        <input
          type="number"
          min="0"
          value={nbInvites}
          onChange={(e) => setNbInvites(e.target.value)}
          placeholder="ex. 150"
          className="mt-1 w-full rounded-lg border border-black/10 bg-white px-3 py-2 text-sm focus:border-primary focus:outline-none"
        />
      </label>

      <label className="mt-2 block text-sm font-semibold">
        Message
        <textarea
          rows={3}
          maxLength={2000}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Présentez brièvement votre événement…"
          className="mt-1 w-full rounded-lg border border-black/10 bg-white px-3 py-2 text-sm focus:border-primary focus:outline-none"
        />
      </label>

      <MessageErreur message={erreur} />

      <button
        type="submit"
        disabled={envoi}
        className="mt-3 w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-50"
      >
        {envoi ? 'Envoi en cours…' : 'Envoyer ma demande'}
      </button>
      <p className="mt-2 text-xs text-ink/50">
        Le prestataire pourra accepter, refuser ou proposer une autre date.
      </p>
    </form>
  );
}
