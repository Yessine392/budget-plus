"use client";
/**
 * État de l'application, tenu en mémoire et écrit dans IndexedDB à chaque changement.
 * Les composants s'y abonnent avec le hook `useBudget()`.
 */
import { useSyncExternalStore } from "react";
import type { Categorie, Compte, Donnees, NomTable, Objectif, Operation, Recurrence, Regle, Reglages } from "./types";
import { REGLAGES_DEFAUT } from "./types";
import * as db from "./db";
import { CATEGORIES_DEFAUT } from "./categories";
import { REGLES_DEFAUT, apprendre } from "./regles";
import { materialiser } from "./recurrences";
import { aujourdhui } from "./dates";
import { nouvelId } from "./id";
import { envelopperAvecCode, envelopperAvecSecret, nouvelleCleDeDonnees, ouvrirAvecCode, ouvrirAvecSecret } from "./crypto";
import { enregistrerBiometrie, secretBiometrie } from "./biometrie";
import { exporter, fusionner, importer } from "./sauvegarde";
import type { LigneApercu } from "./import/doublons";

export type Statut = "chargement" | "verrouille" | "pret" | "erreur";

type Etat = {
  statut: Statut;
  donnees: Donnees;
  verrou: { actif: boolean; biometrie: boolean };
  erreur?: string;
};

const VIDE: Donnees = { comptes: [], operations: [], categories: [], regles: [], recurrences: [], objectifs: [], reglages: REGLAGES_DEFAUT };

let etat: Etat = { statut: "chargement", donnees: VIDE, verrou: { actif: false, biometrie: false } };
/** Clé de données en mémoire, quand le verrouillage est actif et la session ouverte. Jamais écrite en clair. */
let cle: CryptoKey | null = null;
let cleBrute: Uint8Array | null = null;
const abonnes = new Set<() => void>();

function publier(partiel: Partial<Etat>) {
  etat = { ...etat, ...partiel };
  memoriserDemarrage();
  abonnes.forEach((f) => f());
}

/**
 * Garde dans localStorage un simple drapeau « déjà démarré » (aucune donnée personnelle).
 * Le script en tête de page s'en sert pour envoyer un premier visiteur directement
 * sur le démarrage, sans attendre l'ouverture d'IndexedDB : la première ouverture est plus rapide.
 */
function memoriserDemarrage() {
  try {
    const fait = etat.statut === "verrouille" || (etat.statut === "pret" && etat.donnees.reglages.demarre);
    if (etat.statut === "chargement" || etat.statut === "erreur") return;
    if (fait) localStorage.setItem("bp-demarre", "1");
    else localStorage.removeItem("bp-demarre");
  } catch { /* stockage indisponible : on se passe du raccourci */ }
}
const abonner = (f: () => void) => { abonnes.add(f); return () => abonnes.delete(f); };
const lire = () => etat;
const lireServeur = () => etat;

export function useBudget() {
  return useSyncExternalStore(abonner, lire, lireServeur);
}

/** Règles effectives : celles de l'utilisateur, puis les règles par défaut. */
export const toutesRegles = (d: Donnees): Regle[] => [...d.regles, ...REGLES_DEFAUT];

// ————————————————————————————————————————————————————————————— démarrage et verrou

let demarrage: Promise<void> | null = null;
export function demarrer() {
  return (demarrage ??= (async () => {
    try {
      const v = await db.lireVerrou();
      if (v) {
        publier({ statut: "verrouille", verrou: { actif: true, biometrie: !!v.biometrie } });
        return;
      }
      await charger();
    } catch (e) {
      console.error(e);
      publier({ statut: "erreur", erreur: "Impossible d'ouvrir les données de cet appareil. Le navigateur est peut-être en navigation privée, ou le stockage est désactivé." });
    }
  })());
}

async function charger() {
  let d = await db.lireTout(cle);
  if (!d.categories.length) {
    d = { ...d, categories: CATEGORIES_DEFAUT };
    await db.ecrire("categories", d.categories, cle);
  }
  publier({ statut: "pret", donnees: d });
  await rattraperEcheances();
}

