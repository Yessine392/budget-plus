"use client";
/** Statistiques : répartition (anneau), 12 mois (barres), comparaison, plus grosses dépenses. */
import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, ChartPie, TrendingDown, TrendingUp } from "lucide-react";
import { useBudget } from "@/lib/store";
import { comparaison, douzeMois, plusGrosses, repartition } from "@/lib/stats";
import { ajouterMois, aujourdhui, moisDe, texteMois } from "@/lib/dates";
import { somme, euros } from "@/lib/argent";
import { comptesDuBudget } from "@/lib/budget";
import { Anneau, Barres } from "../Graphiques";
import { Carte, EtatVide, TitrePage, TitreSection } from "../ui";
import { Montant } from "../Montant";
import { PastilleIcone } from "../Icone";
import { LigneOperation } from "../ListeOperations";

export function Stats() {
  const { donnees } = useBudget();
  const ceMois = moisDe(aujourdhui());
  const [mois, setMois] = useState(ceMois);
  const comptes = useMemo(() => comptesDuBudget(donnees.comptes), [donnees.comptes]);
  const parts = useMemo(() => repartition(donnees.operations, donnees.categories, mois, comptes), [donnees, mois, comptes]);
  const annee = useMemo(() => douzeMois(donnees.operations, ceMois, comptes), [donnees.operations, ceMois, comptes]);
  const comp = useMemo(() => comparaison(donnees.operations, mois, comptes), [donnees.operations, mois, comptes]);
  const grosses = useMemo(() => plusGrosses(donnees.operations, mois, 5, comptes), [donnees.operations, mois, comptes]);
  const total = somme(parts.map((p) => p.total));
  const moisPrec = ajouterMois(mois + "-01", -1).slice(0, 7);
  const discret = donnees.reglages.discret;

  return (
    <div>
      <TitrePage titre="Statistiques" />
      <div className="mb-4 flex items-center justify-between gap-2">
        <button onClick={() => setMois(moisPrec)} className="verre grid size-11 place-items-center rounded-full" aria-label="Mois précédent"><ChevronLeft className="size-5" aria-hidden /></button>
        <h2 className="text-lg font-semibold capitalize" aria-live="polite">{texteMois(mois)}</h2>
        <button onClick={() => setMois(ajouterMois(mois + "-01", 1).slice(0, 7))} disabled={mois >= ceMois} className="verre grid size-11 place-items-center rounded-full disabled:opacity-40" aria-label="Mois suivant"><ChevronRight className="size-5" aria-hidden /></button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Carte aria-labelledby="t-rep">
          <TitreSection id="t-rep">Où part ton argent</TitreSection>
          {parts.length ? (
            <div className="grid items-center gap-5 sm:grid-cols-[220px_1fr] lg:grid-cols-1 xl:grid-cols-[220px_1fr]">
              <Anneau parts={parts} total={total} />
              <ul className="grid grid-cols-1 gap-2" aria-label="Répartition des dépenses">
                {parts.slice(0, 8).map((p) => (
                  <li key={p.categorie.id} className="flex items-center gap-3">
                    <PastilleIcone nom={p.categorie.icone} couleur={p.categorie.couleur} taille="sm" />
                    <span className="flex-1 truncate">{p.categorie.nom}</span>
                    <span className="chiffres w-12 text-right text-sm text-doux">{Math.round(p.part * 100)} %</span>
                    <Montant centimes={p.total} rond className="w-20 text-right font-semibold" />
                  </li>
                ))}
              </ul>
            </div>
          ) : <EtatVide icone={<ChartPie className="size-8" />} titre="Pas encore de dépenses ce mois-ci" texte="Dès ta première dépense, tu verras ici où part ton argent." />}
        </Carte>

        <div className="grid min-w-0 grid-cols-1 content-start gap-4">
          <Carte aria-labelledby="t-comp">
            <TitreSection id="t-comp">Par rapport au mois précédent</TitreSection>
            {comp.moisPrecedent === 0 && comp.ceMois === 0 ? <p className="text-doux">Pas encore de quoi comparer.</p> : (
              <div className="flex items-center gap-4">
                <span className={`grid size-12 place-items-center rounded-2xl bg-surface-forte ${comp.ecart > 0 ? "text-attention" : "text-ok"}`}>
                  {comp.ecart > 0 ? <TrendingUp className="size-6" aria-hidden /> : <TrendingDown className="size-6" aria-hidden />}
                </span>
                <p>
                  {discret ? "Montants masqués." : comp.ecart > 0
                    ? <><strong>{euros(comp.ecart, { rond: true })} de plus</strong> qu&apos;en {texteMois(moisPrec).split(" ")[0]}.</>
                    : comp.ecart < 0 ? <><strong>{euros(-comp.ecart, { rond: true })} de moins</strong> qu&apos;en {texteMois(moisPrec).split(" ")[0]}. Bien joué !</>
                    : <>Exactement comme en {texteMois(moisPrec).split(" ")[0]}.</>}
                  <span className="block text-sm text-doux">{mois === ceMois ? "Le mois n'est pas terminé." : ""}</span>
                </p>
              </div>
            )}
          </Carte>
          <Carte aria-labelledby="t-12">
            <TitreSection id="t-12">12 derniers mois</TitreSection>
            <Barres mois={annee} selection={mois} onChoisir={setMois} />
          </Carte>
        </div>

        <Carte aria-labelledby="t-gros" className="lg:col-span-2">
          <TitreSection id="t-gros">Plus grosses dépenses</TitreSection>
          {grosses.length ? <ul className="-mx-2">{grosses.map((o) => <LigneOperation key={o.id} o={o} />)}</ul> : <p className="text-doux">Aucune dépense ce mois-ci.</p>}
        </Carte>
      </div>
    </div>
  );
}
