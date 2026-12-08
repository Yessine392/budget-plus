"use client";
/** Petit état d'interface partagé : feuille d'ajout ouverte, opération en cours de modification. */
import { useSyncExternalStore } from "react";
import type { Operation } from "./types";

type EtatUi = { ajout: null | { sens: "depense" | "revenu"; operation?: Operation; categorieId?: string } };
let etat: EtatUi = { ajout: null };
const abonnes = new Set<() => void>();
const publier = (p: Partial<EtatUi>) => { etat = { ...etat, ...p }; abonnes.forEach((f) => f()); };

export const useUi = () => useSyncExternalStore((f) => { abonnes.add(f); return () => abonnes.delete(f); }, () => etat, () => etat);
export const ouvrirAjout = (sens: "depense" | "revenu" = "depense", categorieId?: string) => publier({ ajout: { sens, categorieId } });
export const modifierOperation = (operation: Operation) => publier({ ajout: { sens: operation.montant < 0 ? "depense" : "revenu", operation } });
export const fermerAjout = () => publier({ ajout: null });
