"use client";
/**
 * Détail d'une catégorie, avec transition partagée : la carte de l'enveloppe
 * s'agrandit jusqu'au détail (même `layoutId` que sur l'accueil et la page Enveloppes).
 */
import { useEffect, useState } from "react";
import { AnimatePresence, m } from "motion/react";
import { Plus, X } from "lucide-react";
import type { Enveloppe, Periode } from "@/lib/budget";
import { enregistrerCategorie, useBudget } from "@/lib/store";
import { ouvrirAjout } from "@/lib/ui";
import { lireMontant } from "@/lib/argent";
import { PastilleIcone } from "./Icone";
import { Montant } from "./Montant";
import { Barre, TEXTE_ETAT } from "./ui";
import { LigneOperation } from "./ListeOperations";

export function CarteEnveloppe({ e, onOuvrir }: { e: Enveloppe; onOuvrir: () => void }) {
  return (
    <m.button layoutId={`env-${e.categorie.id}`} onClick={onOuvrir} className="w-full rounded-2xl p-2 text-left hover:bg-surface-forte" style={{ borderRadius: 16 }}>
      <div className="mb-2 flex items-center gap-3">
        <PastilleIcone nom={e.categorie.icone} couleur={e.categorie.couleur} taille="sm" />
        <span className="flex-1 truncate font-medium">{e.categorie.nom}</span>
        <span className="text-sm text-doux">
          <Montant centimes={e.depense} rond /> {e.budget > 0 && <>/ <Montant centimes={e.budget} rond /></>}
        </span>
      </div>
      {e.budget > 0 && (
        <>
          <Barre ratio={e.ratio} etat={e.etat} label={`${e.categorie.nom} : ${Math.round(e.ratio * 100)} % de l'enveloppe, ${TEXTE_ETAT[e.etat]}`} />
          {e.etat !== "ok" && <p className={`mt-1 text-xs font-medium ${e.etat === "depasse" ? "text-depasse" : "text-attention"}`}>{e.etat === "depasse" ? "Enveloppe dépassée" : "Bientôt atteinte"}</p>}
        </>
      )}
    </m.button>
  );
}

export function DetailCategorie({ e, periode, onFermer }: { e: Enveloppe | null; periode: Periode; onFermer: () => void }) {
  const { donnees } = useBudget();
  const [budget, setBudget] = useState("");
  useEffect(() => { if (e) setBudget(e.budget ? String(e.budget / 100).replace(".", ",") : ""); }, [e]);
  useEffect(() => {
    if (!e) return;
    const f = (k: KeyboardEvent) => k.key === "Escape" && onFermer();
    document.addEventListener("keydown", f);
    return () => document.removeEventListener("keydown", f);
  }, [e, onFermer]);

  const ops = e ? donnees.operations.filter((o) => o.categorieId === e.categorie.id && o.date >= periode.debut && o.date < periode.fin).sort((a, b) => b.date.localeCompare(a.date)) : [];

  async function sauverBudget() {
    if (!e) return;
    const v = budget.trim() ? lireMontant(budget) : 0;
    if (v === null || v < 0) return;
    await enregistrerCategorie({ ...e.categorie, budget: v });
  }

  return (
    <AnimatePresence>
      {e && (
        <div className="fixed inset-0 z-50 grid place-items-end sm:place-items-center">
          <m.div className="absolute inset-0 bg-black/50 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onFermer} />
          <m.div
            layoutId={`env-${e.categorie.id}`}
            role="dialog" aria-modal="true" aria-label={e.categorie.nom}
            className="relative max-h-[88dvh] w-full min-w-0 overflow-y-auto border border-bord bg-fond-2 p-5 pb-[calc(env(safe-area-inset-bottom)+20px)] sm:max-w-lg"
            style={{ borderRadius: 28 }}
            transition={{ type: "spring", stiffness: 350, damping: 34 }}
          >
            <div className="mb-4 flex items-center gap-3">
              <PastilleIcone nom={e.categorie.icone} couleur={e.categorie.couleur} taille="lg" />
              <div className="flex-1">
                <h2 className="text-xl font-bold">{e.categorie.nom}</h2>
                <p className="text-doux"><Montant centimes={e.depense} /> dépensés cette période</p>
              </div>
              <button onClick={onFermer} autoFocus className="grid size-10 place-items-center rounded-full bg-surface-forte" aria-label="Fermer"><X className="size-5" aria-hidden /></button>
            </div>
            {e.budget > 0 && (
              <div className="mb-4">
                <Barre ratio={e.ratio} etat={e.etat} label={`${Math.round(e.ratio * 100)} % de l'enveloppe, ${TEXTE_ETAT[e.etat]}`} />
                <p className="mt-2 text-sm text-doux">
                  {e.depense <= e.budget ? <>Il reste <strong className="text-texte"><Montant centimes={e.budget - e.depense} /></strong> dans cette enveloppe.</> : <>L&apos;enveloppe est dépassée de <strong className="text-depasse"><Montant centimes={e.depense - e.budget} /></strong>. Ce n&apos;est pas grave : on ajuste le mois prochain.</>}
                </p>
              </div>
            )}
            <form className="mb-4 flex items-end gap-2" onSubmit={(ev) => { ev.preventDefault(); sauverBudget(); }}>
              <label className="grid flex-1 gap-1 text-sm"><span className="text-doux">Enveloppe mensuelle (€)</span>
                <input className="champ chiffres" inputMode="decimal" value={budget} onChange={(x) => setBudget(x.target.value)} placeholder="Pas d'enveloppe" />
              </label>
              <button className="bouton bouton-second">Enregistrer</button>
            </form>
            <button onClick={() => { onFermer(); ouvrirAjout("depense", e.categorie.id); }} className="bouton bouton-principal mb-4 w-full"><Plus className="size-5" aria-hidden /> Ajouter dans {e.categorie.nom}</button>
            {ops.length ? <ul>{ops.map((o) => <LigneOperation key={o.id} o={o} />)}</ul> : <p className="py-6 text-center text-doux">Aucune dépense dans cette catégorie pour l&apos;instant.</p>}
          </m.div>
        </div>
      )}
    </AnimatePresence>
  );
}
