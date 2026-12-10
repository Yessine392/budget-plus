"use client";
/** Démarrage en 1 minute : revenu, jour de paie, charges fixes → reste à vivre immédiat. */
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import { ArrowLeft, ArrowRight, ShieldCheck, Plus, Trash2 } from "lucide-react";
import { chargerExemple, terminerDemarrage, useBudget, type ChargeDemarrage } from "@/lib/store";
import { lireMontant, euros } from "@/lib/argent";
import { estimationDemarrage, periodeDePaie } from "@/lib/budget";
import { aujourdhui } from "@/lib/dates";
import { premiereEcheance } from "@/lib/recurrences";
import { donneesExemple } from "@/lib/exemple";
import { PastilleIcone } from "../Icone";
import { PiedDePage } from "../Coque";

type Ligne = { libelle: string; montant: string; jour: string; categorieId: string; icone: string; couleur: string; genre: "charge" | "abonnement" };

const CHARGES: Ligne[] = [
  { libelle: "Loyer ou crédit", montant: "", jour: "5", categorieId: "logement", icone: "House", couleur: "#5B8DEF", genre: "charge" },
  { libelle: "Énergie", montant: "", jour: "12", categorieId: "energie", icone: "Zap", couleur: "#FFC83D", genre: "charge" },
  { libelle: "Téléphone et internet", montant: "", jour: "15", categorieId: "telephone", icone: "Smartphone", couleur: "#4FC3F7", genre: "charge" },
  { libelle: "Assurances", montant: "", jour: "10", categorieId: "assurances", icone: "Shield", couleur: "#7E8CE0", genre: "charge" },
  { libelle: "Abonnements", montant: "", jour: "3", categorieId: "abonnements", icone: "Repeat", couleur: "#22C1C3", genre: "abonnement" },
];

