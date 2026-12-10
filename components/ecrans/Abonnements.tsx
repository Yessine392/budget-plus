"use client";
/** Charges récurrentes et abonnements : coût annuel, rappels, abonnements oubliés. */
import { useMemo, useState } from "react";
import { Plus, Search, Repeat, Bell } from "lucide-react";
import type { Frequence, GenreRecurrence, Recurrence } from "@/lib/types";
import { compteParDefaut, enregistrerRecurrence, majReglages, supprimerRecurrence, useBudget } from "@/lib/store";
import { coutAnnuel, premiereEcheance } from "@/lib/recurrences";
import { abonnementsOublies, totalAbonnements } from "@/lib/abonnements";
import { aujourdhui, texteJourCourt } from "@/lib/dates";
import { lireMontant, euros } from "@/lib/argent";
import { nouvelId } from "@/lib/id";
import { Carte, EtatVide, Feuille, TitrePage, TitreSection } from "../ui";
import { Montant } from "../Montant";
import { PastilleIcone } from "../Icone";

const GROUPES: { genre: GenreRecurrence; titre: string }[] = [
  { genre: "abonnement", titre: "Abonnements" },
  { genre: "charge", titre: "Charges fixes" },
  { genre: "revenu", titre: "Revenus réguliers" },
];
const FREQ: Record<Frequence, string> = { hebdo: "chaque semaine", mensuelle: "chaque mois", trimestrielle: "chaque trimestre", annuelle: "chaque année" };

