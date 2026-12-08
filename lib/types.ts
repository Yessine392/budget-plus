/** Modèle de données de Budget +. Montants en centimes entiers, dates « AAAA-MM-JJ ». */
import type { Jour } from "./dates";

export type TypeCompte = "courant" | "epargne" | "especes";

export type Compte = {
  id: string;
  nom: string;
  type: TypeCompte;
  soldeInitial: number;
  /** Pris en compte dans le reste à vivre (courant et espèces par défaut). */
  dansLeBudget: boolean;
  couleur: string;
  archive: boolean;
  creeLe: Jour;
};

export type SourceOperation = "manuel" | "import" | "recurrence" | "objectif";

export type Operation = {
  id: string;
  compteId: string;
  date: Jour;
  /** Négatif = dépense, positif = revenu. */
  montant: number;
  libelle: string;
  note?: string;
  categorieId: string;
  source: SourceOperation;
  recurrenceId?: string;
  /** Échéance de la récurrence couverte par cette opération. */
  echeance?: Jour;
  /** Empreinte utilisée pour repérer les doublons à l'import. */
  empreinte?: string;
  objectifId?: string;
  creeLe: string;
};

export type Sens = "depense" | "revenu";

export type Categorie = {
  id: string;
  nom: string;
  icone: string;
  couleur: string;
  sens: Sens;
  /** Enveloppe mensuelle en centimes, 0 = pas d'enveloppe. */
  budget: number;
  ordre: number;
  archive: boolean;
};

export type Regle = {
  id: string;
  motif: string;
  categorieId: string;
  origine: "defaut" | "utilisateur";
  utilisations: number;
};

export type Frequence = "hebdo" | "mensuelle" | "trimestrielle" | "annuelle";
export type GenreRecurrence = "charge" | "abonnement" | "revenu";

export type Recurrence = {
  id: string;
  libelle: string;
  montant: number;
  categorieId: string;
  compteId: string;
  frequence: Frequence;
  /** Prochaine échéance pas encore passée en opération. */
  prochaine: Jour;
  /** Jour voulu du mois (pour les fréquences mensuelles et plus), afin de retomber sur le 31. */
  jour: number;
  genre: GenreRecurrence;
  rappelJours: number;
  active: boolean;
  debut: Jour;
};

export type Objectif = {
  id: string;
  nom: string;
  icone: string;
  couleur: string;
  cible: number;
  dateCible?: Jour;
  atteintLe?: Jour;
  creeLe: Jour;
};

export type Theme = "systeme" | "clair" | "sombre";

export type Reglages = {
  id: "reglages";
  jourDePaie: number;
  revenuMensuel: number;
  demarre: boolean;
  discret: boolean;
  theme: Theme;
  /** Libellés d'abonnements probables que l'utilisateur a choisi d'ignorer. */
  suggestionsIgnorees: string[];
};

/** Toutes les données de l'utilisateur, telles que tenues en mémoire. */
export type Donnees = {
  comptes: Compte[];
  operations: Operation[];
  categories: Categorie[];
  regles: Regle[];
  recurrences: Recurrence[];
  objectifs: Objectif[];
  reglages: Reglages;
};

export type NomTable = Exclude<keyof Donnees, "reglages">;

export const REGLAGES_DEFAUT: Reglages = {
  id: "reglages",
  jourDePaie: 1,
  revenuMensuel: 0,
  demarre: false,
  discret: false,
  theme: "systeme",
  suggestionsIgnorees: [],
};
