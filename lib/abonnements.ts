/**
 * Abonnements : coût annuel, et repérage des abonnements « oubliés » :
 * un même libellé, un montant proche, au moins 3 mois différents, et pas encore suivi.
 */
import type { Operation, Recurrence } from "./types";
import { coutAnnuel } from "./recurrences";
import { extraireMotif } from "./regles";
import { ajouterMois, moisDe, type Jour } from "./dates";
import { somme } from "./argent";

export function totalAbonnements(recurrences: Recurrence[]) {
  const abos = recurrences.filter((r) => r.active && r.genre === "abonnement");
  const parAn = somme(abos.map(coutAnnuel));
  return { nombre: abos.length, parAn, parMois: Math.round(parAn / 12) };
}

export type Suggestion = { motif: string; libelle: string; montant: number; jour: number; mois: number; categorieId: string; compteId: string };

export function abonnementsOublies(operations: Operation[], recurrences: Recurrence[], aujourdhui: Jour, ignores: string[] = [], comptesEspeces: string[] = []): Suggestion[] {
  const depuis = ajouterMois(aujourdhui, -6);
  const suivis = new Set(recurrences.map((r) => extraireMotif(r.libelle)).filter(Boolean));
  const groupes = new Map<string, Operation[]>();
  for (const o of operations) {
    if (o.montant >= 0 || o.date < depuis || o.source === "recurrence" || o.source === "objectif" || o.recurrenceId || comptesEspeces.includes(o.compteId)) continue; // pas d'abonnement en espèces
    const motif = extraireMotif(o.libelle);
    if (!motif || suivis.has(motif) || ignores.includes(motif)) continue;
    const liste = groupes.get(motif) ?? [];
    liste.push(o);
    groupes.set(motif, liste);
  }
  const res: Suggestion[] = [];
  for (const [motif, ops] of groupes) {
    const mois = new Set(ops.map((o) => moisDe(o.date)));
    if (mois.size < 3) continue;
    // Montants proches : tous à moins de 10 % de la médiane.
    const montants = ops.map((o) => o.montant).sort((a, b) => a - b);
    const mediane = montants[Math.floor(montants.length / 2)];
    if (!montants.every((m) => Math.abs(m - mediane) <= Math.abs(mediane) * 0.1)) continue;
    // Au plus une ou deux opérations par mois : sinon c'est un commerce fréquenté, pas un abonnement.
    if (ops.length > mois.size * 1.5) continue;
    const derniere = ops.reduce((a, b) => (a.date > b.date ? a : b));
    res.push({ motif, libelle: derniere.libelle, montant: mediane, jour: Number(derniere.date.slice(8)), mois: mois.size, categorieId: derniere.categorieId, compteId: derniere.compteId });
  }
  return res.sort((a, b) => a.montant - b.montant);
}
