/**
 * Lecture des relevés CSV des banques françaises.
 * Chaque banque a son format (séparateur, colonnes, lignes d'en-tête, débit et crédit séparés…) :
 * on détecte automatiquement le séparateur, la ligne d'en-tête et le rôle de chaque colonne.
 */
import { lireMontant } from "../argent";
import { lireDate } from "../dates";
import { normaliser } from "../regles";
import type { LigneReleve, ResultatAnalyse } from "./types";

/** Découpe un CSV en respectant les guillemets (champs contenant le séparateur ou des retours à la ligne). */
export function decouperCsv(texte: string, sep: string): string[][] {
  const lignes: string[][] = [];
  let ligne: string[] = [], champ = "", guillemets = false;
  for (let i = 0; i < texte.length; i++) {
    const c = texte[i];
    if (guillemets) {
      if (c === '"') {
        if (texte[i + 1] === '"') { champ += '"'; i++; } else guillemets = false;
      } else champ += c;
    } else if (c === '"') guillemets = true;
    else if (c === sep) { ligne.push(champ); champ = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && texte[i + 1] === "\n") i++;
      ligne.push(champ); champ = "";
      if (ligne.some((x) => x.trim() !== "")) lignes.push(ligne.map((x) => x.trim()));
      ligne = [];
    } else champ += c;
  }
  ligne.push(champ);
  if (ligne.some((x) => x.trim() !== "")) lignes.push(ligne.map((x) => x.trim()));
  return lignes;
}

/** Le séparateur qui donne le plus de lignes avec le même nombre de colonnes (≥ 3). */
export function detecterSeparateur(texte: string): string {
  const echantillon = texte.split(/\r?\n/).slice(0, 40).join("\n");
  let meilleur = ";", score = -1;
  for (const sep of [";", ",", "\t", "|"]) {
    const lignes = decouperCsv(echantillon, sep);
    const compte = new Map<number, number>();
    for (const l of lignes) if (l.length >= 3) compte.set(l.length, (compte.get(l.length) ?? 0) + 1);
    const s = Math.max(0, ...compte.values());
    if (s > score) { score = s; meilleur = sep; }
  }
  return meilleur;
}

export type Correspondance = { date: number; libelle: number[]; montant?: number; debit?: number; credit?: number };

const role = (entete: string) => {
  const n = normaliser(entete);
  if (/^DATE( (DE L )?(OPERATION|OPE|COMPTABLE|TRANSACTION))?$|^DATEOP$|^DATE OPERATION$/.test(n)) return "date";
  if (/DATE (DE )?VALEUR|DATEVAL/.test(n)) return "date-valeur";
  if (/^(DEBIT|DEBITS|DEBIT EUROS|DEBIT EUR|MONTANT DEBIT|SORTIE)/.test(n)) return "debit";
  if (/^(CREDIT|CREDITS|CREDIT EUROS|CREDIT EUR|MONTANT CREDIT|ENTREE)/.test(n)) return "credit";
  if (/^(MONTANT|AMOUNT|MONTANT DE L OPERATION|MONTANT EUR|MONTANT EUROS|VALEUR|SOMME)/.test(n)) return "montant";
  if (/LIBELLE|DESCRIPTION|LABEL|INTITULE|DETAIL|NATURE|OPERATION|MOTIF|BENEFICIAIRE|TIERS|COMMENTAIRE|REFERENCE/.test(n)) return "libelle";
  if (/^DATE/.test(n)) return "date-valeur";
  return null;
};

