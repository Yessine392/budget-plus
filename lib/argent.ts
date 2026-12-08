/**
 * Argent : tous les montants sont des entiers en centimes.
 * On ne manipule jamais de nombres à virgule pour compter de l'argent :
 * 0,1 + 0,2 ne vaut pas 0,3 en virgule flottante.
 */

const formatEuro = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });
const formatEuroRond = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });

/** 123456 → « 1 234,56 € » */
export function euros(centimes: number, options: { rond?: boolean; signe?: boolean } = {}): string {
  const f = options.rond ? formatEuroRond : formatEuro;
  const valeur = options.rond ? Math.round(centimes / 100) : centimes / 100;
  const texte = f.format(options.signe ? Math.abs(valeur) : valeur);
  if (!options.signe || centimes === 0) return texte;
  return (centimes > 0 ? "+ " : "− ") + texte;
}

/**
 * Lit un montant écrit par un humain ou par une banque, et le rend en centimes.
 * Accepte « 12,50 », « 12.50 », « -1 234,56 », « 1.234,56 », « 1,234.56 », « 12 € », « (12,00) ».
 * Retourne null si ce n'est pas un montant.
 */
export function lireMontant(brut: string): number | null {
  if (brut == null) return null;
  let s = String(brut).trim().replace(/[\s  ]/g, "").replace(/€|EUR/gi, "");
  if (!s) return null;
  let negatif = false;
  if (/^\(.*\)$/.test(s)) { negatif = true; s = s.slice(1, -1); }
  if (s.startsWith("-") || s.startsWith("−")) { negatif = !negatif; s = s.slice(1); }
  else if (s.startsWith("+")) s = s.slice(1);
  if (s.endsWith("-")) { negatif = !negatif; s = s.slice(0, -1); }
  if (!/^[\d.,']+$/.test(s)) return null;
  s = s.replace(/'/g, "");
  let entier = s, decimales = "";
  const v = s.lastIndexOf(","), p = s.lastIndexOf(".");
  if (v >= 0 && p >= 0) {
    // Les deux séparateurs : le dernier est la virgule décimale, l'autre sépare les milliers.
    const sep = Math.max(v, p);
    entier = s.slice(0, sep); decimales = s.slice(sep + 1);
    // Les milliers vont par groupes de trois chiffres, et le séparateur décimal n'apparaît qu'une fois.
    const groupes = entier.split(s[sep] === "," ? "." : ",");
    if (entier.includes(s[sep]) || groupes.slice(1).some((g) => g.length !== 3)) return null;
  } else if (v >= 0 || p >= 0) {
    const c = v >= 0 ? "," : ".";
    const morceaux = s.split(c);
    const dernier = morceaux[morceaux.length - 1];
    // Un seul séparateur suivi de 1 ou 2 chiffres : décimales. Sinon : milliers.
    if (morceaux.length === 2 && dernier.length <= 2) { entier = morceaux[0]; decimales = dernier; }
    else if (morceaux.slice(1).every((m) => m.length === 3)) { entier = morceaux.join(""); }
    else return null;
  }
  entier = entier.replace(/[.,]/g, "");
  if (!/^\d*$/.test(entier) || !/^\d{0,2}$/.test(decimales)) return null;
  if (!entier && !decimales) return null;
  const cts = parseInt(entier || "0", 10) * 100 + parseInt((decimales + "00").slice(0, 2), 10);
  return negatif ? -cts : cts;
}

/** Somme sûre d'une liste de centimes. */
export const somme = (valeurs: number[]) => valeurs.reduce((a, b) => a + b, 0);

/** Pourcentage arrondi, protégé contre la division par zéro. */
export const pourcent = (part: number, total: number) => (total <= 0 ? 0 : Math.round((part / total) * 100));
