# 💍 Wedding Project

Plateforme marocaine de mise en relation pour l'organisation de mariages et
d'événements : les clients trouvent et comparent des **prestataires**
(salles, photographes, décoration, pâtisserie) à Meknès, Fès et Casablanca.

Projet de synthèse — ISTAG Bab Tizimi Meknès.

---

## 🛠️ Technologies utilisées

| Partie     | Technologie                                          |
|------------|------------------------------------------------------|
| Frontend   | React 19 + Vite + Tailwind CSS v4 + React Router     |
| Backend    | Node.js + Express 5 (REST API)                       |
| Base de données | SQLite via le module intégré `node:sqlite` (zéro installation) |
| Authentification | JWT (jetons) + bcryptjs (mots de passe hachés)  |
| Upload     | multer (photos, 5 Mo max, types contrôlés)           |

---

## 🚀 Démarrage rapide

> Prérequis : Node.js 22+ (le module `node:sqlite` est intégré, aucune
> base de données à installer).

### 1. Backend (port 4000)

```bash
cd backend
npm install
copy .env.example .env      # Windows (cp .env.example .env sous Linux/Mac)
npm run seed                # crée la base + les données de démonstration
npm run dev                 # démarre l'API sur http://localhost:4000
```

### 2. Frontend (port 5173)

```bash
cd frontend
npm install
npm run dev                 # démarre le site sur http://localhost:5173
```

Ouvrir **http://localhost:5173** dans le navigateur.

> En développement, Vite redirige `/api`, `/media` et `/uploads` vers
> l'API (port 4000) : voir `frontend/vite.config.js`.

---

## 🔑 Comptes de démonstration (créés par `npm run seed`)

| Rôle         | E-mail                     | Mot de passe   |
|--------------|----------------------------|----------------|
| Administrateur | admin@wedding.ma         | Admin2026!     |
| Client       | client@wedding.ma          | Client2026!    |
| Prestataire  | contact@el-andalous.ma     | Presta2026!    |

Les mots de passe et le secret JWT se trouvent dans `backend/.env`
(**jamais** commité — voir `.gitignore`).

---

## 📁 Architecture du projet

```
ex pds/
├── backend/
│   ├── .env.example          # modèle de configuration (copier vers .env)
│   ├── data/wedding.db       # base SQLite (générée, ignorée par Git)
│   ├── public/
│   │   ├── media/            # images placeholders générées par le seed
│   │   └── uploads/          # photos envoyées par les prestataires
│   └── src/
│       ├── index.js          # serveur Express (sécurité + routes + statiques)
│       ├── config.js         # lecture du .env
│       ├── db.js             # connexion SQLite + exécution du schéma
│       ├── schema.sql        # toutes les tables (section 6 du cahier des charges)
│       ├── seed.js           # jeu de données de démonstration
│       ├── middleware/auth.js# vérification du jeton + rôle
│       └── routes/
│           ├── auth.js       # inscription / connexion / profil
│           ├── public.js     # annuaire, filtres, fiche prestataire
│           └── espace.js     # espace prestataire (profil, services, galerie, calendrier)
└── frontend/
    ├── index.html
    ├── vite.config.js        # proxy API en développement
    └── src/
        ├── main.jsx / App.jsx / index.css
        ├── lib/api.js        # petit client fetch + jeton JWT
        ├── context/AuthContext.jsx
        ├── components/       # Navbar, Footer, cartes, calendrier, états…
        └── pages/
            ├── Home, Providers, ProviderDetail, Login, Register, NotFound
            └── espace/       # tableau de bord, page pro, services, galerie, calendrier
```

---

## ✅ Réalisé (Phases 1 et 2)

**Phase 1 — Annuaire public**
- Inscription / connexion (client ou prestataire), rôles protégés.
- Recherche et filtres : catégorie, ville, budget, disponibilité, tri, pagination.
- Fiche prestataire : présentation, services, galerie, avis, calendrier
  (lecture seule), compteur de vues.
- Interfaces responsive (mobile en priorité), en français.

**Phase 2 — Espace prestataire**
- Tableau de bord : vues du profil, demandes reçues, services publiés.
- Édition de la fiche professionnelle.
- Gestion des services (ajout / modification / suppression).
- Galerie : upload de photos (JPG/PNG/WebP/GIF, 5 Mo max, type contrôlé
  côté serveur), liens vidéo, légendes, suppression.
- Calendrier de disponibilités (vue mensuelle, clic pour libérer/occuper).
- Profil public : galerie, services et calendrier affichés en lecture seule.
- Un nouveau compte prestataire est créé **en attente** de validation
  admin (validation prévue en Phase 4).

**Sécurité**
- Mots de passe hachés (bcrypt), jetons JWT signés, secrets dans `.env`.
- Requêtes SQL préparées (anti-injection), en-têtes de sécurité HTTP,
  contrôle des rôles et de la propriété sur chaque ressource.
- Upload : type MIME et taille vérifiés côté serveur, noms de fichiers
  générés par le serveur (anti-"path traversal").

---

## ❌ Pas encore réalisé (Phases 3 à 6)

- **Phase 3** : réservations / demandes de prise de contact, avis vérifiés.
- **Phase 4** : espace administrateur (validation des prestataires, modération).
- **Phase 5** : projet d'événement (checklist), messagerie, favoris, comparateur.
- **Phase 6** : signalements, tests, déploiement.
- Messages d'erreur côté client, e-mails, tests automatisés, déploiement en ligne.

---

## 🧪 Quelques commandes utiles

```bash
# Backend
npm run seed        # (re)créer la base de démonstration (idempotent)
npm run dev         # serveur avec redémarrage automatique
npm run start       # serveur simple

# Frontend
npm run dev         # serveur de développement
npm run build       # build de production dans frontend/dist
```

---

## 📜 Auteur

Projet réalisé dans le cadre du projet de synthèse — ISTAG Bab Tizimi,
Meknès, Maroc. Données protégées conformément à la loi marocaine 09-08
(protection des données personnelles).
