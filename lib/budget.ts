/**
 * Les calculs au cœur de Budget + : période de paie, reste à vivre, enveloppes,
 * objectifs d'épargne, soldes. Toutes les fonctions sont pures et testées.
 */
import type { Categorie, Compte, Donnees, Objectif, Operation, Recurrence } from "./types";
import { ajouterJours, ajouterMois, ecartJours, jourDuMois, type Jour } from "./dates";
import { echeancesEntre } from "./recurrences";
import { somme } from "./argent";

export type Periode = { debut: Jour; fin: Jour; dernierJour: Jour; joursRestants: number; joursTotal: number };

/**
 * Période de paie qui contient `aujourdhui` : du dernier jour de paie (inclus) au prochain (exclu).
 * Avec une paie le 31, on retombe sur le dernier jour des mois courts.
 */
export function periodeDePaie(jourDePaie: number, aujourdhui: Jour): Periode {
  let debut = jourDuMois(aujourdhui, jourDePaie);
  if (debut > aujourdhui) debut = ajouterMois(debut, -1, jourDePaie);
  const fin = ajouterMois(debut, 1, jourDePaie);
  return {
    debut, fin,
    dernierJour: ajouterJours(fin, -1),
    joursRestants: Math.max(1, ecartJours(aujourdhui, fin)),
    joursTotal: ecartJours(debut, fin),
  };
}

export const comptesDuBudget = (comptes: Compte[]) => new Set(comptes.filter((c) => c.dansLeBudget && !c.archive).map((c) => c.id));

export type Echeance = { recurrence: Recurrence; date: Jour };

export type ResteAVivre = {
  periode: Periode;
  /** Revenus déjà reçus + revenus attendus d'ici la fin de la période. */
  revenus: number;
  /** Dépenses déjà passées (positif). */
  depense: number;
  /** Charges récurrentes encore à venir dans la période (positif). */
  aVenir: number;
  /** Toutes les charges fixes de la période, passées et à venir (positif). */
  chargesFixes: number;
  /** Ce qu'il reste pour vivre jusqu'à la prochaine paie. Peut être négatif. */
  reste: number;
  parJour: number;
  /** Part déjà utilisée des revenus de la période, de 0 à 1 (plafonnée). */
  utilise: number;
  prochaines: Echeance[];
};

/**
 * Reste à vivre = opérations de la période sur les comptes du budget
 *               + échéances récurrentes encore à venir d'ici la prochaine paie.
 */
export function resteAVivre(d: Pick<Donnees, "comptes" | "operations" | "recurrences" | "reglages">, aujourdhui: Jour): ResteAVivre {
  const periode = periodeDePaie(d.reglages.jourDePaie, aujourdhui);
  const budget = comptesDuBudget(d.comptes);
  const ops = d.operations.filter((o) => budget.has(o.compteId) && o.date >= periode.debut && o.date < periode.fin);
  const recus = somme(ops.filter((o) => o.montant > 0).map((o) => o.montant));
  const depense = -somme(ops.filter((o) => o.montant < 0).map((o) => o.montant));

  const prochaines: Echeance[] = [];
  for (const r of d.recurrences) {
    if (!budget.has(r.compteId)) continue;
    // Les échéances d'aujourd'hui sont déjà matérialisées : on part de demain.
    for (const date of echeancesEntre(r, ajouterJours(aujourdhui, 1), periode.fin)) prochaines.push({ recurrence: r, date });
  }
  prochaines.sort((a, b) => a.date.localeCompare(b.date) || a.recurrence.montant - b.recurrence.montant);
  const attendus = somme(prochaines.filter((e) => e.recurrence.montant > 0).map((e) => e.recurrence.montant));
  const aVenir = -somme(prochaines.filter((e) => e.recurrence.montant < 0).map((e) => e.recurrence.montant));

  const fixesPassees = -somme(ops.filter((o) => o.montant < 0 && o.source === "recurrence").map((o) => o.montant));
  const chargesFixes = fixesPassees + aVenir;
  const revenus = recus + attendus;
  const reste = revenus - depense - aVenir;
  const parJour = Math.floor(reste / periode.joursRestants);
  const utilise = revenus <= 0 ? (depense + aVenir > 0 ? 1 : 0) : Math.min(1, Math.max(0, (depense + aVenir) / revenus));
  return { periode, revenus, depense, aVenir, chargesFixes, reste, parJour, utilise, prochaines };
}

/**
 * Prévision de fin de période : si les dépenses du quotidien (hors charges fixes) continuent
 * au même rythme que depuis la paie, combien restera-t-il la veille de la prochaine paie ?
 * Rien avant 5 jours écoulés : trop tôt pour parler de rythme.
 */
export function prevision(r: ResteAVivre): { fin: number; rythme: number } | null {
  const ecoules = r.periode.joursTotal - r.periode.joursRestants + 1; // aujourd'hui compris
  const joursApres = r.periode.joursRestants - 1; // jours après aujourd'hui
  const fixesPassees = r.chargesFixes - r.aVenir;
  const quotidien = r.depense - fixesPassees;
  if (ecoules < 5 || joursApres < 1 || quotidien <= 0) return null;
  const rythme = Math.round(quotidien / ecoules);
  return { fin: r.reste - rythme * joursApres, rythme };
}

