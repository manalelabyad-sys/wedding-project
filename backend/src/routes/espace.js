// ------------------------------------------------------------------
// routes/espace.js  -  API de l'ESPACE PRESTATAIRE (phase 2)
// Toutes ces routes exigent un compte "prestataire" connecte :
//     router.use(authRequired, roleRequired('prestataire'))
//
//   GET    /api/espace/resume         -> statistiques du tableau de bord
//   GET    /api/espace/profil         -> ma page professionnelle
//   PUT    /api/espace/profil         -> modifier ma page
//   GET    /api/espace/services       -> mes services
//   POST   /api/espace/services       -> ajouter un service
//   PUT    /api/espace/services/:id   -> modifier un service
//   DELETE /api/espace/services/:id   -> supprimer un service
//   GET    /api/espace/medias         -> ma galerie
//   POST   /api/espace/medias/photo   -> uploader une photo (multipart)
//   POST   /api/espace/medias/video    -> ajouter un lien video
//   DELETE /api/espace/medias/:id     -> supprimer un media
//   GET    /api/espace/disponibilites -> mon calendrier
//   PUT    /api/espace/disponibilites -> modifier des jours
//
// IMPORTANT : chaque requete verifie que la ressource appartient bien
// AU PRESTATAIRE CONNECTE (id du prestataire = id de l'utilisateur
// connecte) : un prestataire ne peut jamais toucher aux donnees d'un autre.
// ------------------------------------------------------------------
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Router } from 'express';
import multer from 'multer';
import { all, one, run } from '../db.js';
import { authRequired, roleRequired } from '../middleware/auth.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DOSSIER_UPLOAD = path.join(__dirname, '..', '..', 'public', 'uploads');
fs.mkdirSync(DOSSIER_UPLOAD, { recursive: true });

const router = Router();

// --- Garde d'acces : prestataire connecte uniquement ------------------
router.use(authRequired, roleRequired('prestataire'));

// --- Outil : la fiche prestataire du compte connecte ------------------
function maFiche(req, res) {
  const fiche = one('SELECT * FROM prestataires WHERE utilisateur_id = ?', [req.user.id]);
  if (!fiche) {
    res.status(400).json({ message: 'Aucune page professionnelle associée à ce compte.' });
    return null;
  }
  return fiche;
}

// =====================================================================
// 1. TABLEAU DE BORD
//    (les "demandes" arrivent en phase 3 : affichees a 0 pour l'instant)
// =====================================================================
router.get('/resume', (req, res) => {
  const fiche = maFiche(req, res);
  if (!fiche) return;

  const nbServices = one(
    'SELECT COUNT(*) AS n FROM services WHERE prestataire_id = ?',
    [fiche.id]
  );
  const avis = one(
    `SELECT COUNT(*) AS n, ROUND(AVG(a.note), 1) AS moyenne
       FROM avis a JOIN reservations r ON r.id = a.reservation_id
      WHERE r.prestataire_id = ?`,
    [fiche.id]
  );

  res.json({
    fiche, // contient "statut" : en_attente | valide | refuse
    statistiques: {
      vues: fiche.nb_vues || 0,
      demandes: 0,
      services: nbServices.n,
      avis: avis.n,
      noteMoyenne: avis.moyenne,
    },
  });
});

// =====================================================================
// 2. MA PAGE PROFESSIONNELLE (nom, categorie, description, ville,
//    zone, coordonnees)
// =====================================================================
router.get('/profil', (req, res) => {
  const fiche = maFiche(req, res);
  if (!fiche) return;
  const compte = one('SELECT nom, email, telephone FROM utilisateurs WHERE id = ?', [
    req.user.id,
  ]);
  res.json({ fiche, compte });
});

router.put('/profil', (req, res) => {
  const fiche = maFiche(req, res);
  if (!fiche) return;

  const { nomCommercial, categorieId, description, ville, zone, telephone, email } =
    req.body || {};

  if (!nomCommercial || !String(nomCommercial).trim()) {
    return res.status(400).json({ message: 'Le nom commercial est obligatoire.' });
  }
  if (!ville || !String(ville).trim()) {
    return res.status(400).json({ message: 'La ville est obligatoire.' });
  }
  if (categorieId && !one('SELECT id FROM categories WHERE id = ?', [Number(categorieId)])) {
    return res.status(400).json({ message: 'Catégorie inexistante.' });
  }
  if (email) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ message: 'Adresse e-mail invalide.' });
    }
    const dejaPris = one(
      'SELECT id FROM utilisateurs WHERE LOWER(email) = ? AND id <> ?',
      [email.trim().toLowerCase(), req.user.id]
    );
    if (dejaPris) return res.status(409).json({ message: 'Cet e-mail est déjà utilisé.' });
  }

  run(
    `UPDATE prestataires
        SET nom_commercial = ?, categorie_id = ?, description = ?,
            ville = ?, zone = ?
      WHERE id = ?`,
    [
      String(nomCommercial).trim(),
      categorieId ? Number(categorieId) : null,
      description ? String(description).trim() : null,
      String(ville).trim(),
      zone ? String(zone).trim() : null,
      fiche.id,
    ]
  );

  run('UPDATE utilisateurs SET telephone = ?, email = ? WHERE id = ?', [
    telephone ? String(telephone).trim() : null,
    email ? email.trim().toLowerCase() : req.user.email,
    req.user.id,
  ]);

  res.json({ message: 'Page professionnelle mise à jour.' });
});

