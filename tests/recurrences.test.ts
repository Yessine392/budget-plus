import { describe, expect, it } from "vitest";
import { coutAnnuel, echeancesEntre, materialiser, premiereEcheance, rappels } from "@/lib/recurrences";
import { abonnementsOublies, totalAbonnements } from "@/lib/abonnements";
import { op, rec } from "./aides";

describe("récurrences", () => {
  it("liste les échéances d'une période", () => {
    const r = rec({ prochaine: "2026-12-31", jour: 31 });
    expect(echeancesEntre(r, "2026-12-01", "2027-04-01")).toEqual(["2026-12-31", "2027-01-31", "2027-02-28", "2027-03-31"]);
    expect(echeancesEntre(rec({ frequence: "trimestrielle", prochaine: "2026-12-05", jour: 5 }), "2026-12-01", "2027-07-01")).toEqual(["2026-12-05", "2027-03-05", "2027-06-05"]);
    expect(echeancesEntre(rec({ active: false }), "2026-01-01", "2027-01-01")).toEqual([]);
  });

  it("transforme en opérations les échéances passées, sans en sauter", () => {
    const r = rec({ id: "edf", libelle: "EDF", montant: -6400, prochaine: "2026-10-12", jour: 12 });
    const { operations, misesAJour } = materialiser([r], "2026-12-12");
    expect(operations.map((o) => o.date)).toEqual(["2026-10-12", "2026-11-12", "2026-12-12"]);
    expect(operations.every((o) => o.recurrenceId === "edf" && o.montant === -6400 && o.source === "recurrence")).toBe(true);
    expect(misesAJour[0].prochaine).toBe("2027-01-12");
  });

  it("ne touche pas aux échéances futures", () => {
    const { operations, misesAJour } = materialiser([rec({ prochaine: "2026-12-20" })], "2026-12-08");
    expect(operations).toEqual([]);
    expect(misesAJour).toEqual([]);
  });

  it("calcule le coût annuel", () => {
    expect(coutAnnuel(rec({ montant: -1349, frequence: "mensuelle" }))).toBe(16188);
    expect(coutAnnuel(rec({ montant: -4999, frequence: "annuelle" }))).toBe(4999);
    expect(coutAnnuel(rec({ montant: -1000, frequence: "hebdo" }))).toBe(52000);
    expect(coutAnnuel(rec({ montant: -3000, frequence: "trimestrielle" }))).toBe(12000);
  });

  it("rappelle les échéances proches", () => {
    const r = rappels([rec({ prochaine: "2026-12-10", rappelJours: 2 }), rec({ prochaine: "2026-12-20", rappelJours: 2 })], "2026-12-08");
    expect(r).toHaveLength(1);
    expect(r[0].dans).toBe(2);
  });

  it("place la première échéance au bon mois", () => {
    expect(premiereEcheance(12, "2026-12-08")).toBe("2026-12-12");
    expect(premiereEcheance(5, "2026-12-08")).toBe("2027-01-05");
    expect(premiereEcheance(31, "2026-02-10")).toBe("2026-02-28");
  });
});

describe("abonnements", () => {
  it("additionne le coût annuel des abonnements", () => {
    const t = totalAbonnements([rec({ genre: "abonnement", montant: -1349 }), rec({ genre: "abonnement", montant: -4500, frequence: "annuelle" }), rec({ genre: "charge", montant: -62000 })]);
    expect(t).toEqual({ nombre: 2, parAn: 16188 + 4500, parMois: Math.round(20688 / 12) });
  });

  it("repère un abonnement oublié", () => {
    const ops = [
      op("2026-09-14", -899, "PRLV DISNEY PLUS 0914"), op("2026-10-14", -899, "PRLV DISNEY PLUS 1014"), op("2026-11-14", -899, "PRLV DISNEY PLUS 1114"),
      // Un commerce où l'on va souvent n'est pas un abonnement :
      ...["09", "10", "11"].flatMap((m) => [op(`2026-${m}-02`, -3000, "CB CARREFOUR"), op(`2026-${m}-09`, -4500, "CB CARREFOUR"), op(`2026-${m}-20`, -2000, "CB CARREFOUR")]),
    ];
    const s = abonnementsOublies(ops, [], "2026-12-08");
    expect(s).toHaveLength(1);
    expect(s[0]).toMatchObject({ motif: "DISNEY PLUS", montant: -899, mois: 3, jour: 14 });
    // Déjà suivi ou ignoré : plus de suggestion
    expect(abonnementsOublies(ops, [rec({ libelle: "Disney Plus" })], "2026-12-08")).toHaveLength(0);
    expect(abonnementsOublies(ops, [], "2026-12-08", ["DISNEY PLUS"])).toHaveLength(0);
  });
});
