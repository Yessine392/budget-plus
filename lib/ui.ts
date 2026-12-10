"use client";
/**
 * Petit état d'interface partagé : feuille d'ajout ouverte, opération en cours de modification,
 * et l'annonce du bas d'écran (« Dépense ajoutée · Annuler »).
 */
import { useSyncExternalStore } from "react";
import type { Operation } from "./types";

/** Message bref affiché quelques secondes, avec une action « Annuler » facultative. */
export type Annonce = { id: number; texte: string; annuler?: () => Promise<unknown> | void };

type EtatUi = { ajout: null | { sens: "depense" | "revenu"; operation?: Operation; categorieId?: string }; annonce: Annonce | null };
let etat: EtatUi = { ajout: null, annonce: null };
const abonnes = new Set<() => void>();
const publier = (p: Partial<EtatUi>) => { etat = { ...etat, ...p }; abonnes.forEach((f) => f()); };

export const useUi = () => useSyncExternalStore((f) => { abonnes.add(f); return () => abonnes.delete(f); }, () => etat, () => etat);
export const ouvrirAjout = (sens: "depense" | "revenu" = "depense", categorieId?: string) => publier({ ajout: { sens, categorieId } });
export const modifierOperation = (operation: Operation) => publier({ ajout: { sens: operation.montant < 0 ? "depense" : "revenu", operation } });
export const fermerAjout = () => publier({ ajout: null });

let compteur = 0;
export const annoncer = (texte: string, annuler?: Annonce["annuler"]) => publier({ annonce: { id: ++compteur, texte, annuler } });
/** Retire l'annonce, seulement si c'est encore celle-ci (une plus récente a pu la remplacer). */
export const retirerAnnonce = (id: number) => { if (etat.annonce?.id === id) publier({ annonce: null }); };
