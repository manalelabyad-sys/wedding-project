// ------------------------------------------------------------------
// seed.js  -  Jeu de donnees de demonstration (jeu de donnees realiste)
// Lancement :  npm run seed     (dossier backend/)
//
// Ce script est idempotent : s'il detecte deja des categories dans la
// base, il ne recommence pas (il ne risque donc pas de tout doubler).
//
// Il cree :
//   - 4 categories (Salles, Photographes, Decoration, Patisserie)
//   - 8 prestataires reels a Meknes, Fes et Casablanca (statut valide)
//   - 2 a 3 services avec des tarifs reels (en dirhams)
//   - des images (SVG generes dans backend/public/media)
//   - 1 compte administrateur + 1 compte client + des comptes prestataires
//   - 4 reservations terminees avec 4 avis verifiees
// ------------------------------------------------------------------
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { one, run, db } from './db.js';
import { config } from './config.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MEDIA_DIR = path.join(__dirname, '..', 'public', 'media');

// --- Protection : ne pas ecraser un jeu de donnees existant ----------
if (one('SELECT id FROM categories LIMIT 1')) {
  console.log('La base contient deja des donnees : seed ignore.');
  process.exit(0);
}

// ---------------------------------------------------------------------
// Images : on genere de simples fichiers SVG (aucune bibliotheque,
// aucun telechargement, fonctionne hors ligne).
// ---------------------------------------------------------------------
fs.mkdirSync(MEDIA_DIR, { recursive: true });

function echapperXml(texte) {
  return String(texte)
    .replace(/&/g, '&')
    .replace(/</g, '<')
    .replace(/>/g, '>');
}

/** Cree un fichier SVG et renvoie son URL relative (/media/xxx.svg) */
function creerImage(nomFichier, titre, sousTitre, couleur1, couleur2) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600" viewBox="0 0 900 600" role="img" aria-label="${echapperXml(titre)}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${couleur1}"/>
      <stop offset="100%" stop-color="${couleur2}"/>
    </linearGradient>
  </defs>
  <rect width="900" height="600" fill="url(#g)"/>
  <g fill="#ffffff" opacity="0.12">
    <circle cx="150" cy="120" r="95"/>
    <circle cx="770" cy="500" r="150"/>
    <rect x="640" y="50" width="110" height="110" transform="rotate(45 695 105)"/>
    <rect x="70" y="430" width="85" height="85" transform="rotate(45 112 472)"/>
  </g>
  <g fill="#ffffff" text-anchor="middle" font-family="Georgia, serif">
    <text x="450" y="295" font-size="46" font-weight="bold">${echapperXml(titre)}</text>
    <text x="450" y="350" font-size="24" opacity="0.9" font-family="Arial, sans-serif">${echapperXml(sousTitre)}</text>
  </g>
