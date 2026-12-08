/**
 * Sauvegarde : un fichier « .budgetplus » chiffré avec un mot de passe choisi à l'export.
 * Le fichier contient toutes les données, il peut être gardé où l'on veut (clé USB, cloud, e-mail à soi-même) :
 * sans le mot de passe, il est illisible.
 *
 * Il sert aussi au budget partagé de la version 1 : chacun exporte, l'autre importe en « fusionnant ».
 */
import type { Donnees, NomTable } from "./types";
import { aleatoire, chiffrerObjet, dechiffrerObjet, deriverCle, depuisBase64, ITERATIONS, versBase64 } from "./crypto";
import { migrerDonnees, VERSION_DONNEES } from "./migrations";

export const FORMAT = "budget-plus";

export type FichierSauvegarde = {
  format: typeof FORMAT;
  version: number;
  creeLe: string;
  kdf: { nom: "PBKDF2-SHA-256"; iterations: number; sel: string };
  chiffre: string;
};

export class ErreurSauvegarde extends Error {
  constructor(public raison: "format" | "mot-de-passe" | "version", message: string) { super(message); }
}

export async function exporter(donnees: Donnees, motDePasse: string, iterations = ITERATIONS): Promise<string> {
  const sel = aleatoire(16);
  const cle = await deriverCle(motDePasse, sel, iterations);
  const fichier: FichierSauvegarde = {
    format: FORMAT,
    version: VERSION_DONNEES,
    creeLe: new Date().toISOString(),
    kdf: { nom: "PBKDF2-SHA-256", iterations, sel: versBase64(sel) },
    chiffre: versBase64(await chiffrerObjet(cle, donnees)),
  };
  return JSON.stringify(fichier);
}

export async function importer(texte: string, motDePasse: string): Promise<Donnees> {
  let f: FichierSauvegarde;
  try { f = JSON.parse(texte); } catch { throw new ErreurSauvegarde("format", "Ce fichier n'est pas une sauvegarde Budget +."); }
  if (!f || f.format !== FORMAT || !f.kdf || !f.chiffre) throw new ErreurSauvegarde("format", "Ce fichier n'est pas une sauvegarde Budget +.");
  if (f.version > VERSION_DONNEES) throw new ErreurSauvegarde("version", "Cette sauvegarde vient d'une version plus récente de Budget +. Mets l'appli à jour, puis réessaie.");
  const cle = await deriverCle(motDePasse, depuisBase64(f.kdf.sel), f.kdf.iterations);
  let donnees: Donnees;
  try { donnees = await dechiffrerObjet<Donnees>(cle, depuisBase64(f.chiffre)); }
  catch { throw new ErreurSauvegarde("mot-de-passe", "Le mot de passe ne correspond pas à cette sauvegarde."); }
  return migrerDonnees(donnees, f.version);
}

const TABLES: NomTable[] = ["comptes", "operations", "categories", "regles", "recurrences", "objectifs"];

/**
 * Fusion (budget partagé) : on ajoute ce qui manque, on met à jour ce qui existe (même identifiant).
 * Les réglages personnels (jour de paie, verrou, thème) ne sont pas touchés.
 * Les opérations déjà présentes avec la même empreinte d'import ne sont pas dupliquées.
 */
export function fusionner(actuelles: Donnees, recues: Donnees): { donnees: Donnees; ajoutees: number } {
  const res = { ...actuelles } as Donnees;
  let ajoutees = 0;
  for (const t of TABLES) {
    const parId = new Map<string, { id: string }>((actuelles[t] as { id: string }[]).map((x) => [x.id, x]));
    const empreintes = t === "operations" ? new Set(actuelles.operations.map((o) => o.empreinte).filter(Boolean)) : null;
    for (const x of recues[t] as { id: string; empreinte?: string }[]) {
      if (!parId.has(x.id)) {
        if (empreintes && x.empreinte && empreintes.has(x.empreinte)) continue;
        ajoutees++;
      }
      parId.set(x.id, x);
    }
    (res as Record<string, unknown>)[t] = [...parId.values()];
  }
  return { donnees: res, ajoutees };
}
