"use client";
/**
 * Graphiques légers en SVG, stylés sur le thème. Chaque graphique a un équivalent textuel
 * (liste ou tableau) pour les lecteurs d'écran : le dessin lui-même est masqué (aria-hidden).
 */
import { m, useReducedMotion } from "motion/react";
import { euros } from "@/lib/argent";
import { texteMois, texteMoisCourt } from "@/lib/dates";
import type { Part, Mois } from "@/lib/stats";
import { useBudget } from "@/lib/store";

export function Anneau({ parts, total }: { parts: Part[]; total: number }) {
  const reduit = useReducedMotion();
  const { donnees } = useBudget();
  const R = 80, C = 2 * Math.PI * R, ESPACE = parts.length > 1 ? 4 : 0;
  let cumul = 0;
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[240px]">
      <svg viewBox="0 0 200 200" className="size-full -rotate-90" aria-hidden>
        <circle cx="100" cy="100" r={R} fill="none" stroke="var(--surface-forte)" strokeWidth="22" />
        {parts.map((p, i) => {
          const long = Math.max(0, p.part * C - ESPACE);
          const decalage = -cumul;
          cumul += p.part * C;
          return (
            <m.circle
              key={p.categorie.id} cx="100" cy="100" r={R} fill="none" stroke={p.categorie.couleur} strokeWidth="22"
              strokeDashoffset={decalage}
              initial={{ strokeDasharray: `0 ${C}` }}
              animate={{ strokeDasharray: `${long} ${C}` }}
              transition={reduit ? { duration: 0 } : { duration: 0.8, delay: i * 0.06, ease: [0.16, 1, 0.3, 1] }}
            />
          );
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center" aria-hidden>
        <span className="text-sm text-doux">Dépensé</span>
        <span className="chiffres text-2xl font-bold">{donnees.reglages.discret ? "•••• €" : euros(total, { rond: true })}</span>
      </div>
    </div>
  );
}

export function Barres({ mois, selection, onChoisir }: { mois: Mois[]; selection?: string; onChoisir?: (m: string) => void }) {
  const reduit = useReducedMotion();
  const { donnees } = useBudget();
  const max = Math.max(1, ...mois.map((x) => Math.max(x.depenses, x.revenus)));
  return (
    <div>
      <div className="flex h-44 items-end gap-1.5 sm:gap-2.5" aria-hidden>
        {mois.map((mo, i) => (
          <button
            key={mo.mois} tabIndex={-1} onClick={() => onChoisir?.(mo.mois)}
            className={`group flex h-full flex-1 flex-col items-center justify-end gap-1 rounded-xl ${selection === mo.mois ? "bg-surface-forte" : ""}`}
          >
            <div className="flex h-full w-full items-end justify-center gap-[3px] px-0.5 pt-2">
              <m.div className="w-1/2 max-w-3 rounded-t-md bg-[color-mix(in_srgb,var(--ok)_55%,transparent)]" initial={{ height: 0 }} animate={{ height: `${(mo.revenus / max) * 100}%` }} transition={reduit ? { duration: 0 } : { duration: 0.6, delay: i * 0.03 }} />
              <m.div className="aurore w-1/2 max-w-3 rounded-t-md" initial={{ height: 0 }} animate={{ height: `${(mo.depenses / max) * 100}%` }} transition={reduit ? { duration: 0 } : { duration: 0.6, delay: i * 0.03 }} />
            </div>
            <span className={`text-[11px] capitalize ${selection === mo.mois ? "font-semibold text-texte" : "text-doux"}`}>{texteMoisCourt(mo.mois).slice(0, 3)}</span>
          </button>
        ))}
      </div>
      <div className="mt-3 flex gap-4 text-sm text-doux" aria-hidden>
        <span className="flex items-center gap-1.5"><span className="aurore size-2.5 rounded-full" /> Dépenses</span>
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-[color-mix(in_srgb,var(--ok)_55%,transparent)]" /> Revenus</span>
      </div>
      {/* Équivalent textuel pour les lecteurs d'écran */}
      <table className="sr-only">
        <caption>Dépenses et revenus des 12 derniers mois</caption>
        <thead><tr><th scope="col">Mois</th><th scope="col">Dépenses</th><th scope="col">Revenus</th></tr></thead>
        <tbody>
          {mois.map((x) => (
            <tr key={x.mois}>
              <th scope="row">{texteMois(x.mois)}</th>
              <td>{donnees.reglages.discret ? "masqué" : euros(x.depenses)}</td>
              <td>{donnees.reglages.discret ? "masqué" : euros(x.revenus)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