</svg>`;
  fs.writeFileSync(path.join(MEDIA_DIR, nomFichier), svg, 'utf8');
  return `/media/${nomFichier}`;
}

// ---------------------------------------------------------------------
// Donnees
// ---------------------------------------------------------------------
const categories = [
  { nom: 'Salles', icone: '🏛️', description: 'Salles des fêtes et espaces de réception' },
  { nom: 'Photographes', icone: '📸', description: 'Photo, vidéo et reportage de mariage' },
  { nom: 'Décoration', icone: '🌸', description: 'Fleurs, scénographie et décoration de salle' },
  { nom: 'Pâtisserie', icone: '🍰', description: 'Pâtisseries, viennoiseries et pièces montées' },
];

const prestataires = [
  {
    nom: 'Karim El Fassi', email: 'contact@el-andalous.ma', telephone: '0661234567',
    nomCommercial: 'Salle El Andalous', categorie: 'Salles',
    ville: 'Meknès', zone: 'Meknès, Fès, Volubilis', niveau: 3,
    description:
      "Salle des fêtes climatisée de 500 m² au cœur de Meknès. Piste de danse, terrasse et parking. Nous accueillons mariages et fiancailles toute l'année avec un service traiteur partenaire.",
    couleurs: ['#7A1F3D', '#C9A227'],
    services: [
      { titre: 'Salle climatisée — 300 invités', description: 'Location de la salle 1 journée (12h-06h), gardiens et nettoyage inclus.', prix_min: 9000, prix_max: 14000 },
      { titre: 'Pack salle + sono + éclairage', description: 'Salle 400 places, sono DJ, éclairage scénique et dégradé.', prix_min: 15000, prix_max: 22000 },
      { titre: 'Terrasse et jardin — 500 invités', description: 'Espace extérieur couvert pour les beaux jours.', prix_min: 20000, prix_max: 30000 },
    ],
    images: ['Salle de réception', 'Terrasse', 'Piste de danse'],
  },
  {
    nom: 'Nadia Berrada', email: 'contact@alqasr.ma', telephone: '0662345678',
    nomCommercial: 'Espace Événements Al Qasr', categorie: 'Salles',
    ville: 'Casablanca', zone: 'Casablanca, Mohammedia, Bouskoura', niveau: 3,
    description:
      "Espace événementiel moderne de Casablanca avec vue sur la mer. Deux salles modulables, cuisine professionnelle et équipe dédiée à votre réception.",
    couleurs: ['#1F3B5B', '#4E86A8'],
    services: [
      { titre: 'Salle panoramique — 400 invités', description: 'Salle avec baies vitrées, climatisation centrale et service en salle.', prix_min: 18000, prix_max: 26000 },
      { titre: 'Jardin & pergola — 600 invités', description: 'Réception en plein air, estrade et décoration de base incluses.', prix_min: 30000, prix_max: 45000 },
    ],
    images: ['Salle panoramique', 'Jardin', 'Décoration de table'],
  },
  {
    nom: 'Yassine Amrani', email: 'contact@nourphoto.ma', telephone: '0663456789',
    nomCommercial: 'Studio Nour Photo', categorie: 'Photographes',
    ville: 'Fès', zone: 'Fès, Meknès, Taza', niveau: 2,
    description:
      "Photographe diplômé depuis 2014, plus de 200 mariages réalisés. Reportage complet du hammam à la fête, avec retouche et album relié.",
    couleurs: ['#2D2A32', '#6E5A7B'],
    services: [
      { titre: 'Reportage mariage — 8 h', description: 'Deux photographes, 400 photos retouchées, galerie en ligne 15 jours.', prix_min: 4500, prix_max: 7000 },
      { titre: 'Pack photo + drone', description: 'Reportage 8 h + séance aérienne du jardin et des invités.', prix_min: 6500, prix_max: 10000 },
      { titre: 'Album relié 30 pages', description: 'Album de luxe livré sous 30 jours, tirages haute définition.', prix_min: 1800, prix_max: 3000 },
    ],
    images: ['Séance couple', 'Fête', 'Album'],
  },
  {
    nom: 'Salma Idrissi', email: 'contact@alamane.ma', telephone: '0664567890',
    nomCommercial: 'Studio Al Amane Photo', categorie: 'Photographes',
    ville: 'Meknès', zone: 'Meknès, Rabat, Casablanca', niveau: 1,
    description:
      "Studio photo à Meknès spécialisé dans les mariages traditionnels et modernes. Vidéos highlight en 4K livrées sous 3 semaines.",
    couleurs: ['#3E2C23', '#C08552'],
    services: [
      { titre: 'Séance couple + mariage', description: 'Séance avant-mariage et reportage de la journée, 300 photos retouchées.', prix_min: 3000, prix_max: 5500 },
      { titre: 'Vidéo highlight 4K', description: 'Film de 5 à 8 minutes monté avec musique, livraison sur clé USB.', prix_min: 3500, prix_max: 6000 },
    ],
    images: ['Séance couple', 'Mariage traditionnel', 'Highlight vidéo'],
  },
  {
    nom: 'Hind Tazi', email: 'contact@zelligedeco.ma', telephone: '0665678901',
    nomCommercial: 'Maison Zellige Déco', categorie: 'Décoration',
    ville: 'Fès', zone: 'Fès, Meknès, Ifrane', niveau: 3,
    description:
      "Atelier de décoration florale et scénographique à Fès. Nous imaginons des décors sur mesure : entrée des mariés, estrade, chemin de table.",
    couleurs: ['#1F6F5C', '#7FB89B'],
    services: [
      { titre: 'Décoration florale de la salle', description: 'Chemin de table, centre de table et arche, fourniture des fleurs.', prix_min: 6000, prix_max: 12000 },
      { titre: 'Entrée mariés & estrade', description: 'Structure, éclairage doux et décoration personnalisée.', prix_min: 4000, prix_max: 9000 },
    ],
    images: ['Décor floral', 'Entrée mariés', 'Chemin de table'],
  },
  {
    nom: 'Omar Lahlou', email: 'contact@daryadeco.ma', telephone: '0666789012',
    nomCommercial: 'Darya Décoration', categorie: 'Décoration',
    ville: 'Casablanca', zone: 'Casablanca, Bouskoura, El Jadida', niveau: 2,
    description:
      "Studio de décoration événementielle casablancais, connu pour ses thèmes modernes et ses décors traditionnels revisités (zellige, soie, lanternes).",
    couleurs: ['#6A1B4D', '#B85C8A'],
    services: [
      { titre: 'Thème moderne & minimaliste', description: 'Direction artistique, mobilier et décoration complète de la salle.', prix_min: 8000, prix_max: 15000 },
      { titre: 'Mariage traditionnel zellige', description: 'Deco berbère/marocaine : lanternes, tapis, céramiques et fleurs.', prix_min: 10000, prix_max: 20000 },
    ],
    images: ['Thème moderne', 'Décor zellige', 'Table des invités'],
  },
  {
    nom: 'Fatima Zahra Alaoui', email: 'contact@elmordjane.ma', telephone: '0667890123',
    nomCommercial: "Pâtisserie El Mordjane", categorie: 'Pâtisserie',
    ville: 'Fès', zone: 'Fès, Meknès', niveau: 2,
    description:
      "Pâtisserie familiale à Fès depuis 1998. Cornes de gazelle, briouates, ghriba et pièces montées préparés le jour même.",
    couleurs: ['#8A5A2B', '#E0B25E'],
    services: [
      { titre: 'Viennoiseries & pâtisseries (100 invités)', description: 'Assortiment marocain et européen, livraison et présentation sur place.', prix_min: 1500, prix_max: 2500 },
      { titre: 'Pièce montée sur mesure', description: "Pièce montée de 3 à 5 étages, glaçage au choix, essai de dégustation.", prix_min: 2000, prix_max: 5000 },
    ],
    images: ['Assortiment marocain', 'Pièce montée', 'Briouates'],
  },
  {
    nom: 'Meryem Chraibi', email: 'contact@larosee.ma', telephone: '0668901234',
    nomCommercial: 'Pâtisserie La Rosée', categorie: 'Pâtisserie',
    ville: 'Casablanca', zone: 'Casablanca, Mohammedia', niveau: 1,
    description:
      "Pâtisserie moderne à Casablanca : buffets desserts, box individuels pour les invités et gâteaux personnalisés au prénom des mariés.",
    couleurs: ['#B04A6F', '#F0A9C0'],
    services: [
      { titre: 'Buffet desserts (150 invités)', description: '20 références de pâtisseries, présentation et service inclus.', prix_min: 2500, prix_max: 4000 },
      { titre: 'Box dessert par invité', description: 'Coffret individuel personnalisé à livrer à la sortie de la salle.', prix_min: 15, prix_max: 30 },
      { titre: 'Gâteau personnalisé', description: 'Gâteau de mariage personnalisé, 2 étages.', prix_min: 900, prix_max: 1800 },
    ],
    images: ['Buffet desserts', 'Box invités', 'Gâteau personnalisé'],
  },
];

// ---------------------------------------------------------------------
// Generation
// ---------------------------------------------------------------------

// 1) Categories -------------------------------------------------------
const categorieId = {};
for (const c of categories) {
  const r = run(
    'INSERT INTO categories (nom, icone, description) VALUES (?, ?, ?)',
    [c.nom, c.icone, c.description]
  );
  categorieId[c.nom] = Number(r.lastInsertRowid);
}

// 2) Compte admin + compte client -------------------------------------
const hashAdmin = bcrypt.hashSync(config.seed.adminPassword, 10);
run(
  `INSERT INTO utilisateurs (nom, email, mot_de_passe, telephone, role)
   VALUES (?, ?, ?, ?, 'admin')`,
  ['Administrateur', config.seed.adminEmail, hashAdmin, '0535550000']
);

const hashClient = bcrypt.hashSync(config.seed.clientPassword, 10);
const clientResultat = run(
  `INSERT INTO utilisateurs (nom, email, mot_de_passe, telephone, role)
   VALUES (?, ?, ?, ?, 'client')`,
  ['Salma Bennani', config.seed.clientEmail, hashClient, '0611223344']
);
const clientId = Number(clientResultat.lastInsertRowid);

// 3) Prestataires : compte + fiche + services + images ----------------
const hashPresta = bcrypt.hashSync(config.seed.providerPassword, 10);
const prestataireId = {}; // nomCommercial -> id

for (const p of prestataires) {
  const utilisateur = run(
    `INSERT INTO utilisateurs (nom, email, mot_de_passe, telephone, role)
     VALUES (?, ?, ?, ?, 'prestataire')`,
    [p.nom, p.email, hashPresta, p.telephone]
  );

  const fiche = run(
    `INSERT INTO prestataires
       (utilisateur_id, categorie_id, nom_commercial, description, ville, zone,
        niveau_verification, statut)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'valide')`,
    [
      utilisateur.lastInsertRowid,
      categorieId[p.categorie],
      p.nomCommercial,
      p.description,
      p.ville,
      p.zone,
      p.niveau,
    ]
  );
  const pid = Number(fiche.lastInsertRowid);
  prestataireId[p.nomCommercial] = pid;

  for (const s of p.services) {
    run(
      `INSERT INTO services (prestataire_id, titre, description, prix_min, prix_max)
       VALUES (?, ?, ?, ?, ?)`,
      [pid, s.titre, s.description, s.prix_min, s.prix_max]
    );
  }

  const slug = p.nomCommercial
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

  p.images.forEach((legende, i) => {
    const url = creerImage(
      `${slug}-${i + 1}.svg`,
      p.nomCommercial,
      `${p.ville} · ${p.categorie}`,
      p.couleurs[0],
      p.couleurs[1]
    );
    run(
      'INSERT INTO medias (prestataire_id, type, url, legende) VALUES (?, ?, ?, ?)',
      [pid, 'photo', url, legende]
    );
  });
}

// 4) Disponibilites : les 30 prochains jours pour chaque prestataire ----
//    (certains jours sont marques "occupe" pour montrer les 2 statuts)
const aujourdhui = new Date();
for (const p of prestataires) {
  const pid = prestataireId[p.nomCommercial];
  for (let i = 0; i < 30; i++) {
    const d = new Date(aujourdhui);
    d.setDate(aujourdhui.getDate() + i);
    const iso = d.toISOString().slice(0, 10);
    run(
      'INSERT INTO disponibilites (prestataire_id, date_dispo, statut) VALUES (?, ?, ?)',
      [pid, iso, i % 7 === 5 ? 'occupe' : 'libre']
    );
  }
}

// 5) Reservations terminees + avis verifiees --------------------------
//    (un avis n'est possible qu'apres une reservation terminee : 4.6)
const reservations = [
  { prestataire: 'Salle El Andalous', service: 0, date: '2026-06-20', montant: 12000, note: 5,
    commentaire: 'Salle magnifique et très spacieuse, le personnel était aux petits soins. Je recommande pour un mariage à Meknès.' },
  { prestataire: 'Studio Nour Photo', service: 0, date: '2026-05-16', montant: 5000, note: 5,
    commentaire: 'Photos superbes et livrées dans les délais. Yassine est discret et très professionnel toute la journée.' },
  { prestataire: 'Maison Zellige Déco', service: 0, date: '2026-07-04', montant: 9000, note: 4,
    commentaire: 'Décoration très réussie, le chemin de table était parfait. Petit retard le matin mais résultat au top.' },
  { prestataire: "Pâtisserie El Mordjane", service: 0, date: '2026-04-12', montant: 2000, note: 4,
    commentaire: 'Pâtisseries fraîches et délicieuses, nos invités ont tout terminé. Livraison à l\'heure.' },
];

for (const r of reservations) {
  const service = one(
    'SELECT id FROM services WHERE prestataire_id = ? ORDER BY id LIMIT 1 OFFSET ?',
    [prestataireId[r.prestataire], r.service]
  );
  const reservation = run(
    `INSERT INTO reservations
       (client_id, prestataire_id, service_id, date_evement, statut, montant, message)
     VALUES (?, ?, ?, ?, 'terminee', ?, ?)`,
    [clientId, prestataireId[r.prestataire], service.id, r.date, r.montant,
      'Demande envoyée depuis la plateforme.']
  );
  run(
    'INSERT INTO avis (reservation_id, note, commentaire) VALUES (?, ?, ?)',
    [reservation.lastInsertRowid, r.note, r.commentaire]
  );
}

// ---------------------------------------------------------------------
console.log('Seed termine avec succes !');
console.log(`  - ${categories.length} categories`);
console.log(`  - ${prestataires.length} prestataires (16 images SVG creees)`);
console.log(`  - ${reservations.length} reservations + avis verifiees`);
console.log('');
console.log('Comptes de demonstration :');
console.log(`  Admin       ${config.seed.adminEmail}        / ${config.seed.adminPassword}`);
console.log(`  Client      ${config.seed.clientEmail}   / ${config.seed.clientPassword}`);
console.log(`  Prestataire (x8) contact@...       / ${config.seed.providerPassword}`);
console.log('');
console.log('ATTENTION : ces mots de passe sont destines a la DEMO uniquement.');

// Fermeture propre (utile quand on lance "npm run seed" seul)
db.close();
