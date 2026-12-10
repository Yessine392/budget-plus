"use client";
/** Réglages : budget, affichage, verrouillage et chiffrement, sauvegarde, données. */
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Download, Fingerprint, Lock, Monitor, Moon, Sun, Upload, Trash2 } from "lucide-react";
import type { Theme } from "@/lib/types";
import {
  activerBiometrie, activerVerrou, changerCode, desactiverBiometrie, desactiverVerrou, exporterSauvegarde, importerSauvegarde, majReglages, toutEffacer, useBudget,
} from "@/lib/store";
import { biometrieDisponible } from "@/lib/biometrie";
import { lireMontant } from "@/lib/argent";
import { ErreurSauvegarde } from "@/lib/sauvegarde";
import { aujourdhui } from "@/lib/dates";
import { Carte, Feuille, Interrupteur, TitrePage, TitreSection } from "../ui";

export function Reglages() {
  const { donnees, verrou } = useBudget();
  const r = donnees.reglages;
  const [revenu, setRevenu] = useState(String(r.revenuMensuel / 100).replace(".", ","));
  const [bio, setBio] = useState(false);
  const [feuille, setFeuille] = useState<null | "code" | "changer" | "export" | "import" | "effacer">(null);
  const [info, setInfo] = useState("");
  useEffect(() => { biometrieDisponible().then(setBio); }, []);

  return (
    <div>
      <TitrePage titre="Réglages" />
      <p role="status" className="mb-3 empty:hidden rounded-2xl bg-surface-forte p-3">{info}</p>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Carte aria-labelledby="t-budget">
          <TitreSection id="t-budget">Mon budget</TitreSection>
          <div className="grid grid-cols-2 gap-3">
            <label className="grid grid-cols-1 gap-1 text-sm"><span className="text-doux">Jour de paie</span>
              <select className="champ" value={r.jourDePaie} onChange={(e) => majReglages({ jourDePaie: Number(e.target.value) })}>
                {Array.from({ length: 31 }, (_, i) => <option key={i} value={i + 1}>le {i + 1}{i === 0 ? "er" : ""}</option>)}
              </select>
            </label>
            <label className="grid grid-cols-1 gap-1 text-sm"><span className="text-doux">Revenu mensuel (€)</span>
              <input className="champ chiffres" inputMode="decimal" value={revenu} onChange={(e) => setRevenu(e.target.value)} onBlur={() => { const v = lireMontant(revenu); if (v !== null) majReglages({ revenuMensuel: v }); }} />
            </label>
          </div>
          <p className="mt-2 text-sm text-doux">Le revenu réellement attendu vient de tes <Link href="/abonnements/" className="text-turquoise underline">revenus réguliers</Link>.</p>
        </Carte>

        <Carte aria-labelledby="t-aff">
          <TitreSection id="t-aff">Affichage</TitreSection>
          <div role="radiogroup" aria-label="Thème" className="grid grid-cols-3 gap-2">
            {([["systeme", "Système", Monitor], ["sombre", "Sombre", Moon], ["clair", "Clair", Sun]] as [Theme, string, typeof Sun][]).map(([v, l, I]) => (
              <button key={v} role="radio" aria-checked={r.theme === v} onClick={() => majReglages({ theme: v })} className={`flex flex-col items-center gap-1 rounded-2xl border p-3 text-sm font-medium ${r.theme === v ? "border-turquoise bg-surface-forte" : "border-bord"}`}>
                <I className="size-5" aria-hidden />{l}
              </button>
            ))}
          </div>
          <Interrupteur actif={r.discret} onChange={(v) => majReglages({ discret: v })} label="Mode discret" description="Masque tous les montants (utile dans les transports). Raccourci : l'œil sur l'accueil, ou un double appui sur le grand chiffre." />
        </Carte>

        <Carte aria-labelledby="t-verrou">
          <TitreSection id="t-verrou"><span className="flex items-center gap-2"><Lock className="size-5 text-turquoise" aria-hidden />Verrouillage et chiffrement</span></TitreSection>
          {verrou.actif ? (
            <>
              <p className="text-doux">Tes données sont <strong className="text-ok">chiffrées</strong> sur cet appareil (AES-GCM, clé protégée par ton code). L&apos;appli se verrouille après 5 minutes en arrière-plan.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button onClick={() => setFeuille("changer")} className="bouton bouton-second">Changer le code</button>
                <button onClick={async () => { await desactiverVerrou(); setInfo("Verrouillage retiré : les données sont de nouveau stockées sans chiffrement."); }} className="bouton bouton-danger">Retirer le verrou</button>
              </div>
              {bio && (
                <Interrupteur
                  actif={verrou.biometrie}
                  onChange={async (v) => {
                    if (!v) { await desactiverBiometrie(); return; }
                    try {
                      const res = await activerBiometrie();
                      setInfo(res === "ok" ? "Déverrouillage biométrique activé." : "Cet appareil ne permet pas encore le déverrouillage biométrique sécurisé dans le navigateur. Le code reste disponible.");
                    } catch { setInfo("La biométrie n'a pas pu être activée."); }
                  }}
                  label="Déverrouiller avec la biométrie"
                  description="Empreinte ou visage, si ton appareil le permet. La biométrie ne quitte jamais l'appareil."
                />
              )}
            </>
          ) : (
            <>
              <p className="text-doux">Protège l&apos;accès à l&apos;appli avec un code. Tes données seront aussi chiffrées sur l&apos;appareil.</p>
              <button onClick={() => setFeuille("code")} className="bouton bouton-principal mt-3"><Lock className="size-5" aria-hidden />Activer le verrouillage</button>
              {bio && <p className="mt-2 flex items-center gap-1.5 text-sm text-doux"><Fingerprint className="size-4" aria-hidden />La biométrie pourra ensuite être ajoutée.</p>}
            </>
          )}
        </Carte>

        <Carte aria-labelledby="sauvegarde">
          <TitreSection id="sauvegarde">Sauvegarde</TitreSection>
          <p className="text-doux">Tes données n&apos;existent que sur cet appareil. Exporte régulièrement une sauvegarde chiffrée et garde-la où tu veux (clé USB, cloud, e-mail à toi-même).</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button onClick={() => setFeuille("export")} className="bouton bouton-principal"><Download className="size-5" aria-hidden />Exporter</button>
            <button onClick={() => setFeuille("import")} className="bouton bouton-second"><Upload className="size-5" aria-hidden />Importer ou fusionner</button>
          </div>
        </Carte>

        <Carte aria-labelledby="t-donnees">
          <TitreSection id="t-donnees">Données</TitreSection>
          <p className="text-doux">{donnees.operations.length} opérations, {donnees.recurrences.length} prélèvements suivis, {donnees.regles.length} règles apprises.</p>
          <button onClick={() => setFeuille("effacer")} className="bouton bouton-danger mt-3"><Trash2 className="size-5" aria-hidden />Tout effacer</button>
        </Carte>

        <Carte>
          <Link href="/a-propos/" className="font-medium text-turquoise underline underline-offset-4">À propos de Budget +, vie privée et sauvegarde</Link>
        </Carte>
      </div>

      <Feuille ouverte={feuille === "code" || feuille === "changer"} onFermer={() => setFeuille(null)} titre={feuille === "changer" ? "Nouveau code" : "Choisir un code"}>
        <FormCode onValider={async (code) => {
          if (feuille === "changer") { await changerCode(code); setInfo("Code modifié."); }
          else { await activerVerrou(code); setInfo("Verrouillage activé : tes données sont chiffrées."); }
          setFeuille(null);
        }} />
      </Feuille>
      <Feuille ouverte={feuille === "export"} onFermer={() => setFeuille(null)} titre="Exporter une sauvegarde">
        <FormExport onFini={() => { setFeuille(null); setInfo("Sauvegarde exportée. Garde bien le mot de passe : sans lui, le fichier ne peut pas être ouvert."); }} />
      </Feuille>
      <Feuille ouverte={feuille === "import"} onFermer={() => setFeuille(null)} titre="Importer une sauvegarde">
        <FormImport onFini={(n) => { setFeuille(null); setInfo(`Sauvegarde importée : ${n} élément${n > 1 ? "s" : ""} ajouté${n > 1 ? "s" : ""}.`); }} />
      </Feuille>
      <Feuille ouverte={feuille === "effacer"} onFermer={() => setFeuille(null)} titre="Tout effacer ?">
        <p className="text-doux">Toutes les données de Budget + seront supprimées de cet appareil. Si tu n&apos;as pas de sauvegarde, elles seront perdues.</p>
        <div className="mt-4 flex gap-2">
          <button onClick={() => setFeuille(null)} className="bouton bouton-second flex-1">Annuler</button>
          <button onClick={async () => { await toutEffacer(); location.href = "/demarrage/"; }} className="bouton bouton-danger flex-1">Tout effacer</button>
        </div>
      </Feuille>
    </div>
  );
}

