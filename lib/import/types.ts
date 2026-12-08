import type { Jour } from "../dates";

/** Une opération lue dans un relevé, avant import. */
export type LigneReleve = {
  date: Jour;
  montant: number; // centimes signés
  libelle: string;
  /** Identifiant fourni par la banque (FITID en OFX), quand il existe. */
  idBanque?: string;
};

export type FormatReleve = "csv" | "ofx" | "qif";

export type ResultatAnalyse =
  | { ok: true; format: FormatReleve; lignes: LigneReleve[]; ignorees: number; details?: string }
  | { ok: false; raison: "vide" | "non-reconnu" | "aucune-operation"; message: string };
