// ------------------------------------------------------------------
// routes/public.js  -  Routes PUBLIQUES (accessibles sans connexion)
//   GET /api/categories        -> liste des categories
//   GET /api/prestataires      -> liste + recherche + filtres + tri
//   GET /api/prestataires/villes -> villes disponibles (pour le filtre)
//   GET /api/prestataires/:id  -> fiche complete d'un prestataire
// ------------------------------------------------------------------
import { Router } from 'express';
import { all, one, run } from '../db.js';

const router = Router();

// ---------------------------------------------------------------------
// GET /api/categories
// ---------------------------------------------------------------------
router.get('/categories', (req, res) => {
  const categories = all(`
    SELECT c.id, c.nom, c.icone, c.description,
           COUNT(p.id) AS nb_prestataires
      FROM categories c
      LEFT JOIN prestataires p
             ON p.categorie_id = c.id AND p.statut = 'valide'
     GROUP BY c.id
     ORDER BY c.nom
  `);
  res.json({ categories });
});

// ---------------------------------------------------------------------
// GET /api/prestataires
// Filtres acceptes dans l'URL :
//   ?ville=Meknès&categorie=2&prix=10000&q=photo&tri=prix&page=1
// ---------------------------------------------------------------------
router.get('/prestataires', (req, res) => {
  const { ville, categorie, prix, q, tri, page = '1', limit = '12' } = req.query;

  // ---- Construction de la clause WHERE (toujours avec des parametres
  //      prepares => impossible d'inserer du SQL dans les filtres) ----
  const conditions = ["p.statut = 'valide'"];
  const params = [];

  if (ville) {
    conditions.push('LOWER(p.ville) = LOWER(?)');
    params.push(ville);
  }
  if (categorie) {
    conditions.push('p.categorie_id = ?');
    params.push(Number(categorie));
  }
  if (q) {
    conditions.push('(p.nom_commercial LIKE ? OR p.description LIKE ?)');
    params.push(`%${q}%`, `%${q}%`);
  }
  if (prix) {
    // Le prestataire a au moins un service dont le prix de depart
    // est inferieur ou egal au budget du client.
    conditions.push(
      "p.id IN (SELECT prestataire_id FROM services WHERE prix_min <= ?)"
    );
    params.push(Number(prix));
  }

  const where = `WHERE ${conditions.join(' AND ')}`;

  // ---- Tri ----
  const ordres = {
    prix: 'prix_min ASC',
    note: 'note_moyenne DESC, p.nom_commercial ASC',
    nom: 'p.nom_commercial ASC',
  };
  const order = ordres[tri] || ordres.note;

  // ---- Pagination ----
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(24, Math.max(1, parseInt(limit, 10) || 12));
  const offset = (pageNum - 1) * limitNum;

  const total = one(`SELECT COUNT(*) AS n FROM prestataires p ${where}`, params).n;

  // Sous-requetes : moyenne et nombre d'avis + prix le plus bas
  const prestataires = all(
    `SELECT p.id, p.nom_commercial, p.description, p.ville, p.zone,
            p.niveau_verification, p.date_creation,
            c.id   AS categorie_id,
            c.nom  AS categorie_nom,
            c.icone AS categorie_icone,
            (SELECT MIN(s.prix_min) FROM services s
              WHERE s.prestataire_id = p.id) AS prix_min,
            (SELECT COUNT(*) FROM services s
              WHERE s.prestataire_id = p.id) AS nb_services,
            (SELECT ROUND(AVG(a.note), 1) FROM avis a
               JOIN reservations r ON r.id = a.reservation_id
              WHERE r.prestataire_id = p.id
                AND a.statut_moderation = 'publie') AS note_moyenne,
            (SELECT COUNT(*) FROM avis a
               JOIN reservations r ON r.id = a.reservation_id
              WHERE r.prestataire_id = p.id
                AND a.statut_moderation = 'publie') AS nb_avis,
            (SELECT m.url FROM medias m
              WHERE m.prestataire_id = p.id
              ORDER BY m.id LIMIT 1) AS photo
       FROM prestataires p
       JOIN categories c ON c.id = p.categorie_id
       ${where}
      ORDER BY ${order}
      LIMIT ? OFFSET ?`,
    [...params, limitNum, offset]
  );

  res.json({
    prestataires,
    total,
    page: pageNum,
    pages: Math.ceil(total / limitNum),
  });
});

// ---------------------------------------------------------------------
// GET /api/prestataires/villes  -> villes des prestataires valides
// (sert a remplir le menu deroulant des filtres)
// ---------------------------------------------------------------------
router.get('/prestataires/villes', (req, res) => {
  const lignes = all(
    "SELECT DISTINCT ville FROM prestataires WHERE statut = 'valide' ORDER BY ville"
  );
  res.json({ villes: lignes.map((l) => l.ville) });
});

// ---------------------------------------------------------------------
// GET /api/prestataires/:id  -> fiche complete (galerie, services, avis)
// ---------------------------------------------------------------------
router.get('/prestataires/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ message: 'Identifiant invalide.' });
  }

  const prestataire = one(
    `SELECT p.*, c.nom AS categorie_nom, c.icone AS categorie_icone,
            u.email, u.telephone, u.nom AS contact_nom
       FROM prestataires p
       JOIN categories c   ON c.id = p.categorie_id
       JOIN utilisateurs u ON u.id = p.utilisateur_id
      WHERE p.id = ? AND p.statut = 'valide'`,
    [id]
  );

  if (!prestataire) {
    return res.status(404).json({ message: 'Prestataire introuvable.' });
  }

  const services = all(
    `SELECT id, titre, description, prix_min, prix_max
       FROM services WHERE prestataire_id = ? ORDER BY prix_min`,
    [id]
  );

  const galerie = all(
    `SELECT id, type, url, legende FROM medias
      WHERE prestataire_id = ? ORDER BY id`,
    [id]
  );

  // Avis lies a des reservations terminees uniquement (avis verifie)
  const avis = all(
    `SELECT a.id, a.note, a.commentaire, a.date_creation,
            u.nom AS client_nom
       FROM avis a
       JOIN reservations r ON r.id = a.reservation_id
       JOIN utilisateurs u  ON u.id = r.client_id
      WHERE r.prestataire_id = ? AND a.statut_moderation = 'publie'
      ORDER BY a.date_creation DESC`,
    [id]
  );

  const stats = one(
    `SELECT COUNT(*) AS nb_avis, ROUND(AVG(note), 1) AS note_moyenne
       FROM avis a JOIN reservations r ON r.id = a.reservation_id
      WHERE r.prestataire_id = ? AND a.statut_moderation = 'publie'`,
    [id]
  );

  // Calendrier des disponibilites (affiche en lecture seule sur la fiche)
  const disponibilites = all(
    'SELECT date_dispo, statut FROM disponibilites WHERE prestataire_id = ? ORDER BY date_dispo',
    [id]
  );

  // Statistique "vues" du tableau de bord prestataire (module 4.2)
  run('UPDATE prestataires SET nb_vues = nb_vues + 1 WHERE id = ?', [id]);

  res.json({ prestataire, services, galerie, avis, stats, disponibilites });
});

export default router;
