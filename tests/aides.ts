/** Petites fabriques de données pour les tests. */
import type { Compte, Donnees, Operation, Recurrence } from "@/lib/types";
import { REGLAGES_DEFAUT } from "@/lib/types";
import { CATEGORIES_DEFAUT } from "@/lib/categories";
import { REGLES_DEFAUT } from "@/lib/regles";

export const courant: Compte = { id: "c1", nom: "Compte courant", type: "courant", soldeInitial: 0, dansLeBudget: true, couleur: "#22C1C3", archive: false, creeLe: "2026-01-01" };
export const livret: Compte = { id: "c2", nom: "Livret A", type: "epargne", soldeInitial: 100000, dansLeBudget: false, couleur: "#2BB673", archive: false, creeLe: "2026-01-01" };

let n = 0;
export function op(date: string, montant: number, libelle = "Test", extra: Partial<Operation> = {}): Operation {
  return { id: "o" + ++n, compteId: "c1", date, montant, libelle, categorieId: montant < 0 ? "divers" : "autres-revenus", source: "manuel", creeLe: "", ...extra };
}

export function rec(extra: Partial<Recurrence>): Recurrence {
  return { id: "r" + ++n, libelle: "Récurrence", montant: -1000, categorieId: "abonnements", compteId: "c1", frequence: "mensuelle", prochaine: "2026-12-10", jour: 10, genre: "charge", rappelJours: 2, active: true, debut: "2026-11-28", ...extra };
}

export function donnees(extra: Partial<Donnees> = {}): Donnees {
  return {
    comptes: [courant, livret], operations: [], categories: CATEGORIES_DEFAUT, regles: REGLES_DEFAUT, recurrences: [], objectifs: [],
    reglages: { ...REGLAGES_DEFAUT, jourDePaie: 28, demarre: true }, ...extra,
  };
}
