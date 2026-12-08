import { describe, expect, it } from "vitest";
import { apprendre, categoriser, extraireMotif, normaliser, REGLES_DEFAUT, trouverRegle } from "@/lib/regles";
import { CATEGORIES_DEFAUT } from "@/lib/categories";

const cat = (libelle: string, montant = -1000, regles = REGLES_DEFAUT) => categoriser(libelle, montant, regles, CATEGORIES_DEFAUT);

describe("catégorisation par règles", () => {
  it("normalise les libellés", () => {
    expect(normaliser("Prélèvement  E.Leclerc / Évry")).toBe("PRELEVEMENT E LECLERC EVRY");
  });

  it("reconnaît les enseignes courantes", () => {
    expect(cat("CARTE X1234 01/12 CARREFOUR MARKET PARIS")).toBe("courses");
    expect(cat("PRLV SEPA FREE MOBILE")).toBe("telephone");
    expect(cat("PRLV NETFLIX.COM")).toBe("abonnements");
    expect(cat("CB SNCF CONNECT")).toBe("transport");
    expect(cat("VIR SEPA RECU SALAIRE NOVEMBRE", 185000)).toBe("salaire");
    expect(cat("VIR CAF DE PARIS", 21245)).toBe("aides");
  });

  it("cherche des mots entiers, pas des morceaux de mots", () => {
    expect(cat("CB CAFETERIA")).not.toBe("restaurants"); // « CAFE » n'est pas « CAFETERIA »
    expect(cat("RESTAURANT CHEZ PAUL")).toBe("restaurants");
  });

  it("préfère le motif le plus long", () => {
    expect(cat("PRLV TOTALENERGIES ELEC")).toBe("energie");
    expect(cat("CB TOTALENERGIES STATION")).toBe("transport");
  });

  it("respecte le sens de l'opération", () => {
    // Un remboursement de la CPAM est un revenu, pas une dépense de santé
    expect(cat("VIR CPAM DE PARIS", 2500)).toBe("remboursements");
    expect(cat("INCONNU", -100)).toBe("divers");
    expect(cat("INCONNU", 100)).toBe("autres-revenus");
  });

  it("retient les corrections de l'utilisateur, prioritaires sur les règles par défaut", () => {
    expect(extraireMotif("CB CARREFOUR MARKET 12/11 PARIS 15")).toBe("CARREFOUR MARKET");
    expect(extraireMotif("PRLV SEPA BASIC FIT")).toBe("BASIC FIT");
    const regles = apprendre("CB CARREFOUR MARKET 12/11", "loisirs", REGLES_DEFAUT);
    expect(cat("CB CARREFOUR MARKET 03/12", -2000, regles)).toBe("loisirs");
    expect(cat("CB CARREFOUR CITY", -2000, regles)).toBe("courses");
    // Une deuxième correction met à jour la même règle au lieu d'en créer une autre
    const regles2 = apprendre("CB CARREFOUR MARKET 15/12", "courses", regles);
    expect(regles2.filter((r) => r.origine === "utilisateur")).toHaveLength(1);
    expect(trouverRegle("CARREFOUR MARKET", regles2)?.categorieId).toBe("courses");
  });
});
