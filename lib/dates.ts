/**
 * Dates : on travaille avec des jours locaux « AAAA-MM-JJ », sans heure ni fuseau.
 * C'est ce qu'affichent les relevés bancaires, et cela évite les décalages d'un jour.
 */

export type Jour = string; // « 2026-12-08 »

const deux = (n: number) => String(n).padStart(2, "0");

export function versJour(d: Date): Jour {
  return `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`;
}
export function depuisJour(j: Jour): Date {
  const [a, m, d] = j.split("-").map(Number);
  return new Date(a, m - 1, d, 12); // midi : à l'abri des changements d'heure
}
export const aujourdhui = (): Jour => versJour(new Date());

export function joursDansMois(annee: number, mois0: number): number {
  return new Date(annee, mois0 + 1, 0).getDate();
}

/** Ajoute n jours (n peut être négatif). */
export function ajouterJours(j: Jour, n: number): Jour {
  const d = depuisJour(j);
  d.setDate(d.getDate() + n);
  return versJour(d);
}

/**
 * Ajoute n mois en gardant le « jour voulu » : le 31 janvier + 1 mois = 28 ou 29 février,
 * puis le 31 mars si on repart du jour voulu 31.
 */
export function ajouterMois(j: Jour, n: number, jourVoulu?: number): Jour {
  const [a, m, d] = j.split("-").map(Number);
  const total = a * 12 + (m - 1) + n;
  const na = Math.floor(total / 12), nm = total % 12;
  const jour = Math.min(jourVoulu ?? d, joursDansMois(na, nm));
  return `${na}-${deux(nm + 1)}-${deux(jour)}`;
}

/** Nombre de jours de a à b (b − a). */
export function ecartJours(a: Jour, b: Jour): number {
  return Math.round((depuisJour(b).getTime() - depuisJour(a).getTime()) / 86_400_000);
}

/** Date au jour donné du mois de j, ramené au dernier jour du mois si besoin. */
export function jourDuMois(j: Jour, jour: number): Jour {
  const [a, m] = j.split("-").map(Number);
  return `${a}-${deux(m)}-${deux(Math.min(jour, joursDansMois(a, m - 1)))}`;
}

export const moisDe = (j: Jour) => j.slice(0, 7); // « 2026-12 »

const fJourMois = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long" });
const fJourCourt = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" });
const fMois = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric" });
const fMoisCourt = new Intl.DateTimeFormat("fr-FR", { month: "short" });
const fComplet = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long" });

export const texteJourMois = (j: Jour) => fJourMois.format(depuisJour(j));
export const texteJourCourt = (j: Jour) => fJourCourt.format(depuisJour(j)).replace(".", "");
export const texteMois = (mois: string) => fMois.format(depuisJour(mois + "-01"));
export const texteMoisCourt = (mois: string) => fMoisCourt.format(depuisJour(mois + "-01")).replace(".", "");
export const texteComplet = (j: Jour) => fComplet.format(depuisJour(j));

/** « aujourd'hui », « demain », « dans 3 jours », « 12 décembre » */
export function texteRelatif(j: Jour, ref: Jour = aujourdhui()): string {
  const e = ecartJours(ref, j);
  if (e === 0) return "aujourd'hui";
  if (e === 1) return "demain";
  if (e === -1) return "hier";
  if (e > 1 && e < 7) return `dans ${e} jours`;
  return texteJourMois(j);
}

/** Lit une date de relevé : « 08/12/2026 », « 8/12/26 », « 2026-12-08 », « 20261208 », « 08.12.2026 ». */
export function lireDate(brut: string): Jour | null {
  const s = String(brut ?? "").trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return valide(+m[1], +m[2], +m[3]);
  m = s.match(/^(\d{4})(\d{2})(\d{2})/);
  if (m) return valide(+m[1], +m[2], +m[3]);
  m = s.match(/^(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{2,4})$/);
  if (m) {
    let a = +m[3];
    if (a < 100) a += 2000;
    return valide(a, +m[2], +m[1]);
  }
  return null;
}
function valide(a: number, m: number, d: number): Jour | null {
  if (m < 1 || m > 12 || d < 1 || d > joursDansMois(a, m - 1) || a < 1970 || a > 2100) return null;
  return `${a}-${deux(m)}-${deux(d)}`;
}