// =====================================================================
// 3. MES SERVICES (ajout / modification / suppression)
// =====================================================================
function validerService(body) {
  const { titre, prixMin, prixMax } = body || {};
  if (!titre || !String(titre).trim()) return 'Le titre est obligatoire.';
  if (prixMin === undefined || prixMin === null || prixMin === '' || Number(prixMin) < 0) {
    return 'Le prix minimum est obligatoire (valeur positive).';
  }
  if (
    prixMax !== undefined && prixMax !== null && prixMax !== '' &&
    Number(prixMax) < Number(prixMin)
  ) {
    return 'Le prix maximum doit être supérieur ou égal au prix minimum.';
  }
  return null;
}

router.get('/services', (req, res) => {
  const fiche = maFiche(req, res);
  if (!fiche) return;
  const services = all(
    'SELECT * FROM services WHERE prestataire_id = ? ORDER BY prix_min',
    [fiche.id]
  );
  res.json({ services });
});

router.post('/services', (req, res) => {
  const fiche = maFiche(req, res);
  if (!fiche) return;

  const erreur = validerService(req.body);
  if (erreur) return res.status(400).json({ message: erreur });

  const b = req.body;
  run(
    `INSERT INTO services (prestataire_id, titre, description, prix_min, prix_max)
     VALUES (?, ?, ?, ?, ?)`,
    [
      fiche.id,
      String(b.titre).trim(),
      b.description ? String(b.description).trim() : null,
      Number(b.prixMin),
      b.prixMax !== undefined && b.prixMax !== null && b.prixMax !== ''
        ? Number(b.prixMax)
        : null,
    ]
  );
  res.status(201).json({ message: 'Service ajouté.' });
});

// Recupere un service SEULEMENT s'il appartient au prestataire connecte
function monService(req, res) {
  const fiche = maFiche(req, res);
  if (!fiche) return null;
  const service = one('SELECT * FROM services WHERE id = ? AND prestataire_id = ?', [
    Number(req.params.id),
    fiche.id,
  ]);
  if (!service) {
    res.status(404).json({ message: 'Service introuvable.' });
    return null;
  }
  return service;
}

router.put('/services/:id', (req, res) => {
  const service = monService(req, res);
  if (!service) return;

  const erreur = validerService(req.body);
  if (erreur) return res.status(400).json({ message: erreur });

  const b = req.body;
  run(
    `UPDATE services SET titre = ?, description = ?, prix_min = ?, prix_max = ?
      WHERE id = ?`,
    [
      String(b.titre).trim(),
      b.description ? String(b.description).trim() : null,
      Number(b.prixMin),
      b.prixMax !== undefined && b.prixMax !== null && b.prixMax !== ''
        ? Number(b.prixMax)
        : null,
      service.id,
    ]
  );
  res.json({ message: 'Service modifié.' });
});

router.delete('/services/:id', (req, res) => {
  const service = monService(req, res);
  if (!service) return;
  run('DELETE FROM services WHERE id = ?', [service.id]);
  res.json({ message: 'Service supprimé.' });
});

// =====================================================================
// 4. MA GALERIE (photos uploadees + liens videos)
// =====================================================================
const TYPES_IMAGES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