export type Humeur = "bien" | "attention" | "depasse" | "vide";

/**
 * Message toujours bienveillant, jamais culpabilisant.
 * On compare le budget par jour actuel à celui « prévu » en début de période.
 */
export function message(r: ResteAVivre, aucuneDonnee: boolean): { humeur: Humeur; texte: string } {
  if (aucuneDonnee) return { humeur: "vide", texte: "Ajoute ta première dépense avec le bouton +, ou importe ton relevé : le calcul se fait tout seul." };
  if (r.reste < 0) {
    return { humeur: "depasse", texte: "Le mois est serré, ça arrive. Regarde les prochaines charges : certaines peuvent peut-être attendre. Et si besoin, un point conseil budget peut t'aider gratuitement." };
  }
  // Ce qu'on pouvait dépenser par jour en début de période, une fois les charges fixes payées.
  const prevuParJour = Math.floor((r.revenus - r.chargesFixes) / Math.max(1, r.periode.joursTotal));
  if (r.parJour >= prevuParJour) {
    const ecart = r.parJour - prevuParJour;
    return { humeur: "bien", texte: ecart >= 100 ? `Tu tiens bien le cap : tu as ${Math.floor(ecart / 100)} € de plus par jour que prévu.` : "Tu tiens le cap, continue comme ça." };
  }
  if (r.parJour >= prevuParJour * 0.7) return { humeur: "attention", texte: "Un peu plus de dépenses que prévu ces derniers jours. Rien de grave : quelques jours tranquilles et tout rentre dans l'ordre." };
  return { humeur: "attention", texte: "Le rythme est un peu rapide ce mois-ci. Garde un œil sur tes enveloppes, tu peux encore ajuster." };
}

export type EtatEnveloppe = "ok" | "attention" | "depasse";
export type Enveloppe = { categorie: Categorie; depense: number; budget: number; ratio: number; etat: EtatEnveloppe };

/** Dépenses de la période par catégorie, comparées à l'enveloppe de chaque catégorie. */
export function enveloppes(d: Pick<Donnees, "comptes" | "operations" | "categories">, periode: Periode, toutes = false): Enveloppe[] {
  const budget = comptesDuBudget(d.comptes);
  const parCat = new Map<string, number>();
  for (const o of d.operations) {
    if (o.montant >= 0 || !budget.has(o.compteId) || o.date < periode.debut || o.date >= periode.fin) continue;
    parCat.set(o.categorieId, (parCat.get(o.categorieId) ?? 0) - o.montant);
  }
  return d.categories
    .filter((c) => c.sens === "depense" && !c.archive && (toutes || c.budget > 0))
    .map((categorie) => {
      const depense = parCat.get(categorie.id) ?? 0;
      const ratio = categorie.budget > 0 ? depense / categorie.budget : 0;
      const etat: EtatEnveloppe = categorie.budget > 0 && ratio > 1 ? "depasse" : ratio >= 0.8 ? "attention" : "ok";
      return { categorie, depense, budget: categorie.budget, ratio, etat };
    })
    .sort((a, b) => a.categorie.ordre - b.categorie.ordre);
}

/** Solde d'un compte : solde initial + toutes ses opérations jusqu'à aujourd'hui inclus. */
export function solde(compte: Compte, operations: Operation[], jusquAu?: Jour): number {
  return compte.soldeInitial + somme(operations.filter((o) => o.compteId === compte.id && (!jusquAu || o.date <= jusquAu)).map((o) => o.montant));
}

export type EtatObjectif = { objectif: Objectif; epargne: number; ratio: number; reste: number; moisRestants: number | null; mensuel: number | null; atteint: boolean };

/**
 * Un versement vers un objectif est une opération (négative sur le compte d'où part l'argent)
 * qui porte l'identifiant de l'objectif. Un retrait est une opération positive.
 */
export function etatObjectif(o: Objectif, operations: Operation[], aujourdhui: Jour): EtatObjectif {
  const epargne = -somme(operations.filter((x) => x.objectifId === o.id).map((x) => x.montant));
  const reste = Math.max(0, o.cible - epargne);
  let moisRestants: number | null = null, mensuel: number | null = null;
  if (o.dateCible) {
    const [a1, m1] = aujourdhui.split("-").map(Number);
    const [a2, m2] = o.dateCible.split("-").map(Number);
    moisRestants = Math.max(1, (a2 - a1) * 12 + (m2 - m1));
    mensuel = reste === 0 ? 0 : Math.ceil(reste / moisRestants / 100) * 100; // arrondi à l'euro supérieur
  }
  return { objectif: o, epargne, ratio: o.cible > 0 ? Math.min(1, epargne / o.cible) : 0, reste, moisRestants, mensuel, atteint: epargne >= o.cible && o.cible > 0 };
}

/**
 * Calcul du démarrage en 1 minute : à partir du revenu et des charges fixes,
 * combien reste-t-il sur un mois type, et par jour ?
 */
export function estimationDemarrage(revenu: number, charges: number[], joursDansLeMois = 30) {
  const total = somme(charges.map(Math.abs));
  const reste = revenu - total;
  return { charges: total, reste, parJour: Math.floor(reste / joursDansLeMois) };
}
