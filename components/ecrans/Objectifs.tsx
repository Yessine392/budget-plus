"use client";
/** Objectifs d'épargne : montant cible, date, versement mensuel conseillé, et une petite fête à l'arrivée. */
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import { Plus, Target, PartyPopper } from "lucide-react";
import type { Objectif } from "@/lib/types";
import { compteParDefaut, enregistrerObjectif, supprimerObjectif, useBudget, verser } from "@/lib/store";
import { etatObjectif, type EtatObjectif } from "@/lib/budget";
import { aujourdhui, texteJourMois } from "@/lib/dates";
import { lireMontant } from "@/lib/argent";
import { nouvelId } from "@/lib/id";
import { COULEURS_PROPOSEES } from "@/lib/categories";
import { Carte, EtatVide, Feuille, TitrePage } from "../ui";
import { Icone } from "../Icone";
import { Montant } from "../Montant";

const IDEES = [
  { nom: "Coussin de sécurité", icone: "Umbrella" }, { nom: "Vacances", icone: "Plane" }, { nom: "Permis de conduire", icone: "Car" },
  { nom: "Cadeaux de fin d'année", icone: "Gift" }, { nom: "Rentrée scolaire", icone: "GraduationCap" }, { nom: "Projet", icone: "Sparkles" },
];

export function Objectifs() {
  const { donnees } = useBudget();
  const jour = aujourdhui();
  const etats = useMemo(() => donnees.objectifs.map((o) => etatObjectif(o, donnees.operations, jour)), [donnees, jour]);
  const [creation, setCreation] = useState(false);
  const [versement, setVersement] = useState<EtatObjectif | null>(null);
  const [fete, setFete] = useState<string | null>(null);

  // Célébration quand un objectif vient d'être atteint
  const avant = useRef(new Map(etats.map((e) => [e.objectif.id, e.atteint])));
  useEffect(() => {
    for (const e of etats) {
      if (e.atteint && avant.current.get(e.objectif.id) === false) {
        setFete(e.objectif.nom);
        if (!e.objectif.atteintLe) enregistrerObjectif({ ...e.objectif, atteintLe: jour });
      }
    }
    avant.current = new Map(etats.map((e) => [e.objectif.id, e.atteint]));
  }, [etats, jour]);

  return (
    <div>
      <TitrePage titre="Objectifs" sousTitre="Mettre de côté, petit à petit." action={<button onClick={() => setCreation(true)} className="bouton bouton-second !min-h-10 text-sm"><Plus className="size-4" aria-hidden />Objectif</button>} />
      {etats.length === 0 ? (
        <Carte><EtatVide icone={<Target className="size-8" />} titre="Un objectif, même petit, ça motive" texte="Vacances, coussin de sécurité, permis… Fixe un montant et une date : Budget + te dit combien mettre de côté chaque mois." action={<button onClick={() => setCreation(true)} className="bouton bouton-principal"><Plus className="size-5" aria-hidden />Créer un objectif</button>} /></Carte>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {etats.map((e) => <CarteObjectif key={e.objectif.id} e={e} onVerser={() => setVersement(e)} />)}
        </div>
      )}
      <p className="mt-6 text-sm text-doux">Budget + t&apos;aide à suivre ton épargne. Il ne recommande aucun placement ni produit financier.</p>
      <NouvelObjectif ouverte={creation} onFermer={() => setCreation(false)} />
      <Versement e={versement} onFermer={() => setVersement(null)} />
      <Fete nom={fete} onFin={() => setFete(null)} />
    </div>
  );
}

