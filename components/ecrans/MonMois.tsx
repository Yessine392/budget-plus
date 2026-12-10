"use client";
/** Accueil « Mon mois » : combien il reste jusqu'à la prochaine paie, et par jour. */
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { m } from "motion/react";
import { Bell, CircleAlert, Eye, EyeOff, Lock, Settings, Smile, Sparkles, Upload, Plus, ArrowRight } from "lucide-react";
import { majReglages, useBudget, verrouiller } from "@/lib/store";
import { enveloppes, etatObjectif, message, prevision, resteAVivre, type Enveloppe } from "@/lib/budget";
import { rappels } from "@/lib/recurrences";
import { aujourdhui, texteJourCourt, texteJourMois, texteRelatif, texteMois, moisDe } from "@/lib/dates";
import { ouvrirAjout } from "@/lib/ui";
import { LIEN_PCB } from "@/lib/liens";
import { Jauge } from "../Jauge";
import { Montant } from "../Montant";
import { Carte, EtatVide, TitreSection, Barre } from "../ui";
import { PastilleIcone } from "../Icone";
import { LigneOperation } from "../ListeOperations";
import { CarteEnveloppe, DetailCategorie } from "../DetailCategorie";

export function MonMois() {
  const { donnees, verrou } = useBudget();
  const [ouverte, setOuverte] = useState<Enveloppe | null>(null);
  const jour = aujourdhui();
  const router = useRouter();
  const params = useSearchParams();

  // Raccourci de l'icône installée : « Ajouter une dépense »
  useEffect(() => {
    if (params.get("ajouter")) { ouvrirAjout(); router.replace("/"); }
  }, [params, router]);

  const r = useMemo(() => resteAVivre(donnees, jour), [donnees, jour]);
  const env = useMemo(() => enveloppes(donnees, r.periode), [donnees, r.periode]);
  const aucune = donnees.operations.length === 0 && donnees.recurrences.length === 0;
  const msg = message(r, aucune);
  const prev = aucune ? null : prevision(r);
  const alertes = rappels(donnees.recurrences, jour);
  const dernieres = [...donnees.operations].sort((a, b) => b.date.localeCompare(a.date) || b.creeLe.localeCompare(a.creeLe)).slice(0, 6);
  const objectifs = donnees.objectifs.map((o) => etatObjectif(o, donnees.operations, jour)).filter((e) => !e.atteint).slice(0, 2);
  const discret = donnees.reglages.discret;
  const IconeHumeur = msg.humeur === "bien" ? Smile : msg.humeur === "vide" ? Sparkles : CircleAlert;

  return (
    <div>
      <header className="flex items-center justify-between gap-2 pb-2 pt-2">
        <div>
          <h1 className="text-[28px] font-bold capitalize tracking-tight sm:text-[34px]">{texteMois(moisDe(jour)).split(" ")[0]}</h1>
          <p className="text-doux">Paie le {texteJourMois(r.periode.fin)}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => majReglages({ discret: !discret })} aria-pressed={discret} aria-label={discret ? "Afficher les montants" : "Masquer les montants (mode discret)"} className="verre grid size-11 place-items-center rounded-full">
            {discret ? <EyeOff className="size-5" aria-hidden /> : <Eye className="size-5" aria-hidden />}
          </button>
          {verrou.actif && (
            <button onClick={verrouiller} aria-label="Verrouiller maintenant" className="verre grid size-11 place-items-center rounded-full"><Lock className="size-5" aria-hidden /></button>
          )}
          <Link href="/reglages/" aria-label="Réglages" className="verre grid size-11 place-items-center rounded-full lg:hidden"><Settings className="size-5" aria-hidden /></Link>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.1fr_1fr] lg:gap-6">
        <div className="grid min-w-0 grid-cols-1 content-start gap-4">
          {/* Le grand chiffre. Un double appui masque ou affiche les montants. */}
          <Carte className="pb-6 pt-4">
            <Jauge utilise={r.utilise} humeur={msg.humeur}>
              <p className="text-doux">Il te reste</p>
              <button onDoubleClick={() => majReglages({ discret: !discret })} title="Double-clic : mode discret" className="my-1">
                <Montant centimes={r.reste} anime className={`block text-[14cqw] font-bold leading-none ${r.reste < 0 ? "text-depasse" : ""}`} rond={Math.abs(r.reste) >= 100000} />
              </button>
              <p className="text-doux">jusqu&apos;au {texteJourMois(r.periode.dernierJour)}</p>
            </Jauge>
            <p className="-mt-6 text-center text-lg">
              soit <strong className="font-semibold"><Montant centimes={Math.max(0, r.parJour)} rond anime /></strong> par jour
              <span className="text-doux"> · {r.periode.joursRestants} {r.periode.joursRestants > 1 ? "jours" : "jour"}</span>
            </p>
            <dl className="mt-5 grid grid-cols-3 gap-2 text-center text-sm">
              <div className="rounded-2xl bg-surface-forte p-2.5"><dt className="text-doux">Revenus</dt><dd className="font-semibold"><Montant centimes={r.revenus} rond /></dd></div>
              <div className="rounded-2xl bg-surface-forte p-2.5"><dt className="text-doux">Dépensé</dt><dd className="font-semibold"><Montant centimes={r.depense} rond /></dd></div>
              <div className="rounded-2xl bg-surface-forte p-2.5"><dt className="text-doux">À venir</dt><dd className="font-semibold"><Montant centimes={r.aVenir} rond /></dd></div>
            </dl>
          </Carte>

          <m.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="verre flex gap-3 rounded-carte p-4" role="status">
            <span className={`grid size-10 shrink-0 place-items-center rounded-2xl bg-surface-forte ${msg.humeur === "bien" ? "text-ok" : msg.humeur === "vide" ? "text-turquoise" : msg.humeur === "depasse" ? "text-depasse" : "text-attention"}`}>
              <IconeHumeur className="size-5" aria-hidden />
            </span>
            <div>
              <p>{msg.texte}</p>
              {prev && (
                <p className="mt-1.5 text-sm text-doux">
                  {prev.fin >= 0
                    ? <>À ce rythme (<Montant centimes={prev.rythme} rond /> par jour), il te resterait environ <strong className="font-semibold text-texte"><Montant centimes={prev.fin} rond /></strong> le {texteJourMois(r.periode.dernierJour)}.</>
                    : <>À ce rythme (<Montant centimes={prev.rythme} rond /> par jour), il manquerait environ <strong className="font-semibold text-texte"><Montant centimes={-prev.fin} rond /></strong> avant la paie. Quelques jours plus calmes suffisent souvent à rattraper.</>}
                </p>
              )}
              {msg.humeur === "depasse" && <a href={LIEN_PCB} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block font-medium text-turquoise underline underline-offset-4">Trouver un point conseil budget près de chez toi</a>}
            </div>
          </m.div>

          {alertes.length > 0 && (
            <Carte className="!p-4">
              <ul className="grid grid-cols-1 gap-2">
                {alertes.map(({ recurrence: a, dans }) => (
                  <li key={a.id} className="flex items-center gap-3">
                    <Bell className="size-5 text-attention" aria-hidden />
                    <span className="flex-1"><strong>{a.libelle}</strong> passe {texteRelatif(a.prochaine)}</span>
                    <Montant centimes={a.montant} signe className="font-semibold" />
                    <span className="sr-only">{dans} jours</span>
                  </li>
                ))}
              </ul>
            </Carte>
          )}

          {aucune && (
            <Carte>
              <EtatVide
                icone={<Sparkles className="size-8" />} titre="Ton mois commence ici"
                texte="Ajoute une dépense en deux secondes, ou importe le fichier de ta banque pour tout retrouver d'un coup."
                action={<div className="flex flex-wrap justify-center gap-2"><button onClick={() => ouvrirAjout()} className="bouton bouton-principal"><Plus className="size-5" aria-hidden />Ajouter</button><Link href="/import/" className="bouton bouton-second"><Upload className="size-5" aria-hidden />Importer</Link></div>}
              />
            </Carte>
          )}
        </div>

        <div className="grid min-w-0 grid-cols-1 content-start gap-4">
          <Carte aria-labelledby="t-avenir">
            <TitreSection id="t-avenir" action={<Link href="/abonnements/" className="text-sm text-turquoise">Tout voir</Link>}>À venir</TitreSection>
            {r.prochaines.length ? (
              <ul className="grid grid-cols-1 gap-1">
                {r.prochaines.slice(0, 5).map(({ recurrence: x, date }) => {
                  const c = donnees.categories.find((k) => k.id === x.categorieId);
                  return (
                    <li key={x.id + date} className="flex items-center gap-3 py-1.5">
                      <PastilleIcone nom={c?.icone ?? "Repeat"} couleur={c?.couleur ?? "#22C1C3"} taille="sm" />
                      <span className="flex-1 truncate font-medium">{x.libelle}</span>
                      <span className="text-sm text-doux">{texteJourCourt(date)}</span>
                      <Montant centimes={x.montant} signe colore className="w-24 text-right font-semibold" />
                    </li>
                  );
                })}
              </ul>
            ) : <p className="text-doux">Plus aucune charge prévue d&apos;ici ta paie.</p>}
          </Carte>

          <Carte aria-labelledby="t-env">
            <TitreSection id="t-env" action={<Link href="/enveloppes/" className="text-sm text-turquoise">Gérer</Link>}>Enveloppes</TitreSection>
            {env.length ? (
              <div className="grid grid-cols-1 gap-1">{env.slice(0, 5).map((e) => <CarteEnveloppe key={e.categorie.id} e={e} onOuvrir={() => setOuverte(e)} />)}</div>
            ) : <p className="text-doux">Donne un budget à tes catégories pour suivre tes enveloppes. <Link href="/enveloppes/" className="text-turquoise underline">Créer une enveloppe</Link></p>}
          </Carte>

          {objectifs.length > 0 && (
            <Carte aria-labelledby="t-obj">
              <TitreSection id="t-obj" action={<Link href="/objectifs/" className="text-sm text-turquoise">Tout voir</Link>}>Objectifs</TitreSection>
              <div className="grid grid-cols-1 gap-3">
                {objectifs.map((e) => (
                  <div key={e.objectif.id}>
                    <div className="mb-1.5 flex items-center gap-3">
                      <PastilleIcone nom={e.objectif.icone} couleur={e.objectif.couleur} taille="sm" />
                      <span className="flex-1 font-medium">{e.objectif.nom}</span>
                      <span className="text-sm text-doux"><Montant centimes={e.epargne} rond /> / <Montant centimes={e.objectif.cible} rond /></span>
                    </div>
                    <Barre ratio={e.ratio} couleur="var(--aurore)" label={`${e.objectif.nom} : ${Math.round(e.ratio * 100)} %`} />
                  </div>
                ))}
              </div>
            </Carte>
          )}

          {dernieres.length > 0 && (
            <Carte aria-labelledby="t-ops">
              <TitreSection id="t-ops" action={<Link href="/operations/" className="flex items-center gap-1 text-sm text-turquoise">Tout voir <ArrowRight className="size-4" aria-hidden /></Link>}>Dernières opérations</TitreSection>
              <ul className="-mx-2">{dernieres.map((o) => <LigneOperation key={o.id} o={o} />)}</ul>
            </Carte>
          )}
        </div>
      </div>
      <DetailCategorie e={ouverte} periode={r.periode} onFermer={() => setOuverte(null)} />
    </div>
  );
}
