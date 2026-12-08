"use client";
/** Jauge circulaire du mois : l'anneau se remplit selon la part du budget déjà utilisée. */
import { m, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";

export function Jauge({ utilise, humeur, children }: { utilise: number; humeur: "bien" | "attention" | "depasse" | "vide"; children: ReactNode }) {
  const reduit = useReducedMotion();
  const R = 118, C = 2 * Math.PI * R, ARC = 0.75; // anneau ouvert en bas, sur 270°
  const couleur = humeur === "depasse" ? "var(--depasse)" : humeur === "attention" ? "var(--attention)" : "url(#jauge-aurore)";
  return (
    <div className="@container relative mx-auto aspect-square w-full max-w-[300px]">
      <svg viewBox="0 0 280 280" className="absolute inset-0 size-full" aria-hidden>
        <defs>
          <linearGradient id="jauge-aurore" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" stopColor="#3DDC97" />
            <stop offset="50%" stopColor="#14B8C4" />
            <stop offset="100%" stopColor="#2D3FB0" />
          </linearGradient>
        </defs>
        {/* Rotation dans le SVG (et non en CSS) : le dessin ne déborde pas de son cadre. */}
        <g transform="rotate(135 140 140)">
        <circle cx="140" cy="140" r={R} fill="none" stroke="var(--surface-forte)" strokeWidth="16" strokeLinecap="round" strokeDasharray={`${C * ARC} ${C}`} />
        {/* La partie colorée représente ce qui reste : elle se vide au fil du mois. */}
        <m.circle
          cx="140" cy="140" r={R} fill="none" stroke={couleur} strokeWidth="16" strokeLinecap="round"
          initial={{ strokeDasharray: `0 ${C}` }}
          animate={{ strokeDasharray: `${Math.max(0.001, C * ARC * (1 - utilise))} ${C}` }}
          transition={reduit ? { duration: 0 } : { type: "spring", stiffness: 40, damping: 14, delay: 0.15 }}
        />
        </g>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center px-8 text-center">{children}</div>
    </div>
  );
}