// multer gere l'upload multipart : taille (5 Mo) et type de fichier
const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, DOSSIER_UPLOAD),
    filename: (req, file, cb) => {
      // Nom GENERE par le serveur (jamais le nom envoye par le navigateur,
      // qui pourrait contenir des caracteres dangereux comme ../../)
      const extension = file.mimetype.split('/')[1].replace('jpeg', 'jpg');
      cb(null, `media-${Date.now()}-${Math.round(Math.random() * 1e9)}.${extension}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 Mo
  fileFilter: (req, file, cb) => {
    if (TYPES_IMAGES.includes(file.mimetype)) cb(null, true);
    else cb(new Error("Type de fichier non autorisé (images uniquement)."));
  },
});

router.get('/medias', (req, res) => {
  const fiche = maFiche(req, res);
  if (!fiche) return;
  const medias = all(
    'SELECT * FROM medias WHERE prestataire_id = ? ORDER BY id DESC',
    [fiche.id]
  );
  res.json({ medias });
});

router.post('/medias/photo', (req, res) => {
  const fiche = maFiche(req, res);
  if (!fiche) return;

  upload.single('fichier')(req, res, (err) => {
    if (err) {
      const message =
        err.code === 'LIMIT_FILE_SIZE'
          ? 'Image trop lourde : 5 Mo maximum.'
          : err.message;
      return res.status(400).json({ message });
    }
    if (!req.file) return res.status(400).json({ message: 'Aucun fichier reçu.' });

    const legende = req.body.legende ? String(req.body.legende).trim() : null;
    const resultat = run(
      'INSERT INTO medias (prestataire_id, type, url, legende) VALUES (?, ?, ?, ?)',
      [fiche.id, 'photo', `/uploads/${req.file.filename}`, legende]
    );

    res.status(201).json({
      message: 'Photo ajoutée à la galerie.',
      media: {
        id: Number(resultat.lastInsertRowid),
        type: 'photo',
        url: `/uploads/${req.file.filename}`,
        legende,
      },
    });
  });
});

router.post('/medias/video', (req, res) => {
  const fiche = maFiche(req, res);
  if (!fiche) return;

  const { url, legende } = req.body || {};
  if (!url || !/^https?:\/\//i.test(String(url).trim())) {
    return res.status(400).json({ message: 'Lien vidéo invalide (http(s) requis).' });
  }

  run(
    'INSERT INTO medias (prestataire_id, type, url, legende) VALUES (?, ?, ?, ?)',
    [fiche.id, 'video', String(url).trim(), legende ? String(legende).trim() : null]
  );
  res.status(201).json({ message: 'Lien vidéo ajouté.' });
});

router.delete('/medias/:id', (req, res) => {
  const fiche = maFiche(req, res);
  if (!fiche) return;

  const media = one('SELECT * FROM medias WHERE id = ? AND prestataire_id = ?', [
    Number(req.params.id),
    fiche.id,
  ]);
  if (!media) return res.status(404).json({ message: 'Media introuvable.' });

  run('DELETE FROM medias WHERE id = ?', [media.id]);

  // On supprime aussi le fichier image du disque (si c'est une photo locale)
  if (media.url.startsWith('/uploads/')) {
    const fichier = path.join(DOSSIER_UPLOAD, path.basename(media.url));
    fs.unlink(fichier, () => {}); // la DB est deja a jour, on ignore l'erreur
  }

  res.json({ message: 'Media supprimé.' });
});

// =====================================================================
// 5. MON CALENDRIER DE DISPONIBILITES
// =====================================================================
function mesDisponibilites(prestataireId) {
  return all(
    'SELECT date_dispo, statut FROM disponibilites WHERE prestataire_id = ? ORDER BY date_dispo',
    [prestataireId]
  );
}

router.get('/disponibilites', (req, res) => {
  const fiche = maFiche(req, res);
  if (!fiche) return;
  res.json({ disponibilites: mesDisponibilites(fiche.id) });
});

/**
 * Body : { dates: ['2026-06-20', ...], statut: 'libre' | 'occupe' }
 * Si "statut" est omis, le jour est inverse (libre <-> occupe).
 */
router.put('/disponibilites', (req, res) => {
  const fiche = maFiche(req, res);
  if (!fiche) return;

  const { dates, statut } = req.body || {};
  if (!Array.isArray(dates) || dates.length === 0) {
    return res.status(400).json({ message: 'Aucune date fournie.' });
  }
  if (statut && !['libre', 'occupe'].includes(statut)) {
    return res.status(400).json({ message: 'Statut invalide.' });
  }

  for (const d of dates) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) {
      return res.status(400).json({ message: `Date invalide : ${d}` });
    }
    const existante = one(
      'SELECT id, statut FROM disponibilites WHERE prestataire_id = ? AND date_dispo = ?',
      [fiche.id, d]
    );
    if (existante) {
      const nouveau = statut || (existante.statut === 'libre' ? 'occupe' : 'libre');
      run('UPDATE disponibilites SET statut = ? WHERE id = ?', [nouveau, existante.id]);
    } else {
      run(
        'INSERT INTO disponibilites (prestataire_id, date_dispo, statut) VALUES (?, ?, ?)',
        [fiche.id, d, statut || 'libre']
      );
    }
  }

  res.json({ message: 'Calendrier mis à jour.', disponibilites: mesDisponibilites(fiche.id) });
});

export default router;
