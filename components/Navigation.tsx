"use client";
/** Barre d'onglets en bas (téléphone, à une main) et barre latérale (ordinateur). */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { m } from "motion/react";
import {
  ChartPie, House, Info, Landmark, LayoutGrid, ListOrdered, Plus, Settings, Target, Upload, Wallet, Repeat,
} from "lucide-react";
import { ouvrirAjout } from "@/lib/ui";
import { useState } from "react";
import { Feuille } from "./ui";

const PRINCIPAUX = [
  { href: "/", label: "Mon mois", Icone: House },
  { href: "/operations/", label: "Opérations", Icone: ListOrdered },
  { href: "/stats/", label: "Stats", Icone: ChartPie },
];
const AUTRES = [
  { href: "/enveloppes/", label: "Enveloppes", Icone: Wallet, texte: "Budget par catégorie" },
  { href: "/abonnements/", label: "Abonnements", Icone: Repeat, texte: "Charges et prélèvements" },
  { href: "/objectifs/", label: "Objectifs", Icone: Target, texte: "Mettre de côté" },
  { href: "/comptes/", label: "Comptes", Icone: Landmark, texte: "Courant, épargne, espèces, partage" },
  { href: "/import/", label: "Importer un relevé", Icone: Upload, texte: "CSV, OFX ou QIF" },
  { href: "/reglages/", label: "Réglages", Icone: Settings, texte: "Verrou, sauvegarde, thème" },
  { href: "/a-propos/", label: "À propos", Icone: Info, texte: "Mission et vie privée" },
];

const actif = (chemin: string, href: string) => (href === "/" ? chemin === "/" : chemin.startsWith(href.replace(/\/$/, "")));

export function BarreDuBas() {
  const chemin = usePathname();
  const [plus, setPlus] = useState(false);
  const autreActif = AUTRES.some((a) => actif(chemin, a.href));
  const onglet = (href: string, label: string, Icone: typeof House) => {
    const a = actif(chemin, href);
    return (
      <Link key={href} href={href} aria-current={a ? "page" : undefined} className={`relative flex flex-1 flex-col items-center gap-0.5 rounded-2xl py-2 text-[11px] font-medium ${a ? "text-texte" : "text-doux"}`}>
        {a && <m.span layoutId="onglet-actif" className="absolute inset-0 rounded-2xl bg-surface-forte" transition={{ type: "spring", stiffness: 400, damping: 34 }} />}
        <Icone className="relative size-[22px]" aria-hidden />
        <span className="relative">{label}</span>
      </Link>
    );
  };
  return (
    <>
      <nav aria-label="Navigation principale" className="bas-sur verre fixed inset-x-3 z-40 !bg-[color-mix(in_srgb,var(--fond-2)_78%,transparent)] mx-auto flex max-w-md items-center gap-1 rounded-[26px] p-1.5 lg:hidden">
        {onglet(PRINCIPAUX[0].href, PRINCIPAUX[0].label, PRINCIPAUX[0].Icone)}
        {onglet(PRINCIPAUX[1].href, PRINCIPAUX[1].label, PRINCIPAUX[1].Icone)}
        <button onClick={() => ouvrirAjout()} aria-label="Ajouter une dépense" className="aurore mx-1 grid size-14 shrink-0 place-items-center rounded-full text-white shadow-lg shadow-cyan-500/20 transition active:scale-95">
          <Plus className="size-7" strokeWidth={2.5} aria-hidden />
        </button>
        {onglet(PRINCIPAUX[2].href, PRINCIPAUX[2].label, PRINCIPAUX[2].Icone)}
        <button onClick={() => setPlus(true)} aria-haspopup="dialog" className={`relative flex flex-1 flex-col items-center gap-0.5 rounded-2xl py-2 text-[11px] font-medium ${autreActif ? "text-texte" : "text-doux"}`}>
          {autreActif && <m.span layoutId="onglet-actif" className="absolute inset-0 rounded-2xl bg-surface-forte" />}
          <LayoutGrid className="relative size-[22px]" aria-hidden />
          <span className="relative">Plus</span>
        </button>
      </nav>
      <Feuille ouverte={plus} onFermer={() => setPlus(false)} titre="Plus">
        <ul className="grid grid-cols-1 gap-1.5">
          {AUTRES.map(({ href, label, Icone, texte }) => (
            <li key={href}>
              <Link href={href} onClick={() => setPlus(false)} className="flex items-center gap-3 rounded-2xl p-3 hover:bg-surface-forte">
                <span className="grid size-10 place-items-center rounded-2xl bg-surface-forte text-turquoise"><Icone className="size-5" aria-hidden /></span>
                <span><span className="block font-medium">{label}</span><span className="block text-sm text-doux">{texte}</span></span>
              </Link>
            </li>
          ))}
        </ul>
      </Feuille>
    </>
  );
}

export function BarreLaterale() {
  const chemin = usePathname();
  return (
    <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-6 p-5 lg:flex">
      <Link href="/" className="flex items-center gap-3 px-2 pt-1 text-xl font-bold tracking-tight">
        <img src="/icons/icone.svg" alt="" className="size-9 rounded-xl" />
        Budget +
      </Link>
      <button onClick={() => ouvrirAjout()} className="bouton bouton-principal w-full">
        <Plus className="size-5" aria-hidden /> Ajouter
      </button>
      <nav aria-label="Navigation principale" className="flex flex-col gap-1">
        {[...PRINCIPAUX, ...AUTRES].map(({ href, label, Icone }) => {
          const a = actif(chemin, href);
          return (
            <Link key={href} href={href} aria-current={a ? "page" : undefined} className={`relative flex items-center gap-3 rounded-2xl px-3 py-2.5 font-medium ${a ? "text-texte" : "text-doux hover:text-texte"}`}>
              {a && <m.span layoutId="lateral-actif" className="absolute inset-0 rounded-2xl bg-surface-forte" transition={{ type: "spring", stiffness: 400, damping: 34 }} />}
              <Icone className="relative size-5" aria-hidden />
              <span className="relative">{label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
