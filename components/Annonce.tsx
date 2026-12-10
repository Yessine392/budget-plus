"use client";
/**
 * Annonce du bas d'écran : confirme une action et permet de l'annuler pendant quelques secondes.
 * Lue par les lecteurs d'écran (role="status"). Le minuteur se met en pause au survol ou au focus.
 */
import { useEffect, useState } from "react";
import { AnimatePresence, m } from "motion/react";
import { Check, Undo2 } from "lucide-react";
import { retirerAnnonce, useUi } from "@/lib/ui";

const DUREE = 6000;

export function Annonce() {
  const { annonce } = useUi();
  const [pause, setPause] = useState(false);

  useEffect(() => {
    if (!annonce || pause) return;
    const t = setTimeout(() => retirerAnnonce(annonce.id), DUREE);
    return () => clearTimeout(t);
  }, [annonce, pause]);

  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+5.5rem)] z-50 mx-auto max-w-md lg:bottom-6">
      <AnimatePresence>
        {annonce && (
          <m.div
            key={annonce.id}
            initial={{ opacity: 0, y: 16, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8 }}
            onPointerEnter={() => setPause(true)} onPointerLeave={() => setPause(false)}
            onFocus={() => setPause(true)} onBlur={() => setPause(false)}
            className="verre pointer-events-auto !bg-[color-mix(in_srgb,var(--fond-2)_94%,transparent)] flex items-center gap-3 rounded-2xl py-2 pl-4 pr-2 shadow-lg"
          >
            <Check className="size-5 shrink-0 text-ok" aria-hidden />
            <p className="min-w-0 flex-1 truncate text-sm">{annonce.texte}</p>
            {annonce.annuler && (
              <button
                className="bouton bouton-second min-h-10 shrink-0 gap-1.5 px-3 text-sm"
                onClick={async () => { const a = annonce; retirerAnnonce(a.id); await a.annuler?.(); }}
              >
                <Undo2 className="size-4" aria-hidden /> Annuler
              </button>
            )}
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}
