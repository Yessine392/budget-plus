"use client";
/**
 * Import du relevé bancaire : fichier CSV, OFX ou QIF → aperçu → import.
 * Le fichier est lu dans le navigateur : il n'est jamais envoyé nulle part.
 */
import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle2, FileQuestion, FileUp, Upload } from "lucide-react";
import { importerReleve, retenirRegle, toutesRegles, useBudget } from "@/lib/store";
import { analyserFichier } from "@/lib/import/detecter";
import { preparerImport, type LigneApercu } from "@/lib/import/doublons";
import type { ResultatAnalyse } from "@/lib/import/types";
import { texteJourCourt } from "@/lib/dates";
import { somme } from "@/lib/argent";
import { Carte, EtatVide, TitrePage } from "../ui";
import { Montant } from "../Montant";

type Etape = { nom: "choix" } | { nom: "erreur"; message: string; fichier: string } | { nom: "apercu"; resultat: Extract<ResultatAnalyse, { ok: true }>; fichier: string } | { nom: "fini"; ajoutees: number; rapprochees: number; doublons: number };

export function Import() {
  const { donnees } = useBudget();
  const [etape, setEtape] = useState<Etape>({ nom: "choix" });
  const [compteId, setCompteId] = useState(donnees.comptes.find((c) => c.type === "courant")?.id ?? donnees.comptes[0]?.id ?? "");
  const [corrections, setCorrections] = useState<Record<number, string>>({});
  const [survol, setSurvol] = useState(false);
  const entree = useRef<HTMLInputElement>(null);

  async function lire(f: File) {
    if (f.size > 10 * 1024 * 1024) { setEtape({ nom: "erreur", message: "Ce fichier est très lourd (plus de 10 Mo). Un relevé bancaire fait généralement quelques dizaines de Ko : vérifie qu'il s'agit bien du bon fichier.", fichier: f.name }); return; }
    const r = analyserFichier(new Uint8Array(await f.arrayBuffer()), f.name);
    setCorrections({});
    setEtape(r.ok ? { nom: "apercu", resultat: r, fichier: f.name } : { nom: "erreur", message: r.message, fichier: f.name });
  }

  const apercu: LigneApercu[] = useMemo(() => {
    if (etape.nom !== "apercu") return [];
    return preparerImport(etape.resultat.lignes, donnees.operations, compteId, toutesRegles(donnees), donnees.categories).map((l, i) => (corrections[i] ? { ...l, categorieId: corrections[i] } : l));
  }, [etape, donnees, compteId, corrections]);

  async function importer() {
    // Les corrections de catégorie deviennent des règles, retenues pour les prochains imports
    for (const [i, cat] of Object.entries(corrections)) await retenirRegle(apercu[Number(i)].libelle, cat);
    const r = await importerReleve(apercu, compteId);
    setEtape({ nom: "fini", ...r, doublons: apercu.filter((l) => l.statut === "doublon").length });
  }

  const nouvelles = apercu.filter((l) => l.statut !== "doublon");

  return (
    <div>
      <TitrePage titre="Importer un relevé" sousTitre="Fichier CSV, OFX ou QIF exporté depuis l'espace en ligne de ta banque." />

      {etape.nom === "choix" && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.3fr_1fr]">
          <div
            onDragOver={(e) => { e.preventDefault(); setSurvol(true); }} onDragLeave={() => setSurvol(false)}
            onDrop={(e) => { e.preventDefault(); setSurvol(false); const f = e.dataTransfer.files[0]; if (f) lire(f); }}
            className={`verre grid place-items-center rounded-carte border-2 border-dashed p-8 text-center transition ${survol ? "border-turquoise" : "border-bord"}`}
          >
            <FileUp className="mb-3 size-12 text-turquoise" aria-hidden />
            <p className="text-lg font-semibold">Dépose ton fichier ici</p>
            <p className="mb-4 text-doux">ou</p>
            <button onClick={() => entree.current?.click()} className="bouton bouton-principal"><Upload className="size-5" aria-hidden />Choisir un fichier</button>
            <input ref={entree} type="file" accept=".csv,.ofx,.qfx,.qif,.txt,text/csv" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) lire(f); e.target.value = ""; }} aria-label="Fichier de relevé" />
            <p className="mt-4 text-sm text-doux">Le fichier est lu sur ton appareil, il n&apos;est envoyé nulle part.</p>
          </div>
          <Carte>
            <h2 className="mb-2 font-semibold">Où trouver ce fichier ?</h2>
            <p className="text-doux">Dans l&apos;espace en ligne de ta banque (sur ordinateur, c&apos;est souvent plus simple), cherche <strong className="text-texte">« Télécharger mes opérations »</strong> ou <strong className="text-texte">« Exporter »</strong>, puis choisis le format <strong className="text-texte">CSV</strong>, <strong className="text-texte">OFX</strong> ou <strong className="text-texte">QIF</strong>.</p>
            <p className="mt-3 text-doux">Pas d&apos;inquiétude si tu importes deux fois la même période : les doublons sont repérés.</p>
          </Carte>
        </div>
      )}

      {etape.nom === "erreur" && (
        <Carte>
          <EtatVide icone={<FileQuestion className="size-8" />} titre={`« ${etape.fichier} » n'a pas pu être lu`} texte={etape.message}
            action={<button onClick={() => setEtape({ nom: "choix" })} className="bouton bouton-principal">Essayer un autre fichier</button>} />
          <p className="mx-auto max-w-md text-center text-sm text-doux">Si ta banque ne propose aucun de ces formats, tu peux toujours ajouter tes dépenses à la main avec le bouton +.</p>
        </Carte>
      )}

      {etape.nom === "apercu" && (
        <div className="grid grid-cols-1 gap-4">
          <Carte className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
            <div>
              <p className="font-semibold">{etape.fichier} · {etape.resultat.format.toUpperCase()}</p>
              <p className="text-doux">
                {etape.resultat.lignes.length} opérations lues
                {nouvelles.length < apercu.length && <>, dont {apercu.length - nouvelles.length} déjà présentes (ignorées)</>}
                {etape.resultat.ignorees > 0 && <>, {etape.resultat.ignorees} lignes sans montant ou date ignorées</>}.
              </p>
            </div>
            <label className="grid grid-cols-1 gap-1 text-sm"><span className="text-doux">Importer dans le compte</span>
              <select className="champ" value={compteId} onChange={(e) => setCompteId(e.target.value)}>{donnees.comptes.filter((c) => !c.archive).map((c) => <option key={c.id} value={c.id}>{c.nom}</option>)}</select>
            </label>
          </Carte>
          <Carte className="!p-0 overflow-hidden">
            <div className="max-h-[55dvh] overflow-auto">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">Aperçu des opérations à importer</caption>
                <thead className="sticky top-0 bg-fond-2 text-doux">
                  <tr><th scope="col" className="p-3">Date</th><th scope="col" className="p-3">Libellé</th><th scope="col" className="p-3">Catégorie</th><th scope="col" className="p-3 text-right">Montant</th></tr>
                </thead>
                <tbody>
                  {apercu.map((l, i) => (
                    <tr key={i} className={`border-t border-bord ${l.statut === "doublon" ? "opacity-45" : ""}`}>
                      <td className="whitespace-nowrap p-3">{texteJourCourt(l.date)}</td>
                      <td className="p-3">
                        <span className="line-clamp-2">{l.libelle}</span>
                        {l.statut === "doublon" && <span className="text-xs font-medium text-attention">Déjà importée</span>}
                        {l.statut === "rapprochee" && <span className="text-xs font-medium text-ok">Remplace l&apos;échéance prévue</span>}
                      </td>
                      <td className="p-3">
                        <select className="champ !min-h-9 !rounded-xl !px-2 text-sm" value={l.categorieId} disabled={l.statut === "doublon"} onChange={(e) => setCorrections((c) => ({ ...c, [i]: e.target.value }))} aria-label={`Catégorie de ${l.libelle}`}>
                          {donnees.categories.filter((c) => c.sens === (l.montant < 0 ? "depense" : "revenu") && !c.archive).map((c) => <option key={c.id} value={c.id}>{c.nom}</option>)}
                        </select>
                      </td>
                      <td className="whitespace-nowrap p-3 text-right"><Montant centimes={l.montant} signe colore /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Carte>
          <div className="flex flex-wrap items-center gap-3">
            <button onClick={importer} disabled={!nouvelles.length || !compteId} className="bouton bouton-principal">Importer {nouvelles.length} opération{nouvelles.length > 1 ? "s" : ""}</button>
            <button onClick={() => setEtape({ nom: "choix" })} className="bouton bouton-second">Annuler</button>
            <span className="text-sm text-doux">Total : <Montant centimes={somme(nouvelles.map((l) => l.montant))} signe /></span>
          </div>
          <p className="text-sm text-doux">Les catégories que tu corriges ici sont retenues : la prochaine fois, ce commerçant sera rangé au bon endroit.</p>
        </div>
      )}

      {etape.nom === "fini" && (
        <Carte>
          <EtatVide icone={<CheckCircle2 className="size-8" />} titre="Import terminé"
            texte={`${etape.ajoutees} opération${etape.ajoutees > 1 ? "s" : ""} ajoutée${etape.ajoutees > 1 ? "s" : ""}${etape.rapprochees ? `, ${etape.rapprochees} échéance${etape.rapprochees > 1 ? "s" : ""} confirmée${etape.rapprochees > 1 ? "s" : ""}` : ""}${etape.doublons ? `, ${etape.doublons} doublon${etape.doublons > 1 ? "s" : ""} ignoré${etape.doublons > 1 ? "s" : ""}` : ""}.`}
            action={<div className="flex gap-2"><Link href="/" className="bouton bouton-principal">Voir mon mois</Link><button onClick={() => setEtape({ nom: "choix" })} className="bouton bouton-second">Importer un autre fichier</button></div>} />
        </Carte>
      )}
    </div>
  );
}
