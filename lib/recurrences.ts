/**
 * Charges récurrentes, abonnements et revenus réguliers.
 * Chaque récurrence connaît sa prochaine échéance. Quand l'échéance est passée,
 * elle devient une vraie opération (« matérialisation ») et la récurrence avance.
 */
import type { Frequence, Operation, Recurrence } from "./types";
import { ajouterJours, ajouterMois, ecartJours, type Jour } from "./dates";
import { nouvelId } from "./id";

const PAS_MOIS: Record<Exclude<Frequence, "hebdo">, number> = { mensuelle: 1, trimestrielle: 3, annuelle: 12 };

/** Échéance suivante, en gardant le jour voulu (le 31 reste le 31 quand le mois le permet). */
export function echeanceSuivante(date: Jour, frequence: Frequence, jourVoulu: number): Jour {
  if (frequence === "hebdo") return ajouterJours(date, 7);
  return ajouterMois(date, PAS_MOIS[frequence], jourVoulu);
}

/** Toutes les échéances d'une récurrence dans [debut, fin[, à partir de sa prochaine échéance. */
export function echeancesEntre(r: Recurrence, debut: Jour, fin: Jour): Jour[] {
  const res: Jour[] = [];
  if (!r.active) return res;
  let d = r.prochaine;
  for (let garde = 0; d < fin && garde < 600; garde++) {
    if (d >= debut) res.push(d);
    d = echeanceSuivante(d, r.frequence, r.jour);
  }
  return res;
}

/**
 * Transforme en opérations les échéances arrivées (jusqu'à aujourd'hui inclus).
 * Retourne les nouvelles opérations et les récurrences avancées. Fonction pure.
 */
export function materialiser(recurrences: Recurrence[], aujourdhui: Jour, maintenant = new Date().toISOString()) {
  const operations: Operation[] = [];
  const misesAJour: Recurrence[] = [];
  for (const r of recurrences) {
    if (!r.active || r.prochaine > aujourdhui) continue;
    let d = r.prochaine;
    for (let garde = 0; d <= aujourdhui && garde < 600; garde++) {
      operations.push({
        id: nouvelId(), compteId: r.compteId, date: d, montant: r.montant, libelle: r.libelle,
        categorieId: r.categorieId, source: "recurrence", recurrenceId: r.id, echeance: d, creeLe: maintenant,
      });
      d = echeanceSuivante(d, r.frequence, r.jour);
    }
    misesAJour.push({ ...r, prochaine: d });
  }
  return { operations, misesAJour };
}

/** Nombre d'échéances par an. */
export function parAn(f: Frequence): number {
  return f === "hebdo" ? 52 : 12 / PAS_MOIS[f];
}

/** Coût (ou gain) annuel d'une récurrence, en centimes positifs. */
export const coutAnnuel = (r: Recurrence) => Math.abs(r.montant) * parAn(r.frequence);

/** Équivalent mensuel, arrondi au centime. */
export const coutMensuel = (r: Recurrence) => Math.round(coutAnnuel(r) / 12);

/** Échéances à rappeler : celles qui tombent dans les `rappelJours` à venir. */
export function rappels(recurrences: Recurrence[], aujourdhui: Jour): { recurrence: Recurrence; dans: number }[] {
  return recurrences
    .filter((r) => r.active && r.rappelJours > 0 && r.montant < 0)
    .map((r) => ({ recurrence: r, dans: ecartJours(aujourdhui, r.prochaine) }))
    .filter((x) => x.dans >= 0 && x.dans <= x.recurrence.rappelJours)
    .sort((a, b) => a.dans - b.dans);
}

/** Première échéance à partir d'aujourd'hui pour un jour du mois donné. */
export function premiereEcheance(jour: number, aujourdhui: Jour, frequence: Frequence = "mensuelle"): Jour {
  if (frequence === "hebdo") return aujourdhui;
  const [a, m] = aujourdhui.split("-").map(Number);
  const ceMois = ajouterMois(`${a}-${String(m).padStart(2, "0")}-01`, 0, jour);
  return ceMois >= aujourdhui ? ceMois : ajouterMois(ceMois, 1, jour);
}
