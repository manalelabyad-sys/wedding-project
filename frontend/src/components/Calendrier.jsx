// ------------------------------------------------------------------
// Calendrier.jsx  -  Vue mensuelle des disponibilites (un mois)
//
// Utilise 2 endroits :
//   - espace prestataire : les jours sont CLICABLES (libre <-> occupe)
//   - fiche publique      : lecture seule (juste l'information)
//
// Props :
//   mois           : "2026-06" (AAAA-MM)
//   setMois        : fonction pour changer de mois
//   disponibilites : [{ date_dispo, statut }] (statut: 'libre'|'occupe')
//   onJourClique   : (dateISO) => void   [optionnel : mode edition]
//   lectureSeule   : boolean
// ------------------------------------------------------------------
import { useMemo } from 'react';

const JOURS = ['L', 'M', 'M', 'J', 'V', 'S', 'D']; // lundi -> dimanche
const MOIS_FR = [
  'janvier', 'février', 'mars', 'avril', 'mai', 'juin',
  'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre',
];

/** "2026-06" -> { annee, mois (0-11), nbJours, decalage } */
function infoMois(mois) {
  const [annee, m] = mois.split('-').map(Number);
  const premier = new Date(annee, m - 1, 1);
  const nbJours = new Date(annee, m, 0).getDate();
  // JS : 0 = dimanche. On veut lundi = 0 -> (getDay + 6) % 7
  const decalage = (premier.getDay() + 6) % 7;
  return { annee, mois: m - 1, nbJours, decalage };
}

export function formatISOMois(date) {
  const annee = date.getFullYear();
  const mois = String(date.getMonth() + 1).padStart(2, '0');
  return `${annee}-${mois}`;
}

export default function Calendrier({
  mois,
  setMois,
  disponibilites = [],
  onJourClique,
  lectureSeule = false,
}) {
  const { annee, mois: indexMois, nbJours, decalage } = useMemo(() => infoMois(mois), [mois]);

  // Index rapide : date ISO -> statut
  const statuts = useMemo(() => {
    const map = {};
    for (const d of disponibilites) map[d.date_dispo] = d.statut;
    return map;
  }, [disponibilites]);

  function moisPrecedent() {
    setMois(formatISOMois(new Date(annee, indexMois - 1, 1)));
  }
  function moisSuivant() {
    setMois(formatISOMois(new Date(annee, indexMois + 1, 1)));
  }

  const cases = [];
  for (let i = 0; i < decalage; i++) cases.push(null);
  for (let j = 1; j <= nbJours; j++) {
    cases.push(`${annee}-${String(indexMois + 1).padStart(2, '0')}-${String(j).padStart(2, '0')}`);
  }

  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
      {/* Titre + navigation */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={moisPrecedent}
          className="rounded-lg border border-black/10 px-3 py-1.5 text-sm hover:bg-black/5"
          aria-label="Mois précédent"
        >
          ←
        </button>
        <p className="font-display text-lg font-bold capitalize">
          {MOIS_FR[indexMois]} {annee}
        </p>
        <button
          type="button"
          onClick={moisSuivant}
          className="rounded-lg border border-black/10 px-3 py-1.5 text-sm hover:bg-black/5"
          aria-label="Mois suivant"
        >
          →
        </button>
      </div>

      {/* Jours de la semaine */}
      <div className="mt-4 grid grid-cols-7 gap-1 text-center text-xs font-bold text-ink/40">
        {JOURS.map((j, i) => <span key={i}>{j}</span>)}
      </div>

      {/* Cases des jours */}
      <div className="mt-1 grid grid-cols-7 gap-1">
        {cases.map((date, i) => {
          if (!date) return <span key={`v${i}`} />;

          const statut = statuts[date];
          const jour = Number(date.slice(-2));

          let style = 'bg-cream text-ink/70 border-transparent';
          let fond = '';
          if (statut === 'libre') {
            style = 'border-emerald-200 bg-emerald-50 text-emerald-700';
            fond = '✓';
          } else if (statut === 'occupe') {
            style = 'border-red-200 bg-red-50 text-red-700';
            fond = '✕';
          }

          const cliquable = !lectureSeule && onJourClique;

          return (
            <button
              key={date}
              type="button"
              disabled={!cliquable}
              onClick={() => onJourClique && onJourClique(date)}
              title={
                cliquable
                  ? `${date} — ${statut || 'non défini'} (cliquer pour changer)`
                  : date
              }
              className={`flex aspect-square flex-col items-center justify-center rounded-lg border text-sm transition ${style} ${
                cliquable ? 'cursor-pointer hover:ring-2 hover:ring-primary' : ''
              }`}
            >
              <span className="font-semibold">{jour}</span>
              {fond && <span className="text-[10px] leading-none">{fond}</span>}
            </button>
          );
        })}
      </div>

      {/* Legende */}
      <div className="mt-4 flex flex-wrap gap-4 border-t border-black/5 pt-3 text-xs text-ink/60">
        <span className="flex items-center gap-1">
          <span className="h-3 w-3 rounded-full bg-emerald-400" /> Libre
        </span>
        <span className="flex items-center gap-1">
          <span className="h-3 w-3 rounded-full bg-red-400" /> Occupé
        </span>
        <span className="flex items-center gap-1">
          <span className="h-3 w-3 rounded-full bg-cream ring-1 ring-black/10" /> Non défini
        </span>
        {!lectureSeule && <span className="ml-auto italic">Cliquez un jour pour le changer</span>}
      </div>
    </div>
  );
}
