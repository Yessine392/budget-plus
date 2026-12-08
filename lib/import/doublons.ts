/**
 * Préparation de l'import : doublons, rapprochement avec les charges récurrentes déjà comptées,
 * et catégorisation automatique.
 */
import type { Categorie, Operation, Regle } from "../types";
import { categoriser, normaliser } from "../regles";
import { ecartJours } from "../dates";
import type { LigneReleve } from "./types";

export function empreinte(l: LigneReleve): string {
  if (l.idBanque) return "fitid:" + l.idBanque;
  return `${l.date}|${l.montant}|${normaliser(l.libelle)}`;
}

export type StatutLigne = "nouvelle" | "doublon" | "rapprochee";
export type LigneApercu = LigneReleve & { empreinte: string; statut: StatutLigne; categorieId: string; operationRapprochee?: string };

/**
 * - « doublon » : déjà importée (même empreinte). Si le relevé contient vraiment deux opérations identiques
 *   le même jour, on compte : on n'écarte que le nombre déjà présent.
 * - « rapprochee » : correspond à une échéance récurrente déjà comptée automatiquement (même montant, ± 4 jours) :
 *   l'import remplacera cette échéance au lieu de la compter deux fois.
 */
export function preparerImport(lignes: LigneReleve[], existantes: Operation[], compteId: string, regles: Regle[], categories: Categorie[]): LigneApercu[] {
  const dejaLa = new Map<string, number>();
  for (const o of existantes) if (o.empreinte) dejaLa.set(o.empreinte, (dejaLa.get(o.empreinte) ?? 0) + 1);
  const aRapprocher = existantes.filter((o) => o.source === "recurrence" && !o.empreinte && o.compteId === compteId);
  const prises = new Set<string>();

  return lignes.map((l) => {
    const e = empreinte(l);
    const n = dejaLa.get(e) ?? 0;
    if (n > 0) {
      dejaLa.set(e, n - 1);
      return { ...l, empreinte: e, statut: "doublon" as const, categorieId: categoriser(l.libelle, l.montant, regles, categories) };
    }
    const cible = aRapprocher.find((o) => !prises.has(o.id) && o.montant === l.montant && Math.abs(ecartJours(o.date, l.date)) <= 4);
    if (cible) {
      prises.add(cible.id);
      return { ...l, empreinte: e, statut: "rapprochee" as const, categorieId: cible.categorieId, operationRapprochee: cible.id };
    }
    return { ...l, empreinte: e, statut: "nouvelle" as const, categorieId: categoriser(l.libelle, l.montant, regles, categories) };
  });
}
