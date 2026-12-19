// ------------------------------------------------------------------
// routes/reservations.js  -  Phase 3 : demandes de reservation (CLIENT)
//
//   POST /api/reservations              -> envoyer une demande
//   GET  /api/reservations              -> mes demandes (avec historique)
//   POST /api/reservations/:id/annuler  -> annuler ma demande
//   POST /api/reservations/:id/avis     -> deposer un avis (verifie)
//
// Toutes ces routes exigent un compte "client" connecte.
// Le cote prestataire (demandes recues + reponses) est dans
// routes/espace.js.
//
// Cycle de vie d'une reservation (module 4.5) :
//   en_attente -> acceptee | refusee | annulee
//   acceptee   -> terminee (apres quoi le client peut laisser un avis)
//              -> annulee (par le client)
//   Chaque changement est trace dans reservation_historique.
// ------------------------------------------------------------------
import { Router } from 'express';
import { all, one, run } from '../db.js';
import { authRequired, roleRequired } from '../middleware/auth.js';

const router = Router();

// --- Garde d'acces : client connecte uniquement -----------------------
router.use(authRequired, roleRequired('client'));

// Date au format "AAAA-MM-JJ" (celui des <input type="date">)
const DATE_OK = /^\d{4}-\d{2}-\d{2}$/;

/** Ajoute une ligne dans l'historique du cycle de vie. */
function trace(reservationId, statut, commentaire) {
  run(
    'INSERT INTO reservation_historique (reservation_id, statut, commentaire) VALUES (?, ?, ?)',
    [reservationId, statut, commentaire]
  );
}

// =====================================================================
// 1. ENVOYER UNE DEMANDE (module 4.3 : date, nombre d'invites, message)
// =====================================================================
router.post('/', (req, res) => {
  const { prestataire_id, service_id, date_evement, nb_invites, message } = req.body || {};

  // ---- Validation des champs (jamais de confiance en le client) ----
  const idPresta = Number(prestataire_id);
  if (!Number.isInteger(idPresta)) {
    return res.status(400).json({ message: 'Prestataire invalide.' });
  }

  // Le prestataire doit exister et etre valide par l'administrateur
  const presta = one(
    "SELECT id FROM prestataires WHERE id = ? AND statut = 'valide'",
    [idPresta]
  );
  if (!presta) {
    return res.status(404).json({ message: 'Prestataire introuvable.' });
  }

  if (!date_evement || !DATE_OK.test(date_evement)) {
    return res.status(400).json({ message: "Date de l'événement obligatoire (format AAAA-MM-JJ)." });
  }

  // Nombre d'invites : entier positif, ou vide (champ facultatif)
  let invites = null;
  if (nb_invites !== undefined && nb_invites !== null && nb_invites !== '') {
    invites = Number(nb_invites);
    if (!Number.isInteger(invites) || invites < 0) {
      return res.status(400).json({ message: 'Nombre d’invités invalide.' });
    }
  }

  // Service facultatif : il doit appartenir a ce prestataire
  let service = null;
  if (service_id !== undefined && service_id !== null && service_id !== '') {
    service = Number(service_id);
    const s = one('SELECT id FROM services WHERE id = ? AND prestataire_id = ?', [
      service,
      idPresta,
    ]);
    if (!s) {
      return res.status(400).json({ message: 'Service invalide pour ce prestataire.' });
    }
  }

  // Message : tronque a 2000 caracteres (evite les abus)
  const texte = message ? String(message).trim().slice(0, 2000) : null;

  // ---- Enregistrement ----
  const resultat = run(
    `INSERT INTO reservations
       (client_id, prestataire_id, service_id, date_evement, nb_invites, message)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [req.user.id, idPresta, service, date_evement, invites, texte]
  );
  trace(resultat.lastInsertRowid, 'en_attente', 'Demande envoyée par le client');

  const reservation = one('SELECT * FROM reservations WHERE id = ?', [
    resultat.lastInsertRowid,
  ]);
  res.status(201).json({ reservation });
});

// =====================================================================
// 2. MES DEMANDES (avec prestataire, service, avis et historique)
// =====================================================================
router.get('/', (req, res) => {
  const reservations = all(
    `SELECT r.*, p.nom_commercial, s.titre AS service_titre,
            a.id AS avis_id, a.note AS avis_note, a.commentaire AS avis_commentaire
       FROM reservations r
       JOIN prestataires p ON p.id = r.prestataire_id
       LEFT JOIN services s ON s.id = r.service_id
       LEFT JOIN avis a    ON a.reservation_id = r.id
      WHERE r.client_id = ?
      ORDER BY r.id DESC`,
    [req.user.id]
  );

  // Historique : une seule requete, puis on range par reservation
  const lignes = all(
    `SELECT h.* FROM reservation_historique h
       JOIN reservations r ON r.id = h.reservation_id
      WHERE r.client_id = ?
      ORDER BY h.id`,
    [req.user.id]
  );
  for (const r of reservations) r.historique = [];
  for (const l of lignes) {
    const r = reservations.find((x) => x.id === l.reservation_id);
    if (r) r.historique.push(l);
  }

  res.json({ reservations });
});

// =====================================================================
// 3. ANNULER MA DEMANDE (client : en_attente ou acceptee)
// =====================================================================
router.post('/:id/annuler', (req, res) => {
  const id = Number(req.params.id);
  const reservation = one('SELECT * FROM reservations WHERE id = ? AND client_id = ?', [
    id,
    req.user.id,
  ]);
  if (!reservation) {
    return res.status(404).json({ message: 'Demande introuvable.' });
  }
  if (!['en_attente', 'acceptee'].includes(reservation.statut)) {
    return res.status(400).json({ message: 'Seule une demande en attente ou acceptée peut être annulée.' });
  }

  run("UPDATE reservations SET statut = 'annulee' WHERE id = ?", [id]);
  trace(id, 'annulee', 'Annulée par le client');

  res.json({ reservation: one('SELECT * FROM reservations WHERE id = ?', [id]) });
});

// =====================================================================
// 4. DEPOSER UN AVIS (module 4.6 : UNIQUEMENT apres reservation terminee)
//    => l'avis est "verifie" : il est lie a une vraie reservation.
// =====================================================================
router.post('/:id/avis', (req, res) => {
  const id = Number(req.params.id);
  const reservation = one('SELECT * FROM reservations WHERE id = ? AND client_id = ?', [
    id,
    req.user.id,
  ]);
  if (!reservation) {
    return res.status(404).json({ message: 'Demande introuvable.' });
  }
  if (reservation.statut !== 'terminee') {
    return res.status(400).json({
      message: "Un avis n'est possible qu'après une réservation terminée.",
    });
  }
  if (one('SELECT id FROM avis WHERE reservation_id = ?', [id])) {
    return res.status(400).json({ message: 'Vous avez déjà donné votre avis pour cette réservation.' });
  }

  // Note : entier de 1 a 5
  const note = Number(req.body?.note);
  if (!Number.isInteger(note) || note < 1 || note > 5) {
    return res.status(400).json({ message: 'Note invalide (de 1 à 5).' });
  }
  const commentaire = req.body?.commentaire
    ? String(req.body.commentaire).trim().slice(0, 2000)
    : null;

  const resultat = run(
    'INSERT INTO avis (reservation_id, note, commentaire) VALUES (?, ?, ?)',
    [id, note, commentaire]
  );
  const avis = one('SELECT * FROM avis WHERE id = ?', [resultat.lastInsertRowid]);
  res.status(201).json({ avis });
});

export default router;
