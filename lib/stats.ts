/** Statistiques : répartition, évolution sur 12 mois, comparaison, plus grosses dépenses. */
import type { Categorie, Operation } from "./types";
import { ajouterMois, moisDe } from "./dates";

/** Les virements vers l'épargne et les objectifs ne sont pas des dépenses de consommation. */
const estDepense = (o: Operation) => o.montant < 0 && o.source !== "objectif" && o.categorieId !== "epargne";

export type Part = { categorie: Categorie; total: number; part: number };

export function repartition(operations: Operation[], categories: Categorie[], mois: string, comptes?: Set<string>): Part[] {
  const parCat = new Map<string, number>();
  let total = 0;
  for (const o of operations) {
    if (!estDepense(o) || moisDe(o.date) !== mois || (comptes && !comptes.has(o.compteId))) continue;
    parCat.set(o.categorieId, (parCat.get(o.categorieId) ?? 0) - o.montant);
    total -= o.montant;
  }
  const parId = new Map(categories.map((c) => [c.id, c]));
  return [...parCat.entries()]
    .map(([id, t]) => ({ categorie: parId.get(id) ?? { id, nom: "Sans catégorie", icone: "CircleEllipsis", couleur: "#94A3B8", sens: "depense" as const, budget: 0, ordre: 999, archive: false }, total: t, part: total ? t / total : 0 }))
    .sort((a, b) => b.total - a.total);
}

export type Mois = { mois: string; depenses: number; revenus: number };

/** Les 12 mois qui finissent par `dernierMois` (inclus), du plus ancien au plus récent. */
export function douzeMois(operations: Operation[], dernierMois: string, comptes?: Set<string>): Mois[] {
  const res: Mois[] = [];
  for (let i = 11; i >= 0; i--) res.push({ mois: ajouterMois(dernierMois + "-01", -i).slice(0, 7), depenses: 0, revenus: 0 });
  const index = new Map(res.map((m, i) => [m.mois, i]));
  for (const o of operations) {
    const i = index.get(moisDe(o.date));
    if (i === undefined || (comptes && !comptes.has(o.compteId))) continue;
    if (estDepense(o)) res[i].depenses -= o.montant;
    else if (o.montant > 0 && o.source !== "objectif") res[i].revenus += o.montant;
  }
  return res;
}

/** Écart de dépenses avec le mois précédent (positif = on a plus dépensé). */
export function comparaison(operations: Operation[], mois: string, comptes?: Set<string>) {
  const [avant, ce] = douzeMois(operations, mois, comptes).slice(-2);
  return { ceMois: ce.depenses, moisPrecedent: avant.depenses, ecart: ce.depenses - avant.depenses };
}

export function plusGrosses(operations: Operation[], mois: string, n = 5, comptes?: Set<string>): Operation[] {
  return operations
    .filter((o) => estDepense(o) && moisDe(o.date) === mois && (!comptes || comptes.has(o.compteId)))
    .sort((a, b) => a.montant - b.montant)
    .slice(0, n);
}
