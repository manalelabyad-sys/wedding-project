// ------------------------------------------------------------------
// api.js  -  Petit "client" pour appeler l'API REST
//
// Le jeton JWT est conserve dans le localStorage et envoye EXPLICITEMENT
// dans l'en-tete "Authorization". Comme le navigateur ne l'envoie pas
// tout seul (contrairement a un cookie), les attaques CSRF ne
// s'appliquent pas a notre API.
// ------------------------------------------------------------------
const TOKEN_KEY = 'wedding_token';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

/**
 * Appel HTTP generique.
 * @param {string} url      ex. '/api/prestataires'
 * @param {object} options  { method, body, auth }
 */
export async function api(url, options = {}) {
  const { method = 'GET', body, auth = true } = options;

  const headers = { Accept: 'application/json' };

  // FormData => le navigateur genere lui-meme le Content-Type (avec le
  // bon "boundary") ; on ne doit PAS le definir a la main.
  const estFormData = body instanceof FormData;
  if (body !== undefined && !estFormData) headers['Content-Type'] = 'application/json';

  const token = getToken();
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(url, {
      method,
      headers,
      body: body !== undefined ? (estFormData ? body : JSON.stringify(body)) : undefined,
    });
  } catch {
    throw new Error('Impossible de contacter le serveur. Verifiez que le backend est demarre.');
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    /* reponse sans corps JSON */
  }

  if (!res.ok) {
    const erreur = new Error(data?.message || `Erreur ${res.status}`);
    erreur.status = res.status;
    throw erreur;
  }

  return data;
}
