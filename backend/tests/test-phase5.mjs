// ---------------------------------------------------------------------------
// test-phase5.mjs  -  Tests API de la PHASE 5
//   - favoris (ajout / liste / retrait / doublon)
//   - messagerie interne (droits d'acces + envoi)
//   - projet d'evenement (creation, taches, budget, reservation associee)
//   - comparateur (2 a 3 fiches cote a cote)
//
// Lancement :  node test-phase5.mjs   (backend demarre sur :4000)
// ---------------------------------------------------------------------------
const API = 'http://localhost:4000/api';

let total = 0;
let ok = 0;

function check(condition, label) {
  total++;
  if (condition) {
    ok++;
    console.log(`  ok   ${label}`);
  } else {
    console.log(`  FAIL ${label}`);
  }
}

async function appel(route, { methode = 'GET', token, corps } = {}) {
  const entetes = { 'Content-Type': 'application/json' };
  if (token) entetes.Authorization = `Bearer ${token}`;
  const reponse = await fetch(`${API}${route}`, {
    method: methode,
    headers: entetes,
    body: corps ? JSON.stringify(corps) : undefined,
  });
  let donnees = null;
  try {
    donnees = await reponse.json();
  } catch {
    /* reponse sans corps */
  }
  return { statut: reponse.status, donnees };
}

// --- 1. Connexions --------------------------------------------------------
console.log('\n== Connexions ==');
const loginClient = await appel('/auth/login', {
  methode: 'POST',
  corps: { email: 'client@wedding.ma', motDePasse: 'Client2026!' },
});
check(loginClient.statut === 200 && loginClient.donnees.token, 'login client');
const tokenClient = loginClient.donnees?.token;

const loginPresta = await appel('/auth/login', {
  methode: 'POST',
  corps: { email: 'contact@el-andalous.ma', motDePasse: 'Presta2026!' },
});
check(loginPresta.statut === 200 && loginPresta.donnees.token, 'login prestataire');
const tokenPresta = loginPresta.donnees?.token;

const loginAdmin = await appel('/auth/login', {
  methode: 'POST',
  corps: { email: 'admin@wedding.ma', motDePasse: 'Admin2026!' },
});
check(loginAdmin.statut === 200 && loginAdmin.donnees.token, 'login admin');
const tokenAdmin = loginAdmin.donnees?.token;

// --- 2. Liste publique pour trouver des ids ------------------------------
const annuaire = await appel('/prestataires');
const fiches = annuaire.donnees?.prestataires || [];
check(fiches.length >= 2, `annuaire public (${fiches.length} fiches)`);
const [prestaA, prestaB] = fiches;

// --- 3. FAVORIS ----------------------------------------------------------
console.log('\n== Favoris ==');

// on nettoie d'abord (repetition des tests)
for (const f of fiches) {
  await appel(`/favoris/${f.id}`, { methode: 'DELETE', token: tokenClient });
}

const ajoute1 = await appel('/favoris', {
  methode: 'POST',
  token: tokenClient,
  corps: { prestataire_id: prestaA.id },
});
check(ajoute1.statut === 201, 'ajouter aux favoris');

const ajoute2 = await appel('/favoris', {
  methode: 'POST',
  token: tokenClient,
  corps: { prestataire_id: prestaB.id },
});
check(ajoute2.statut === 201, 'ajouter un 2e favori');

const doublon = await appel('/favoris', {
  methode: 'POST',
  token: tokenClient,
  corps: { prestataire_id: prestaA.id },
});
check(doublon.statut === 409, 'doublon refuse (409)');

const liste = await appel('/favoris', { token: tokenClient });
check(liste.statut === 200 && liste.donnees.favoris.length === 2, '2 favoris listes');
check(
  liste.donnees.favoris[0].categorie_nom !== undefined,
  'les favoris contiennent la categorie'
);

const sansDroit = await appel('/favoris', { token: tokenPresta });
check(sansDroit.statut === 403, 'prestataire ne peut pas lister les favoris');