function CarteObjectif({ e, onVerser }: { e: EtatObjectif; onVerser: () => void }) {
  const reduit = useReducedMotion();
  const R = 42, C = 2 * Math.PI * R;
  return (
    <Carte as="article">
      <div className="flex items-start gap-4">
        <div className="relative size-24 shrink-0">
          <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden>
            <circle cx="50" cy="50" r={R} fill="none" stroke="var(--surface-forte)" strokeWidth="9" />
            <m.circle cx="50" cy="50" r={R} fill="none" stroke={e.objectif.couleur} strokeWidth="9" strokeLinecap="round" initial={{ strokeDasharray: `0 ${C}` }} animate={{ strokeDasharray: `${C * e.ratio} ${C}` }} transition={reduit ? { duration: 0 } : { type: "spring", stiffness: 50, damping: 15 }} />
          </svg>
          <span className="absolute inset-0 grid place-items-center" style={{ color: e.objectif.couleur }}><Icone nom={e.objectif.icone} className="size-8" /></span>
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg font-semibold">{e.objectif.nom}</h2>
          <p className="text-2xl font-bold"><Montant centimes={e.epargne} rond /></p>
          <p className="text-sm text-doux">sur <Montant centimes={e.objectif.cible} rond /> · {Math.round(e.ratio * 100)} %</p>
        </div>
      </div>
      <p className="mt-4 text-sm">
        {e.atteint ? <span className="font-semibold text-ok">Objectif atteint, bravo !</span>
          : e.mensuel !== null ? <>Pour y arriver le {texteJourMois(e.objectif.dateCible!)}, mets de côté <strong><Montant centimes={e.mensuel} rond /> par mois</strong>.</>
          : <>Encore <strong><Montant centimes={e.reste} rond /></strong> à mettre de côté, à ton rythme.</>}
      </p>
      <div className="mt-4 flex gap-2">
        <button onClick={onVerser} className="bouton bouton-principal flex-1 !min-h-11">Mettre de côté</button>
        <button onClick={() => { if (confirm(`Supprimer l'objectif « ${e.objectif.nom} » ? Les versements restent dans tes opérations.`)) supprimerObjectif(e.objectif.id); }} className="bouton bouton-second !min-h-11 text-sm">Supprimer</button>
      </div>
    </Carte>
  );
}

function NouvelObjectif({ ouverte, onFermer }: { ouverte: boolean; onFermer: () => void }) {
  const [nom, setNom] = useState("");
  const [icone, setIcone] = useState("Sparkles");
  const [cible, setCible] = useState("");
  const [date, setDate] = useState("");
  async function creer() {
    const c = lireMontant(cible);
    if (!nom.trim() || !c || c <= 0) return;
    const o: Objectif = { id: nouvelId(), nom: nom.trim(), icone, couleur: COULEURS_PROPOSEES[Math.floor(Math.random() * 8)], cible: c, dateCible: date || undefined, creeLe: aujourdhui() };
    await enregistrerObjectif(o);
    setNom(""); setCible(""); setDate(""); onFermer();
  }
  return (
    <Feuille ouverte={ouverte} onFermer={onFermer} titre="Nouvel objectif">
      <form className="grid grid-cols-1 gap-4" onSubmit={(e) => { e.preventDefault(); creer(); }}>
        <div className="flex flex-wrap gap-2">
          {IDEES.map((i) => <button type="button" key={i.nom} onClick={() => { setNom(i.nom); setIcone(i.icone); }} className="flex items-center gap-1.5 rounded-full bg-surface-forte px-3 py-2 text-sm"><Icone nom={i.icone} className="size-4" />{i.nom}</button>)}
        </div>
        <label className="grid grid-cols-1 gap-1 text-sm"><span className="text-doux">Nom</span><input className="champ" value={nom} onChange={(e) => setNom(e.target.value)} required /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className="grid grid-cols-1 gap-1 text-sm"><span className="text-doux">Montant visé (€)</span><input className="champ chiffres" inputMode="decimal" value={cible} onChange={(e) => setCible(e.target.value)} required /></label>
          <label className="grid grid-cols-1 gap-1 text-sm"><span className="text-doux">Pour le (facultatif)</span><input type="date" className="champ" value={date} min={aujourdhui()} onChange={(e) => setDate(e.target.value)} /></label>
        </div>
        <button className="bouton bouton-principal">Créer l&apos;objectif</button>
      </form>
    </Feuille>
  );
}