/** Passe en opérations les échéances arrivées depuis la dernière ouverture. */
export async function rattraperEcheances() {
  const d = etat.donnees;
  const { operations, misesAJour } = materialiser(d.recurrences, aujourdhui());
  if (!operations.length && !misesAJour.length) return;
  const parId = new Map(misesAJour.map((r) => [r.id, r]));
  publier({ donnees: { ...d, operations: [...d.operations, ...operations], recurrences: d.recurrences.map((r) => parId.get(r.id) ?? r) } });
  await db.ecrire("operations", operations, cle);
  await db.ecrire("recurrences", misesAJour, cle);
}

export async function deverrouillerAvecCode(code: string): Promise<boolean> {
  const v = await db.lireVerrou();
  if (!v) return true;
  try {
    const o = await ouvrirAvecCode(v.code, code);
    cle = o.cle; cleBrute = o.brut;
    await charger();
    return true;
  } catch {
    return false;
  }
}

export async function deverrouillerAvecBiometrie(): Promise<boolean> {
  const v = await db.lireVerrou();
  if (!v?.biometrie) return false;
  try {
    const secret = await secretBiometrie(v.biometrie.credentialId, v.biometrie.sel);
    if (!secret) return false;
    const o = await ouvrirAvecSecret(v.biometrie.cle, secret);
    cle = o.cle; cleBrute = o.brut;
    await charger();
    return true;
  } catch {
    return false;
  }
}

/** Referme la session : la clé et les données quittent la mémoire. */
export function verrouiller() {
  if (!etat.verrou.actif) return;
  cle = null; cleBrute = null;
  publier({ statut: "verrouille", donnees: VIDE });
}

/** Active le verrouillage : génère une clé de données, l'enveloppe avec le code, et chiffre toute la base. */
export async function activerVerrou(code: string) {
  const { cle: nouvelle, brut } = await nouvelleCleDeDonnees();
  const enveloppe = await envelopperAvecCode(brut, code);
  await db.remplacerTout(etat.donnees, nouvelle);
  await db.ecrireVerrou({ id: "verrou", code: enveloppe });
  cle = nouvelle; cleBrute = brut;
  publier({ verrou: { actif: true, biometrie: false } });
}

export async function changerCode(code: string) {
  const v = await db.lireVerrou();
  if (!v || !cleBrute) throw new Error("Verrou inactif");
  await db.ecrireVerrou({ ...v, code: await envelopperAvecCode(cleBrute, code) });
}

/** Retire le verrouillage : les données sont réécrites en clair sur l'appareil. */
export async function desactiverVerrou() {
  await db.remplacerTout(etat.donnees, null);
  await db.ecrireVerrou(null);
  cle = null; cleBrute = null;
  publier({ verrou: { actif: false, biometrie: false } });
}

export async function activerBiometrie(): Promise<"ok" | "indisponible"> {
  const v = await db.lireVerrou();
  if (!v || !cleBrute) return "indisponible";
  const r = await enregistrerBiometrie();
  if (!r) return "indisponible";
  await db.ecrireVerrou({ ...v, biometrie: { credentialId: r.credentialId, sel: r.sel, cle: await envelopperAvecSecret(cleBrute, r.secret) } });
  publier({ verrou: { actif: true, biometrie: true } });
  return "ok";
}

export async function desactiverBiometrie() {
  const v = await db.lireVerrou();
  if (!v) return;
  const { biometrie: _retire, ...reste } = v;
  await db.ecrireVerrou(reste);
  publier({ verrou: { actif: true, biometrie: false } });
}

// ————————————————————————————————————————————————————————————— écritures génériques

async function enregistrer<T extends { id: string }>(table: NomTable, objets: T[]) {
  const d = etat.donnees;
  const liste = d[table] as unknown as T[];
  const parId = new Map(objets.map((o) => [o.id, o]));
  const existants = new Set(liste.map((o) => o.id));
  const res = [...liste.map((o) => parId.get(o.id) ?? o), ...objets.filter((o) => !existants.has(o.id))];
  publier({ donnees: { ...d, [table]: res } });
  await db.ecrire(table, objets, cle);
}

