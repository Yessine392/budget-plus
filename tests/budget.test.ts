import { describe, expect, it } from "vitest";
import { enveloppes, estimationDemarrage, etatObjectif, message, periodeDePaie, prevision, resteAVivre, solde } from "@/lib/budget";
import { courant, donnees, livret, op, rec } from "./aides";

describe("période de paie", () => {
  it("va du dernier jour de paie au prochain", () => {
    expect(periodeDePaie(28, "2026-12-08")).toMatchObject({ debut: "2026-11-28", fin: "2026-12-28", dernierJour: "2026-12-27", joursRestants: 20, joursTotal: 30 });
    expect(periodeDePaie(28, "2026-12-28")).toMatchObject({ debut: "2026-12-28", fin: "2027-01-28" });
    expect(periodeDePaie(1, "2026-12-08")).toMatchObject({ debut: "2026-12-01", fin: "2027-01-01", dernierJour: "2026-12-31", joursRestants: 24 });
  });
  it("gère une paie le 31 dans les mois courts", () => {
    expect(periodeDePaie(31, "2026-02-15")).toMatchObject({ debut: "2026-01-31", fin: "2026-02-28" });
    expect(periodeDePaie(31, "2026-03-05")).toMatchObject({ debut: "2026-02-28", fin: "2026-03-31" });
  });
});

describe("reste à vivre", () => {
  const salaire = op("2026-11-28", 185000, "Salaire", { source: "recurrence" });
  const loyer = op("2026-12-05", -62000, "Loyer", { source: "recurrence" });
  const courses = op("2026-12-06", -9000, "Courses");

  it("soustrait les dépenses passées et les charges à venir", () => {
    const d = donnees({
      operations: [salaire, loyer, courses],
      recurrences: [rec({ libelle: "EDF", montant: -6400, prochaine: "2026-12-12", jour: 12 }), rec({ libelle: "Free", montant: -2000, prochaine: "2026-12-15", jour: 15 })],
    });
    const r = resteAVivre(d, "2026-12-08");
    expect(r.revenus).toBe(185000);
    expect(r.depense).toBe(71000);
    expect(r.aVenir).toBe(8400);
    expect(r.reste).toBe(185000 - 71000 - 8400);
    expect(r.parJour).toBe(Math.floor(105600 / 20));
    expect(r.prochaines.map((e) => e.date)).toEqual(["2026-12-12", "2026-12-15"]);
  });

  it("compte les revenus attendus avant la fin de la période", () => {
    const d = donnees({ reglages: { ...donnees().reglages, jourDePaie: 1 }, recurrences: [rec({ montant: 30000, genre: "revenu", prochaine: "2026-12-20", jour: 20, categorieId: "aides" })] });
    const r = resteAVivre(d, "2026-12-08");
    expect(r.revenus).toBe(30000);
    expect(r.reste).toBe(30000);
  });

  it("ignore les comptes hors budget et les opérations hors période", () => {
    const d = donnees({ operations: [salaire, op("2026-12-01", -5000, "Livret", { compteId: livret.id }), op("2026-11-20", -10000)] });
    expect(resteAVivre(d, "2026-12-08").reste).toBe(185000);
  });

  it("n'oublie pas les échéances qui tombent plusieurs fois (hebdo)", () => {
    const d = donnees({ recurrences: [rec({ frequence: "hebdo", montant: -1000, prochaine: "2026-12-09" })] });
    // 9, 16, 23 décembre (le 28 est la paie suivante)
    expect(resteAVivre(d, "2026-12-08").aVenir).toBe(3000);
  });

  it("donne un message bienveillant, même en cas de dépassement", () => {
    const d = donnees({ operations: [op("2026-11-28", 100000), op("2026-12-02", -150000)] });
    const r = resteAVivre(d, "2026-12-08");
    expect(r.reste).toBeLessThan(0);
    const m = message(r, false);
    expect(m.humeur).toBe("depasse");
    expect(m.texte).not.toMatch(/trop|faute|mauvais/i);
  });
});

describe("enveloppes", () => {
  it("compare les dépenses de chaque catégorie à son budget", () => {
    const d = donnees({ operations: [op("2026-12-02", -30000, "Carrefour", { categorieId: "courses" }), op("2026-12-03", -8000, "SNCF", { categorieId: "transport" })] });
    const env = enveloppes(d, periodeDePaie(28, "2026-12-08"));
    const courses = env.find((e) => e.categorie.id === "courses")!;
    const transport = env.find((e) => e.categorie.id === "transport")!;
    expect(courses).toMatchObject({ depense: 30000, budget: 35000, etat: "attention" });
    expect(transport).toMatchObject({ depense: 8000, etat: "depasse" });
  });
});

describe("objectifs d'épargne", () => {
  it("calcule l'épargné et le versement mensuel conseillé", () => {
    const o = { id: "g1", nom: "Vacances", icone: "Plane", couleur: "#38BDF8", cible: 120000, dateCible: "2027-06-01", creeLe: "2026-12-01" };
    const ops = [op("2026-12-02", -20000, "Versement", { objectifId: "g1", source: "objectif" })];
    const e = etatObjectif(o, ops, "2026-12-08");
    expect(e.epargne).toBe(20000);
    expect(e.reste).toBe(100000);
    expect(e.moisRestants).toBe(6);
    expect(e.mensuel).toBe(16700); // 1 000 € / 6 = 166,67 € → 167 €
    expect(e.atteint).toBe(false);
  });
});

describe("soldes et démarrage", () => {
  it("additionne le solde initial et les opérations", () => {
    expect(solde({ ...courant, soldeInitial: 10000 }, [op("2026-12-01", -2500), op("2026-12-02", 1000)])).toBe(8500);
  });
  it("estime le reste à vivre au démarrage", () => {
    expect(estimationDemarrage(185000, [-62000, 6400, 2000], 30)).toEqual({ charges: 70400, reste: 114600, parJour: 3820 });
  });
});

describe("prévision de fin de période", () => {
  const salaire = op("2026-11-28", 185000, "Salaire", { source: "recurrence" });
  const loyer = op("2026-12-05", -62000, "Loyer", { source: "recurrence" });
  const courses = op("2026-12-06", -9000, "Courses");

  it("prolonge le rythme des dépenses du quotidien, sans les charges fixes", () => {
    const r = resteAVivre(donnees({ operations: [salaire, loyer, courses] }), "2026-12-08");
    // 11 jours écoulés (aujourd'hui compris), 90 € de quotidien, 19 jours encore après aujourd'hui
    const p = prevision(r)!;
    expect(p.rythme).toBe(Math.round(9000 / 11));
    expect(p.fin).toBe(r.reste - p.rythme * 19);
  });

  it("se tait les premiers jours, ou sans dépense du quotidien", () => {
    expect(prevision(resteAVivre(donnees({ operations: [salaire, courses] }), "2026-11-30"))).toBeNull();
    expect(prevision(resteAVivre(donnees({ operations: [salaire, loyer] }), "2026-12-08"))).toBeNull();
  });
});
