// ------------------------------------------------------------------
// EspaceCalendrier.jsx  -  Mon calendrier de disponibilites
// Le prestataire clique sur un jour pour basculer libre <-> occupe.
// Ce meme calendrier est affiche en lecture seule sur la fiche publique.
// ------------------------------------------------------------------
import { useEffect, useState } from 'react';
import { api } from '../../lib/api.js';
import Calendrier, { formatISOMois } from '../../components/Calendrier.jsx';
import { Chargement, MessageErreur } from '../../components/Etats.jsx';

export default function EspaceCalendrier() {
  const [mois, setMois] = useState(formatISOMois(new Date()));
  const [disponibilites, setDisponibilites] = useState([]);
  const [erreur, setErreur] = useState(null);
  const [chargement, setChargement] = useState(true);

  useEffect(() => {
    api('/api/espace/disponibilites')
      .then((d) => setDisponibilites(d.disponibilites))
      .catch((e) => setErreur(e.message))
      .finally(() => setChargement(false));
  }, []);

  /** Clic sur un jour : on demande au serveur d'inverser son statut */
  async function basculer(date) {
    setErreur(null);
    try {
      const data = await api('/api/espace/disponibilites', {
        method: 'PUT',
        body: { dates: [date] },
      });
      setDisponibilites(data.disponibilites);
    } catch (e) {
      setErreur(e.message);
    }
  }

  if (chargement) return <Chargement />;

  return (
    <div className="max-w-xl space-y-4">
      <MessageErreur message={erreur} />

      <div className="rounded-2xl bg-white p-4 text-sm text-ink/60 shadow-sm ring-1 ring-black/5">
        <p>
          Cliquez sur un jour pour le marquer comme <b className="text-emerald-600">libre ✓</b> ou{' '}
          <b className="text-red-600">occupé ✕</b>. Les jours non définis sont considérés comme
          non disponibles.
        </p>
      </div>

      <Calendrier
        mois={mois}
        setMois={setMois}
        disponibilites={disponibilites}
        onJourClique={basculer}
      />
    </div>
  );
}