const retire = await appel(`/favoris/${prestaB.id}`, {
  methode: 'DELETE',
  token: tokenClient,
});
check(retire.statut === 200, 'retirer un favori');
const apresRetrait = await appel('/favoris', { token: tokenClient });
check(apresRetrait.donnees.favoris.length === 1, '1 favori apres retrait');

// --- 4. MESSAGERIE -------------------------------------------------------
console.log('\n== Messagerie interne ==');

// on repart d'une reservation existante du client
const mesReservations = await appel('/reservations', { token: tokenClient });
const reservation = mesReservations.donnees?.reservations?.[0];
check(!!reservation, `reservation existante #${reservation?.id}`);

const envoi = await appel('/messages', {
  methode: 'POST',
  token: tokenClient,
  corps: { reservation_id: reservation.id, contenu: 'Bonjour, est-je disponible le 12/09 ?' },
});
check(envoi.statut === 201 && envoi.donnees.message?.id, 'client envoie un message');

const fil = await appel(`/messages?reservation=${reservation.id}`, { token: tokenClient });
check(fil.statut === 200 && fil.donnees.messages.length >= 1, 'client lit le fil');

const filPresta = await appel(`/messages?reservation=${reservation.id}`, {
  token: tokenPresta,
});
check(filPresta.statut === 200, 'prestataire concerne lit le fil');

const filAdmin = await appel(`/messages?reservation=${reservation.id}`, { token: tokenAdmin });
check(filAdmin.statut === 404, 'admin non participant -> 404');

// un AUTRE prestataire (pas celui de la reservation) ne doit pas lire
const autre = await appel('/prestataires');
const autrePrestaLogin = null; // pas de 2e compte prestataire : on teste via l'admin
const filSansAcces = await appel('/messages?reservation=99999', { token: tokenClient });
check(filSansAcces.statut === 404, 'reservation inexistante -> 404');

const vide = await appel('/messages', {
  methode: 'POST',
  token: tokenClient,
  corps: { reservation_id: reservation.id, contenu: '   ' },
});
check(vide.statut === 400, 'message vide refuse (400)');

const sansConnexion = await appel('/messages', {
  methode: 'POST',
  corps: { reservation_id: reservation.id, contenu: 'test' },
});
check(sansConnexion.statut === 401, 'sans token -> 401');

// --- 5. PROJET D'EVENEMENT ----------------------------------------------
console.log('\n== Projet d\'evenement ==');

// nettoyage : pas de route DELETE /projet dans la spec, on le gere en test unique
const avant = await appel('/projet', { token: tokenClient });
check(avant.statut === 200, 'lecture du projet');

let projet = avant.donnees.projet;
if (!projet) {
  const creation = await appel('/projet', {
    methode: 'POST',
    token: tokenClient,
    corps: {
      type: 'Mariage',
      date_evement: '2026-09-12',
      ville: 'Casablanca',
      nb_invites: 250,
      budget: 120000,
    },
  });
  check(creation.statut === 201 && creation.donnees.projet?.id, 'creation du projet');
  projet = creation.donnees.projet;
} else {
  check(true, 'projet deja existant (reutilise)');
}

const dejaExiste = await appel('/projet', {
  methode: 'POST',
  token: tokenClient,
  corps: { type: 'Anniversaire' },
});
check(dejaExiste.statut === 409, '2e projet refuse (409)');

const modification = await appel('/projet', {
  methode: 'PUT',
  token: tokenClient,
  corps: { budget: 150000, ville: 'Rabat' },
});
check(
  modification.statut === 200 &&
    modification.donnees.projet.budget === 150000 &&
    modification.donnees.projet.ville === 'Rabat',
  'modification du projet'
);

const dateInvalide = await appel('/projet', {
  methode: 'PUT',
  token: tokenClient,
  corps: { date_evement: '12/09/2026' },
});
check(dateInvalide.statut === 400, 'date invalide refusee (400)');

// --- Taches ---
const tache1 = await appel('/projet/taches', {
  methode: 'POST',
  token: tokenClient,
  corps: { titre: 'Reserver la salle', echeance: '2026-05-01' },
});
check(tache1.statut === 201 && tache1.donnees.tache?.id, 'ajouter une tache');

