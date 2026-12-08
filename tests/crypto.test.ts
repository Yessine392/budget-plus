import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { chiffrerObjet, dechiffrerObjet, envelopperAvecCode, nouvelleCleDeDonnees, ouvrirAvecCode, envelopperAvecSecret, ouvrirAvecSecret, aleatoire } from "@/lib/crypto";
import { exporter, fusionner, importer, ErreurSauvegarde } from "@/lib/sauvegarde";
import { BaseBudget, ecrire, lireTout, remplacerTout, utiliserBase, base } from "@/lib/db";
import { donnees, op } from "./aides";

const RAPIDE = 1000; // itérations réduites pour la vitesse des tests

describe("chiffrement", () => {
  it("chiffre et déchiffre avec la clé de données", async () => {
    const { cle } = await nouvelleCleDeDonnees();
    const c = await chiffrerObjet(cle, { montant: -4520, libelle: "Carrefour" });
    expect(new TextDecoder().decode(c)).not.toContain("Carrefour");
    expect(await dechiffrerObjet(cle, c)).toEqual({ montant: -4520, libelle: "Carrefour" });
  });

  it("utilise un vecteur d'initialisation différent à chaque fois", async () => {
    const { cle } = await nouvelleCleDeDonnees();
    const a = await chiffrerObjet(cle, 1), b = await chiffrerObjet(cle, 1);
    expect(a).not.toEqual(b);
  });

  it("détecte une donnée modifiée", async () => {
    const { cle } = await nouvelleCleDeDonnees();
    const c = await chiffrerObjet(cle, { a: 1 });
    c[c.length - 1] ^= 1;
    await expect(dechiffrerObjet(cle, c)).rejects.toThrow();
  });

  it("enveloppe la clé de données avec le code, et refuse un mauvais code", async () => {
    const { brut, cle } = await nouvelleCleDeDonnees();
    const env = await envelopperAvecCode(brut, "1234", RAPIDE);
    const ouverte = await ouvrirAvecCode(env, "1234");
    expect(ouverte.brut).toEqual(brut);
    expect(await dechiffrerObjet(ouverte.cle, await chiffrerObjet(cle, "ok"))).toBe("ok");
    await expect(ouvrirAvecCode(env, "0000")).rejects.toThrow();
  });

  it("enveloppe aussi avec un secret biométrique (PRF)", async () => {
    const { brut } = await nouvelleCleDeDonnees();
    const secret = aleatoire(32);
    const env = await envelopperAvecSecret(brut, secret);
    expect((await ouvrirAvecSecret(env, secret)).brut).toEqual(brut);
    await expect(ouvrirAvecSecret(env, aleatoire(32))).rejects.toThrow();
  });
});

describe("sauvegarde chiffrée", () => {
  const d = donnees({ operations: [op("2026-12-02", -4520, "CARREFOUR MARKET")] });

  it("exporte un fichier illisible sans mot de passe, et le réimporte à l'identique", async () => {
    const fichier = await exporter(d, "un mot de passe solide", RAPIDE);
    expect(fichier).not.toContain("CARREFOUR");
    expect(JSON.parse(fichier)).toMatchObject({ format: "budget-plus", version: 1 });
    expect(await importer(fichier, "un mot de passe solide")).toEqual(d);
  });

  it("explique un mauvais mot de passe ou un mauvais fichier", async () => {
    const fichier = await exporter(d, "secret", RAPIDE);
    await expect(importer(fichier, "autre")).rejects.toMatchObject({ raison: "mot-de-passe" });
    await expect(importer("pas du json", "x")).rejects.toBeInstanceOf(ErreurSauvegarde);
    await expect(importer(JSON.stringify({ format: "autre" }), "x")).rejects.toMatchObject({ raison: "format" });
  });

  it("fusionne un budget partagé sans dupliquer", () => {
    const a = donnees({ operations: [op("2026-12-01", -1000, "A", { id: "x1", empreinte: "e1" })] });
    const b = donnees({ operations: [op("2026-12-01", -1000, "A", { id: "x1", empreinte: "e1" }), op("2026-12-02", -2000, "B", { id: "x2" }), op("2026-12-01", -1000, "A", { id: "x3", empreinte: "e1" })] });
    const { donnees: f, ajoutees } = fusionner(a, b);
    expect(f.operations.map((o) => o.id).sort()).toEqual(["x1", "x2"]);
    expect(ajoutees).toBe(1);
    expect(f.reglages).toBe(a.reglages);
  });
});

describe("base locale", () => {
  it("stocke les lignes chiffrées et les relit avec la clé", async () => {
    utiliserBase(new BaseBudget("test-" + Math.random()));
    const { cle } = await nouvelleCleDeDonnees();
    const d = donnees({ operations: [op("2026-12-02", -4520, "CARREFOUR MARKET", { id: "secret-op" })] });
    await remplacerTout(d, cle);
    const brute = await base().operations.get("secret-op");
    expect(brute?.d).toBeUndefined();
    expect(brute?.c).toBeInstanceOf(Uint8Array);
    const relu = await lireTout(cle);
    expect(relu.operations).toEqual(d.operations);
    expect(relu.reglages.jourDePaie).toBe(28);
    await expect(lireTout(null)).rejects.toThrow();
  });

  it("stocke en clair quand le verrouillage est désactivé", async () => {
    utiliserBase(new BaseBudget("test-" + Math.random()));
    await ecrire("operations", [op("2026-12-02", -100, "X", { id: "clair" })], null);
    expect((await base().operations.get("clair"))?.d).toMatchObject({ montant: -100 });
  });
});
