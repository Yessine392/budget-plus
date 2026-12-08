"use client";
/** Toutes les opérations, groupées par jour, avec recherche et filtres. */
import { useMemo, useState } from "react";
import Link from "next/link";
import { Plus, Search, Upload, SearchX } from "lucide-react";
import { useBudget } from "@/lib/store";
import { normaliser } from "@/lib/regles";
import { texteComplet } from "@/lib/dates";
import { somme } from "@/lib/argent";
import { ouvrirAjout } from "@/lib/ui";
import { Carte, EtatVide, TitrePage } from "../ui";
import { LigneOperation } from "../ListeOperations";
import { Montant } from "../Montant";

export function Operations() {
  const { donnees } = useBudget();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [compte, setCompte] = useState("");
  const [limite, setLimite] = useState(150);

  const filtrees = useMemo(() => {
    const n = normaliser(q);
    return donnees.operations
      .filter((o) => (!cat || o.categorieId === cat) && (!compte || o.compteId === compte) && (!n || normaliser(`${o.libelle} ${o.note ?? ""}`).includes(n)))
      .sort((a, b) => b.date.localeCompare(a.date) || b.creeLe.localeCompare(a.creeLe));
  }, [donnees.operations, q, cat, compte]);

  const parJour = useMemo(() => {
    const g = new Map<string, typeof filtrees>();
    for (const o of filtrees.slice(0, limite)) g.set(o.date, [...(g.get(o.date) ?? []), o]);
    return [...g.entries()];
  }, [filtrees, limite]);

  return (
    <div>
      <TitrePage titre="Opérations" sousTitre={`${filtrees.length} opération${filtrees.length > 1 ? "s" : ""}`} action={<Link href="/import/" className="bouton bouton-second !min-h-10 text-sm"><Upload className="size-4" aria-hidden /> Importer</Link>} />
      <div className="mb-4 grid gap-2 sm:grid-cols-[1fr_auto_auto]">
        <label className="relative">
          <span className="sr-only">Rechercher</span>
          <Search className="absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-doux" aria-hidden />
          <input type="search" className="champ !pl-11" placeholder="Rechercher un libellé, une note…" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <select className="champ" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Filtrer par catégorie">
          <option value="">Toutes les catégories</option>
          {donnees.categories.filter((c) => !c.archive).map((c) => <option key={c.id} value={c.id}>{c.nom}</option>)}
        </select>
        {donnees.comptes.length > 1 && (
          <select className="champ" value={compte} onChange={(e) => setCompte(e.target.value)} aria-label="Filtrer par compte">
            <option value="">Tous les comptes</option>
            {donnees.comptes.map((c) => <option key={c.id} value={c.id}>{c.nom}</option>)}
          </select>
        )}
      </div>

      {donnees.operations.length === 0 ? (
        <Carte><EtatVide icone={<Plus className="size-8" />} titre="Aucune opération pour l'instant" texte="Ajoute ta première dépense, ou importe le relevé de ta banque." action={<button onClick={() => ouvrirAjout()} className="bouton bouton-principal"><Plus className="size-5" aria-hidden />Ajouter une dépense</button>} /></Carte>
      ) : filtrees.length === 0 ? (
        <Carte><EtatVide icone={<SearchX className="size-8" />} titre="Rien trouvé" texte="Aucune opération ne correspond à cette recherche." action={<button onClick={() => { setQ(""); setCat(""); setCompte(""); }} className="bouton bouton-second">Effacer les filtres</button>} /></Carte>
      ) : (
        <div className="grid gap-4">
          {parJour.map(([jour, ops]) => (
            <Carte key={jour} className="!p-3" as="section" aria-labelledby={`j-${jour}`}>
              <div className="flex items-center justify-between px-2 pb-1 text-sm">
                <h2 id={`j-${jour}`} className="font-semibold capitalize text-doux">{texteComplet(jour)}</h2>
                <Montant centimes={somme(ops.map((o) => o.montant))} signe className="text-doux" />
              </div>
              <ul>{ops.map((o) => <LigneOperation key={o.id} o={o} date={false} />)}</ul>
            </Carte>
          ))}
          {filtrees.length > limite && <button onClick={() => setLimite((l) => l + 150)} className="bouton bouton-second">Afficher plus</button>}
        </div>
      )}
    </div>
  );
}
