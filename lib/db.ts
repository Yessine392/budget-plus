/**
 * Base locale (IndexedDB) avec Dexie.
 *
 * Chaque ligne est rangée sous la forme { id, d } (en clair) ou { id, c } (chiffrée).
 * Aucun index ne porte sur un montant, un libellé ou une date : la base ne révèle rien
 * de plus que le nombre de lignes quand le verrouillage est activé.
 *
 * Versions du schéma IndexedDB : on ajoute un `this.version(n)` à chaque évolution
 * (Dexie applique les étapes dans l'ordre). Le format des données lui-même suit lib/migrations.ts.
 */
import Dexie, { type Table } from "dexie";
import type { Donnees, NomTable, Reglages } from "./types";
import { REGLAGES_DEFAUT } from "./types";
import { chiffrerObjet, dechiffrerObjet, type Enveloppe } from "./crypto";
import { migrerDonnees, VERSION_DONNEES } from "./migrations";

export type Ligne = { id: string; d?: unknown; c?: Uint8Array };

/** Paramètres du verrou, gardés en clair (ils ne contiennent aucune donnée financière). */
export type Verrou = {
  id: "verrou";
  code: Enveloppe;
  /** Déverrouillage biométrique (WebAuthn PRF), si l'appareil le permet. */
  biometrie?: { credentialId: string; sel: string; cle: string };
};
export type Meta = Verrou | { id: "version"; valeur: number };

export const TABLES: NomTable[] = ["comptes", "operations", "categories", "regles", "recurrences", "objectifs"];

export class BaseBudget extends Dexie {
  comptes!: Table<Ligne, string>;
  operations!: Table<Ligne, string>;
  categories!: Table<Ligne, string>;
  regles!: Table<Ligne, string>;
  recurrences!: Table<Ligne, string>;
  objectifs!: Table<Ligne, string>;
  reglages!: Table<Ligne, string>;
  meta!: Table<Meta, string>;

  constructor(nom = "budget-plus") {
    super(nom);
    this.version(1).stores({
      comptes: "&id", operations: "&id", categories: "&id", regles: "&id",
      recurrences: "&id", objectifs: "&id", reglages: "&id", meta: "&id",
    });
  }
}

let instance: BaseBudget | null = null;
export const base = () => (instance ??= new BaseBudget());
/** Pour les tests : utiliser une base nommée à part. */
export const utiliserBase = (b: BaseBudget) => { instance = b; };

async function encoder(objet: { id: string }, cle: CryptoKey | null): Promise<Ligne> {
  return cle ? { id: objet.id, c: await chiffrerObjet(cle, objet) } : { id: objet.id, d: objet };
}
async function decoder<T>(ligne: Ligne, cle: CryptoKey | null): Promise<T> {
  if (ligne.c) {
    if (!cle) throw new Error("Données verrouillées");
    return dechiffrerObjet<T>(cle, ligne.c);
  }
  return ligne.d as T;
}

export async function lireVerrou(): Promise<Verrou | null> {
  return ((await base().meta.get("verrou")) as Verrou | undefined) ?? null;
}
export async function ecrireVerrou(v: Verrou | null) {
  if (v) await base().meta.put(v);
  else await base().meta.delete("verrou");
}

/** Lit toutes les données (et applique les migrations du format si besoin). */
export async function lireTout(cle: CryptoKey | null): Promise<Donnees> {
  const b = base();
  const d = {} as Donnees;
  for (const t of TABLES) {
    const lignes = await b.table<Ligne, string>(t).toArray();
    (d as Record<string, unknown>)[t] = await Promise.all(lignes.map((l) => decoder(l, cle)));
  }
  const r = await b.reglages.get("reglages");
  d.reglages = r ? { ...REGLAGES_DEFAUT, ...(await decoder<Reglages>(r, cle)) } : { ...REGLAGES_DEFAUT };
  const v = (await b.meta.get("version")) as { valeur: number } | undefined;
  const version = v?.valeur ?? VERSION_DONNEES;
  if (version < VERSION_DONNEES) {
    const migrees = migrerDonnees(d, version);
    await remplacerTout(migrees, cle);
    return migrees;
  }
  return d;
}

export async function ecrire(table: NomTable | "reglages", objets: { id: string }[], cle: CryptoKey | null) {
  if (!objets.length) return;
  const lignes = await Promise.all(objets.map((o) => encoder(o, cle)));
  await base().table<Ligne, string>(table).bulkPut(lignes);
}

export async function supprimer(table: NomTable, ids: string[]) {
  if (ids.length) await base().table<Ligne, string>(table).bulkDelete(ids);
}

/** Remplace toute la base (import d'une sauvegarde, activation ou retrait du chiffrement). */
export async function remplacerTout(d: Donnees, cle: CryptoKey | null) {
  const b = base();
  // On chiffre d'abord, puis on écrit en une seule transaction : pas d'état à moitié écrit.
  const prepare: Record<string, Ligne[]> = {};
  for (const t of TABLES) prepare[t] = await Promise.all((d[t] as { id: string }[]).map((o) => encoder(o, cle)));
  const reglages = await encoder(d.reglages, cle);
  await b.transaction("rw", [...TABLES.map((t) => b.table(t)), b.reglages, b.meta], async () => {
    for (const t of TABLES) {
      await b.table(t).clear();
      await b.table(t).bulkPut(prepare[t]);
    }
    await b.reglages.clear();
    await b.reglages.put(reglages);
    await b.meta.put({ id: "version", valeur: VERSION_DONNEES });
  });
}

/** Efface tout, y compris le verrou. */
export async function toutEffacer() {
  const b = base();
  await b.transaction("rw", [...TABLES.map((t) => b.table(t)), b.reglages, b.meta], async () => {
    for (const t of [...TABLES, "reglages", "meta"]) await b.table(t).clear();
  });
}
