// ------------------------------------------------------------------
// routes/comparateur.js  -  Phase 5 : comparateur de prestataires
// (module "comparaison de prestataires" du cahier des charges)
//
//   GET /api/comparateur?ids=1,2,3
//
// Cote a cote, pour 2 ou 3 prestataires : notes, prix, services,
// localisation et disponibilites. L'utilisateur coche les fiches
// qu'il veut comparer depuis l'annuaire.
// ------------------------------------------------------------------
import { Router } from 'express';
import { all } from '../db.js';

const router = Router();

router.get('/', (req, res) => {
  // On accepte "1,2,3" ou plusieurs ids repetes
  const ids = String(req.query.ids || '')
    .split(',')
    .map((x) => Number(x.trim()))
    .filter((x) => Number.isInteger(x) && x > 0);

  // Maximum 3 prestataires compares (regle du cahier des charges)
  const uniques = [...new Set(ids)].slice(0, 3);
  if (uniques.length < 2) {
    return res.status(400).json({ message: 'Choisissez au moins 2 prestataires.' });
  }

  const placeholders = uniques.map(() => '?').join(',');
  const prestataires = all(
    `SELECT p.id, p.nom_commercial, p.ville, p.zone, p.description,
            p.niveau_verification, p.statut,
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
              ORDER BY m.id LIMIT 1) AS photo,
            -- 3 prochaines dates libres (pour la ligne "disponibilites")
            (SELECT group_concat(date_dispo) FROM (
                SELECT d.date_dispo FROM disponibilites d
                 WHERE d.prestataire_id = p.id
                   AND d.statut = 'libre'
                   AND d.date_dispo >= date('now')
                 ORDER BY d.date_dispo LIMIT 3
             )) AS prochaines_dispos
       FROM prestataires p
       JOIN categories   c ON c.id = p.categorie_id
      WHERE p.id IN (${placeholders})
        AND p.statut = 'valide'
      ORDER BY p.id`,
    uniques
  );

  // Services de chaque fiche (pour la ligne "prestations proposees")
  // L'id est indispensable : le frontend s'en sert comme "cle" React
  const services = all(
    `SELECT id, prestataire_id, titre AS nom, prix_min FROM services
      WHERE prestataire_id IN (${placeholders})
      ORDER BY prestataire_id, id`,
    uniques
  );
  const parFiche = new Map();
  for (const s of services) {
    if (!parFiche.has(s.prestataire_id)) parFiche.set(s.prestataire_id, []);
    parFiche.get(s.prestataire_id).push(s);
  }

  res.json({
    prestataires: prestataires.map((p) => ({
      ...p,
      services: parFiche.get(p.id) || [],
    })),
  });
});

export default router;