async function retirer(table: NomTable, ids: string[]) {
  const d = etat.donnees;
  const set = new Set(ids);
  publier({ donnees: { ...d, [table]: (d[table] as { id: string }[]).filter((o) => !set.has(o.id)) } });
  await db.supprimer(table, ids);
}

export async function majReglages(partiel: Partial<Reglages>) {
  const reglages = { ...etat.donnees.reglages, ...partiel };
  publier({ donnees: { ...etat.donnees, reglages } });
  await db.ecrire("reglages", [reglages], cle);
  if (partiel.theme) localStorage.setItem("bp-theme", partiel.theme);
}

// ————————————————————————————————————————————————————————————— opérations

export async function enregistrerOperation(o: Operation, ancienne?: Operation) {
  await enregistrer("operations", [o]);
  // L'utilisateur a changé la catégorie d'une opération : on retient la leçon pour la suite.
  if (ancienne && ancienne.categorieId !== o.categorieId && o.libelle) {
    const regles = apprendre(o.libelle, o.categorieId, etat.donnees.regles);
    const nouvelles = regles.filter((r) => !etat.donnees.regles.includes(r));
    if (nouvelles.length) await enregistrer("regles", nouvelles);
  }
}
export const supprimerOperation = (id: string) => retirer("operations", [id]);

export function nouvelleOperation(partiel: Partial<Operation> & Pick<Operation, "montant" | "categorieId">): Operation {
  return {
    id: nouvelId(), compteId: compteParDefaut()?.id ?? "", date: aujourdhui(), libelle: "", source: "manuel", creeLe: new Date().toISOString(), ...partiel,
  };
}

export const compteParDefaut = (): Compte | undefined =>
  etat.donnees.comptes.find((c) => c.type === "courant" && !c.archive) ?? etat.donnees.comptes.find((c) => !c.archive);

/** Import d'un relevé : ajoute les nouvelles lignes, remplace les échéances rapprochées, retient les corrections. */
export async function importerReleve(lignes: LigneApercu[], compteId: string) {
  const maintenant = new Date().toISOString();
  const d = etat.donnees;
  const aAjouter: Operation[] = [];
  const aRemplacer: Operation[] = [];
  for (const l of lignes) {
    if (l.statut === "doublon") continue;
    if (l.statut === "rapprochee" && l.operationRapprochee) {
      const o = d.operations.find((x) => x.id === l.operationRapprochee);
      if (o) { aRemplacer.push({ ...o, date: l.date, libelle: l.libelle, empreinte: l.empreinte, categorieId: l.categorieId }); continue; }
    }
    aAjouter.push({ id: nouvelId(), compteId, date: l.date, montant: l.montant, libelle: l.libelle, categorieId: l.categorieId, source: "import", empreinte: l.empreinte, creeLe: maintenant });
  }
  await enregistrer("operations", [...aRemplacer, ...aAjouter]);
  return { ajoutees: aAjouter.length, rapprochees: aRemplacer.length };
}

/** Retient une correction de catégorie faite dans l'aperçu d'import. */
export async function retenirRegle(libelle: string, categorieId: string) {
  const regles = apprendre(libelle, categorieId, etat.donnees.regles);
  const changees = regles.filter((r) => !etat.donnees.regles.includes(r));
  if (changees.length) await enregistrer("regles", changees);
}

// ————————————————————————————————————————————————————————————— comptes, catégories, récurrences, objectifs

export const enregistrerCompte = (c: Compte) => enregistrer("comptes", [c]);
export const enregistrerCategorie = (c: Categorie) => enregistrer("categories", [c]);
export async function enregistrerRecurrence(r: Recurrence) {
  await enregistrer("recurrences", [r]);
  await rattraperEcheances();
}
export const supprimerRecurrence = (id: string) => retirer("recurrences", [id]);
export const enregistrerObjectif = (o: Objectif) => enregistrer("objectifs", [o]);
export async function supprimerObjectif(id: string) {
  // Les versements restent dans l'historique, mais ne sont plus rattachés à l'objectif.
  const ops = etat.donnees.operations.filter((o) => o.objectifId === id).map((o) => ({ ...o, objectifId: undefined, source: "manuel" as const }));
  await enregistrer("operations", ops);
  await retirer("objectifs", [id]);
}

