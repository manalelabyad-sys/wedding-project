// ------------------------------------------------------------------
// middleware/auth.js  -  Protection des routes API
//
// Le jeton JWT est envoye par le client dans l'en-tete HTTP :
//     Authorization: Bearer <jeton>
//
// Comme le jeton est envoye explicitement par le JS (et non via un
// cookie automatique), les attaques CSRF ne s'appliquent pas ici.
// ------------------------------------------------------------------
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { one } from '../db.js';

/** Verifie que l'utilisateur est connecte. */
export function authRequired(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ message: 'Authentification requise.' });
  }

  try {
    const payload = jwt.verify(token, config.jwtSecret);
    const user = one(
      'SELECT id, nom, email, role, statut FROM utilisateurs WHERE id = ?',
      [payload.id]
    );
    if (!user) {
      return res.status(401).json({ message: 'Compte introuvable.' });
    }
    if (user.statut !== 'actif') {
      return res.status(403).json({ message: 'Compte suspendu.' });
    }
    req.user = user; // disponible pour la suite de la requete
    next();
  } catch {
    return res.status(401).json({ message: 'Jeton invalide ou expire.' });
  }
}

/** Restreint l'acces a certains roles : roleRequired('admin') */
export function roleRequired(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: "Acces refuse : role insuffisant." });
    }
    next();
  };
}
