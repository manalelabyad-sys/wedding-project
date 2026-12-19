// ------------------------------------------------------------------
// AdminUtilisateurs.jsx  -  Gestion des comptes (module 4.7)
// Liste de tous les comptes + suspension / reactivation.
// Un compte suspendu ne peut plus se connecter (verifie par le serveur).
// ------------------------------------------------------------------
import { useEffect, useState } from 'react';
import { api } from '../../lib/api.js';
import { Chargement, MessageErreur, Vide } from '../../components/Etats.jsx';
import { formatDate } from '../../lib/format.js';

const ROLES = {
  client: { label: 'Client', classe: 'bg-primary/10 text-primary' },
  prestataire: { label: 'Prestataire', classe: 'bg-gold/15 text-gold' },
  admin: { label: 'Admin', classe: 'bg-ink/10 text-ink/70' },
};

export default function AdminUtilisateurs() {
  const [utilisateurs, setUtilisateurs] = useState(null);
  const [erreur, setErreur] = useState(null);

  function charger() {
    api('/api/admin/utilisateurs')
      .then((d) => setUtilisateurs(d.utilisateurs))
      .catch((e) => setErreur(e.message));
  }

  useEffect(charger, []);

  async function changerStatut(u) {
    const nouveau = u.statut === 'suspendu' ? 'actif' : 'suspendu';
    const texte = nouveau === 'suspendu'
      ? `Suspendre le compte de ${u.nom} ?`
      : `Réactiver le compte de ${u.nom} ?`;
    if (!window.confirm(texte)) return;

    setErreur(null);
    try {
      await api(`/api/admin/utilisateurs/${u.id}/statut`, {
        method: 'POST',
        body: { statut: nouveau },
      });
      charger();
    } catch (err) {
      setErreur(err.message);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-xl font-bold">Comptes utilisateurs</h2>
        <p className="text-sm text-ink/60">
          Un compte suspendu ne peut plus se connecter ni envoyer de demandes.
        </p>
      </div>

      {erreur && <MessageErreur message={erreur} />}
      {!utilisateurs && !erreur && <Chargement />}
      {utilisateurs?.length === 0 && <Vide titre="Aucun compte" />}

      <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-black/5">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-black/10 bg-cream text-xs uppercase tracking-wide text-ink/50">
            <tr>
              <th className="px-4 py-3">Nom</th>
              <th className="px-4 py-3">E-mail</th>
              <th className="px-4 py-3">Rôle</th>
              <th className="px-4 py-3">Inscrit le</th>
              <th className="px-4 py-3">État</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/5">
            {utilisateurs?.map((u) => {
              const role = ROLES[u.role] || ROLES.client;
              return (
                <tr key={u.id} className={u.statut === 'suspendu' ? 'opacity-60' : ''}>
                  <td className="px-4 py-3 font-semibold">{u.nom}</td>
                  <td className="px-4 py-3 text-ink/60">{u.email}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${role.classe}`}>
                      {role.label}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-ink/60">{formatDate(u.date_creation)}</td>
                  <td className="px-4 py-3">
                    {u.statut === 'suspendu' ? (
                      <span className="text-xs font-bold text-red-600">Suspendu</span>
                    ) : (
                      <span className="text-xs font-bold text-emerald-700">Actif</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {/* L'admin ne peut pas se suspendre lui-meme */}
                    {u.role !== 'admin' && (
                      <button
                        onClick={() => changerStatut(u)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                          u.statut === 'suspendu'
                            ? 'border-emerald-300 text-emerald-700 hover:bg-emerald-50'
                            : 'border-red-200 text-red-600 hover:bg-red-50'
                        }`}
                      >
                        {u.statut === 'suspendu' ? 'Réactiver' : 'Suspendre'}
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
