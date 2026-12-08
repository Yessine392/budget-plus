import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { analyserFichier } from "@/lib/import/detecter";
import { preparerImport } from "@/lib/import/doublons";
import type { LigneReleve } from "@/lib/import/types";
import { CATEGORIES_DEFAUT } from "@/lib/categories";
import { REGLES_DEFAUT } from "@/lib/regles";
import { op } from "./aides";

const lire = (nom: string) => analyserFichier(new Uint8Array(readFileSync(join(__dirname, "fixtures", nom))), nom);
const ok = (nom: string) => {
  const r = lire(nom);
  if (!r.ok) throw new Error(r.message);
  return r;
};

describe("import CSV", () => {
  it("lit un relevé avec préambule et colonnes débit / crédit", () => {
    const r = ok("releve-debit-credit.csv");
    expect(r.lignes).toHaveLength(6);
    expect(r.lignes[0]).toEqual({ date: "2026-12-02", montant: -4520, libelle: "CARTE X1234 01/12 CARREFOUR MARKET PARIS" });
    expect(r.lignes[2]).toMatchObject({ date: "2026-12-05", montant: 185000 });
  });

  it("lit un relevé à montant signé avec virgule comme séparateur", () => {
    const r = ok("releve-montant-signe.csv");
    expect(r.lignes.map((l) => l.montant)).toEqual([-5999, -6400, 21245, -320]);
    expect(r.lignes[1].libelle).toBe("PRLV EDF clients particuliers");
  });

  it("devine les colonnes d'un relevé sans en-tête", () => {
    const r = ok("releve-sans-entete.csv");
    expect(r.lignes).toEqual([
      { date: "2026-12-01", montant: -1250, libelle: "CB MONOPRIX 30/11" },
      { date: "2026-12-02", montant: -62000, libelle: "LOYER DECEMBRE FONCIA" },
      { date: "2026-12-03", montant: 150000, libelle: "SALAIRE" },
    ]);
  });

  it("lit un fichier encodé en Windows-1252", () => {
    const r = ok("releve-latin1.csv");
    expect(r.lignes[0]).toEqual({ date: "2026-12-02", montant: -5830, libelle: "PRLV SEPA ENGIE ÉNERGIE" });
  });

  it("explique quand un fichier n'est pas reconnu", () => {
    const r = analyserFichier(new TextEncoder().encode("bonjour\nceci n'est pas un relevé\n"), "notes.csv");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.raison).toBe("non-reconnu");
    const pdf = analyserFichier(new TextEncoder().encode("%PDF-1.7 ..."), "releve.pdf");
    expect(pdf.ok).toBe(false);
    expect(analyserFichier(new Uint8Array(), "vide.csv")).toMatchObject({ ok: false, raison: "vide" });
  });
});

describe("import OFX et QIF", () => {
  it("lit un OFX SGML", () => {
    const r = ok("releve.ofx");
    expect(r.format).toBe("ofx");
    expect(r.lignes).toEqual([
      { date: "2026-12-02", montant: -4520, libelle: "CB CARREFOUR MARKET · 01/12 PARIS", idBanque: "A1B2C3" },
      { date: "2026-12-05", montant: 185000, libelle: "VIR SALAIRE", idBanque: "A1B2C4" },
      { date: "2026-12-07", montant: -1349, libelle: "PRLV NETFLIX & CO", idBanque: "A1B2C5" },
    ]);
  });

  it("lit un QIF", () => {
    const r = ok("releve.qif");
    expect(r.format).toBe("qif");
    expect(r.lignes.map((l) => [l.date, l.montant])).toEqual([["2026-12-02", -4520], ["2026-12-05", 185000], ["2026-12-07", -1349]]);
    expect(r.lignes[1].libelle).toBe("VIR SALAIRE · Novembre");
  });
});

describe("préparation de l'import", () => {
  it("catégorise, repère les doublons et garde les vraies opérations identiques", () => {
    const r = ok("releve-debit-credit.csv");
    const premier = preparerImport(r.lignes, [], "c1", REGLES_DEFAUT, CATEGORIES_DEFAUT);
    expect(premier.every((l) => l.statut === "nouvelle")).toBe(true);
    expect(premier.map((l) => l.categorieId)).toEqual(["courses", "telephone", "salaire", "transport", "transport", "abonnements"]);

    // On importe, puis on réimporte le même fichier : tout est en doublon, y compris les deux billets SNCF.
    const deja = premier.map((l) => op(l.date, l.montant, l.libelle, { empreinte: l.empreinte, source: "import" }));
    expect(preparerImport(r.lignes, deja, "c1", REGLES_DEFAUT, CATEGORIES_DEFAUT).every((l) => l.statut === "doublon")).toBe(true);

    // Si un seul billet SNCF avait été importé, le second reste nouveau.
    const unSeul = deja.filter((_, i) => i !== 4);
    const statuts = preparerImport(r.lignes, unSeul, "c1", REGLES_DEFAUT, CATEGORIES_DEFAUT).map((l) => l.statut);
    expect(statuts.filter((s) => s === "nouvelle")).toHaveLength(1);
  });

  it("rapproche une échéance récurrente déjà comptée", () => {
    const echeance = op("2026-12-05", -1999, "Free mobile", { source: "recurrence", recurrenceId: "r1", categorieId: "telephone" });
    const lignes: LigneReleve[] = [{ date: "2026-12-03", montant: -1999, libelle: "PRLV SEPA FREE MOBILE" }];
    const [l] = preparerImport(lignes, [echeance], "c1", REGLES_DEFAUT, CATEGORIES_DEFAUT);
    expect(l.statut).toBe("rapprochee");
    expect(l.operationRapprochee).toBe(echeance.id);
  });
});
