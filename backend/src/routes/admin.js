// ------------------------------------------------------------------
// routes/admin.js  -  Phase 4 : ESPACE ADMINISTRATEUR (module 4.7)
//
//   GET    /api/admin/resume              -> statistiques generales
//   GET    /api/admin/prestataires        -> inscriptions (filtre statut)
//   POST   /api/admin/prestataires/:id/statut -> valider / refuser
//   GET    /api/admin/categories          -> categories + nb prestataires
//   POST   /api/admin/categories          -> ajouter une categorie
//   PUT    /api/admin/categories/:id      -> modifier
//   DELETE /api/admin/categories/:id      -> supprimer
//   GET    /api/admin/utilisateurs        -> tous les comptes
//   POST   /api/admin/utilisateurs/:id/statut -> suspendre / reactiver
//   GET    /api/admin/avis                -> tous les avis
//   POST   /api/admin/avis/:id/statut     -> publier / masquer
//
// Toutes ces routes exigent le role "admin" (verifie par le serveur).
// ------------------------------------------------------------------
import { Router } from 'express';
import { all, one, run } from '../db.js';
import { authRequired, roleRequired } from '../middleware/auth.js';

const router = Router();

// --- Garde d'acces : administrateur uniquement -----------------------
router.use(authRequired, roleRequired('admin'));

// =====================================================================
// 1. TABLEAU DE BORD STATISTIQUE (module 4.7)
// =====================================================================
router.get('/resume', (req, res) => {
  const comptes = one(
    `SELECT COUNT(*) AS total,
            SUM(role = 'client')       AS clients,
            SUM(role = 'prestataire')  AS prestataires,
            SUM(statut = 'suspendu')   as suspensus
       FROM utilisateurs`
  );
  const prestas = one(
    `SELECT COUNT(*) AS total,
            SUM(statut = 'en_attente') AS en_attente,
            SUM(statut = 'valide')     AS valides,
            SUM(statut = 'refuse')     AS refuses
       FROM prestataires`
  );
  const reservations = one(
    `SELECT COUNT(*) AS total,
            SUM(statut = 'en_attente') AS en_attente,
            SUM(statut = 'terminee')   AS terminees
       FROM reservations`
  );
  const avis = one(
    `SELECT COUNT(*) AS total,
            SUM(statut_moderation = 'masque') AS masques
       FROM avis`
  );

  // Categories les plus demandees (par nombre de reservations)
  const topCategories = all(
    `SELECT c.nom, COUNT(r.id) AS nb
       FROM reservations r
       JOIN prestataires p ON p.id = r.prestataire_id
       JOIN categories   c ON c.id = p.categorie_id
      GROUP BY c.id
      ORDER BY nb DESC
      LIMIT 5`
  );

  res.json({ comptes, prestas, reservations, avis, topCategories });
});