/** Versement vers un objectif (montant positif) ou retrait (négatif), depuis un compte. */
export async function verser(objectif: Objectif, montant: number, compteId: string) {
  const o = nouvelleOperation({
    montant: -montant, compteId, categorieId: "epargne", source: "objectif", objectifId: objectif.id,
    libelle: montant > 0 ? `Mis de côté · ${objectif.nom}` : `Repris · ${objectif.nom}`,
  });
  await enregistrer("operations", [o]);
}

// ————————————————————————————————————————————————————————————— démarrage en 1 minute

export type ChargeDemarrage = { libelle: string; montant: number; jour: number; categorieId: string; genre: "charge" | "abonnement" };

export async function terminerDemarrage(p: { revenu: number; jourDePaie: number; charges: ChargeDemarrage[]; jourDebut: string; prochaine: (jour: number) => string; soldeInitial: number }) {
  const courant: Compte = { id: nouvelId(), nom: "Compte courant", type: "courant", soldeInitial: p.soldeInitial, dansLeBudget: true, couleur: "#22C1C3", archive: false, creeLe: aujourdhui() };
  const recs: Recurrence[] = [];
  if (p.revenu > 0) {
    recs.push({ id: nouvelId(), libelle: "Salaire", montant: p.revenu, categorieId: "salaire", compteId: courant.id, frequence: "mensuelle", prochaine: p.jourDebut, jour: p.jourDePaie, genre: "revenu", rappelJours: 0, active: true, debut: p.jourDebut });
  }
  for (const c of p.charges) {
    if (c.montant <= 0) continue;
    recs.push({ id: nouvelId(), libelle: c.libelle, montant: -c.montant, categorieId: c.categorieId, compteId: courant.id, frequence: "mensuelle", prochaine: p.prochaine(c.jour), jour: c.jour, genre: c.genre, rappelJours: 2, active: true, debut: p.jourDebut });
  }
  const especes: Compte = { id: nouvelId(), nom: "Espèces", type: "especes", soldeInitial: 0, dansLeBudget: true, couleur: "#F2A93B", archive: false, creeLe: aujourdhui() };
  await enregistrer("comptes", [courant, especes]);
  await enregistrer("recurrences", recs);
  await majReglages({ revenuMensuel: p.revenu, jourDePaie: p.jourDePaie, demarre: true });
  await rattraperEcheances();
}

/** Données d'exemple, pour découvrir l'appli sans rien saisir. */
export async function chargerExemple(d: Donnees) {
  await db.remplacerTout(d, cle);
  publier({ donnees: d });
  await rattraperEcheances();
}

// ————————————————————————————————————————————————————————————— sauvegarde

export const exporterSauvegarde = (motDePasse: string) => exporter(etat.donnees, motDePasse);

export async function importerSauvegarde(texte: string, motDePasse: string, mode: "remplacer" | "fusionner") {
  const recues = await importer(texte, motDePasse);
  let d: Donnees, ajoutees: number;
  if (mode === "fusionner") ({ donnees: d, ajoutees } = fusionner(etat.donnees, recues));
  else { d = { ...recues, reglages: { ...recues.reglages, demarre: true } }; ajoutees = recues.operations.length; }
  await db.remplacerTout(d, cle);
  publier({ donnees: d });
  await rattraperEcheances();
  return ajoutees;
}

export async function toutEffacer() {
  await db.toutEffacer();
  cle = null; cleBrute = null;
  localStorage.removeItem("bp-theme");
  demarrage = null;
  publier({ statut: "chargement", donnees: VIDE, verrou: { actif: false, biometrie: false } });
  await demarrer();
}

