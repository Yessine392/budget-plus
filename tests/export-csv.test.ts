import { describe, expect, it } from "vitest";
import { operationsEnCsv } from "@/lib/export-csv";
import { analyserCsv } from "@/lib/import/csv";
import { donnees, op } from "./aides";

describe("export CSV", () => {
  const ops = [
    op("2026-12-06", -1250, "Boulangerie; Paul", { categorieId: "courses", note: 'dit "merci"' }),
    op("2026-11-28", 185000, "Salaire", { categorieId: "salaire" }),
    op("2026-12-07", -999, "=HYPERLIEN(\"x\")"),
  ];
  const csv = operationsEnCsv(ops, donnees());

  it("écrit un fichier lisible par un tableur français", () => {
    const lignes = csv.replace(/^﻿/, "").trim().split("\r\n");
    expect(csv.startsWith("﻿")).toBe(true);
    expect(lignes[0]).toBe("Date;Libellé;Montant;Catégorie;Compte;Note;Origine");
    expect(lignes[1]).toBe("28/11/2026;Salaire;1850,00;Salaire;Compte courant;;Saisie");
    expect(lignes[2]).toBe('06/12/2026;"Boulangerie; Paul";-12,50;Courses;Compte courant;"dit ""merci""";Saisie');
  });

  it("neutralise les formules", () => {
    expect(csv).toContain(`"'=HYPERLIEN(""x"")"`);
  });

  it("se réimporte dans Budget +", () => {
    const r = analyserCsv(csv);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.lignes.map((l) => [l.date, l.montant])).toEqual([["2026-11-28", 185000], ["2026-12-06", -1250], ["2026-12-07", -999]]);
    expect(r.lignes[1].libelle).toBe("Boulangerie; Paul");
  });
});