function FormCode({ onValider }: { onValider: (code: string) => Promise<void> }) {
  const [code, setCode] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [occupe, setOccupe] = useState(false);
  const valide = /^\d{4,8}$/.test(code) && code === confirmation;
  return (
    <form className="grid grid-cols-1 gap-4" onSubmit={async (e) => { e.preventDefault(); if (!valide) return; setOccupe(true); await onValider(code); setOccupe(false); }}>
      <label className="grid grid-cols-1 gap-1 text-sm"><span className="text-doux">Code (4 à 8 chiffres)</span><input className="champ chiffres text-center !text-2xl tracking-[0.5em]" type="password" inputMode="numeric" autoComplete="new-password" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 8))} autoFocus /></label>
      <label className="grid grid-cols-1 gap-1 text-sm"><span className="text-doux">Confirme le code</span><input className="champ chiffres text-center !text-2xl tracking-[0.5em]" type="password" inputMode="numeric" autoComplete="new-password" value={confirmation} onChange={(e) => setConfirmation(e.target.value.replace(/\D/g, "").slice(0, 8))} /></label>
      {confirmation.length >= 4 && code !== confirmation && <p className="text-sm text-depasse">Les deux codes ne sont pas identiques.</p>}
      <p className="text-sm text-doux">Si tu oublies ce code, les données de cet appareil ne pourront pas être récupérées. Pense à exporter une sauvegarde.</p>
      <button disabled={!valide || occupe} className="bouton bouton-principal">{occupe ? "Chiffrement…" : "Valider"}</button>
    </form>
  );
}

