// ------------------------------------------------------------------
// routes/favoris.js  -  Phase 5 : favoris du client (module 4.3)
//
//   GET    /api/favoris            -> mes prestataires favoris
//   POST   /api/favoris            -> ajouter aux favoris
//   DELETE /api/favoris/:id        -> retirer (id = id du prestataire)
//
// Le tableau "favoris" est unique par (client, prestataire) :
// ajouter deux fois la meme fiche ne cree pas de doublon.
// ------------------------------------------------------------------
import { Router } from 'express';
import { all, one, run } from '../db.js';
import { authRequired, roleRequired } from '../middleware/auth.js';

const router = Router();

// --- Garde d'acces : client connecte uniquement -----------------------
router.use(authRequired, roleRequired('client'));

// GET /api/favoris/ids  -> uniquement les ids (leger : sert a afficher
// les coeurs pleins sur TOUTES les cartes de l'annuaire avec UNE requete)
router.get('/ids', (req, res) => {
  const lignes = all('SELECT prestataire_id FROM favoris WHERE client_id = ?', [req.user.id]);
  res.json({ ids: lignes.map((l) => l.prestataire_id) });
});

// GET /api/favoris  -> les memes donnees que les cartes de la liste
router.get('/', (req, res) => {
  const favoris = all(
    `SELECT f.id AS favori_id, p.id, p.nom_commercial, p.ville, p.description,
            c.nom AS categorie_nom, c.icone AS categorie_icone,
            (SELECT MIN(s.prix_min) FROM services s
              WHERE s.prestataire_id = p.id) AS prix_min,
            (SELECT ROUND(AVG(a.note), 1) FROM avis a
               JOIN reservations r ON r.id = a.reservation_id
              WHERE r.prestataire_id = p.id
                AND a.statut_moderation = 'publie') AS note_moyenne,
            (SELECT COUNT(*) FROM avis a
               JOIN reservations r ON r.id = a.reservation_id
              WHERE r.prestataire_id = p.id
                AND a.statut_moderation = 'publie') AS nb_avis,
            (SELECT m.url FROM medias m
              WHERE m.prestataire_id = p.id AND m.type = 'photo'
              ORDER BY m.id LIMIT 1) AS photo
       FROM favoris f
       JOIN prestataires p ON p.id = f.prestataire_id
       JOIN categories   c ON c.id = p.categorie_id
      WHERE f.client_id = ?
      ORDER BY f.id DESC`,
    [req.user.id]
  );
  res.json({ favoris });
});

// POST /api/favoris  { prestataire_id }
router.post('/', (req, res) => {
  const idPresta = Number(req.body?.prestataire_id);
  const presta = one(
    "SELECT id FROM prestataires WHERE id = ? AND statut = 'valide'",
    [idPresta]
  );
  if (!presta) return res.status(404).json({ message: 'Prestataire introuvable.' });

  // Deja en favori ? on le dit simplement (pas d'erreur serveur)
  if (one('SELECT id FROM favoris WHERE client_id = ? AND prestataire_id = ?', [req.user.id, idPresta])) {
    return res.status(409).json({ message: 'Déjà dans vos favoris.' });
  }

  run('INSERT INTO favoris (client_id, prestataire_id) VALUES (?, ?)', [
    req.user.id,
    idPresta,
  ]);
  res.status(201).json({ message: 'Ajouté aux favoris.' });
});

// DELETE /api/favoris/:id  (id = id du prestataire)
router.delete('/:id', (req, res) => {
  const idPresta = Number(req.params.id);
  const resultat = run(
    'DELETE FROM favoris WHERE client_id = ? AND prestataire_id = ?',
    [req.user.id, idPresta]
  );
  if (resultat.changes === 0) {
    return res.status(404).json({ message: 'Favori introuvable.' });
  }
  res.json({ message: 'Retiré des favoris.' });
});

export default router;
