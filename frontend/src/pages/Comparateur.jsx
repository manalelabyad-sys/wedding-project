// ------------------------------------------------------------------
// Comparateur.jsx  -  Phase 5 : comparer 2 ou 3 prestataires
//
// Les ids viennent de l'URL (/comparateur?ids=1,3,5) : on peut donc
// partager le lien. S'il n'y a pas d'URL, on reprend la selection
// memorisee dans CompareContext (les coeurs coches dans l'annuaire).
//
// Regle du cahier des charges : 2 ou 3 fiches cote a cote, avec notes,
// prix, prestations, localisation et disponibilites.
// ------------------------------------------------------------------
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useCompare } from '../context/CompareContext.jsx';
import RatingStars from '../components/RatingStars.jsx';
import { Chargement, MessageErreur, Vide } from '../components/Etats.jsx';
import { formatPrix, formatDate, onImageErreur } from '../lib/format.js';

/** Une ligne du tableau de comparaison */
function Ligne({ libelle, valeurs, forte = false }) {
  return (
    <tr className="border-t border-black/5">
      <th key="libelle" className="w-40 whitespace-nowrap bg-cream/60 px-4 py-3 text-left align-top text-xs font-bold uppercase tracking-wide text-ink/50">
        {libelle}
      </th>
      {valeurs.map((v, i) => (
        <td
          key={i}
          className={`px-4 py-3 align-top text-sm ${forte ? 'font-semibold text-ink' : 'text-ink/75'}`}
        >
          {v}
        </td>
      ))}
    </tr>
  );
}

