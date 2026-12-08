/**
 * Versions du format des données. Quand le modèle change, on incrémente VERSION_DONNEES
 * et on ajoute une étape ici : elle s'applique à la base locale comme aux vieilles sauvegardes.
 */
import type { Donnees } from "./types";
import { REGLAGES_DEFAUT } from "./types";

export const VERSION_DONNEES = 1;

type Etape = (d: Donnees) => Donnees;

/** ETAPES[n] fait passer de la version n à la version n + 1. */
const ETAPES: Record<number, Etape> = {
  // Exemple pour la suite : 1: (d) => ({ ...d, operations: d.operations.map((o) => ({ ...o, tags: [] })) }),
};

export function migrerDonnees(d: Donnees, depuis: number): Donnees {
  let res: Donnees = {
    comptes: d.comptes ?? [], operations: d.operations ?? [], categories: d.categories ?? [], regles: d.regles ?? [],
    recurrences: d.recurrences ?? [], objectifs: d.objectifs ?? [], reglages: { ...REGLAGES_DEFAUT, ...(d.reglages ?? {}) },
  };
  for (let v = depuis; v < VERSION_DONNEES; v++) if (ETAPES[v]) res = ETAPES[v](res);
  return res;
}
