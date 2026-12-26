// ------------------------------------------------------------------
// FilMessages.jsx  -  Phase 5 : fil de discussion d'une reservation
// (module 4.5 — messagerie interne du cahier des charges)
//
// Composant REUTILISE des deux cotes :
//   - cote client    : page "Mes reservations"
//   - cote prestataire : page "Demandes recues"
// Seuls les deux participants de la demande peuvent lire et ecrire
// (la regle est verifiee cote serveur, dans routes/messages.js).
// ------------------------------------------------------------------
import { useEffect, useRef, useState } from 'react';
import { api } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { MessageErreur } from './Etats.jsx';

export default function FilMessages({ reservationId }) {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [texte, setTexte] = useState('');
  const [erreur, setErreur] = useState(null);
  const [envoi, setEnvoi] = useState(false);
  const basDePage = useRef(null);

  /** Recharge le fil depuis l'API */
  function charger() {
    api(`/api/messages?reservation=${reservationId}`)
      .then((d) => setMessages(d.messages))
      .catch((e) => setErreur(e.message));
  }

  useEffect(charger, [reservationId]);

  // A chaque nouveau message, on descend en bas du fil
  useEffect(() => {
    basDePage.current?.scrollIntoView({ block: 'nearest' });
  }, [messages.length]);

  async function envoyer(e) {
    e.preventDefault();
    const contenu = texte.trim();
    if (!contenu || envoi) return;

    setEnvoi(true);
    setErreur(null);
    try {
      const reponse = await api('/api/messages', {
        method: 'POST',
        body: { reservation_id: reservationId, contenu },
      });
      // On ajoute le message directement (plus rapide qu'un rechargement)
      setMessages((liste) => [...liste, reponse.message]);
      setTexte('');
    } catch (e2) {
      setErreur(e2.message);
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <div className="mt-3 rounded-xl bg-cream p-3 ring-1 ring-black/5">
      <p className="text-xs font-bold uppercase tracking-wide text-ink/50">
        💬 Discussion liée à cette demande
      </p>

      {/* Liste des messages */}
      <div className="mt-2 max-h-72 space-y-2 overflow-y-auto px-1 pb-1">
        {messages.length === 0 && (
          <p className="py-4 text-center text-xs text-ink/50">
            Aucun message pour l'instant. Écrivez le premier !
          </p>
        )}

        {messages.map((m) => {
          const mien = m.expediteur_id === user?.id;
          return (
            <div key={m.id} className={`flex ${mien ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${
                  mien
                    ? 'rounded-br-sm bg-primary text-white'
                    : 'rounded-bl-sm bg-white text-ink ring-1 ring-black/5'
                }`}
              >
                <p className="whitespace-pre-wrap break-words">{m.contenu}</p>
                <p className={`mt-1 text-[10px] ${mien ? 'text-white/70' : 'text-ink/40'}`}>
                  {mien ? 'Vous' : m.expediteur_nom} · {formatHeure(m.date_envoi)}
                </p>
              </div>
            </div>
          );
        })}
        <div ref={basDePage} />
      </div>

      {/* Saisie */}
      <form onSubmit={envoyer} className="mt-2 flex gap-2">
        <input
          type="text"
          value={texte}
          onChange={(e) => setTexte(e.target.value)}
          maxLength={2000}
          placeholder="Votre message…"
          className="min-w-0 flex-1 rounded-lg border border-black/10 bg-white px-3 py-2 text-sm outline-none focus:border-primary"
        />
        <button
          type="submit"
          disabled={envoi || !texte.trim()}
          className="shrink-0 rounded-lg bg-primary px-4 py-2 text-sm font-bold text-white hover:bg-primary-dark disabled:opacity-40"
        >
          {envoi ? '…' : 'Envoyer'}
        </button>
      </form>

      <MessageErreur message={erreur} />
    </div>
  );
}

/** "2026-06-20 14:32:00" -> "14:32" */
function formatHeure(sql) {
  if (!sql) return '';
  const morceaux = String(sql).split(' ');
  return morceaux[1] ? morceaux[1].slice(0, 5) : sql;
}
