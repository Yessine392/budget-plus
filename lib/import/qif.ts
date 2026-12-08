/**
 * Lecture des fichiers QIF (Quicken Interchange Format).
 * Une opération = plusieurs lignes commençant par une lettre (D date, T montant, P tiers, M mémo), terminées par « ^ ».
 */
import { lireMontant } from "../argent";
import { lireDate } from "../dates";
import type { LigneReleve, ResultatAnalyse } from "./types";

export const estQif = (texte: string) => /^!Type:/im.test(texte) || /^\^\s*$/m.test(texte) && /^D/m.test(texte) && /^[TU]/m.test(texte);

/** Dates QIF : « 08/12/2026 », « 08/12/26 », « 8/12'26 », « 2026-12-08 ». Les banques françaises écrivent jour/mois. */
function dateQif(v: string): string | null {
  return lireDate(v.replace("'", "/").replace(/\s/g, ""));
}

export function analyserQif(texte: string): ResultatAnalyse {
  const lignes: LigneReleve[] = [];
  let ignorees = 0;
  let courant: { D?: string; T?: string; P?: string; M?: string } = {};
  const fermer = () => {
    if (courant.D || courant.T) {
      const date = courant.D ? dateQif(courant.D) : null;
      const montant = courant.T ? lireMontant(courant.T) : null;
      const libelle = [courant.P, courant.M && courant.M !== courant.P ? courant.M : ""].filter(Boolean).join(" · ") || "Opération";
      if (date && montant) lignes.push({ date, montant, libelle });
      else ignorees++;
    }
    courant = {};
  };
  for (const brut of texte.split(/\r?\n/)) {
    const l = brut.trimEnd();
    if (!l || l.startsWith("!")) continue;
    if (l.startsWith("^")) { fermer(); continue; }
    const code = l[0], valeur = l.slice(1).trim();
    if (code === "D") courant.D = valeur;
    else if (code === "T" || code === "U") courant.T ??= valeur;
    else if (code === "P") courant.P = valeur;
    else if (code === "M") courant.M = valeur;
  }
  fermer();
  if (!lignes.length) return { ok: false, raison: "aucune-operation", message: "Ce fichier QIF ne contient aucune opération lisible." };
  return { ok: true, format: "qif", lignes, ignorees };
}
