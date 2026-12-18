// ------------------------------------------------------------------
// AuthContext.jsx  -  Etat global de l'authentification
// Le jeton + l'utilisateur sont sauvegardes dans le localStorage.
// Au demarrage, on verifie le jeton avec /api/auth/me.
// ------------------------------------------------------------------
import { createContext, useContext, useEffect, useState } from 'react';
import { api, getToken, setToken } from '../lib/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [chargement, setChargement] = useState(true);

  // Verification du jeton au chargement de l'application
  useEffect(() => {
    if (!getToken()) {
      setChargement(false);
      return;
    }
    api('/api/auth/me')
      .then((data) => setUser(data.user))
      .catch(() => setToken(null)) // jeton expire ou invalide
      .finally(() => setChargement(false));
  }, []);

  async function login(email, motDePasse) {
    const data = await api('/api/auth/login', {
      method: 'POST',
      body: { email, motDePasse },
    });
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }

  async function register(payload) {
    const data = await api('/api/auth/register', {
      method: 'POST',
      body: payload,
    });
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }

  function logout() {
    setToken(null);
    setUser(null);
    // On demande aussi au serveur (contrat clair pour la suite)
    api('/api/auth/logout', { method: 'POST', auth: false }).catch(() => {});
  }

  return (
    <AuthContext.Provider value={{ user, chargement, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
