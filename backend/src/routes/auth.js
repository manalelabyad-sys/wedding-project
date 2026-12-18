// ------------------------------------------------------------------
// routes/auth.js  -  Inscription, connexion, deconnexion (module 4.1)
//   POST /api/auth/register
//   POST /api/auth/login
//   POST /api/auth/logout
//   GET  /api/auth/me
// ------------------------------------------------------------------
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { one, run } from '../db.js';
import { authRequired } from '../middleware/auth.js';

const router = Router();

// --- Petites aides de validation (pas de bibliotheque externe) -------

function estEmail(valeur) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valeur);
}

/** Ce que l'on renvoie au client : jamais le mot de passe ! */
function utilisateurPublic(u) {
  return {
    id: u.id,
    nom: u.nom,
    email: u.email,
    telephone: u.telephone,
    role: u.role,
  };
}

function creerJeton(user) {
  // Le jeton ne contient que l'identifiant et le role.
  return jwt.sign(
    { id: user.id, role: user.role },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );
}

// ---------------------------------------------------------------------
// POST /api/auth/register  -  creation d'un compte client ou prestataire
// ---------------------------------------------------------------------
router.post('/register', (req, res) => {
  const {
    nom,
    email,
    telephone,
    motDePasse,
    role,
    // champs propres a un compte prestataire
    nomCommercial,
    ville,
    categorieId,
    description,
  } = req.body || {};

  const erreurs = [];
  if (!nom || nom.trim().length < 2) erreurs.push('Le nom doit contenir au moins 2 caractères.');
  if (!email || !estEmail(email.trim())) erreurs.push('Adresse e-mail invalide.');
  if (!motDePasse || motDePasse.length < 8) erreurs.push('Le mot de passe doit contenir au moins 8 caractères.');
  if (role && !['client', 'prestataire'].includes(role)) erreurs.push('Rôle invalide.');

  // Champs supplémentaires pour un compte prestataire
  if (role === 'prestataire') {
    if (!nomCommercial || !String(nomCommercial).trim()) erreurs.push('Le nom commercial est obligatoire.');
    if (!ville || !String(ville).trim()) erreurs.push('La ville est obligatoire.');
    if (!categorieId || !one('SELECT id FROM categories WHERE id = ?', [Number(categorieId)])) {
      erreurs.push('La catégorie est obligatoire.');
    }
  }

  if (erreurs.length) {
    return res.status(400).json({ message: erreurs.join(' ') });
  }

  const emailNettoye = email.trim().toLowerCase();

  // Email deja utilise ?
  if (one('SELECT id FROM utilisateurs WHERE email = ?', [emailNettoye])) {
    return res.status(409).json({ message: 'Un compte existe déjà avec cet e-mail.' });
  }

  // Hachage du mot de passe (bcrypt, coût 10) : le clair n'est jamais stocke.
  const hash = bcrypt.hashSync(motDePasse, 10);

  const resultat = run(
    `INSERT INTO utilisateurs (nom, email, mot_de_passe, telephone, role)
     VALUES (?, ?, ?, ?, ?)`,
    [nom.trim(), emailNettoye, hash, telephone?.trim() || null, role || 'client']
  );

  // Un compte prestataire recoit une page professionnelle "en attente" :
  // elle n'apparaitra dans la recherche publique qu'apres validation
  // par l'administrateur (module 4.7, phase 4).
  if (role === 'prestataire') {
    run(
      `INSERT INTO prestataires
         (utilisateur_id, categorie_id, nom_commercial, description, ville,
          niveau_verification, statut)
       VALUES (?, ?, ?, ?, ?, 0, 'en_attente')`,
      [
        resultat.lastInsertRowid,
        Number(categorieId),
        String(nomCommercial).trim(),
        description ? String(description).trim() : null,
        String(ville).trim(),
      ]
    );
  }

  const user = one('SELECT * FROM utilisateurs WHERE id = ?', [resultat.lastInsertRowid]);

  return res.status(201).json({ token: creerJeton(user), user: utilisateurPublic(user) });
});

// ---------------------------------------------------------------------
// POST /api/auth/login  -  connexion
// ---------------------------------------------------------------------
router.post('/login', (req, res) => {
  const { email, motDePasse } = req.body || {};

  if (!email || !motDePasse) {
    return res.status(400).json({ message: 'E-mail et mot de passe obligatoires.' });
  }

  const user = one('SELECT * FROM utilisateurs WHERE email = ?', [
    email.trim().toLowerCase(),
  ]);

  // Message identique que le compte existe ou non : on n'echoue pas l'information.
  if (!user || !bcrypt.compareSync(motDePasse, user.mot_de_passe)) {
    return res.status(401).json({ message: 'E-mail ou mot de passe incorrect.' });
  }

  if (user.statut !== 'actif') {
    return res.status(403).json({ message: 'Ce compte est suspendu.' });
  }

  return res.json({ token: creerJeton(user), user: utilisateurPublic(user) });
});

// ---------------------------------------------------------------------
// POST /api/auth/logout  -  le jeton est stateless : cote client on
// supprime le token du localStorage. Cette route sert de "contrat" clair
// au frontend (utile plus tard si on passe en cookies httpOnly).
// ---------------------------------------------------------------------
router.post('/logout', (req, res) => {
  res.json({ message: 'Deconnexion reussie.' });
});

// ---------------------------------------------------------------------
// GET /api/auth/me  -  profil de l'utilisateur connecte
// ---------------------------------------------------------------------
router.get('/me', authRequired, (req, res) => {
  const user = one(
    'SELECT id, nom, email, telephone, role, date_creation FROM utilisateurs WHERE id = ?',
    [req.user.id]
  );
  res.json({ user });
});

export default router;
