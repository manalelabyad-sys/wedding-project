// Tests Phase 4 : espace administrateur — Node, sans PowerShell
const API = 'http://localhost:4000';
let echecs = 0;

async function appel(nom, methode, url, { token, corps, attendu } = {}) {
  const entetes = { 'Content-Type': 'application/json' };
  if (token) entetes.Authorization = `Bearer ${token}`;
  const res = await fetch(API + url, {
    method: methode || 'GET',
    headers: entetes,
    body: corps ? JSON.stringify(corps) : undefined,
  });
  let data = null;
  try { data = await res.json(); } catch {}
  const ok = res.status === attendu;
  if (!ok) echecs++;
  console.log(`${ok ? 'OK ' : 'ECHEC'} [${res.status}/${attendu}] ${nom}`);
  if (!ok) console.log('     ->', JSON.stringify(data));
  return data;
}

async function connexion(email, mdp) {
  const d = await appel('login ' + email, 'POST', '/api/auth/login', {
    corps: { email, motDePasse: mdp }, attendu: 200,
  });
  return d?.token;
}

const main = async () => {
  const tokenAdmin = await connexion('admin@wedding.ma', 'Admin2026!');
  const tokenClient = await connexion('client@wedding.ma', 'Client2026!');
  const tokenPresta = await connexion('contact@el-andalous.ma', 'Presta2026!');
  console.log('tokens:', tokenAdmin ? 'admin OK' : 'admin MANQUANT');

  // 0. Garde de role
  await appel('client sur /api/admin -> 403', 'GET', '/api/admin/resume', {
    token: tokenClient, attendu: 403,
  });
  await appel('prestataire sur /api/admin -> 403', 'GET', '/api/admin/resume', {
    token: tokenPresta, attendu: 403,
  });
  await appel('sans jeton -> 401', 'GET', '/api/admin/resume', { attendu: 401 });

  // 1. Tableau de bord
  const resume = await appel('GET resume -> 200', 'GET', '/api/admin/resume', {
    token: tokenAdmin, attendu: 200,
  });
  console.log('     comptes =', JSON.stringify(resume?.comptes),
              '| prestas =', JSON.stringify(resume?.prestas),
              '| top =', (resume?.topCategories || []).map((c) => c.nom).join(','));

  // 2. Inscription d'un NOUVEAU prestataire (il arrive "en_attente")
  const mail = `test-${Date.now()}@exemple.ma`;
  await appel('register presta -> 201', 'POST', '/api/auth/register', {
    corps: {
      nom: 'Test A Valider', email: mail, motDePasse: 'Motdepasse1!', role: 'prestataire',
      nomCommercial: 'Salle Test', categorieId: 1, ville: 'Fès',
    },
    attendu: 201,
  });

  // 3. Liste des inscriptions en attente -> il doit y etre
  const attente = await appel('GET prestataires?statut=en_attente -> 200', 'GET',
    '/api/admin/prestataires?statut=en_attente', { token: tokenAdmin, attendu: 200 });
  const nouveau = (attente?.prestataires || []).find((p) => p.email === mail);
  if (!nouveau) echecs++;
  console.log(`${nouveau ? 'OK ' : 'ECHEC'} nouveau prestataire present en attente (id=${nouveau?.id})`);

  // 4. Validation -> visible publiquement apres
  await appel('valider presta -> 200', 'POST', `/api/admin/prestataires/${nouveau.id}/statut`, {
    token: tokenAdmin, corps: { statut: 'valide' }, attendu: 200,
  });
  const list2 = await appel('GET prestataires?statut=valide -> 200', 'GET',
    '/api/admin/prestataires?statut=valide', { token: tokenAdmin, attendu: 200 });
  const vu = (list2?.prestataires || []).some((p) => p.id === nouveau.id);
  if (!vu) echecs++;
  console.log(`${vu ? 'OK ' : 'ECHEC'} presta valide visible dans la liste`);

  // 5. Categories : CRUD
  const cat = await appel('POST categorie -> 201', 'POST', '/api/admin/categories', {
    token: tokenAdmin, corps: { nom: `Test Cat ${Date.now()}`, icone: '🧪' }, attendu: 201,
  });
  await appel('POST meme nom -> 409', 'POST', '/api/admin/categories', {
    token: tokenAdmin, corps: { nom: cat.categorie.nom }, attendu: 409,
  });
  await appel('PUT categorie -> 200', 'PUT', `/api/admin/categories/${cat.categorie.id}`, {
    token: tokenAdmin, corps: { icone: '✅' }, attendu: 200,
  });
  await appel('DELETE categorie vide -> 200', 'DELETE', `/api/admin/categories/${cat.categorie.id}`, {
    token: tokenAdmin, attendu: 200,
  });
  await appel('DELETE categorie utilisee -> 409', 'DELETE', '/api/admin/categories/1', {
    token: tokenAdmin, attendu: 409,
  });

  // 6. Utilisateurs : liste + suspension (pas de soi-meme)
  const users = await appel('GET utilisateurs -> 200', 'GET', '/api/admin/utilisateurs', {
    token: tokenAdmin, attendu: 200,
  });
  console.log('     nb comptes =', users?.utilisateurs?.length);
  const cible = users?.utilisateurs?.find((u) => u.email === mail);
  await appel('suspendre soi-meme -> 400', 'POST', `/api/admin/utilisateurs/${users.utilisateurs.find((u) => u.role === 'admin').id}/statut`, {
    token: tokenAdmin, corps: { statut: 'suspendu' }, attendu: 400,
  });
  await appel('suspendre un client -> 200', 'POST', `/api/admin/utilisateurs/${cible.id}/statut`, {
    token: tokenAdmin, corps: { statut: 'suspendu' }, attendu: 200,
  });
  await appel('reactiver -> 200', 'POST', `/api/admin/utilisateurs/${cible.id}/statut`, {
    token: tokenAdmin, corps: { statut: 'actif' }, attendu: 200,
  });

  // 7. Avis : liste + masquer -> plus visible publiquement
  const avisList = await appel('GET avis -> 200', 'GET', '/api/admin/avis', {
    token: tokenAdmin, attendu: 200,
  });
  const premierAvis = avisList?.avis?.[0];
  console.log('     nb avis =', avisList?.avis?.length);
  await appel('masquer avis -> 200', 'POST', `/api/admin/avis/${premierAvis.id}/statut`, {
    token: tokenAdmin, corps: { statut_moderation: 'masque' }, attendu: 200,
  });
  const fiche = await appel('fiche publique -> 200', 'GET', `/api/prestataires/${premierAvis.id ? 1 : 1}`, { attendu: 200 });
  const encoreLa = (fiche?.avis || []).some((a) => a.id === premierAvis.id);
  if (encoreLa) echecs++;
  console.log(`${encoreLa ? 'ECHEC' : 'OK '} avis masque n'apparait plus publiquement`);
  await appel('remettre l avis -> 200', 'POST', `/api/admin/avis/${premierAvis.id}/statut`, {
    token: tokenAdmin, corps: { statut_moderation: 'publie' }, attendu: 200,
  });

  console.log(echecs === 0 ? '\n=== TOUS LES TESTS PASSENT ===' : `\n=== ${echecs} ECHEC(S) ===`);
  process.exit(echecs === 0 ? 0 : 1);
};

main();
