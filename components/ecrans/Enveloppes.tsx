"use client";
/** Catégories et enveloppes : un budget mensuel par catégorie, et la création de catégories. */
import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { enregistrerCategorie, useBudget } from "@/lib/store";
import { enveloppes, periodeDePaie, type Enveloppe } from "@/lib/budget";
import { aujourdhui } from "@/lib/dates";
import { somme, lireMontant } from "@/lib/argent";
import { COULEURS_PROPOSEES, ICONES_PROPOSEES } from "@/lib/categories";
import { nouvelId } from "@/lib/id";
import { Carte, Feuille, TitrePage, TitreSection } from "../ui";
import { CarteEnveloppe, DetailCategorie } from "../DetailCategorie";
import { Icone } from "../Icone";
import { Montant } from "../Montant";

export function Enveloppes() {
  const { donnees } = useBudget();
  const periode = periodeDePaie(donnees.reglages.jourDePaie, aujourdhui());
  const toutes = useMemo(() => enveloppes(donnees, periode, true), [donnees, periode]);
  const [ouverte, setOuverte] = useState<Enveloppe | null>(null);
  const [creation, setCreation] = useState(false);
  const avecBudget = toutes.filter((e) => e.budget > 0);
  const sans = toutes.filter((e) => e.budget === 0);
  const totalBudget = somme(avecBudget.map((e) => e.budget));
  const totalDepense = somme(avecBudget.map((e) => e.depense));

  return (
    <div>
      <TitrePage titre="Enveloppes" sousTitre="Un budget par catégorie, pour savoir où tu en es." action={<button onClick={() => setCreation(true)} className="bouton bouton-second !min-h-10 text-sm"><Plus className="size-4" aria-hidden />Catégorie</button>} />
      {avecBudget.length > 0 && (
        <Carte className="mb-4">
          <p className="text-doux">Enveloppes de la période</p>
          <p className="text-2xl font-bold"><Montant centimes={totalDepense} /> <span className="text-base font-normal text-doux">sur <Montant centimes={totalBudget} /></span></p>
        </Carte>
      )}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Carte aria-labelledby="t-avec">
          <TitreSection id="t-avec">Avec une enveloppe</TitreSection>
          {avecBudget.length ? <div className="grid grid-cols-1 gap-1">{avecBudget.map((e) => <CarteEnveloppe key={e.categorie.id} e={e} onOuvrir={() => setOuverte(e)} />)}</div> : <p className="text-doux">Touche une catégorie pour lui donner un budget mensuel.</p>}
        </Carte>
        <Carte aria-labelledby="t-sans">
          <TitreSection id="t-sans">Sans enveloppe</TitreSection>
          <div className="grid grid-cols-1 gap-1">{sans.map((e) => <CarteEnveloppe key={e.categorie.id} e={e} onOuvrir={() => setOuverte(e)} />)}</div>
        </Carte>
      </div>
      <DetailCategorie e={ouverte} periode={periode} onFermer={() => setOuverte(null)} />
      <NouvelleCategorie ouverte={creation} onFermer={() => setCreation(false)} />
    </div>
  );
}

function NouvelleCategorie({ ouverte, onFermer }: { ouverte: boolean; onFermer: () => void }) {
  const { donnees } = useBudget();
  const [nom, setNom] = useState("");
  const [icone, setIcone] = useState("Sparkles");
  const [couleur, setCouleur] = useState(COULEURS_PROPOSEES[0]);
  const [sens, setSens] = useState<"depense" | "revenu">("depense");
  const [budget, setBudget] = useState("");
  async function creer() {
    if (!nom.trim()) return;
    await enregistrerCategorie({ id: nouvelId(), nom: nom.trim(), icone, couleur, sens, budget: sens === "depense" ? Math.max(0, lireMontant(budget) ?? 0) : 0, ordre: donnees.categories.length + 1, archive: false });
    setNom(""); setBudget(""); onFermer();
  }
  return (
    <Feuille ouverte={ouverte} onFermer={onFermer} titre="Nouvelle catégorie">
      <form className="grid grid-cols-1 gap-4" onSubmit={(e) => { e.preventDefault(); creer(); }}>
        <label className="grid grid-cols-1 gap-1 text-sm"><span className="text-doux">Nom</span><input className="champ" value={nom} onChange={(e) => setNom(e.target.value)} required maxLength={40} /></label>
        <label className="grid grid-cols-1 gap-1 text-sm"><span className="text-doux">Type</span>
          <select className="champ" value={sens} onChange={(e) => setSens(e.target.value as "depense" | "revenu")}><option value="depense">Dépense</option><option value="revenu">Revenu</option></select>
        </label>
        {sens === "depense" && <label className="grid grid-cols-1 gap-1 text-sm"><span className="text-doux">Enveloppe mensuelle (facultative)</span><input className="champ" inputMode="decimal" value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="ex. 50" /></label>}
        <fieldset><legend className="mb-2 text-sm text-doux">Icône</legend>
          <div className="grid grid-cols-7 gap-2">
            {ICONES_PROPOSEES.map((i) => <button type="button" key={i} onClick={() => setIcone(i)} aria-pressed={icone === i} aria-label={i} className={`grid aspect-square place-items-center rounded-xl ${icone === i ? "bg-surface-forte ring-2 ring-turquoise" : ""}`} style={{ color: couleur }}><Icone nom={i} /></button>)}
          </div>
        </fieldset>
        <fieldset><legend className="mb-2 text-sm text-doux">Couleur</legend>
          <div className="flex flex-wrap gap-2">
            {COULEURS_PROPOSEES.map((c) => <button type="button" key={c} onClick={() => setCouleur(c)} aria-pressed={couleur === c} aria-label={`Couleur ${c}`} className={`size-8 rounded-full ${couleur === c ? "ring-2 ring-texte ring-offset-2 ring-offset-fond-2" : ""}`} style={{ background: c }} />)}
          </div>
        </fieldset>
        <button className="bouton bouton-principal">Créer la catégorie</button>
      </form>
    </Feuille>
  );
}
