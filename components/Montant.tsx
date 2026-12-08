"use client";
/**
 * Affiche un montant. En mode discret, il est masqué (« •••• € ») mais reste annoncé
 * comme « montant masqué » aux lecteurs d'écran. Avec `anime`, le chiffre défile quand il change.
 */
import { useEffect, useRef, useState } from "react";
import { animate, useReducedMotion } from "motion/react";
import { euros } from "@/lib/argent";
import { useBudget } from "@/lib/store";

type Props = { centimes: number; rond?: boolean; signe?: boolean; anime?: boolean; className?: string; colore?: boolean };

export function Montant({ centimes, rond, signe, anime, className = "", colore }: Props) {
  const { donnees } = useBudget();
  const reduit = useReducedMotion();
  const [affiche, setAffiche] = useState(centimes);
  const precedent = useRef(centimes);

  useEffect(() => {
    if (!anime || reduit) { setAffiche(centimes); precedent.current = centimes; return; }
    const ctrl = animate(precedent.current, centimes, {
      duration: 0.9, ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setAffiche(Math.round(v)),
    });
    precedent.current = centimes;
    return () => ctrl.stop();
  }, [centimes, anime, reduit]);

  const couleur = colore ? (centimes > 0 ? "text-ok" : "") : "";
  if (donnees.reglages.discret) {
    return <span className={`chiffres ${className}`} aria-label="montant masqué">•••• €</span>;
  }
  return (
    <span className={`chiffres ${couleur} ${className}`} aria-label={euros(centimes, { rond, signe })}>
      <span aria-hidden>{euros(affiche, { rond, signe })}</span>
    </span>
  );
}
