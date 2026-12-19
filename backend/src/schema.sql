-- =====================================================================
-- Wedding Project - modele de donnees (section 6 du cahier des charges)
-- Base SQLite, executes automatiquement par src/db.js au demarrage.
-- Convention : noms en francais, cles etrangeres activees (PRAGMA).
-- =====================================================================

PRAGMA foreign_keys = ON;

-- 6.1 Utilisateur : id, nom, email, mot de passe, telephone, role, statut, date de creation
CREATE TABLE IF NOT EXISTS utilisateurs (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  nom           TEXT    NOT NULL,
  email         TEXT    NOT NULL UNIQUE,
  mot_de_passe  TEXT    NOT NULL,                       -- hache avec bcrypt
  telephone     TEXT,
  role          TEXT    NOT NULL DEFAULT 'client'
                CHECK (role IN ('client', 'prestataire', 'admin')),
  statut        TEXT    NOT NULL DEFAULT 'actif'
                CHECK (statut IN ('actif', 'suspendu')),
  date_creation TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- 6.3 Categorie : id, nom, icone, description
CREATE TABLE IF NOT EXISTS categories (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  nom         TEXT NOT NULL UNIQUE,
  icone       TEXT NOT NULL DEFAULT '🎉',
  description TEXT
);

-- 6.2 Prestataire : id, utilisateur, nom commercial, categorie,
--                    description, ville, zone, niveau de verification
-- "statut" permet la validation des prestataires par l'admin (module 4.7)
CREATE TABLE IF NOT EXISTS prestataires (
  id                 INTEGER PRIMARY KEY AUTOINCREMENT,
  utilisateur_id     INTEGER NOT NULL UNIQUE REFERENCES utilisateurs(id) ON DELETE CASCADE,
  categorie_id       INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  nom_commercial     TEXT    NOT NULL,
  description        TEXT,
  ville              TEXT    NOT NULL,
  zone               TEXT,
  niveau_verification INTEGER NOT NULL DEFAULT 0
                     CHECK (niveau_verification BETWEEN 0 AND 3),
  -- statistiques simples du tableau de bord (module 4.2) : nb de vues
  -- et nb de demandes (les demandes arrivent en phase 3)
  nb_vues            INTEGER NOT NULL DEFAULT 0,
  statut             TEXT    NOT NULL DEFAULT 'en_attente'
                     CHECK (statut IN ('en_attente', 'valide', 'refuse')),
  date_creation       TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- 6.4 Service : id, prestataire, titre, description, prix minimum, prix maximum
CREATE TABLE IF NOT EXISTS services (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  prestataire_id INTEGER NOT NULL REFERENCES prestataires(id) ON DELETE CASCADE,
  titre          TEXT    NOT NULL,
  description    TEXT,
  prix_min       REAL    NOT NULL CHECK (prix_min >= 0),
  prix_max       REAL    CHECK (prix_max IS NULL OR prix_max >= prix_min)
);

-- 6.5 Media : id, prestataire, type (photo/video), url, legende
CREATE TABLE IF NOT EXISTS medias (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  prestataire_id INTEGER NOT NULL REFERENCES prestataires(id) ON DELETE CASCADE,
  type           TEXT    NOT NULL DEFAULT 'photo'
                 CHECK (type IN ('photo', 'video')),
  url            TEXT    NOT NULL,
  legende        TEXT
);

-- 6.6 Disponibilite : id, prestataire, date, statut (libre/occupe)
CREATE TABLE IF NOT EXISTS disponibilites (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  prestataire_id INTEGER NOT NULL REFERENCES prestataires(id) ON DELETE CASCADE,
  date_dispo     TEXT    NOT NULL,
  statut         TEXT    NOT NULL DEFAULT 'libre'
                 CHECK (statut IN ('libre', 'occupe')),
  UNIQUE (prestataire_id, date_dispo)
);

-- 6.7 Projet d'evenement : id, client, type, date, ville, nombre d'invites, budget
CREATE TABLE IF NOT EXISTS projets (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  client_id    INTEGER NOT NULL REFERENCES utilisateurs(id) ON DELETE CASCADE,
  type         TEXT    NOT NULL,                      -- mariage, fiancailles, anniversaire...
  date_evement TEXT,
  ville        TEXT,
  nb_invites   INTEGER CHECK (nb_invites IS NULL OR nb_invites >= 0),
  budget       REAL    CHECK (budget IS NULL OR budget >= 0),
  date_creation TEXT   NOT NULL DEFAULT (datetime('now'))
);

-- 6.8 Reservation : id, projet (optionnel), client, prestataire, service,
--                    date, statut, montant convenu
-- Phase 3 : nb_invites (module 4.3) et date_proposee (module 4.2 :
-- le prestataire peut proposer une autre date au client).
CREATE TABLE IF NOT EXISTS reservations (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  projet_id        INTEGER REFERENCES projets(id) ON DELETE SET NULL,
  client_id        INTEGER NOT NULL REFERENCES utilisateurs(id) ON DELETE CASCADE,
  prestataire_id   INTEGER NOT NULL REFERENCES prestataires(id) ON DELETE CASCADE,
  service_id       INTEGER REFERENCES services(id) ON DELETE SET NULL,
  date_evement     TEXT,                             -- date evenement demandee
  date_proposee    TEXT,                             -- autre date proposee (phase 3)
  nb_invites       INTEGER CHECK (nb_invites IS NULL OR nb_invites >= 0),
  statut           TEXT NOT NULL DEFAULT 'en_attente'
                   CHECK (statut IN ('en_attente', 'acceptee', 'refusee',
                                     'terminee', 'annulee')),
  montant          REAL CHECK (montant IS NULL OR montant >= 0),
  message          TEXT,                             -- message du client
  date_creation    TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Historique du cycle de vie d'une reservation (module 4.5) :
-- chaque changement de statut ajoute une ligne (qui + quand).
CREATE TABLE IF NOT EXISTS reservation_historique (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  reservation_id INTEGER NOT NULL REFERENCES reservations(id) ON DELETE CASCADE,
  statut         TEXT    NOT NULL,                   -- statut apres l'evenement
  commentaire    TEXT,                               -- ex. "Acceptee par le prestataire"
  date_creation  TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- 6.9 Message : id, reservation, expediteur, contenu, date
CREATE TABLE IF NOT EXISTS messages (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  reservation_id INTEGER NOT NULL REFERENCES reservations(id) ON DELETE CASCADE,
  expediteur_id  INTEGER NOT NULL REFERENCES utilisateurs(id) ON DELETE CASCADE,
  contenu        TEXT    NOT NULL,
  date_envoi     TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- 6.10 Avis : id, reservation, note, commentaire, date, statut de moderation
-- UNIQUE(reservation) => un seul avis par reservation (avis "verifie")
CREATE TABLE IF NOT EXISTS avis (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  reservation_id   INTEGER NOT NULL UNIQUE REFERENCES reservations(id) ON DELETE CASCADE,
  note             INTEGER NOT NULL CHECK (note BETWEEN 1 AND 5),
  commentaire      TEXT,
  statut_moderation TEXT   NOT NULL DEFAULT 'publie'
                   CHECK (statut_moderation IN ('publie', 'masque')),
  date_creation    TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- 6.11 Favori : id, client, prestataire
CREATE TABLE IF NOT EXISTS favoris (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  client_id      INTEGER NOT NULL REFERENCES utilisateurs(id) ON DELETE CASCADE,
  prestataire_id INTEGER NOT NULL REFERENCES prestataires(id) ON DELETE CASCADE,
  UNIQUE (client_id, prestataire_id)
);

-- 6.12 Tache : id, projet, titre, echeance, etat
CREATE TABLE IF NOT EXISTS taches (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  projet_id INTEGER NOT NULL REFERENCES projets(id) ON DELETE CASCADE,
  titre     TEXT    NOT NULL,
  echeance  TEXT,
  etat      TEXT    NOT NULL DEFAULT 'a_faire'
            CHECK (etat IN ('a_faire', 'en_cours', 'terminee'))
);

-- 6.13 Signalement : id, auteur, cible, motif, statut
CREATE TABLE IF NOT EXISTS signalements (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  auteur_id   INTEGER NOT NULL REFERENCES utilisateurs(id) ON DELETE CASCADE,
  cible_type  TEXT    NOT NULL CHECK (cible_type IN ('prestataire', 'avis')),
  cible_id    INTEGER NOT NULL,
  motif       TEXT    NOT NULL,
  statut      TEXT    NOT NULL DEFAULT 'ouvert'
              CHECK (statut IN ('ouvert', 'traite', 'rejete')),
  date_creation TEXT  NOT NULL DEFAULT (datetime('now'))
);

-- Index utiles pour les recherches (performance)
CREATE INDEX IF NOT EXISTS idx_prestataires_categorie ON prestataires(categorie_id);
CREATE INDEX IF NOT EXISTS idx_prestataires_ville     ON prestataires(ville);
CREATE INDEX IF NOT EXISTS idx_prestataires_statut    ON prestataires(statut);
CREATE INDEX IF NOT EXISTS idx_services_prestataire   ON services(prestataire_id);
CREATE INDEX IF NOT EXISTS idx_medias_prestataire     ON medias(prestataire_id);
CREATE INDEX IF NOT EXISTS idx_reservations_client    ON reservations(client_id);
CREATE INDEX IF NOT EXISTS idx_reservations_prest     ON reservations(prestataire_id);
CREATE INDEX IF NOT EXISTS idx_avis_reservation       ON avis(reservation_id);