// =====================================================================
// 2. VALIDATION DES INSCRIPTIONS PRESTATAIRES (module 4.7)
// =====================================================================
router.get('/prestataires', (req, res) => {
  const { statut } = req.query;
  const conditions = [];
  const params = [];
  if (statut) {
    conditions.push('p.statut = ?');
    params.push(statut);
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const prestataires = all(
    `SELECT p.id, p.nom_commercial, p.ville, p.statut, p.date_creation,
            c.nom AS categorie_nom, u.nom AS contact_nom, u.email
       FROM prestataires p
       JOIN categories c   ON c.id = p.categorie_id
       JOIN utilisateurs u ON u.id = p.utilisateur_id
       ${where}
      ORDER BY p.date_creation DESC`,
    params
  );
  res.json({ prestataires });
});

router.post('/prestataires/:id/statut', (req, res) => {
  const id = Number(req.params.id);
  const { statut } = req.body || {};
  if (!['valide', 'refuse', 'en_attente'].includes(statut)) {
    return res.status(400).json({ message: 'Statut invalide.' });
  }
  const presta = one('SELECT id FROM prestataires WHERE id = ?', [id]);
  if (!presta) return res.status(404).json({ message: 'Prestataire introuvable.' });

  run('UPDATE prestataires SET statut = ? WHERE id = ?', [statut, id]);
  res.json({ prestataire: one('SELECT id, statut FROM prestataires WHERE id = ?', [id]) });
});

// =====================================================================
// 3. CATEGORIES (gestion dynamique : ajouter sans toucher au code)
// =====================================================================
router.get('/categories', (req, res) => {
  const categories = all(
    `SELECT c.*, COUNT(p.id) AS nb_prestataires
       FROM categories c
       LEFT JOIN prestataires p ON p.categorie_id = c.id
      GROUP BY c.id
      ORDER BY c.nom`
  );
  res.json({ categories });
});

router.post('/categories', (req, res) => {
  const nom = String(req.body?.nom || '').trim();
  const icone = String(req.body?.icone || '').trim() || '🎉';
  const description = String(req.body?.description || '').trim() || null;

  if (!nom) return res.status(400).json({ message: 'Le nom est obligatoire.' });
  if (one('SELECT id FROM categories WHERE LOWER(nom) = ?', [nom.toLowerCase()])) {
    return res.status(409).json({ message: 'Cette catégorie existe déjà.' });
  }

  const resultat = run(
    'INSERT INTO categories (nom, icone, description) VALUES (?, ?, ?)',
    [nom, icone, description]
  );
  res.status(201).json({ categorie: one('SELECT * FROM categories WHERE id = ?', [resultat.lastInsertRowid]) });
});

router.put('/categories/:id', (req, res) => {
  const id = Number(req.params.id);
  const categorie = one('SELECT * FROM categories WHERE id = ?', [id]);
  if (!categorie) return res.status(404).json({ message: 'Catégorie introuvable.' });

  const nom = String(req.body?.nom ?? categorie.nom).trim();
  const icone = String(req.body?.icone ?? categorie.icone).trim() || '🎉';
  const description = String(req.body?.description ?? categorie.description ?? '').trim() || null;

  if (!nom) return res.status(400).json({ message: 'Le nom est obligatoire.' });
  const doublon = one('SELECT id FROM categories WHERE LOWER(nom) = ? AND id <> ?', [
    nom.toLowerCase(),
    id,
  ]);
  if (doublon) return res.status(409).json({ message: 'Cette catégorie existe déjà.' });

  run('UPDATE categories SET nom = ?, icone = ?, description = ? WHERE id = ?', [
    nom,
    icone,
    description,
    id,
  ]);
  res.json({ categorie: one('SELECT * FROM categories WHERE id = ?', [id]) });
});

router.delete('/categories/:id', (req, res) => {
  const id = Number(req.params.id);
  const categorie = one('SELECT * FROM categories WHERE id = ?', [id]);
  if (!categorie) return res.status(404).json({ message: 'Catégorie introuvable.' });

  // Refus si des prestataires l'utilisent : evite de detacher des pages
  // publiques de leur categorie (sinon elles disparaissent de la recherche).
  const nb = one('SELECT COUNT(*) AS n FROM prestataires WHERE categorie_id = ?', [id]).n;
  if (nb > 0) {
    return res.status(409).json({
      message: `Impossible : ${nb} prestataire(s) utilise(nt) cette catégorie.`,
    });
  }

  run('DELETE FROM categories WHERE id = ?', [id]);
  res.json({ message: 'Catégorie supprimée.' });
});

// =====================================================================
// 4. COMPTES UTILISATEURS (suspension de comptes, module 4.7)
// =====================================================================
router.get('/utilisateurs', (req, res) => {
  const utilisateurs = all(
    `SELECT id, nom, email, role, statut, date_creation,
            (SELECT COUNT(*) FROM reservations r WHERE r.client_id = u.id) AS nb_reservations
       FROM utilisateurs u
      ORDER BY u.date_creation DESC`
  );
  res.json({ utilisateurs });
});

router.post('/utilisateurs/:id/statut', (req, res) => {
  const id = Number(req.params.id);
  const { statut } = req.body || {};
  if (!['actif', 'suspendu'].includes(statut)) {
    return res.status(400).json({ message: 'Statut invalide.' });
  }
  // Un administrateur ne peut pas se suspendre lui-meme
  if (id === req.user.id && statut === 'suspendu') {
    return res.status(400).json({ message: 'Vous ne pouvez pas suspendre votre propre compte.' });
  }
  const user = one('SELECT id FROM utilisateurs WHERE id = ?', [id]);
  if (!user) return res.status(404).json({ message: 'Compte introuvable.' });

  run('UPDATE utilisateurs SET statut = ? WHERE id = ?', [statut, id]);
  res.json({ utilisateur: one('SELECT id, statut FROM utilisateurs WHERE id = ?', [id]) });
});

// =====================================================================
// 5. MODERATION DES AVIS (module 4.7)
//    "masque" = l'avis n'apparait plus publiquement
// =====================================================================
router.get('/avis', (req, res) => {
  const avis = all(
    `SELECT a.id, a.note, a.commentaire, a.statut_moderation, a.date_creation,
            u.nom AS client_nom, p.nom_commercial
       FROM avis a
       JOIN reservations r ON r.id = a.reservation_id
       JOIN utilisateurs u  ON u.id = r.client_id
       JOIN prestataires p  ON p.id = r.prestataire_id
      ORDER BY a.date_creation DESC`
  );
  res.json({ avis });
});

router.post('/avis/:id/statut', (req, res) => {
  const id = Number(req.params.id);
  const { statut_moderation } = req.body || {};
  if (!['publie', 'masque'].includes(statut_moderation)) {
    return res.status(400).json({ message: 'Statut invalide.' });
  }
  const avis = one('SELECT id FROM avis WHERE id = ?', [id]);
  if (!avis) return res.status(404).json({ message: 'Avis introuvable.' });

  run('UPDATE avis SET statut_moderation = ? WHERE id = ?', [statut_moderation, id]);
  res.json({ avis: one('SELECT id, statut_moderation FROM avis WHERE id = ?', [id]) });
});

export default router;
