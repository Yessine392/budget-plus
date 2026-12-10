/**
 * Export des opérations en CSV, lisible tel quel dans Excel, LibreOffice ou Numbers (réglages français) :
 * séparateur « ; », virgule décimale, dates JJ/MM/AAAA, et un BOM pour que les accents s'affichent bien.
 * Le fichier se réimporte aussi dans Budget +.
 */
import type { Donnees, Operation } from "./types";

const ENTETE = ["Date", "Libellé", "Montant", "Catégorie", "Compte", "Note", "Origine"];
const ORIGINES: Record<Operation["source"], string> = { manuel: "Saisie", import: "Import", recurrence: "Charge régulière", objectif: "Objectif" };

/** Met une valeur entre guillemets si elle contient un séparateur, un guillemet ou un retour à la ligne. */
function cellule(v: string): string {
  // Une cellule qui commence par = + - @ pourrait être lue comme une formule par un tableur : on la neutralise.
  const sure = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return /[;"\n\r]/.test(sure) ? `"${sure.replace(/"/g, '""')}"` : sure;
}

const montantTexte = (c: number) => `${c < 0 ? "-" : ""}${Math.floor(Math.abs(c) / 100)},${String(Math.abs(c) % 100).padStart(2, "0")}`;
const dateTexte = (j: string) => `${j.slice(8, 10)}/${j.slice(5, 7)}/${j.slice(0, 4)}`;

export function operationsEnCsv(ops: Operation[], d: Pick<Donnees, "categories" | "comptes">): string {
  const cat = new Map(d.categories.map((c) => [c.id, c.nom]));
  const cpt = new Map(d.comptes.map((c) => [c.id, c.nom]));
  const lignes = [...ops]
    .sort((a, b) => a.date.localeCompare(b.date) || a.creeLe.localeCompare(b.creeLe))
    .map((o) => [
      dateTexte(o.date),
      cellule(o.libelle),
      montantTexte(o.montant), // jamais neutralisé : un montant négatif doit rester un nombre
      cellule(cat.get(o.categorieId) ?? ""),
      cellule(cpt.get(o.compteId) ?? ""),
      cellule(o.note ?? ""),
      ORIGINES[o.source] ?? "",
    ].join(";"));
  return "﻿" + [ENTETE.join(";"), ...lignes].join("\r\n") + "\r\n";
}