const tache2 = await appel('/projet/taches', {
  methode: 'POST',
  token: tokenClient,
  corps: { titre: 'Choisir le photographe' },
});
check(tache2.statut === 201, 'ajouter une 2e tache');

const cochee = await appel(`/projet/taches/${tache1.donnees.tache.id}`, {
  methode: 'PUT',
  token: tokenClient,
  corps: { etat: 'terminee' },
});
check(cochee.statut === 200 && cochee.donnees.tache.etat === 'terminee', 'cocher une tache');

const etatInvalide = await appel(`/projet/taches/${tache1.donnees.tache.id}`, {
  methode: 'PUT',
  token: tokenClient,
  corps: { etat: 'bidon' },
});
check(etatInvalide.statut === 400, 'etat invalide refuse (400)');

const sansProjet = await appel('/projet/taches', {
  methode: 'POST',
  token: tokenPresta,
  corps: { titre: 'test' },
});
check(sansProjet.statut === 403, 'prestataire ne peut pas creer de tache (403)');

// --- Reservation associee au projet ---
const associee = await appel(`/projet/reservations/${reservation.id}`, {
  methode: 'POST',
  token: tokenClient,
});
check(associee.statut === 200, 'associer une reservation au projet');

const detail = await appel('/projet', { token: tokenClient });
check(
  detail.statut === 200 &&
    detail.donnees.reservations.some((r) => r.id === reservation.id),
  'la reservation apparait dans le projet'
);
check(
  Array.isArray(detail.donnees.budget.lignes) && detail.donnees.budget.lignes.length > 0,
  'tableau de bord budget present'
);
check(
  typeof detail.donnees.budget.totalEngage === 'number',
  'montant engage calcule'
);

const autreReservation = await appel('/reservations', { token: tokenClient });
// on prend une demande qui n'est ni annulee ni refusee (elles ne peuvent
// pas etre rattachees a un projet)
const r2 = autreReservation.donnees.reservations.find(
  (r) => r.id !== reservation.id && !['annulee', 'refusee'].includes(r.statut)
);
if (r2) {
  // on l'associe d'abord, puis on la dissocie (sinon rien a dissocier)
  await appel(`/projet/reservations/${r2.id}`, { methode: 'POST', token: tokenClient });
  const dissociation = await appel(`/projet/reservations/${r2.id}`, {
    methode: 'DELETE',
    token: tokenClient,
  });
  check(dissociation.statut === 200, 'dissocier une reservation');
} else {
  check(false, 'dissocier une reservation (2e reservation valide introuvable)');
}

const tacheIntrouvable = await appel('/projet/taches/99999', {
  methode: 'PUT',
  token: tokenClient,
  corps: { etat: 'terminee' },
});
check(tacheIntrouvable.statut === 404, 'tache inexistante -> 404');

// --- 6. COMPARATEUR ------------------------------------------------------
console.log('\n== Comparateur ==');

const ids = fiches.slice(0, 3).map((f) => f.id).join(',');
const comparaison = await appel(`/comparateur?ids=${ids}`);
check(
  comparaison.statut === 200 && comparaison.donnees.prestataires.length >= 2,
  `comparaison de ${comparaison.donnees?.prestataires?.length} fiches`
);
check(
  comparaison.donnees.prestataires.every(
    (p) => 'note_moyenne' in p && 'prix_min' in p && 'ville' in p
),
  'notes / prix / ville presents'
);
check(
  Array.isArray(comparaison.donnees.prestataires[0].services),
  'services de chaque fiche inclus'
);

const tropPeu = await appel(`/comparateur?ids=${fiches[0].id}`);
check(tropPeu.statut === 400, 'moins de 2 ids -> 400');

const inconnu = await appel('/comparateur?ids=1,99999');
check(
  inconnu.statut === 200 && inconnu.donnees.prestataires.length === 1,
  'id inconnu ignore silencieusement'
);

// --- Bilan ---------------------------------------------------------------
console.log(`\n=== BILAN : ${ok}/${total} tests passes ===`);
if (ok !== total) process.exit(1);
