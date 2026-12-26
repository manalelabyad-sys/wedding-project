// ------------------------------------------------------------------
// favoris.js  -  Phase 5 : favoris partages entre toutes les pages
//
// Probleme resolu : l'annuaire affiche des DOZAINES de cartes, chacune
// avec un bouton "coeur". On ne veut PAS envoyer une requete par carte.
// Solution : un petit cache unique, ecoute par un hook React.
//   - 1 seule requete /api/favoris/ids au premier affichage
//   - quand un coeur change, TOUS les coeurs de la page se mettent a jour
// ------------------------------------------------------------------
import { useEffect, useState } from 'react';
import { api } from './api.js';
import { useAuth } from '../context/AuthContext.jsx';

/** Set d'ids des favoris du client connecte (cache en memoire) */
let ids = new Set();
/** Liste des composants a prevenir quand le cache change */
const ecouteurs = new Set();

function notifier() {
  for (const ajouterEcouteur of ecouteurs) ajouterEcouteur(new Set(ids));
}

/** Recharge le cache depuis l'API (1 seule requete, partagee) */
async function charger() {
  const donnees = await api('/api/favoris/ids');
  ids = new Set(donnees.ids);
  notifier();
}

/**
 * Hook utilise par les boutons "coeur".
 * @returns {{ ids:Set<number>, basculer:(id:number, ajoute:boolean)=>void }}
 */
export function useFavoris() {
  const { user } = useAuth();
  const [liste, setListe] = useState(new Set());

  useEffect(() => {
    // Seul un client a des favoris : pas de requete pour les autres roles
    if (user?.role !== 'client') {
      ids = new Set();
      setListe(new Set());
      return undefined;
    }

    // S'abonner aux changements du cache
    ecouteurs.add(setListe);
    // Premier affichage : on charge (les autres cartes profiteront du cache)
    charger().catch(() => {});

    return () => {
      ecouteurs.delete(setListe);
    };
  }, [user]);

  /** Appelle apres un ajout / retrait reussi : met le cache a jour */
  function basculer(id, ajoute) {
    if (ajoute) ids.add(id);
    else ids.delete(id);
    notifier();
  }

  return { ids: liste, basculer };
}
