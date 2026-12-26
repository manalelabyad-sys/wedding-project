// ------------------------------------------------------------------
// routes/projet.js  -  Phase 5 : projet d'evenement (module 4.4)
// Fonctionnalite DIFFERENCIANTE du Wedding Project :
// le client cree UN projet (date, ville, invites, budget) autour duquel
// s'articulent ses reservations, son budget et ses taches.
//
//   GET    /api/projet                    -> mon projet + budget + taches
//   POST   /api/projet                    -> creer mon projet
//   PUT    /api/projet                    -> modifier les infos
//   POST   /api/projet/reservations/:id   -> associer une reservation
//   DELETE /api/projet/reservations/:id   -> dissocier
//   POST   /api/projet/taches             -> ajouter une tache
//   PUT    /api/projet/taches/:id         -> modifier / cocher une tache
//   DELETE /api/projet/taches/:id         -> supprimer une tache
// ------------------------------------------------------------------
import { Router } from 'express';
import { all, one, run } from '../db.js';
import { authRequired, roleRequired } from '../middleware/auth.js';

const router = Router();

// --- Garde d'acces : client connecte uniquement -----------------------
router.use(authRequired, roleRequired('client'));

const DATE_OK = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Regles de repartition du budget PAR POSTE (= par categorie).
 * "Repartition suggeree" du module 4.4 : pourcentage predefini que
 * l'evolution du projet (ou une IA) pourra affiner plus tard.
 * Une categorie inconnue de la table ci-dessous vaut 10 %.
 */
const PARTS = {
  salles: 0.3,
  traiteur: 0.25,
  photographes: 0.15,
  'photo & vidéo': 0.15,
  décoration: 0.15,
  pâtisserie: 0.1,
  fleuriste: 0.08,
  'dj & musique': 0.1,
};

/** Retourne le projet du client connecte (ou null). */
function monProjet(req) {
  return one('SELECT * FROM projets WHERE client_id = ? ORDER BY id DESC LIMIT 1', [
    req.user.id,
  ]);
}

/**
 * Construit le "tableau de bord budget" du projet :
 *   - part suggeree par categorie (budget x pourcentage)
 *   - montant deja engage (somme des montants convenus des
 *     reservations rattachees a ce projet)
 */
function calculerBudget(projet) {
  const categories = all('SELECT id, nom FROM categories ORDER BY nom');
  const engages = all(
    `SELECT p.categorie_id, SUM(r.montant) AS total
       FROM reservations r
       JOIN prestataires p ON p.id = r.prestataire_id
      WHERE r.projet_id = ?
      GROUP BY p.categorie_id`,
    [projet.id]
  );
  const parId = new Map(engages.map((e) => [e.categorie_id, e.total || 0]));

  const lignes = categories.map((c) => {
    const cle = c.nom.toLowerCase();
    const part = PARTS[cle] ?? 0.1; // 10 % par defaut
    return {
      categorie: c.nom,
      part,
      suggeré: projet.budget ? Math.round(projet.budget * part) : null,
      engage: parId.get(c.id) || 0,
    };
  });

  const totalEngage = lignes.reduce((s, l) => s + l.engage, 0);
  return { lignes, totalEngage, reste: projet.budget != null ? projet.budget - totalEngage : null };
}

// =====================================================================
// 1. LIRE MON PROJET (avec budget, taches et reservations associees)
// =====================================================================
router.get('/', (req, res) => {
  const projet = monProjet(req);
  if (!projet) return res.json({ projet: null }); // pas encore de projet

  const taches = all(
    'SELECT * FROM taches WHERE projet_id = ? ORDER BY etat, echeance',
    [projet.id]
  );

  // Prestataires retenus : mes reservations rattachees a ce projet
  const reservations = all(
    `SELECT r.id, r.statut, r.date_evement, r.montant, r.date_proposee,
            p.nom_commercial, p.id AS prestataire_id, c.nom AS categorie_nom
       FROM reservations r
       JOIN prestataires p ON p.id = r.prestataire_id
       JOIN categories   c ON c.id = p.categorie_id
      WHERE r.projet_id = ?
      ORDER BY r.id DESC`,
    [projet.id]
  );

  res.json({ projet, taches, reservations, budget: calculerBudget(projet) });
});

