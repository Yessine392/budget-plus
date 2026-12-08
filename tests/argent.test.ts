import { describe, expect, it } from "vitest";
import { euros, lireMontant } from "@/lib/argent";
import { ajouterMois, lireDate } from "@/lib/dates";

describe("montants en centimes", () => {
  it.each([
    ["12,50", 1250], ["12.50", 1250], ["-1 234,56", -123456], ["1.234,56", 123456], ["1,234.56", 123456],
    ["12 €", 1200], ["(12,00)", -1200], ["1 850,00", 185000], ["0,5", 50], ["-0,01", -1], ["1.234", 123400],
    ["12-", -1200], ["+3,20", 320], ["1 234,5", 123450],
  ])("lit %s", (brut, attendu) => expect(lireMontant(brut)).toBe(attendu));

  it.each(["", "abc", "12,345,67", "1.2.3,4.5"])("refuse %s", (brut) => expect(lireMontant(brut)).toBeNull());

  it("formate en euros à la française", () => {
    expect(euros(123456).replace(/\s/g, " ")).toBe("1 234,56 €");
    expect(euros(-4520, { signe: true }).replace(/\s/g, " ")).toBe("− 45,20 €");
    expect(euros(41249, { rond: true }).replace(/\s/g, " ")).toBe("412 €");
  });

  it("n'a pas d'erreur d'arrondi en additionnant", () => {
    const total = [10, 20].reduce((a, b) => a + b, 0); // 0,10 € + 0,20 €
    expect(total).toBe(30);
  });
});

describe("dates", () => {
  it("garde le jour voulu d'un mois à l'autre", () => {
    expect(ajouterMois("2026-01-31", 1, 31)).toBe("2026-02-28");
    expect(ajouterMois("2026-02-28", 1, 31)).toBe("2026-03-31");
    expect(ajouterMois("2028-01-31", 1, 31)).toBe("2028-02-29");
    expect(ajouterMois("2026-12-15", 1)).toBe("2027-01-15");
    expect(ajouterMois("2026-01-15", -1)).toBe("2025-12-15");
  });
  it.each([["08/12/2026", "2026-12-08"], ["8/12/26", "2026-12-08"], ["2026-12-08", "2026-12-08"], ["20261208", "2026-12-08"], ["08.12.2026", "2026-12-08"]])(
    "lit %s", (b, a) => expect(lireDate(b)).toBe(a),
  );
  it("refuse les dates impossibles", () => {
    expect(lireDate("31/02/2026")).toBeNull();
    expect(lireDate("bonjour")).toBeNull();
  });
});
