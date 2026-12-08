/** Point d'entrée de l'import : décode le fichier, reconnaît son format et choisit le bon analyseur. */
import { analyserCsv } from "./csv";
import { analyserOfx, estOfx } from "./ofx";
import { analyserQif, estQif } from "./qif";
import type { ResultatAnalyse } from "./types";

/** Les exports bancaires sont en UTF-8 ou en Windows-1252 (Latin-1) : on essaie l'un puis l'autre. */
export function decoder(octets: Uint8Array): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(octets);
  } catch {
    return new TextDecoder("windows-1252").decode(octets);
  }
}

export function analyserTexte(texte: string, nomFichier = ""): ResultatAnalyse {
  if (!texte.trim()) return { ok: false, raison: "vide", message: "Le fichier est vide." };
  const ext = nomFichier.toLowerCase().split(".").pop() ?? "";
  if (ext === "ofx" || ext === "qfx" || estOfx(texte)) return analyserOfx(texte);
  if (ext === "qif" || estQif(texte)) return analyserQif(texte);
  if (ext === "pdf" || texte.startsWith("%PDF")) {
    return { ok: false, raison: "non-reconnu", message: "Les relevés PDF ne peuvent pas être lus. Dans l'espace en ligne de ta banque, cherche « exporter » ou « télécharger les opérations » au format CSV, OFX ou QIF." };
  }
  if (/[\x00-\x08\x0E-\x1F]/.test(texte.slice(0, 2000))) {
    return { ok: false, raison: "non-reconnu", message: "Ce fichier n'est pas un relevé texte (CSV, OFX ou QIF). S'il s'agit d'un fichier Excel, enregistre-le d'abord au format CSV." };
  }
  return analyserCsv(texte);
}

export function analyserFichier(octets: Uint8Array, nomFichier: string): ResultatAnalyse {
  return analyserTexte(decoder(octets), nomFichier);
}
