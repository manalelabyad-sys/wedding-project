// ------------------------------------------------------------------
// config.js  -  Chargement des variables d'environnement (.env)
// Aucun secret n'est écrit dans le code : tout vient du fichier .env
// ------------------------------------------------------------------
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Charge le fichier server/.env (indépendant du dossier d'où on lance node)
dotenv.config({ path: path.join(__dirname, '..', '.env') });

// On refuse de démarrer sans secret JWT : jamais de valeur secrète "en dur".
if (!process.env.JWT_SECRET) {
  console.error(
    "\n[ERREUR] JWT_SECRET manquant.\n" +
    "Copiez server/.env.example vers server/.env et remplissez JWT_SECRET.\n"
  );
  process.exit(1);
}

export const config = {
  port: Number(process.env.PORT) || 4000,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  dbPath: process.env.DB_PATH || path.join(__dirname, '..', 'data', 'wedding.db'),
  seed: {
    adminEmail: process.env.SEED_ADMIN_EMAIL || 'admin@wedding.ma',
    adminPassword: process.env.SEED_ADMIN_PASSWORD || 'Admin2026!',
    clientEmail: process.env.SEED_CLIENT_EMAIL || 'client@wedding.ma',
    clientPassword: process.env.SEED_CLIENT_PASSWORD || 'Client2026!',
    providerPassword: process.env.SEED_PROVIDER_PASSWORD || 'Presta2026!',
  },
};
