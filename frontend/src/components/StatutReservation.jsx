// ------------------------------------------------------------------
// StatutReservation.jsx  -  Badge colore du statut d'une reservation
// Utilise par "Mes reservations" (client) et "Demandes recues"
// (prestataire) pour garder les memes couleurs des deux cotes.
// ------------------------------------------------------------------

/** Libelle francais + couleur pour chaque statut du cycle de vie. */
export const STATUTS = {
  en_attente: { label: 'En attente', classe: 'bg-amber-100 text-amber-800' },
  acceptee: { label: 'Acceptée', classe: 'bg-emerald-100 text-emerald-800' },
  refusee: { label: 'Refusée', classe: 'bg-red-100 text-red-700' },
  terminee: { label: 'Terminée', classe: 'bg-primary/10 text-primary' },
  annulee: { label: 'Annulée', classe: 'bg-ink/10 text-ink/60' },
};

export default function StatutReservation({ statut }) {
  const s = STATUTS[statut] || STATUTS.en_attente;
  return (
    <span className={`inline-block shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${s.classe}`}>
      {s.label}
    </span>
  );
}
