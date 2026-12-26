// ------------------------------------------------------------------
// MonProjet.jsx  -  Phase 5 : projet d'evenement du client
// (module 4.4 du cahier des charges — fonctionnalite diferenciante)
//
// Le client cree UN projet (type, date, ville, invites, budget) qui
// sert de tableau de bord :
//   1. les infos de l'evenement (creation / modification)
//   2. le budget reparti par categorie (part suggeree vs engage)
//   3. la liste de taches avec echeances (checklist)
//   4. les prestataires retenus = ses reservations rattachees
// ------------------------------------------------------------------
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';
import StatutReservation from '../components/StatutReservation.jsx';
import { Chargement, MessageErreur, MessageSucces, Vide } from '../components/Etats.jsx';
import { formatPrix, formatDate } from '../lib/format.js';

/** Formulaire "infos de l'evenement" (utilise pour creer ET modifier) */
function FormulaireProjet({ projet, onEnregistre, onAnnule }) {
  const [champs, setChamps] = useState({
    type: projet?.type || 'Mariage',
    date_evement: projet?.date_evement || '',
    ville: projet?.ville || '',
    nb_invites: projet?.nb_invites ?? '',
    budget: projet?.budget ?? '',
  });
  const [erreur, setErreur] = useState(null);
  const [occupe, setOccupe] = useState(false);

  function maj(champ, valeur) {
    setChamps((c) => ({ ...c, [champ]: valeur }));
  }

  async function envoyer(e) {
    e.preventDefault();
    setErreur(null);
    setOccupe(true);
    try {
      // POST = creation, PUT = modification
      const reponse = await api('/api/projet', {
        method: projet ? 'PUT' : 'POST',
        body: champs,
      });
      onEnregistre(reponse.projet);
    } catch (e2) {
      setErreur(e2.message);
    } finally {
      setOccupe(false);
    }
  }

  const classe =
    'mt-1 w-full rounded-lg border border-black/10 bg-white px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20';

  return (
    <form onSubmit={envoyer} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
      <h2 className="font-display text-xl font-bold text-ink">
        {projet ? "Modifier l'événement" : "Créer mon projet d'événement"}
      </h2>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-semibold text-ink/70">
          Type d'événement *
          <select
            value={champs.type}
            onChange={(e) => maj('type', e.target.value)}
            className={classe}
          >
            {['Mariage', 'Fiançailles', 'Anniversaire', 'Naissance', 'Autre'].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>

        <label className="text-sm font-semibold text-ink/70">
          Date prévue
          <input
            type="date"
            value={champs.date_evement}
            onChange={(e) => maj('date_evement', e.target.value)}
            className={classe}
          />
        </label>

        <label className="text-sm font-semibold text-ink/70">
          Ville
          <input
            type="text"
            value={champs.ville}
            onChange={(e) => maj('ville', e.target.value)}
            placeholder="Casablanca"
            maxLength={100}
            className={classe}
          />
        </label>

        <label className="text-sm font-semibold text-ink/70">
          Nombre d'invités
          <input
            type="number"
            min="0"
            value={champs.nb_invites}
            onChange={(e) => maj('nb_invites', e.target.value)}
            placeholder="250"
            className={classe}
          />
        </label>

        <label className="text-sm font-semibold text-ink/70 sm:col-span-2">
          Budget global (MAD)
          <input
            type="number"
            min="0"
            step="100"
            value={champs.budget}
            onChange={(e) => maj('budget', e.target.value)}
            placeholder="120000"
            className={classe}
          />
          <span className="mt-1 block text-xs font-normal text-ink/50">
            Sert à calculer la répartition suggérée par catégorie.
          </span>
        </label>
      </div>

      {erreur && (
        <div className="mt-4">
          <MessageErreur message={erreur} />
        </div>
      )}

      <div className="mt-5 flex gap-3">
        <button
          type="submit"
          disabled={occupe}
          className="rounded-lg bg-primary px-5 py-2.5 text-sm font-bold text-white hover:bg-primary-dark disabled:opacity-50"
        >
          {occupe ? 'Enregistrement…' : projet ? 'Enregistrer' : 'Créer le projet'}
        </button>
        {onAnnule && (
          <button
            type="button"
            onClick={onAnnule}
            className="rounded-lg border border-black/10 px-5 py-2.5 text-sm font-semibold text-ink/60 hover:bg-black/5"
          >
            Annuler
          </button>
        )}
      </div>
    </form>
  );
}

/** Une tache de la checklist */
function LigneTache({ tache, onMaj, onSupprimer }) {
  const etats = [
    { v: 'a_faire', l: 'À faire', c: 'bg-ink/10 text-ink/70' },
    { v: 'en_cours', l: 'En cours', c: 'bg-gold/20 text-gold-dark' },
    { v: 'terminee', l: 'Terminée', c: 'bg-leaf/15 text-leaf' },
  ];
  const actuel = etats.find((e) => e.v === tache.etat) || etats[0];

  return (
    <li className="flex flex-wrap items-center gap-3 rounded-xl bg-white px-4 py-3 ring-1 ring-black/5">
      <input
        type="checkbox"
        checked={tache.etat === 'terminee'}
        onChange={(e) => onMaj(tache, e.target.checked ? 'terminee' : 'a_faire')}
        className="h-5 w-5 shrink-0 accent-[#7a1f3d]"
        aria-label={`Terminer "${tache.titre}"`}
      />
      <span
        className={`flex-1 text-sm ${
          tache.etat === 'terminee' ? 'text-ink/40 line-through' : 'text-ink'
        }`}
      >
        {tache.titre}
      </span>

      {tache.echeance && (
        <span className="text-xs text-ink/50">📅 {formatDate(tache.echeance)}</span>
      )}

      <select
        value={tache.etat}
        onChange={(e) => onMaj(tache, e.target.value)}
        className={`rounded-full px-2.5 py-1 text-xs font-bold ${actuel.c}`}
        aria-label="État de la tâche"
      >
        {etats.map((e) => (
          <option key={e.v} value={e.v}>
            {e.l}
          </option>
        ))}
      </select>

      <button
        type="button"
        onClick={() => onSupprimer(tache)}
        aria-label={`Supprimer "${tache.titre}"`}
        className="text-sm text-ink/40 hover:text-red-600"
      >
        🗑
      </button>
    </li>
  );
}

export default function MonProjet() {
  const [projet, setProjet] = useState(null);
  const [taches, setTaches] = useState([]);
  const [retenues, setRetenues] = useState([]); // reservations rattachees
  const [autres, setAutres] = useState([]); // reservations a rattacher
  const [budget, setBudget] = useState(null);

  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState(null);
  const [succes, setSucces] = useState(null);
  const [edition, setEdition] = useState(false); // formulaire de modification ouvert

  const [nouvelleTache, setNouvelleTache] = useState({ titre: '', echeance: '' });

  /** Recharge le projet + mes reservations (un seul endroit) */
  const recharger = useCallback(async () => {
    const [p, r] = await Promise.all([api('/api/projet'), api('/api/reservations')]);
    setProjet(p.projet);
    setTaches(p.taches || []);
    setRetenues(p.reservations || []);
    setBudget(p.budget);

    // Mes reservations rattachees = celles du projet
    const idsRetenues = new Set((p.reservations || []).map((x) => x.id));
    setAutres(
      (r.reservations || []).filter(
        (x) => !idsRetenues.has(x.id) && !['annulee', 'refusee'].includes(x.statut)
      )
    );
  }, []);

  useEffect(() => {
    recharger()
      .catch((e) => setErreur(e.message))
      .finally(() => setChargement(false));
  }, [recharger]);

  /** Petit message vert qui disparait tout seul */
  function dire(texte) {
    setSucces(texte);
    setTimeout(() => setSucces(null), 3500);
  }

  // ---------------- Chargement ----------------
  if (chargement) return <Chargement texte="Chargement de votre projet…" />;

  // ---------------- Pas encore de projet ----------------
  if (!projet) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        {erreur && <div className="mb-6"><MessageErreur message={erreur} /></div>}
        <div className="mb-6 text-center">
          <h1 className="font-display text-3xl font-bold text-ink">Mon projet d'événement</h1>
          <p className="mt-2 text-sm text-ink/60">
            Créez votre projet pour suivre votre budget, vos tâches et vos prestataires au même
            endroit.
          </p>
        </div>
        <FormulaireProjet
          onEnregistre={async () => {
            await recharger();
            setEdition(false);
            dire('Projet créé !');
          }}
        />
      </div>
    );
  }

  // ---------------- Projet existant ----------------
  const terminees = taches.filter((t) => t.etat === 'terminee').length;
  const progression = taches.length ? Math.round((terminees / taches.length) * 100) : 0;

  async function ajouterTache(e) {
    e.preventDefault();
    if (!nouvelleTache.titre.trim()) return;
    try {
      await api('/api/projet/taches', { method: 'POST', body: nouvelleTache });
      setNouvelleTache({ titre: '', echeance: '' });
      await recharger();
    } catch (e2) {
      setErreur(e2.message);
    }
  }

  async function majTache(tache, etat) {
    try {
      await api(`/api/projet/taches/${tache.id}`, { method: 'PUT', body: { etat } });
      await recharger();
    } catch (e2) {
      setErreur(e2.message);
    }
  }

  async function supprimerTache(tache) {
    try {
      await api(`/api/projet/taches/${tache.id}`, { method: 'DELETE' });
      await recharger();
    } catch (e2) {
      setErreur(e2.message);
    }
  }

  async function rattacher(reservation) {
    try {
      await api(`/api/projet/reservations/${reservation.id}`, { method: 'POST' });
      await recharger();
      dire('Prestataire ajouté au projet.');
    } catch (e2) {
      setErreur(e2.message);
    }
  }

  async function detacher(reservation) {
    try {
      await api(`/api/projet/reservations/${reservation.id}`, { method: 'DELETE' });
      await recharger();
    } catch (e2) {
      setErreur(e2.message);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      {/* -------- Entête -------- */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-primary to-ink p-6 text-white sm:p-8">
        <div className="zellige absolute inset-0" aria-hidden="true" />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-gold-light">
              Projet d'événement
            </p>
            <h1 className="mt-1 font-display text-3xl font-bold">{projet.type}</h1>
            <p className="mt-2 text-sm text-white/80">
              {[projet.date_evement && `📅 ${formatDate(projet.date_evement)}`,
                projet.ville && `📍 ${projet.ville}`,
                projet.nb_invites != null && `👥 ${projet.nb_invites} invités`,
              ]
                .filter(Boolean)
                .join('  ·  ') || 'Renseignez la date et la ville pour avancer.'}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs uppercase tracking-wide text-white/60">Budget global</p>
            <p className="font-display text-2xl font-bold text-gold-light">
              {formatPrix(projet.budget)}
            </p>
            <button
              type="button"
              onClick={() => setEdition((o) => !o)}
              className="mt-2 rounded-lg border border-white/40 px-3 py-1.5 text-xs font-bold hover:bg-white hover:text-primary"
            >
              {edition ? 'Fermer' : 'Modifier'}
            </button>
          </div>
        </div>
      </div>

      {/* -------- Formulaire de modification -------- */}
      {edition && (
        <div className="mt-6">
          <FormulaireProjet
            projet={projet}
            onAnnule={() => setEdition(false)}
            onEnregistre={async () => {
              await recharger();
              setEdition(false);
              dire('Projet mis à jour.');
            }}
          />
        </div>
      )}

      {erreur && <div className="mt-6"><MessageErreur message={erreur} /></div>}
      {succes && <div className="mt-6"><MessageSucces message={succes} /></div>}

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        {/* ============ BUDGET ============ */}
        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
          <h2 className="font-display text-xl font-bold text-ink">💰 Budget par catégorie</h2>
          <p className="mt-1 text-xs text-ink/55">
            Répartition suggérée du budget, et ce qui est déjà engagé via vos demandes acceptées.
          </p>

          {budget && (
            <>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs uppercase tracking-wide text-ink/45">
                      <th className="py-2">Catégorie</th>
                      <th className="py-2 text-right">Suggéré</th>
                      <th className="py-2 text-right">Engagé</th>
                    </tr>
                  </thead>
                  <tbody>
                    {budget.lignes
                      .filter((l) => l.suggeré || l.engage)
                      .map((l) => {
                        const depasse = l.engage > (l.suggeré || 0);
                        return (
                          <tr key={l.categorie} className="border-t border-black/5">
                            <td className="py-2.5 text-ink/75">{l.categorie}</td>
                            <td className="py-2.5 text-right text-ink/55">
                              {formatPrix(l.suggeré)}
                            </td>
                            <td
                              className={`py-2.5 text-right font-semibold ${
                                depasse ? 'text-red-600' : 'text-leaf'
                              }`}
                            >
                              {formatPrix(l.engage)}
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-black/10 text-sm">
                      <td className="py-2.5 font-bold text-ink">Total engagé</td>
                      <td />
                      <td className="py-2.5 text-right font-bold text-ink">
                        {formatPrix(budget.totalEngage)}
                      </td>
                    </tr>
                    <tr>
                      <td className="font-bold text-primary">Reste</td>
                      <td />
                      <td
                        className={`text-right font-bold ${
                          budget.reste < 0 ? 'text-red-600' : 'text-primary'
                        }`}
                      >
                        {formatPrix(budget.reste)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* Barre de progression du budget */}
              {projet.budget > 0 && (
                <div className="mt-4">
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/10">
                    <div
                      className={`h-full rounded-full transition-all ${
                        budget.totalEngage > projet.budget ? 'bg-red-500' : 'bg-primary'
                      }`}
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round((budget.totalEngage / projet.budget) * 100)
                        )}%`,
                      }}
                    />
                  </div>
                  <p className="mt-1 text-xs text-ink/50">
                    {Math.round((budget.totalEngage / projet.budget) * 100)}% du budget utilisé
                  </p>
                </div>
              )}
            </>
          )}
        </section>

        {/* ============ TACHES ============ */}
        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="font-display text-xl font-bold text-ink">✅ Ma checklist</h2>
            <span className="text-xs font-semibold text-ink/50">
              {terminees}/{taches.length} terminées
            </span>
          </div>

          {/* Barre de progression des taches */}
          <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-black/10">
            <div
              className="h-full rounded-full bg-leaf transition-all"
              style={{ width: `${progression}%` }}
            />
          </div>

          {/* Ajouter une tache */}
          <form onSubmit={ajouterTache} className="mt-4 flex flex-wrap gap-2">
            <input
              type="text"
              value={nouvelleTache.titre}
              onChange={(e) => setNouvelleTache((t) => ({ ...t, titre: e.target.value }))}
              placeholder="Ex. : réserver la salle…"
              maxLength={200}
              className="min-w-0 flex-1 rounded-lg border border-black/10 px-3 py-2 text-sm outline-none focus:border-primary"
            />
            <input
              type="date"
              value={nouvelleTache.echeance}
              onChange={(e) => setNouvelleTache((t) => ({ ...t, echeance: e.target.value }))}
              className="rounded-lg border border-black/10 px-2 py-2 text-sm outline-none focus:border-primary"
              aria-label="Échéance"
            />
            <button
              type="submit"
              className="rounded-lg bg-primary px-4 py-2 text-sm font-bold text-white hover:bg-primary-dark"
            >
              + Ajouter
            </button>
          </form>

          {taches.length === 0 ? (
            <div className="mt-4">
              <Vide titre="Aucune tâche" texte="Ajoutez votre première tâche ci-dessus." />
            </div>
          ) : (
            <ul className="mt-4 space-y-2">
              {taches.map((t) => (
                <LigneTache
                  key={t.id}
                  tache={t}
                  onMaj={majTache}
                  onSupprimer={supprimerTache}
                />
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* ============ PRESTATAIRES RETENUS ============ */}
      <section className="mt-6 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
        <h2 className="font-display text-xl font-bold text-ink">🤝 Mes prestataires retenus</h2>
        <p className="mt-1 text-xs text-ink/55">
          Rattachez vos demandes au projet pour les suivre ici et dans le calcul du budget.
        </p>

        {retenues.length === 0 ? (
          <div className="mt-4">
            <Vide
              titre="Aucun prestataire rattaché"
              texte="Envoyez une demande depuis l'annuaire, puis ajoutez-la ici."
            />
          </div>
        ) : (
          <ul className="mt-4 space-y-2">
            {retenues.map((r) => (
              <li
                key={r.id}
                className="flex flex-wrap items-center gap-3 rounded-xl bg-cream/70 px-4 py-3 ring-1 ring-black/5"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-ink">{r.nom_commercial}</p>
                  <p className="text-xs text-ink/55">
                    {r.categorie_nom} · {r.date_evement ? formatDate(r.date_evement) : 'date à définir'}
                  </p>
                </div>
                <StatutReservation statut={r.statut} />
                <button
                  type="button"
                  onClick={() => detacher(r)}
                  className="rounded-lg border border-black/10 px-3 py-1.5 text-xs font-semibold text-ink/60 hover:bg-black/5"
                >
                  Retirer
                </button>
              </li>
            ))}
          </ul>
        )}

        {/* Demandes encore rattachables */}
        {autres.length > 0 && (
          <>
            <p className="mt-6 text-xs font-bold uppercase tracking-wide text-ink/45">
              Ajouter une demande
            </p>
            <ul className="mt-2 space-y-2">
              {autres.map((r) => (
                <li
                  key={r.id}
                  className="flex flex-wrap items-center gap-3 rounded-xl px-4 py-3 ring-1 ring-black/5"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink/80">
                      {r.nom_commercial}
                    </p>
                    <p className="text-xs text-ink/50">
                      Demande du {formatDate(r.date_creation)}
                    </p>
                  </div>
                  <StatutReservation statut={r.statut} />
                  <button
                    type="button"
                    onClick={() => rattacher(r)}
                    className="rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-white hover:bg-primary-dark"
                  >
                    + Ajouter
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}

        <div className="mt-6 border-t border-black/5 pt-4">
          <Link
            to="/mes-reservations"
            className="text-sm font-bold text-primary hover:underline"
          >
            Voir toutes mes réservations →
          </Link>
        </div>
      </section>
    </div>
  );
}