/** Cherche la ligne d'en-tête parmi les 15 premières lignes (certaines banques mettent un préambule). */
export function trouverEntete(lignes: string[][]): { index: number; correspondance: Correspondance } | null {
  for (let i = 0; i < Math.min(15, lignes.length); i++) {
    const roles = lignes[i].map(role);
    let date = roles.indexOf("date");
    if (date < 0) date = roles.indexOf("date-valeur");
    const libelle = roles.flatMap((r, j) => (r === "libelle" ? [j] : []));
    const montant = roles.indexOf("montant");
    const debit = roles.indexOf("debit"), credit = roles.indexOf("credit");
    if (date >= 0 && (montant >= 0 || debit >= 0 || credit >= 0)) {
      return {
        index: i,
        correspondance: {
          date,
          libelle: libelle.length ? libelle.slice(0, 2) : [],
          montant: montant >= 0 ? montant : undefined,
          debit: debit >= 0 ? debit : undefined,
          credit: credit >= 0 ? credit : undefined,
        },
      };
    }
  }
  return null;
}

/** Sans en-tête : on devine les colonnes d'après leur contenu. */
export function devinerColonnes(lignes: string[][]): Correspondance | null {
  const echantillon = lignes.slice(0, 30);
  const n = Math.max(...echantillon.map((l) => l.length));
  const taux = (test: (v: string) => boolean, j: number) => echantillon.filter((l) => l[j] && test(l[j])).length / echantillon.length;
  let date = -1, montant = -1, libelle = -1, longueur = 0;
  for (let j = 0; j < n; j++) {
    if (date < 0 && taux((v) => !!lireDate(v), j) > 0.8) { date = j; continue; }
    if (montant < 0 && taux((v) => lireMontant(v) !== null && /[.,]\d{1,2}$|^-?\d+$/.test(v), j) > 0.8) { montant = j; continue; }
    const moy = echantillon.reduce((a, l) => a + (l[j]?.length ?? 0), 0) / echantillon.length;
    if (moy > longueur && taux((v) => /[A-Za-z]/.test(v), j) > 0.6) { longueur = moy; libelle = j; }
  }
  if (date < 0 || montant < 0) return null;
  return { date, montant, libelle: libelle >= 0 ? [libelle] : [] };
}

export function analyserCsv(texte: string): ResultatAnalyse {
  const sep = detecterSeparateur(texte);
  const lignes = decouperCsv(texte.replace(/^﻿/, ""), sep);
  if (!lignes.length) return { ok: false, raison: "vide", message: "Le fichier est vide." };

  const entete = trouverEntete(lignes);
  const corr = entete?.correspondance ?? devinerColonnes(lignes);
  if (!corr) {
    return { ok: false, raison: "non-reconnu", message: "Je n'ai pas trouvé de colonnes « date » et « montant » dans ce fichier." };
  }
  const debut = entete ? entete.index + 1 : 0;
  const res: LigneReleve[] = [];
  let ignorees = 0;
  for (const l of lignes.slice(debut)) {
    const date = lireDate(l[corr.date] ?? "");
    let montant: number | null = null;
    if (corr.montant !== undefined) montant = lireMontant(l[corr.montant] ?? "");
    else {
      const d = corr.debit !== undefined ? lireMontant(l[corr.debit] ?? "") : null;
      const c = corr.credit !== undefined ? lireMontant(l[corr.credit] ?? "") : null;
      // Le débit est parfois écrit en positif, parfois en négatif : c'est toujours une sortie d'argent.
      if (d !== null && d !== 0) montant = -Math.abs(d);
      else if (c !== null && c !== 0) montant = Math.abs(c);
      else if (d === 0 || c === 0) montant = 0;
    }
    const libelle = corr.libelle.map((j) => l[j] ?? "").filter(Boolean).join(" · ").replace(/\s+/g, " ").trim();
    if (!date || montant === null || montant === 0) { ignorees++; continue; }
    res.push({ date, montant, libelle: libelle || "Opération" });
  }
  if (!res.length) return { ok: false, raison: "aucune-operation", message: "Le fichier a bien été lu, mais aucune opération n'a pu en être extraite." };
  return { ok: true, format: "csv", lignes: res, ignorees, details: `séparateur « ${sep === "\t" ? "tabulation" : sep} »` };
}