export function Abonnements() {
  const { donnees } = useBudget();
  const [edition, setEdition] = useState<Recurrence | null>(null);
  const jour = aujourdhui();
  const total = totalAbonnements(donnees.recurrences);
  const oublies = useMemo(() => abonnementsOublies(donnees.operations, donnees.recurrences, jour, donnees.reglages.suggestionsIgnorees, donnees.comptes.filter((c) => c.type === "especes").map((c) => c.id)), [donnees, jour]);

  const nouvelle = (p: Partial<Recurrence> = {}): Recurrence => ({
    id: nouvelId(), libelle: "", montant: 0, categorieId: "abonnements", compteId: compteParDefaut()?.id ?? "", frequence: "mensuelle",
    prochaine: premiereEcheance(new Date().getDate(), jour), jour: new Date().getDate(), genre: "abonnement", rappelJours: 2, active: true, debut: jour, ...p,
  });

  return (
    <div>
      <TitrePage titre="Abonnements et charges" action={<button onClick={() => setEdition(nouvelle())} className="bouton bouton-second !min-h-10 text-sm"><Plus className="size-4" aria-hidden />Ajouter</button>} />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_1.3fr]">
        <div className="grid min-w-0 grid-cols-1 content-start gap-4">
          <Carte className="aurore !border-0 text-white">
            <p className="opacity-90">Tes abonnements te coûtent</p>
            <p className="chiffres text-5xl font-bold">{donnees.reglages.discret ? "•••• €" : euros(total.parAn, { rond: true })}</p>
            <p className="text-lg opacity-90">par an, soit {donnees.reglages.discret ? "••" : euros(total.parMois, { rond: true })} par mois · {total.nombre} abonnement{total.nombre > 1 ? "s" : ""}</p>
          </Carte>
          {oublies.length > 0 && (
            <Carte aria-labelledby="t-oub">
              <TitreSection id="t-oub"><span className="flex items-center gap-2"><Search className="size-5 text-attention" aria-hidden />Abonnements peut-être oubliés</span></TitreSection>
              <ul className="grid grid-cols-1 gap-3">
                {oublies.map((s) => (
                  <li key={s.motif} className="rounded-2xl bg-surface-forte p-3">
                    <p><strong>{s.motif}</strong> · <Montant centimes={-s.montant} /> chaque mois, depuis {s.mois} mois</p>
                    <p className="text-sm text-doux">Tu t&apos;en sers encore ? Si oui, ajoute-le pour le suivre ; sinon, c&apos;est peut-être le moment de le résilier.</p>
                    <div className="mt-2 flex gap-2">
                      <button onClick={() => setEdition(nouvelle({ libelle: s.motif.charAt(0) + s.motif.slice(1).toLowerCase(), montant: s.montant, jour: s.jour, prochaine: premiereEcheance(s.jour, jour), categorieId: s.categorieId, compteId: s.compteId }))} className="bouton bouton-principal !min-h-10 text-sm">Le suivre</button>
                      <button onClick={() => majReglages({ suggestionsIgnorees: [...donnees.reglages.suggestionsIgnorees, s.motif] })} className="bouton bouton-second !min-h-10 text-sm">Ignorer</button>
                    </div>
                  </li>
                ))}
              </ul>
            </Carte>
          )}
        </div>
        <div className="grid min-w-0 grid-cols-1 content-start gap-4">
          {donnees.recurrences.length === 0 && (
            <Carte><EtatVide icone={<Repeat className="size-8" />} titre="Aucun prélèvement suivi" texte="Ajoute tes abonnements et charges fixes : Budget + les compte d'avance et te prévient avant chaque échéance." action={<button onClick={() => setEdition(nouvelle())} className="bouton bouton-principal"><Plus className="size-5" aria-hidden />Ajouter</button>} /></Carte>
          )}
          {GROUPES.map(({ genre, titre }) => {
            const liste = donnees.recurrences.filter((r) => r.genre === genre).sort((a, b) => a.prochaine.localeCompare(b.prochaine));
            if (!liste.length) return null;
            return (
              <Carte key={genre} aria-labelledby={`t-${genre}`}>
                <TitreSection id={`t-${genre}`}>{titre}</TitreSection>
                <ul className="-mx-2">
                  {liste.map((r) => {
                    const c = donnees.categories.find((x) => x.id === r.categorieId);
                    return (
                      <li key={r.id}>
                        <button onClick={() => setEdition(r)} className={`flex w-full items-center gap-3 rounded-2xl px-2 py-2.5 text-left hover:bg-surface-forte ${r.active ? "" : "opacity-50"}`}>
                          <PastilleIcone nom={c?.icone ?? "Repeat"} couleur={c?.couleur ?? "#22C1C3"} />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-medium">{r.libelle}</span>
                            <span className="flex items-center gap-1 text-sm text-doux">
                              {r.active ? <>prochain le {texteJourCourt(r.prochaine)}</> : "en pause"}
                              {r.rappelJours > 0 && r.active && <Bell className="size-3.5" aria-label="rappel activé" />}
                            </span>
                          </span>
                          <span className="text-right">
                            <Montant centimes={r.montant} signe colore className="block font-semibold" />
                            {genre !== "revenu" && <span className="block text-xs text-doux"><Montant centimes={coutAnnuel(r)} rond /> / an</span>}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </Carte>
            );
          })}
        </div>
      </div>
      <EditionRecurrence r={edition} onFermer={() => setEdition(null)} />
    </div>
  );
}

function EditionRecurrence({ r, onFermer }: { r: Recurrence | null; onFermer: () => void }) {
  const { donnees } = useBudget();
  const existe = r ? donnees.recurrences.some((x) => x.id === r.id) : false;
  return (
    <Feuille ouverte={!!r} onFermer={onFermer} titre={existe ? "Modifier" : "Nouveau prélèvement"}>
      {r && <Formulaire key={r.id} r={r} existe={existe} onFermer={onFermer} />}
    </Feuille>
  );
}

function Formulaire({ r, existe, onFermer }: { r: Recurrence; existe: boolean; onFermer: () => void }) {
  const { donnees } = useBudget();
  const [libelle, setLibelle] = useState(r.libelle);
  const [montant, setMontant] = useState(r.montant ? String(Math.abs(r.montant) / 100).replace(".", ",") : "");
  const [genre, setGenre] = useState<GenreRecurrence>(r.genre);
  const [frequence, setFrequence] = useState<Frequence>(r.frequence);
  const [prochaine, setProchaine] = useState(r.prochaine);
  const [categorieId, setCategorieId] = useState(r.categorieId);
  const [compteId, setCompteId] = useState(r.compteId);
  const [rappel, setRappel] = useState(r.rappelJours);
  const [active, setActive] = useState(r.active);
  const sens = genre === "revenu" ? "revenu" : "depense";
  const cts = Math.abs(lireMontant(montant) ?? 0);

  async function enregistrer() {
    if (!libelle.trim() || !cts) return;
    await enregistrerRecurrence({ ...r, libelle: libelle.trim(), montant: genre === "revenu" ? cts : -cts, genre, frequence, prochaine, jour: Number(prochaine.slice(8)), categorieId, compteId, rappelJours: rappel, active });
    onFermer();
  }
  return (
    <form className="grid grid-cols-1 gap-4" onSubmit={(e) => { e.preventDefault(); enregistrer(); }}>
      <div className="grid grid-cols-3 gap-1 rounded-full bg-surface-forte p-1" role="radiogroup" aria-label="Type">
        {(["abonnement", "charge", "revenu"] as const).map((g) => (
          <button type="button" key={g} role="radio" aria-checked={genre === g} onClick={() => { setGenre(g); if (g === "revenu" && sens !== "revenu") setCategorieId("salaire"); }} className={`min-h-10 rounded-full text-sm font-semibold ${genre === g ? "bg-fond-2 shadow" : "text-doux"}`}>
            {g === "abonnement" ? "Abonnement" : g === "charge" ? "Charge" : "Revenu"}
          </button>
        ))}
      </div>
      <label className="grid grid-cols-1 gap-1 text-sm"><span className="text-doux">Nom</span><input className="champ" value={libelle} onChange={(e) => setLibelle(e.target.value)} required placeholder="ex. Netflix, Loyer…" /></label>
      <div className="grid grid-cols-2 gap-3">
        <label className="grid grid-cols-1 gap-1 text-sm"><span className="text-doux">Montant (€)</span><input className="champ chiffres" inputMode="decimal" value={montant} onChange={(e) => setMontant(e.target.value)} required /></label>
        <label className="grid grid-cols-1 gap-1 text-sm"><span className="text-doux">Fréquence</span>
          <select className="champ" value={frequence} onChange={(e) => setFrequence(e.target.value as Frequence)}>{Object.entries(FREQ).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        </label>
        <label className="grid grid-cols-1 gap-1 text-sm"><span className="text-doux">Prochaine échéance</span><input type="date" className="champ" value={prochaine} onChange={(e) => e.target.value && setProchaine(e.target.value)} /></label>
        <label className="grid grid-cols-1 gap-1 text-sm"><span className="text-doux">Rappel</span>
          <select className="champ" value={rappel} onChange={(e) => setRappel(Number(e.target.value))}><option value={0}>Aucun</option><option value={1}>la veille</option><option value={2}>2 jours avant</option><option value={3}>3 jours avant</option><option value={7}>1 semaine avant</option></select>
        </label>
        <label className="grid grid-cols-1 gap-1 text-sm"><span className="text-doux">Catégorie</span>
          <select className="champ" value={categorieId} onChange={(e) => setCategorieId(e.target.value)}>{donnees.categories.filter((c) => c.sens === sens && !c.archive).map((c) => <option key={c.id} value={c.id}>{c.nom}</option>)}</select>
        </label>
        <label className="grid grid-cols-1 gap-1 text-sm"><span className="text-doux">Compte</span>
          <select className="champ" value={compteId} onChange={(e) => setCompteId(e.target.value)}>{donnees.comptes.filter((c) => !c.archive).map((c) => <option key={c.id} value={c.id}>{c.nom}</option>)}</select>
        </label>
      </div>
      {cts > 0 && genre !== "revenu" && <p className="text-sm text-doux">Soit <strong className="text-texte">{euros(coutAnnuel({ ...r, montant: -cts, frequence }), { rond: true })} par an</strong>.</p>}
      {existe && <label className="flex items-center gap-3"><input type="checkbox" className="size-5 accent-[var(--turquoise)]" checked={active} onChange={(e) => setActive(e.target.checked)} /> Actif (décoché : mis en pause, par exemple après une résiliation)</label>}
      <div className="flex gap-2">
        {existe && <button type="button" onClick={async () => { await supprimerRecurrence(r.id); onFermer(); }} className="bouton bouton-danger">Supprimer</button>}
        <button className="bouton bouton-principal flex-1">Enregistrer</button>
      </div>
      <p className="text-xs text-doux">Les échéances passées sont ajoutées automatiquement à tes opérations. Si tu importes ensuite ton relevé, l&apos;opération de la banque remplace l&apos;échéance, sans doublon.</p>
    </form>
  );
}