export default function Comparateur() {
  const [searchParams] = useSearchParams();
  const { selection, vider } = useCompare();

  // ids : URL d'abord, sinon la selection enregistree
  const idsUrl = (searchParams.get('ids') || '')
    .split(',')
    .map((x) => Number(x.trim()))
    .filter(Boolean);
  const ids = idsUrl.length >= 2 ? idsUrl : selection.map((e) => e.id);

  const [prestataires, setPrestataires] = useState(null);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState(null);

  useEffect(() => {
    if (ids.length < 2) {
      setPrestataires(null);
      setChargement(false);
      return undefined;
    }
    let vivant = true;
    setChargement(true);
    setErreur(null);
    api(`/api/comparateur?ids=${ids.join(',')}`)
      .then((d) => vivant && setPrestataires(d.prestataires))
      .catch((e) => vivant && setErreur(e.message))
      .finally(() => vivant && setChargement(false));
    return () => {
      vivant = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids.join(',')]);

  // ---------- Pas encore 2 prestataires choisis ----------
  if (ids.length < 2) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <Vide
          titre="Comparez au moins 2 prestataires"
          texte="Cochez le bouton ⇄ sur les cartes de l'annuaire : vous pouvez en choisir 2 ou 3, puis revenez ici."
        />
        <div className="mt-6 text-center">
          <Link
            to="/prestataires"
            className="rounded-lg bg-primary px-5 py-2.5 text-sm font-bold text-white hover:bg-primary-dark"
          >
            Ouvrir l'annuaire
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      {/* Entête */}
      <div key="entete" className="flex flex-wrap items-end justify-between gap-4">
        <div key="titre">
          <p key="sur" className="text-xs font-bold uppercase tracking-[0.25em] text-gold">
            Aide à la décision
          </p>
          <h1 key="h1" className="mt-1 font-display text-3xl font-bold text-ink">
            Comparateur de prestataires
          </h1>
          <p key="sous" className="mt-1 text-sm text-ink/60">
            {prestataires?.length ?? ids.length} fiches côte à côte — notes, prix, prestations,
            localisation et disponibilités.
          </p>
        </div>
        <button
          key="vider"
          type="button"
          onClick={vider}
          className="rounded-lg border border-black/10 px-4 py-2 text-sm font-semibold text-ink/60 hover:bg-black/5"
        >
          Vider la sélection
        </button>
      </div>

      {chargement && <Chargement key="chargement" texte="Chargement de la comparaison…" />}
      {erreur && (
        <div key="erreur" className="mt-6">
          <MessageErreur message={erreur} />
        </div>
      )}

      {!chargement && !erreur && prestataires && prestataires.length < 2 && (
        <div key="vide" className="mt-6">
          <Vide
            titre="Pas assez de prestataires valides"
            texte="Certains ids ne correspondent pas a des fiches publiees. Revenez a l'annuaire pour en choisir d'autres."
          />
        </div>
      )}

      {/* ---------- TABLEAU DE COMPARAISON ---------- */}
      {!chargement && !erreur && prestataires && prestataires.length >= 2 && (
        <div key="tableau" className="mt-8 overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-black/5">
          <table className="w-full min-w-[640px] border-collapse">
            <thead key="thead">
              <tr>
                <th key="libelle" className="w-40 bg-cream/60 px-4 py-4" />
                {prestataires.map((p) => (
                  <th key={p.id} className="px-4 py-4 text-left align-top">
                    <div key="photo" className="aspect-[3/2] w-full overflow-hidden rounded-xl bg-gradient-to-br from-primary to-ink">
                      <img
                        src={p.photo || '/favicon.svg'}
                        alt={p.nom_commercial}
                        onError={onImageErreur}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <Link
                      key="nom"
                      to={`/prestataires/${p.id}`}
                      className="mt-2 block font-display text-base font-bold text-ink hover:text-primary"
                    >
                      {p.nom_commercial}
                    </Link>
                    <span key="categorie" className="text-xs font-semibold text-primary">
                      {p.categorie_icone} {p.categorie_nom}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>

            <tbody key="tbody">
              {/* Chaque cellule porte une cle : React exige une cle
                  unique pour tout tableau d'elements rendu en liste. */}
              <Ligne
                key="note"
                libelle="Note"
                forte
                valeurs={prestataires.map((p) => (
                  <RatingStars key={p.id} note={p.note_moyenne} nb={p.nb_avis} taille="text-sm" />
                ))}
              />
              <Ligne
                key="prix"
                libelle="À partir de"
                forte
                valeurs={prestataires.map((p) => (
                  <span key={p.id} className="font-display text-base text-primary">
                    {formatPrix(p.prix_min)}
                  </span>
                ))}
              />
              <Ligne
                key="localisation"
                libelle="Localisation"
                valeurs={prestataires.map((p) => (
                  <span key={p.id} className="block">
                    <span key="ville">{`📍 ${p.ville}`}</span>
                    {p.zone ? (
                      <span key="zone" className="block text-xs text-ink/50">
                        {`Zone : ${p.zone}`}
                      </span>
                    ) : null}
                  </span>
                ))}
              />
              <Ligne
                key="disponibilites"
                libelle="Disponibilités"
                valeurs={prestataires.map((p) => {
                  const dates = (p.prochaines_dispos || '')
                    .split(',')
                    .filter(Boolean)
                    .map((d) => formatDate(d));
                  return dates.length ? (
                    <ul key={p.id} className="space-y-0.5 text-xs">
                      {dates.map((d) => (
                        <li key={d}>🟢 {d}</li>
                      ))}
                    </ul>
                  ) : (
                    <span key={p.id} className="text-xs text-ink/40">
                      Aucune date publiee
                    </span>
                  );
                })}
              />
              <Ligne
                key="prestations"
                libelle="Prestations"
                valeurs={prestataires.map((p) =>
                  p.services.length ? (
                    <ul key={p.id} className="space-y-1">
                      {p.services.map((s) => (
                        <li key={s.id} className="flex items-baseline justify-between gap-3">
                          <span key="nom">{s.nom}</span>
                          <span key="prix" className="shrink-0 text-xs font-semibold text-primary">
                            {formatPrix(s.prix_min)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <span key={p.id} className="text-xs text-ink/40">
                      Aucune prestation detaillee
                    </span>
                  )
                )}
              />
              <Ligne
                key="verification"
                libelle="Verification"
                valeurs={prestataires.map((p) =>
                  p.niveau_verification >= 2 ? (
                    <span
                      key={p.id}
                      className="rounded-full bg-leaf/10 px-2.5 py-1 text-xs font-bold text-leaf"
                    >
                      ✓ Compte verifie
                    </span>
                  ) : (
                    <span key={p.id} className="text-xs text-ink/40">
                      Non verifie
                    </span>
                  )
                )}
              />
              <Ligne
                key="description"
                libelle="Description"
                valeurs={prestataires.map((p) => (
                  <span key={p.id} className="line-clamp-4 text-xs leading-relaxed">
                    {p.description || '—'}
                  </span>
                ))}
              />
              <tr key="cta" className="border-t border-black/5">
                <th key="libelle" className="bg-cream/60 px-4 py-4" />
                {prestataires.map((p) => (
                  <td key={p.id} className="px-4 py-4">
                    <Link
                      to={`/prestataires/${p.id}`}
                      className="inline-block rounded-lg bg-primary px-4 py-2 text-sm font-bold text-white hover:bg-primary-dark"
                    >
                      Voir la fiche
                    </Link>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
