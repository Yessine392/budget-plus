"use client";
/** Plusieurs comptes (courant, épargne, espèces) et budget partagé par fichier. */
import { useState } from "react";
import Link from "next/link";
import { Plus, Users } from "lucide-react";
import type { Compte, TypeCompte } from "@/lib/types";
import { enregistrerCompte, useBudget } from "@/lib/store";
import { solde } from "@/lib/budget";
import { aujourdhui } from "@/lib/dates";
import { lireMontant, somme } from "@/lib/argent";
import { nouvelId } from "@/lib/id";
import { Carte, Feuille, TitrePage, TitreSection, Interrupteur } from "../ui";
import { Montant } from "../Montant";

const TYPES: Record<TypeCompte, string> = { courant: "Compte courant", epargne: "Épargne", especes: "Espèces" };

export function Comptes() {
  const { donnees } = useBudget();
  const [edition, setEdition] = useState<Compte | null>(null);
  const jour = aujourdhui();
  const actifs = donnees.comptes.filter((c) => !c.archive);
  const total = somme(actifs.map((c) => solde(c, donnees.operations, jour)));
  const nouveau = (): Compte => ({ id: nouvelId(), nom: "", type: "courant", soldeInitial: 0, dansLeBudget: true, couleur: "#22C1C3", archive: false, creeLe: jour });

  return (
    <div>
      <TitrePage titre="Comptes" sousTitre={<>Total : <Montant centimes={total} /></>} action={<button onClick={() => setEdition(nouveau())} className="bouton bouton-second !min-h-10 text-sm"><Plus className="size-4" aria-hidden />Compte</button>} />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Carte aria-labelledby="t-comptes">
          <TitreSection id="t-comptes">Mes comptes</TitreSection>
          <ul className="-mx-2">
            {donnees.comptes.map((c) => (
              <li key={c.id}>
                <button onClick={() => setEdition(c)} className={`flex w-full items-center gap-3 rounded-2xl px-2 py-3 text-left hover:bg-surface-forte ${c.archive ? "opacity-50" : ""}`}>
                  <span className="size-3 rounded-full" style={{ background: c.couleur }} aria-hidden />
                  <span className="flex-1"><span className="block font-medium">{c.nom}</span><span className="block text-sm text-doux">{TYPES[c.type]}{c.dansLeBudget ? " · dans le budget" : ""}{c.archive ? " · archivé" : ""}</span></span>
                  <Montant centimes={solde(c, donnees.operations, jour)} className="font-semibold" />
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-doux">Le solde est calculé à partir du solde de départ et des opérations saisies ou importées. Mets le solde de départ à jour si besoin pour coller à ta banque.</p>
        </Carte>
        <Carte aria-labelledby="t-partage">
          <TitreSection id="t-partage"><span className="flex items-center gap-2"><Users className="size-5 text-turquoise" aria-hidden />Budget partagé</span></TitreSection>
          <p>En couple ou en colocation, partagez un budget sans serveur :</p>
          <ol className="mt-3 grid list-decimal gap-2 pl-5 text-doux">
            <li>Créez chacun un compte commun du même nom sur votre téléphone (ou l&apos;un des deux crée, puis exporte).</li>
            <li>L&apos;un exporte une sauvegarde chiffrée depuis les réglages, et l&apos;envoie à l&apos;autre (message, clé USB…), avec le mot de passe donné de vive voix.</li>
            <li>L&apos;autre l&apos;importe en choisissant « Fusionner » : les opérations s&apos;ajoutent sans doublon.</li>
          </ol>
          <Link href="/reglages/#sauvegarde" className="bouton bouton-second mt-4">Aller à la sauvegarde</Link>
          <p className="mt-3 text-sm text-doux">Le partage en temps réel, chiffré de bout en bout, est prévu pour une prochaine version.</p>
        </Carte>
      </div>
      <Feuille ouverte={!!edition} onFermer={() => setEdition(null)} titre={edition?.nom ? edition.nom : "Nouveau compte"}>
        {edition && <FormCompte key={edition.id} c={edition} onFermer={() => setEdition(null)} />}
      </Feuille>
    </div>
  );
}

function FormCompte({ c, onFermer }: { c: Compte; onFermer: () => void }) {
  const [nom, setNom] = useState(c.nom);
  const [type, setType] = useState<TypeCompte>(c.type);
  const [soldeInit, setSoldeInit] = useState(c.soldeInitial ? String(c.soldeInitial / 100).replace(".", ",") : "");
  const [budget, setBudget] = useState(c.dansLeBudget);
  const [archive, setArchive] = useState(c.archive);
  async function ok() {
    if (!nom.trim()) return;
    await enregistrerCompte({ ...c, nom: nom.trim(), type, soldeInitial: lireMontant(soldeInit) ?? 0, dansLeBudget: budget, archive, couleur: type === "epargne" ? "#2BB673" : type === "especes" ? "#F2A93B" : "#22C1C3" });
    onFermer();
  }
  return (
    <form className="grid grid-cols-1 gap-4" onSubmit={(e) => { e.preventDefault(); ok(); }}>
      <label className="grid grid-cols-1 gap-1 text-sm"><span className="text-doux">Nom</span><input className="champ" value={nom} onChange={(e) => setNom(e.target.value)} required placeholder="ex. Compte joint" /></label>
      <label className="grid grid-cols-1 gap-1 text-sm"><span className="text-doux">Type</span>
        <select className="champ" value={type} onChange={(e) => { const t = e.target.value as TypeCompte; setType(t); setBudget(t !== "epargne"); }}>{Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
      </label>
      <label className="grid grid-cols-1 gap-1 text-sm"><span className="text-doux">Solde de départ (€)</span><input className="champ chiffres" inputMode="decimal" value={soldeInit} onChange={(e) => setSoldeInit(e.target.value)} placeholder="0" /></label>
      <Interrupteur actif={budget} onChange={setBudget} label="Compter dans le reste à vivre" description="Les dépenses de ce compte réduisent ce qu'il te reste pour le mois." />
      <Interrupteur actif={archive} onChange={setArchive} label="Archiver" description="Le compte et ses opérations restent, mais il n'est plus proposé." />
      <button className="bouton bouton-principal">Enregistrer</button>
    </form>
  );
}
