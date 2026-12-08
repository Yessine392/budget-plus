"use client";
/** Écran de verrouillage : code à 4 à 8 chiffres, ou biométrie si elle a été activée. */
import { useEffect, useState } from "react";
import { m, useReducedMotion } from "motion/react";
import { Delete, Fingerprint, Lock } from "lucide-react";
import { deverrouillerAvecBiometrie, deverrouillerAvecCode, useBudget } from "@/lib/store";

export function EcranVerrou() {
  const { verrou } = useBudget();
  const reduit = useReducedMotion();
  const [code, setCode] = useState("");
  const [erreur, setErreur] = useState(false);
  const [occupe, setOccupe] = useState(false);

  async function essayer(c = code) {
    if (c.length < 4 || occupe) return;
    setOccupe(true);
    const ok = await deverrouillerAvecCode(c);
    setOccupe(false);
    if (!ok) { setErreur(true); setCode(""); }
  }

  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) setCode((c) => (c.length < 8 ? c + e.key : c));
      else if (e.key === "Backspace") setCode((c) => c.slice(0, -1));
      else if (e.key === "Enter") essayer();
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  });

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col items-center justify-center gap-6 p-6">
      <div className="aurore grid size-16 place-items-center rounded-3xl text-white"><Lock className="size-8" aria-hidden /></div>
      <div className="text-center">
        <h1 className="text-2xl font-bold">Budget + est verrouillé</h1>
        <p className="mt-1 text-doux">Tape ton code pour ouvrir tes données.</p>
      </div>
      <m.div
        key={erreur ? "e" + code.length : "ok"}
        animate={erreur && !reduit ? { x: [0, -10, 10, -6, 6, 0] } : {}}
        className="flex h-6 items-center gap-3" aria-hidden
      >
        {Array.from({ length: Math.max(4, code.length) }, (_, i) => (
          <span key={i} className={`size-3.5 rounded-full ${i < code.length ? "aurore" : "bg-surface-forte"}`} />
        ))}
      </m.div>
      <p role="status" className="h-5 text-sm text-depasse">{erreur ? "Ce n'est pas le bon code. Réessaie." : ""}</p>
      <label className="sr-only" htmlFor="code-verrou">Code</label>
      <input id="code-verrou" type="password" inputMode="numeric" autoComplete="current-password" className="sr-only" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 8))} onKeyDown={(e) => e.key === "Enter" && essayer()} />
      <div className="grid w-full grid-cols-3 gap-3">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((t) => (
          <button key={t} onClick={() => { setErreur(false); setCode((c) => (c.length < 8 ? c + t : c)); }} className="chiffres h-16 rounded-2xl bg-surface-forte text-2xl font-semibold">{t}</button>
        ))}
        {verrou.biometrie ? (
          <button onClick={() => deverrouillerAvecBiometrie()} className="grid h-16 place-items-center rounded-2xl bg-surface-forte" aria-label="Déverrouiller avec la biométrie">
            <Fingerprint className="size-7 text-turquoise" aria-hidden />
          </button>
        ) : <span />}
        <button onClick={() => { setErreur(false); setCode((c) => (c.length < 8 ? c + "0" : c)); }} className="chiffres h-16 rounded-2xl bg-surface-forte text-2xl font-semibold">0</button>
        <button onClick={() => setCode((c) => c.slice(0, -1))} className="grid h-16 place-items-center rounded-2xl bg-surface-forte" aria-label="Effacer"><Delete className="size-6" aria-hidden /></button>
      </div>
      <button onClick={() => essayer()} disabled={code.length < 4 || occupe} className="bouton bouton-principal w-full">{occupe ? "Ouverture…" : "Déverrouiller"}</button>
      <p className="text-center text-xs text-doux">Code oublié ? Les données chiffrées ne peuvent pas être récupérées sans lui. Tu peux restaurer une sauvegarde après avoir tout effacé dans les réglages du navigateur.</p>
    </main>
  );
}
