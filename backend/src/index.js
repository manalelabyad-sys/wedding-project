// ------------------------------------------------------------------
// index.js  -  Point d'entree de l'API Express
// Lancement :  npm run dev   (dossier server/)
// ------------------------------------------------------------------
import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from './config.js';
import './db.js'; // cree la base + le schema au demarrage
import authRoutes from './routes/auth.js';
import espaceRoutes from './routes/espace.js';
import publicRoutes from './routes/public.js';
import reservationsRoutes from './routes/reservations.js';
import adminRoutes from './routes/admin.js';
import favorisRoutes from './routes/favoris.js'; // favoris du client (phase 5)
import messagesRoutes from './routes/messages.js'; // messagerie interne (phase 5)
import projetRoutes from './routes/projet.js'; // projet d'evenement (phase 5)
import comparateurRoutes from './routes/comparateur.js'; // comparateur (phase 5)

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();

// --- Middlewares globaux ---------------------------------------------
app.use(express.json({ limit: '100kb' })); // corps JSON limite (anti abus)
app.use(cors({ origin: config.clientUrl })); // autorise uniquement le frontend

// En-tetes de securite (equivalent simplifie de helmet, sans dependance)
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
});

// --- Routes API -------------------------------------------------------
app.get('/api/sante', (req, res) => res.json({ statut: 'ok' }));
app.use('/api/auth', authRoutes);
app.use('/api/espace', espaceRoutes); // espace prestataire (role requis)
app.use('/api/reservations', reservationsRoutes); // demandes (role client)
app.use('/api/admin', adminRoutes); // espace administrateur (role admin)
app.use('/api/favoris', favorisRoutes); // favoris (role client)
app.use('/api/messages', messagesRoutes); // messagerie liee a une reservation
app.use('/api/projet', projetRoutes); // projet d'evenement (role client)
app.use('/api/comparateur', comparateurRoutes); // comparateur (public)
app.use('/api', publicRoutes);

// --- Fichiers statiques : images du seed + photos uploadees -----------
app.use('/media', express.static(path.join(__dirname, '..', 'public', 'media')));
app.use('/uploads', express.static(path.join(__dirname, '..', 'public', 'uploads')));

// --- 404 pour l'API ---------------------------------------------------
app.use('/api', (req, res) => {
  res.status(404).json({ message: 'Route introuvable.' });
});

// --- Gestionnaire d'erreurs (dernier middleware) ----------------------
// On n'affiche jamais la trace d'erreur au client (fuite d'informations).
app.use((err, req, res, next) => {
  console.error(err);
  const status = err.status || (err.type === 'entity.parse.failed' ? 400 : 500);
  res
    .status(status)
    .json({ message: status === 400 ? 'Corps de requete invalide.' : 'Erreur serveur.' });
});

app.listen(config.port, () => {
  console.log(`API Wedding Project demarree sur http://localhost:${config.port}`);
});
