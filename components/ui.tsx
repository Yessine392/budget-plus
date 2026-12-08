"use client";
/** Briques d'interface : cartes en verre, titres, barres de progression, feuilles, états vides. */
import { useEffect, useId, useRef, type ReactNode } from "react";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import { X } from "lucide-react";
import type { EtatEnveloppe } from "@/lib/budget";

export function Carte({ children, className = "", as: As = "section", ...rest }: { children: ReactNode; className?: string; as?: "section" | "div" | "article"; "aria-labelledby"?: string }) {
  return <As className={`verre rounded-carte p-5 ${className}`} {...rest}>{children}</As>;
}

export function TitrePage({ titre, sousTitre, action }: { titre: string; sousTitre?: ReactNode; action?: ReactNode }) {
  return (
    <header className="mb-5 flex items-end justify-between gap-3 pt-2">
      <div>
        <h1 className="text-[28px] font-bold leading-tight tracking-tight sm:text-[34px]">{titre}</h1>
        {sousTitre && <p className="mt-1 text-doux">{sousTitre}</p>}
      </div>
      {action}
    </header>
  );
}

export function TitreSection({ id, children, action }: { id?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-2">
      <h2 id={id} className="text-[17px] font-semibold tracking-tight">{children}</h2>
      {action}
    </div>
  );
}

const COULEUR_ETAT: Record<EtatEnveloppe, string> = { ok: "var(--ok)", attention: "var(--attention)", depasse: "var(--depasse)" };
export const TEXTE_ETAT: Record<EtatEnveloppe, string> = { ok: "dans le budget", attention: "bientôt atteint", depasse: "dépassé" };

/** Barre de progression animée. L'état est aussi donné en texte (jamais seulement par la couleur). */
export function Barre({ ratio, etat = "ok", couleur, label }: { ratio: number; etat?: EtatEnveloppe; couleur?: string; label: string }) {
  const reduit = useReducedMotion();
  const pct = Math.max(0, Math.min(1, ratio)) * 100;
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(ratio * 100)} className="h-2.5 w-full overflow-hidden rounded-full bg-surface-forte">
      <m.div
        className="h-full rounded-full"
        style={{ background: couleur ?? COULEUR_ETAT[etat] }}
        initial={{ width: reduit ? `${pct}%` : 0 }}
        animate={{ width: `${pct}%` }}
        transition={{ type: "spring", stiffness: 80, damping: 18 }}
      />
    </div>
  );
}

/**
 * Feuille glissante (en bas sur téléphone, au centre sur grand écran), à ressort.
 * Se ferme avec Échap, un glissement vers le bas ou un clic à côté. Le focus y est placé à l'ouverture.
 */
export function Feuille({ ouverte, onFermer, titre, children, large }: { ouverte: boolean; onFermer: () => void; titre: string; children: ReactNode; large?: boolean }) {
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  const reduit = useReducedMotion();
  useEffect(() => {
    if (!ouverte) return;
    const avant = document.activeElement as HTMLElement | null;
    const t = setTimeout(() => ref.current?.querySelector<HTMLElement>("[autofocus], button, input, select, textarea")?.focus(), 50);
    const clavier = (e: KeyboardEvent) => {
      if (e.key === "Escape") onFermer();
      if (e.key === "Tab" && ref.current) {
        // Garde le focus dans la feuille
        const f = [...ref.current.querySelectorAll<HTMLElement>("button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])")].filter((x) => !x.hasAttribute("disabled"));
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    };
    document.addEventListener("keydown", clavier);
    document.body.style.overflow = "hidden";
    return () => { clearTimeout(t); document.removeEventListener("keydown", clavier); document.body.style.overflow = ""; avant?.focus?.(); };
  }, [ouverte, onFermer]);

  return (
    <AnimatePresence>
      {ouverte && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
          <m.div className="absolute inset-0 bg-black/50 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onFermer} />
          <m.div
            ref={ref}
            role="dialog" aria-modal="true" aria-labelledby={id}
            className={`relative max-h-[94dvh] w-full min-w-0 overflow-y-auto overflow-x-hidden rounded-t-[28px] border border-bord bg-fond-2 p-5 pt-3 pb-[calc(env(safe-area-inset-bottom)+16px)] shadow-2xl sm:rounded-[28px] ${large ? "sm:max-w-2xl" : "sm:max-w-md"}`}
            initial={reduit ? { opacity: 0 } : { y: "100%" }}
            animate={reduit ? { opacity: 1 } : { y: 0 }}
            exit={reduit ? { opacity: 0 } : { y: "100%" }}
            transition={{ type: "spring", stiffness: 380, damping: 36 }}
            drag={reduit ? false : "y"}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, i) => { if (i.offset.y > 120 || i.velocity.y > 600) onFermer(); }}
          >
            <div className="mx-auto mb-2 h-1.5 w-10 rounded-full bg-surface-forte sm:hidden" aria-hidden />
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 id={id} className="text-lg font-semibold">{titre}</h2>
              <button onClick={onFermer} className="grid size-10 place-items-center rounded-full bg-surface-forte" aria-label="Fermer">
                <X className="size-5" aria-hidden />
              </button>
            </div>
            {children}
          </m.div>
        </div>
      )}
    </AnimatePresence>
  );
}

/** État vide ou d'erreur : un message humain et une action proposée. */
export function EtatVide({ icone, titre, texte, action }: { icone: ReactNode; titre: string; texte: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-4 py-10 text-center">
      <div className="mb-4 grid size-16 place-items-center rounded-3xl bg-surface-forte text-turquoise">{icone}</div>
      <h3 className="text-lg font-semibold">{titre}</h3>
      <p className="mt-1 max-w-sm text-doux">{texte}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Interrupteur({ actif, onChange, label, description }: { actif: boolean; onChange: (v: boolean) => void; label: string; description?: string }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 py-3">
      <span>
        <span className="block font-medium">{label}</span>
        {description && <span className="block text-sm text-doux">{description}</span>}
      </span>
      <button type="button" role="switch" aria-checked={actif} onClick={() => onChange(!actif)} className={`relative h-8 w-14 shrink-0 rounded-full transition-colors ${actif ? "aurore" : "bg-surface-forte border border-bord"}`}>
        <span className="sr-only">{label}</span>
        <m.span layout className="absolute top-1 size-6 rounded-full bg-white shadow" style={{ left: actif ? 28 : 4 }} transition={{ type: "spring", stiffness: 500, damping: 30 }} />
      </button>
    </label>
  );
}
