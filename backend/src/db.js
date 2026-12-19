// ------------------------------------------------------------------
// db.js  -  Connexion a la base SQLite + creation du schema
//
// On utilise le module integre "node:sqlite" de Node.js :
//   => aucune dependance native a installer, zero configuration.
//
// Toutes les requetes passent par db.prepare(...) (requetes preparees) :
//   c'est la protection de base contre l'injection SQL.
// ------------------------------------------------------------------
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { config } from './config.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Le dossier data/ doit exister avant de creer le fichier .db
const dbFile = path.resolve(config.dbPath);
fs.mkdirSync(path.dirname(dbFile), { recursive: true });

export const db = new DatabaseSync(dbFile);

// Contraintes de cles etrangeres actives
db.exec('PRAGMA foreign_keys = ON;');

// Creation des tables (idempotent : "CREATE TABLE IF NOT EXISTS")
const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
db.exec(schema);

// --- Migration phase 3 ------------------------------------------------
// Les colonnes nb_invites et date_proposee ont ete ajoutees aux
// reservations en phase 3 : sur une base creee AVANT, il faut un
// ALTER TABLE. Si la colonne existe deja, SQLite leve une erreur
// qu'on ignore volontairement (d'ou le try/catch).
for (const migration of [
  'ALTER TABLE reservations ADD COLUMN nb_invites INTEGER',
  'ALTER TABLE reservations ADD COLUMN date_proposee TEXT',
]) {
  try {
    db.exec(migration);
  } catch {
    /* colonne deja presente : rien a faire */
  }
}

// --- Petites aides pour eviter de rescrire prepare/run partout --------

/** Requete qui retourne une ou plusieurs lignes. */
export function all(sql, params = []) {
  return db.prepare(sql).all(...params);
}

/** Requete qui retourne une seule ligne (ou undefined). */
export function one(sql, params = []) {
  return db.prepare(sql).get(...params);
}

/** Insertion / mise a jour : retourne { changes, lastInsertRowid }. */
export function run(sql, params = []) {
  return db.prepare(sql).run(...params);
}