// =====================================================================
// 2. CREER / MODIFIER LES INFOS DU PROJET (un seul par client)
// =====================================================================
router.post('/', (req, res) => {
  if (monProjet(req)) {
    return res.status(409).json({ message: 'Vous avez déjà un projet. Modifiez-le plutôt.' });
  }

  const { type, date_evement, ville, nb_invites, budget } = req.body || {};
  if (!type || !String(type).trim()) {
    return res.status(400).json({ message: "Le type d'événement est obligatoire." });
  }
  if (date_evement && !DATE_OK.test(date_evement)) {
    return res.status(400).json({ message: 'Date invalide (format AAAA-MM-JJ).' });
  }

  const resultat = run(
    `INSERT INTO projets (client_id, type, date_evement, ville, nb_invites, budget)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      req.user.id,
      String(type).trim().slice(0, 100),
      date_evement || null,
      ville ? String(ville).trim().slice(0, 100) : null,
      nb_invites != null && nb_invites !== '' ? Number(nb_invites) : null,
      budget != null && budget !== '' ? Number(budget) : null,
    ]
  );
  res.status(201).json({ projet: one('SELECT * FROM projets WHERE id = ?', [resultat.lastInsertRowid]) });
});

router.put('/', (req, res) => {
  const projet = monProjet(req);
  if (!projet) return res.status(404).json({ message: 'Aucun projet.' });

  const { type, date_evement, ville, nb_invites, budget } = req.body || {};
  if (date_evement && !DATE_OK.test(date_evement)) {
    return res.status(400).json({ message: 'Date invalide (format AAAA-MM-JJ).' });
  }

  run(
    `UPDATE projets SET type = ?, date_evement = ?, ville = ?, nb_invites = ?, budget = ?
      WHERE id = ?`,
    [
      type != null ? String(type).trim().slice(0, 100) || projet.type : projet.type,
      date_evement !== undefined ? date_evement || null : projet.date_evement,
      ville !== undefined ? String(ville).trim().slice(0, 100) || null : projet.ville,
      nb_invites !== undefined && nb_invites !== '' && nb_invites != null
        ? Number(nb_invites)
        : projet.nb_invites,
      budget !== undefined && budget !== '' && budget != null ? Number(budget) : projet.budget,
      projet.id,
    ]
  );
  res.json({ projet: one('SELECT * FROM projets WHERE id = ?', [projet.id]) });
});

// =====================================================================
// 3. ASSOCIER / DISSOCIER UNE RESERVATION AU PROJET ("prestataires
//    retenus" du module 4.4)
// =====================================================================
router.post('/reservations/:id', (req, res) => {
  const projet = monProjet(req);
  if (!projet) return res.status(404).json({ message: 'Créez d\'abord un projet.' });

  const id = Number(req.params.id);
  // La reservation doit m'appartenir ET ne pas etre annulee/refusee
  const reservation = one(
    'SELECT * FROM reservations WHERE id = ? AND client_id = ?',
    [id, req.user.id]
  );
  if (!reservation) return res.status(404).json({ message: 'Demande introuvable.' });
  if (['annulee', 'refusee'].includes(reservation.statut)) {
    return res.status(400).json({ message: 'Une demande annulée ou refusée ne peut pas être associée.' });
  }

  run('UPDATE reservations SET projet_id = ? WHERE id = ?', [projet.id, id]);
  res.json({ message: 'Ajouté au projet.' });
});

router.delete('/reservations/:id', (req, res) => {
  const projet = monProjet(req);
  if (!projet) return res.status(404).json({ message: 'Aucun projet.' });

  const id = Number(req.params.id);
  const resultat = run(
    'UPDATE reservations SET projet_id = NULL WHERE id = ? AND client_id = ? AND projet_id = ?',
    [id, req.user.id, projet.id]
  );
  if (resultat.changes === 0) {
    return res.status(404).json({ message: 'Association introuvable.' });
  }
  res.json({ message: 'Retiré du projet.' });
});

// =====================================================================
// 4. TACHES (liste de taches avec echeances, module 4.4)
// =====================================================================
router.post('/taches', (req, res) => {
  const projet = monProjet(req);
  if (!projet) return res.status(404).json({ message: 'Créez d\'abord un projet.' });

  const titre = String(req.body?.titre || '').trim().slice(0, 200);
  const echeance = req.body?.echeance && DATE_OK.test(req.body.echeance)
    ? req.body.echeance
    : null;
  if (!titre) return res.status(400).json({ message: 'Le titre est obligatoire.' });

  const resultat = run(
    'INSERT INTO taches (projet_id, titre, echeance) VALUES (?, ?, ?)',
    [projet.id, titre, echeance]
  );
  res.status(201).json({ tache: one('SELECT * FROM taches WHERE id = ?', [resultat.lastInsertRowid]) });
});

router.put('/taches/:id', (req, res) => {
  const projet = monProjet(req);
  if (!projet) return res.status(404).json({ message: 'Aucun projet.' });

  const id = Number(req.params.id);
  const tache = one('SELECT * FROM taches WHERE id = ? AND projet_id = ?', [id, projet.id]);
  if (!tache) return res.status(404).json({ message: 'Tâche introuvable.' });

  const { titre, echeance, etat } = req.body || {};
  if (etat && !['a_faire', 'en_cours', 'terminee'].includes(etat)) {
    return res.status(400).json({ message: 'État invalide.' });
  }

  run('UPDATE taches SET titre = ?, echeance = ?, etat = ? WHERE id = ?', [
    titre != null ? String(titre).trim().slice(0, 200) || tache.titre : tache.titre,
    echeance !== undefined
      ? echeance && DATE_OK.test(echeance)
        ? echeance
        : null
      : tache.echeance,
    etat || tache.etat,
    id,
  ]);
  res.json({ tache: one('SELECT * FROM taches WHERE id = ?', [id]) });
});

router.delete('/taches/:id', (req, res) => {
  const projet = monProjet(req);
  if (!projet) return res.status(404).json({ message: 'Aucun projet.' });

  const resultat = run('DELETE FROM taches WHERE id = ? AND projet_id = ?', [
    Number(req.params.id),
    projet.id,
  ]);
  if (resultat.changes === 0) {
    return res.status(404).json({ message: 'Tâche introuvable.' });
  }
  res.json({ message: 'Tâche supprimée.' });
});

export default router;