export function Demarrage() {
  const router = useRouter();
  const reduit = useReducedMotion();
  const [etape, setEtape] = useState(0);
  const [revenu, setRevenu] = useState("");
  const [paie, setPaie] = useState("1");
  const [charges, setCharges] = useState<Ligne[]>(CHARGES);
  const [occupe, setOccupe] = useState(false);
  const { statut, donnees } = useBudget();

  // Déjà démarré : direction l'accueil (évite de créer deux fois les comptes)
  useEffect(() => { if (statut === "pret" && donnees.reglages.demarre && !occupe) router.replace("/"); }, [statut, donnees.reglages.demarre, occupe, router]);

  const revenuCts = lireMontant(revenu) ?? 0;
  const jourPaie = Math.min(31, Math.max(1, parseInt(paie || "1", 10) || 1));
  const est = useMemo(() => estimationDemarrage(revenuCts, charges.map((c) => lireMontant(c.montant) ?? 0), 30), [revenuCts, charges]);

  const maj = (i: number, p: Partial<Ligne>) => setCharges((cs) => cs.map((c, j) => (j === i ? { ...c, ...p } : c)));

  async function terminer() {
    setOccupe(true);
    const jour = aujourdhui();
    const periode = periodeDePaie(jourPaie, jour);
    await terminerDemarrage({
      revenu: revenuCts, jourDePaie: jourPaie, soldeInitial: 0,
      jourDebut: periode.debut,
      // Les charges de la période en cours dont le jour est passé sont considérées comme payées ce mois-ci.
      prochaine: (j) => { const p = premiereEcheance(j, periode.debut); return p; },
      charges: charges.map((c): ChargeDemarrage => ({ libelle: c.libelle, montant: Math.abs(lireMontant(c.montant) ?? 0), jour: Math.min(31, Math.max(1, parseInt(c.jour, 10) || 1)), categorieId: c.categorieId, genre: c.genre })),
    });
    router.replace("/");
  }

  async function exemple() {
    setOccupe(true);
    await chargerExemple(donneesExemple());
    router.replace("/");
  }

  const pages = [
    // 0 — bienvenue
    <div key="0" className="grid grid-cols-1 gap-6 text-center">
      <img src="/icons/icone.svg" alt="" className="mx-auto size-20 rounded-[24px] shadow-xl shadow-cyan-500/20" />
      <div>
        <h1 className="text-4xl font-bold tracking-tight">Bienvenue dans <span className="texte-aurore">Budget +</span></h1>
        <p className="mt-3 text-lg text-doux">En une minute, sache combien il te reste pour finir le mois, et par jour.</p>
      </div>
      <ul className="verre grid gap-3 rounded-carte p-5 text-left">
        <li className="flex gap-3"><ShieldCheck className="size-6 shrink-0 text-ok" aria-hidden /><span>Tes données restent <strong>sur ton appareil</strong>. Aucun compte, aucune connexion bancaire.</span></li>
        <li className="flex gap-3"><ShieldCheck className="size-6 shrink-0 text-ok" aria-hidden /><span>Gratuit, <strong>sans publicité ni pistage</strong>.</span></li>
        <li className="flex gap-3"><ShieldCheck className="size-6 shrink-0 text-ok" aria-hidden /><span>Fonctionne <strong>même sans réseau</strong>.</span></li>
      </ul>
      <button onClick={() => setEtape(1)} className="bouton bouton-principal w-full text-lg">C&apos;est parti <ArrowRight className="size-5" aria-hidden /></button>
      <button onClick={exemple} disabled={occupe} className="text-doux underline underline-offset-4">Découvrir avec un exemple</button>
    </div>,

    // 1 — revenu et paie
    <form key="1" className="grid grid-cols-1 gap-5" onSubmit={(e) => { e.preventDefault(); setEtape(2); }}>
      <div>
        <p className="text-sm font-medium text-turquoise">Étape 1 sur 3</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">Ce qui rentre chaque mois</h1>
        <p className="mt-2 text-doux">Salaire, allocations, pension… une estimation suffit, tu pourras ajuster ensuite.</p>
      </div>
      <label className="grid grid-cols-1 gap-2"><span className="font-medium">Revenu mensuel net</span>
        <div className="relative">
          <input className="champ chiffres !min-h-16 pr-10 !text-3xl font-bold" inputMode="decimal" autoFocus value={revenu} onChange={(e) => setRevenu(e.target.value)} placeholder="1 850" aria-describedby="aide-revenu" />
          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-2xl text-doux" aria-hidden>€</span>
        </div>
        <span id="aide-revenu" className="text-sm text-doux">Si tes revenus varient, mets le montant le plus courant.</span>
      </label>
      <label className="grid grid-cols-1 gap-2"><span className="font-medium">Jour de paie</span>
        <select className="champ" value={paie} onChange={(e) => setPaie(e.target.value)}>
          {Array.from({ length: 31 }, (_, i) => <option key={i} value={i + 1}>le {i + 1}{i === 0 ? "er" : ""} du mois</option>)}
        </select>
      </label>
      <div className="flex gap-2">
        <button type="button" onClick={() => setEtape(0)} className="bouton bouton-second" aria-label="Retour"><ArrowLeft className="size-5" aria-hidden /></button>
        <button className="bouton bouton-principal flex-1">Continuer <ArrowRight className="size-5" aria-hidden /></button>
      </div>
    </form>,

    // 2 — charges fixes
    <form key="2" className="grid grid-cols-1 gap-5" onSubmit={(e) => { e.preventDefault(); setEtape(3); }}>
      <div>
        <p className="text-sm font-medium text-turquoise">Étape 2 sur 3</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">Tes charges fixes</h1>
        <p className="mt-2 text-doux">Ce qui part chaque mois. Laisse vide ce qui ne te concerne pas.</p>
      </div>
      <ul className="grid grid-cols-1 gap-2.5">
        {charges.map((c, i) => (
          <li key={i} className="verre grid grid-cols-[auto_1fr_auto] items-center gap-3 rounded-2xl p-3">
            <PastilleIcone nom={c.icone} couleur={c.couleur} />
            <input className="min-w-0 bg-transparent font-medium outline-none focus-visible:underline" value={c.libelle} onChange={(e) => maj(i, { libelle: e.target.value })} aria-label="Nom de la charge" />
            <div className="flex items-center gap-1.5">
              <input className="champ chiffres !min-h-11 w-24 text-right" inputMode="decimal" placeholder="0" value={c.montant} onChange={(e) => maj(i, { montant: e.target.value })} aria-label={`Montant mensuel : ${c.libelle}`} />
              <span className="text-doux" aria-hidden>€</span>
            </div>
            <span />
            <label className="col-span-2 flex items-center justify-end gap-2 text-sm text-doux">
              prélevé le
              <input className="champ chiffres !min-h-9 w-16 text-center" inputMode="numeric" value={c.jour} onChange={(e) => maj(i, { jour: e.target.value.replace(/\D/g, "").slice(0, 2) })} aria-label={`Jour du prélèvement : ${c.libelle}`} />
              {i >= CHARGES.length && <button type="button" onClick={() => setCharges((cs) => cs.filter((_, j) => j !== i))} aria-label={`Retirer ${c.libelle}`}><Trash2 className="size-4" aria-hidden /></button>}
            </label>
          </li>
        ))}
      </ul>
      <button type="button" onClick={() => setCharges((cs) => [...cs, { libelle: "Autre charge", montant: "", jour: "1", categorieId: "divers", icone: "CircleEllipsis", couleur: "#94A3B8", genre: "charge" }])} className="bouton bouton-second"><Plus className="size-5" aria-hidden /> Ajouter une charge</button>
      <div className="flex gap-2">
        <button type="button" onClick={() => setEtape(1)} className="bouton bouton-second" aria-label="Retour"><ArrowLeft className="size-5" aria-hidden /></button>
        <button className="bouton bouton-principal flex-1">Voir mon reste à vivre <ArrowRight className="size-5" aria-hidden /></button>
      </div>
    </form>,

    // 3 — résultat
    <div key="3" className="grid grid-cols-1 gap-6 text-center">
      <p className="text-sm font-medium text-turquoise">Étape 3 sur 3</p>
      <div className="verre rounded-carte p-6">
        <p className="text-doux">Chaque mois, après tes charges fixes, il te reste</p>
        <p className={`chiffres my-2 text-6xl font-bold ${est.reste < 0 ? "text-depasse" : "texte-aurore"}`}>{euros(est.reste, { rond: true })}</p>
        <p className="text-lg">soit environ <strong>{euros(Math.max(0, est.parJour), { rond: true })} par jour</strong></p>
        <p className="mt-3 text-sm text-doux">{euros(revenuCts, { rond: true })} de revenus − {euros(est.charges, { rond: true })} de charges fixes</p>
      </div>
      <p className="text-doux">{est.reste < 0 ? "Les charges dépassent les revenus indiqués. On va regarder ça ensemble, sans jugement : chaque euro suivi aide à y voir plus clair." : "C'est ton budget pour vivre : courses, sorties, imprévus. Budget + le met à jour à chaque dépense."}</p>
      <div className="flex gap-2">
        <button onClick={() => setEtape(2)} className="bouton bouton-second" aria-label="Retour"><ArrowLeft className="size-5" aria-hidden /></button>
        <button onClick={terminer} disabled={occupe} className="bouton bouton-principal flex-1 text-lg">{occupe ? "Un instant…" : "Commencer"}</button>
      </div>
    </div>,
  ];

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-5 py-10">
      <AnimatePresence mode="wait">
        <m.div key={etape} initial={reduit ? { opacity: 0 } : { opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={reduit ? { opacity: 0 } : { opacity: 0, x: -40 }} transition={{ type: "spring", stiffness: 300, damping: 30 }}>
          {pages[etape]}
        </m.div>
      </AnimatePresence>
      <PiedDePage />
    </main>
  );
}