function FormExport({ onFini }: { onFini: () => void }) {
  const [mdp, setMdp] = useState("");
  const [occupe, setOccupe] = useState(false);
  async function exporter() {
    setOccupe(true);
    const texte = await exporterSauvegarde(mdp);
    const url = URL.createObjectURL(new Blob([texte], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url; a.download = `budget-plus-${aujourdhui()}.budgetplus`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setOccupe(false);
    onFini();
  }
  return (
    <form className="grid grid-cols-1 gap-4" onSubmit={(e) => { e.preventDefault(); if (mdp.length >= 8) exporter(); }}>
      <p className="text-doux">Le fichier sera chiffré avec ce mot de passe. Choisis-en un long et facile à retenir, par exemple quatre mots.</p>
      <label className="grid grid-cols-1 gap-1 text-sm"><span className="text-doux">Mot de passe de la sauvegarde (8 caractères minimum)</span><input className="champ" type="password" autoComplete="new-password" value={mdp} onChange={(e) => setMdp(e.target.value)} autoFocus minLength={8} /></label>
      <button disabled={mdp.length < 8 || occupe} className="bouton bouton-principal">{occupe ? "Chiffrement…" : "Télécharger la sauvegarde"}</button>
    </form>
  );
}

function FormImport({ onFini }: { onFini: (n: number) => void }) {
  const [fichier, setFichier] = useState<File | null>(null);
  const [mdp, setMdp] = useState("");
  const [mode, setMode] = useState<"fusionner" | "remplacer">("fusionner");
  const [erreur, setErreur] = useState("");
  const [occupe, setOccupe] = useState(false);
  const ref = useRef<HTMLInputElement>(null);
  async function importer() {
    if (!fichier) return;
    setOccupe(true); setErreur("");
    try { onFini(await importerSauvegarde(await fichier.text(), mdp, mode)); }
    catch (e) { setErreur(e instanceof ErreurSauvegarde ? e.message : "Cette sauvegarde n'a pas pu être lue."); }
    setOccupe(false);
  }
  return (
    <form className="grid grid-cols-1 gap-4" onSubmit={(e) => { e.preventDefault(); importer(); }}>
      <button type="button" onClick={() => ref.current?.click()} className="bouton bouton-second">{fichier ? fichier.name : "Choisir le fichier .budgetplus"}</button>
      <input ref={ref} type="file" accept=".budgetplus,application/json" className="sr-only" onChange={(e) => setFichier(e.target.files?.[0] ?? null)} aria-label="Fichier de sauvegarde" />
      <label className="grid grid-cols-1 gap-1 text-sm"><span className="text-doux">Mot de passe de la sauvegarde</span><input className="champ" type="password" autoComplete="current-password" value={mdp} onChange={(e) => setMdp(e.target.value)} /></label>
      <fieldset className="grid grid-cols-1 gap-2"><legend className="mb-1 text-sm text-doux">Que faire des données actuelles ?</legend>
        <label className="flex gap-3 rounded-2xl bg-surface-forte p-3"><input type="radio" name="mode" checked={mode === "fusionner"} onChange={() => setMode("fusionner")} className="accent-[var(--turquoise)]" /><span><strong>Fusionner</strong><span className="block text-sm text-doux">Ajoute les données du fichier aux tiennes, sans doublon. Idéal pour un budget partagé.</span></span></label>
        <label className="flex gap-3 rounded-2xl bg-surface-forte p-3"><input type="radio" name="mode" checked={mode === "remplacer"} onChange={() => setMode("remplacer")} className="accent-[var(--turquoise)]" /><span><strong>Tout remplacer</strong><span className="block text-sm text-doux">Pour restaurer une sauvegarde sur un nouveau téléphone.</span></span></label>
      </fieldset>
      {erreur && <p role="alert" className="text-depasse">{erreur}</p>}
      <button disabled={!fichier || !mdp || occupe} className="bouton bouton-principal">{occupe ? "Déchiffrement…" : "Importer"}</button>
    </form>
  );
}