function Versement({ e, onFermer }: { e: EtatObjectif | null; onFermer: () => void }) {
  const { donnees } = useBudget();
  const [montant, setMontant] = useState("");
  const [sens, setSens] = useState<1 | -1>(1);
  const [compteId, setCompteId] = useState("");
  useEffect(() => { if (e) { setMontant(e.mensuel ? String(e.mensuel / 100) : ""); setSens(1); setCompteId(compteParDefaut()?.id ?? ""); } }, [e]);
  async function valider() {
    const c = lireMontant(montant);
    if (!e || !c || c <= 0) return;
    await verser(e.objectif, sens * c, compteId);
    onFermer();
  }
  return (
    <Feuille ouverte={!!e} onFermer={onFermer} titre={e ? e.objectif.nom : ""}>
      {e && (
        <form className="grid grid-cols-1 gap-4" onSubmit={(x) => { x.preventDefault(); valider(); }}>
          <div className="grid grid-cols-2 gap-1 rounded-full bg-surface-forte p-1">
            <button type="button" onClick={() => setSens(1)} aria-pressed={sens === 1} className={`min-h-10 rounded-full font-semibold ${sens === 1 ? "bg-fond-2 shadow" : "text-doux"}`}>Mettre de côté</button>
            <button type="button" onClick={() => setSens(-1)} aria-pressed={sens === -1} className={`min-h-10 rounded-full font-semibold ${sens === -1 ? "bg-fond-2 shadow" : "text-doux"}`}>Reprendre</button>
          </div>
          <label className="grid grid-cols-1 gap-1 text-sm"><span className="text-doux">Montant (€)</span><input className="champ chiffres !text-2xl font-bold" inputMode="decimal" value={montant} onChange={(x) => setMontant(x.target.value)} autoFocus required /></label>
          <label className="grid grid-cols-1 gap-1 text-sm"><span className="text-doux">{sens === 1 ? "Depuis le compte" : "Vers le compte"}</span>
            <select className="champ" value={compteId} onChange={(x) => setCompteId(x.target.value)}>{donnees.comptes.filter((c) => !c.archive).map((c) => <option key={c.id} value={c.id}>{c.nom}</option>)}</select>
          </label>
          <button className="bouton bouton-principal">Valider</button>
          <p className="text-xs text-doux">L&apos;argent mis de côté depuis un compte du budget est retiré de ton reste à vivre.</p>
        </form>
      )}
    </Feuille>
  );
}

/** Légère célébration : des confettis aux couleurs de l'aurore (rien si les animations sont réduites). */
function Fete({ nom, onFin }: { nom: string | null; onFin: () => void }) {
  const reduit = useReducedMotion();
  useEffect(() => { if (nom) { const t = setTimeout(onFin, 3200); return () => clearTimeout(t); } }, [nom, onFin]);
  const confettis = useMemo(() => Array.from({ length: 36 }, (_, i) => ({ i, x: (Math.random() - 0.5) * 600, y: -200 - Math.random() * 300, r: Math.random() * 540, c: ["#3DDC97", "#14B8C4", "#2D3FB0", "#FFC83D", "#FF8FB1"][i % 5] })), []);
  return (
    <AnimatePresence>
      {nom && (
        <m.div role="status" className="pointer-events-none fixed inset-0 z-[60] grid place-items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          {!reduit && confettis.map((p) => (
            <m.span key={p.i} className="absolute size-2.5 rounded-sm" style={{ background: p.c }} initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }} animate={{ x: p.x, y: [0, p.y, p.y + 600], rotate: p.r, opacity: [1, 1, 0] }} transition={{ duration: 2.6, ease: "easeOut" }} />
          ))}
          <m.div initial={{ scale: 0.8 }} animate={{ scale: 1 }} className="verre flex items-center gap-3 rounded-carte px-6 py-4 text-lg font-semibold">
            <PartyPopper className="size-7 text-attention" aria-hidden /> « {nom} » est atteint, bravo !
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  );
}
