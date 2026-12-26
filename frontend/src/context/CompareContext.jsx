// ------------------------------------------------------------------
// CompareContext.jsx  -  Phase 5 : selektion des prestataires a comparer
//
// Le comparateur accepte 2 ou 3 fiches. La selection vit dans un
// contexte React (partagee par toutes les pages) et est memorisee dans
// le localStorage pour survivre a un rechargement de la page.
//
// On stocke { id, nom } : l'id sert a l'API, le nom sert a afficher
// les pastilles dans la barre de comparaison.
// ------------------------------------------------------------------
import { createContext, useContext, useEffect, useState } from 'react';

const CLE_STOCKAGE = 'wedding_compare';
const MAX = 3; // maximum de prestataires compares

const CompareContext = createContext(null);

export function CompareProvider({ children }) {
  // Etat initial : ce qui etait deja dans le navigateur
  const [selection, setSelection] = useState(() => {
    try {
      const brut = JSON.parse(localStorage.getItem(CLE_STOCKAGE) || '[]');
      return Array.isArray(brut)
        ? brut.filter((e) => Number.isInteger(e?.id) && typeof e.nom === 'string')
        : [];
    } catch {
      return [];
    }
  });

  // A chaque changement, on remet le localStorage a jour
  useEffect(() => {
    localStorage.setItem(CLE_STOCKAGE, JSON.stringify(selection));
  }, [selection]);

  /** Ajoute ou retire un prestataire de la selection */
  function basculer(prestataire) {
    setSelection((liste) => {
      if (liste.some((e) => e.id === prestataire.id)) {
        return liste.filter((e) => e.id !== prestataire.id);
      }
      if (liste.length >= MAX) return liste; // plein : on n'ajoute plus
      return [...liste, prestataire];
    });
  }

  function retirer(id) {
    setSelection((liste) => liste.filter((e) => e.id !== id));
  }

  function vider() {
    setSelection([]);
  }

  const valeur = {
    selection,
    MAX,
    estChoisi: (id) => selection.some((e) => e.id === id),
    peutAjouter: selection.length < MAX,
    basculer,
    retirer,
    vider,
  };

  return <CompareContext.Provider value={valeur}>{children}</CompareContext.Provider>;
}

/** Retourne le "panier de comparaison" (ou null si hors provider) */
export function useCompare() {
  return useContext(CompareContext);
}
