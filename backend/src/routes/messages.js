// ------------------------------------------------------------------
// routes/messages.js  -  Phase 5 : messagerie interne (module 4.5)
//
//   GET  /api/messages?reservation=5 -> fil de discussion d'une reservation
//   POST /api/messages { reservation_id, contenu } -> envoyer un message
//
// Seuls les DEUX participants (le client et le prestataire concerne)
// peuvent lire et ecrire : la regle est verifiee sur chaque requete.
// ------------------------------------------------------------------
import { Router } from 'express';
import { all, one, run } from '../db.js';
import { authRequired } from '../middleware/auth.js';

const router = Router();

router.use(authRequired); // connecte, mais le role depend de la reservation

/**
 * Retourne la reservation SI l'utilisateur connecte en est participant,
 * sinon null (=> 404 pour ne pas reveler l'existence des autres demandes).
 */
function reservationParticipant(reservationId, user) {
  const r = one('SELECT * FROM reservations WHERE id = ?', [reservationId]);
  if (!r) return null;
  if (r.client_id === user.id) return r; // c'est mon equipe cote client
  if (user.role === 'prestataire') {
    const fiche = one('SELECT id FROM prestataires WHERE utilisateur_id = ?', [user.id]);
    if (fiche && fiche.id === r.prestataire_id) return r; // c'est ma fiche
  }
  return null; // ni client ni prestataire concerne
}

// GET /api/messages?reservation=5
router.get('/', (req, res) => {
  const id = Number(req.query.reservation);
  const reservation = reservationParticipant(id, req.user);
  if (!reservation) return res.status(404).json({ message: 'Demande introuvable.' });

  const messages = all(
    `SELECT m.id, m.contenu, m.date_envoi, m.expediteur_id, u.nom AS expediteur_nom
       FROM messages m
       JOIN utilisateurs u ON u.id = m.expediteur_id
      WHERE m.reservation_id = ?
      ORDER BY m.id`,
    [id]
  );
  res.json({ messages });
});

// POST /api/messages { reservation_id, contenu }
router.post('/', (req, res) => {
  const id = Number(req.body?.reservation_id);
  const reservation = reservationParticipant(id, req.user);
  if (!reservation) return res.status(404).json({ message: 'Demande introuvable.' });

  const contenu = String(req.body?.contenu || '').trim().slice(0, 2000);
  if (!contenu) return res.status(400).json({ message: 'Message vide.' });

  const resultat = run(
    'INSERT INTO messages (reservation_id, expediteur_id, contenu) VALUES (?, ?, ?)',
    [id, req.user.id, contenu]
  );
  const message = one(
    `SELECT m.id, m.contenu, m.date_envoi, m.expediteur_id, u.nom AS expediteur_nom
       FROM messages m JOIN utilisateurs u ON u.id = m.expediteur_id
      WHERE m.id = ?`,
    [resultat.lastInsertRowid]
  );
  res.status(201).json({ message });
});

export default router;
