/**
 * Lecture des fichiers OFX (Open Financial Exchange), en version SGML (1.x, sans balises fermantes)
 * comme en version XML (2.x). Chaque opération est un bloc <STMTTRN>.
 */
import { lireDate } from "../dates";
import type { LigneReleve, ResultatAnalyse } from "./types";

/** Valeur d'une balise dans un bloc : <TAG>valeur, jusqu'à la balise suivante ou la fin de ligne. */
function balise(bloc: string, nom: string): string | null {
  const m = bloc.match(new RegExp(`<${nom}>([^<\\r\\n]*)`, "i"));
  return m ? decoderEntites(m[1].trim()) : null;
}
const decoderEntites = (s: string) => s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&apos;/g, "'").replace(/&quot;/g, '"');

/** Montant OFX : « -12.34 », « 1234.5 » ou « -12,34 » chez certaines banques françaises. */
export function montantOfx(v: string): number | null {
  const s = v.replace(/\s/g, "").replace(",", ".");
  if (!/^[+-]?\d+(\.\d+)?$/.test(s)) return null;
  const neg = s.startsWith("-");
  const [e, d = ""] = s.replace(/^[+-]/, "").split(".");
  const cts = parseInt(e, 10) * 100 + Math.round(parseInt((d + "000").slice(0, 3), 10) / 10);
  return neg ? -cts : cts;
}

export const estOfx = (texte: string) => /<OFX>|OFXHEADER|<STMTTRN>/i.test(texte);

export function analyserOfx(texte: string): ResultatAnalyse {
  const blocs = texte.split(/<STMTTRN>/i).slice(1).map((b) => b.split(/<\/STMTTRN>/i)[0]);
  if (!blocs.length) return { ok: false, raison: "aucune-operation", message: "Ce fichier OFX ne contient aucune opération." };
  const lignes: LigneReleve[] = [];
  let ignorees = 0;
  for (const b of blocs) {
    const date = lireDate((balise(b, "DTPOSTED") ?? balise(b, "DTUSER") ?? "").slice(0, 8));
    const montant = montantOfx(balise(b, "TRNAMT") ?? "");
    const nom = balise(b, "NAME") ?? "";
    const memo = balise(b, "MEMO") ?? "";
    const libelle = [nom, memo && memo !== nom ? memo : ""].filter(Boolean).join(" · ") || "Opération";
    if (!date || montant === null || montant === 0) { ignorees++; continue; }
    lignes.push({ date, montant, libelle, idBanque: balise(b, "FITID") ?? undefined });
  }
  if (!lignes.length) return { ok: false, raison: "aucune-operation", message: "Les opérations de ce fichier OFX n'ont pas pu être lues." };
  return { ok: true, format: "ofx", lignes, ignorees };
}
