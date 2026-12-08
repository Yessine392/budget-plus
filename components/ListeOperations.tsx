"use client";
/** Ligne d'opération réutilisable (accueil, liste, détail de catégorie). */
import { m } from "motion/react";
import type { Operation } from "@/lib/types";
import { useBudget } from "@/lib/store";
import { modifierOperation } from "@/lib/ui";
import { texteJourCourt } from "@/lib/dates";
import { PastilleIcone } from "./Icone";
import { Montant } from "./Montant";
import { Repeat } from "lucide-react";

export function LigneOperation({ o, date = true }: { o: Operation; date?: boolean }) {
  const { donnees } = useBudget();
  const c = donnees.categories.find((x) => x.id === o.categorieId);
  const compte = donnees.comptes.length > 2 ? donnees.comptes.find((x) => x.id === o.compteId)?.nom : null;
  return (
    <li>
      <m.button layout="position" onClick={() => modifierOperation(o)} className="flex w-full items-center gap-3 rounded-2xl px-2 py-2.5 text-left hover:bg-surface-forte">
        <PastilleIcone nom={c?.icone ?? "CircleEllipsis"} couleur={c?.couleur ?? "#94A3B8"} />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{o.libelle || c?.nom}</span>
          <span className="flex items-center gap-1 truncate text-sm text-doux">
            {o.source === "recurrence" && <Repeat className="size-3.5" aria-label="récurrente" />}
            {[c?.nom, date ? texteJourCourt(o.date) : null, compte, o.note].filter(Boolean).join(" · ")}
          </span>
        </span>
        <Montant centimes={o.montant} signe colore className="font-semibold" />
      </m.button>
    </li>
  );
}
