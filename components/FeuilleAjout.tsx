"use client";
/**
 * Ajout d'une dépense en 2 secondes : on tape le montant sur le pavé, la catégorie la plus probable
 * est déjà choisie, on valide. Date, note et compte sont facultatifs.
 * La même feuille sert à modifier ou supprimer une opération.
 */
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import { Calendar, Delete, NotebookPen, Trash2, Wallet } from "lucide-react";
import { useUi, fermerAjout, annoncer } from "@/lib/ui";
import { compteParDefaut, enregistrerOperation, nouvelleOperation, supprimerOperation, toutesRegles, useBudget } from "@/lib/store";
import { categoriesHabituelles, trouverRegle } from "@/lib/regles";
import { ajouterJours, aujourdhui, texteRelatif } from "@/lib/dates";
import { euros } from "@/lib/argent";
import { Feuille } from "./ui";
import { PastilleIcone } from "./Icone";

/** Saisie au pavé : on garde une chaîne « 1250 » = 12,50 € ou « 12,5 » tapée avec la virgule. */
function versCentimes(saisie: string): number {
  if (!saisie) return 0;
  const [e, d = ""] = saisie.split(",");
  return parseInt(e || "0", 10) * 100 + parseInt((d + "00").slice(0, 2), 10);
}

export function FeuilleAjout() {
  const { ajout } = useUi();
  const { donnees } = useBudget();
  const reduit = useReducedMotion();
  const edition = ajout?.operation;

  const [sens, setSens] = useState<"depense" | "revenu">("depense");
  const [saisie, setSaisie] = useState("");
  const [categorieId, setCategorieId] = useState("");
  const [choisieALaMain, setChoisieALaMain] = useState(false);
  const [date, setDate] = useState(aujourdhui());
  const [note, setNote] = useState("");
  const [libelle, setLibelle] = useState("");
  const [compteId, setCompteId] = useState("");
  const [details, setDetails] = useState(false);
  const [secousse, setSecousse] = useState(0);

  // Réinitialise à chaque ouverture
  useEffect(() => {
    if (!ajout) return;
    const o = ajout.operation;
    setSens(ajout.sens);
    setSaisie(o ? (Math.abs(o.montant) / 100).toFixed(2).replace(".", ",").replace(/,00$/, "") : "");
    setCategorieId(o?.categorieId ?? ajout.categorieId ?? "");
    setChoisieALaMain(!!o || !!ajout.categorieId);
    setDate(o?.date ?? aujourdhui());
    setNote(o?.note ?? "");
    setLibelle(o?.libelle ?? "");
    setCompteId(o?.compteId ?? compteParDefaut()?.id ?? "");
    setDetails(!!o);
  }, [ajout]);

  const categories = useMemo(() => donnees.categories.filter((c) => c.sens === sens && !c.archive && c.id !== "epargne"), [donnees.categories, sens]);

  // Catégories dans l'ordre des habitudes des 60 derniers jours
  const ordonnees = useMemo(() => {
    const habitudes = categoriesHabituelles(donnees.operations, sens, ajouterJours(aujourdhui(), -60));
    // Sans habitudes, on propose d'abord les dépenses du quotidien (pas le loyer ni les factures).
    const QUOTIDIEN = ["courses", "restaurants", "transport", "loisirs", "shopping", "sante", "enfants", "cadeaux"];
    const rang = (id: string) => { const i = habitudes.indexOf(id); if (i >= 0) return i; const q = QUOTIDIEN.indexOf(id); return q >= 0 ? 50 + q : 100; };
    return [...categories].sort((a, b) => rang(a.id) - rang(b.id) || a.ordre - b.ordre);
  }, [categories, donnees.operations, sens]);

  // Suggestion : la règle qui correspond à la note ou au libellé, sinon la catégorie la plus habituelle
  const suggestion = useMemo(() => {
    const texte = `${libelle} ${note}`.trim();
    const r = texte ? trouverRegle(texte, toutesRegles(donnees), sens, donnees.categories) : null;
    return r?.categorieId ?? ordonnees[0]?.id ?? "";
  }, [libelle, note, donnees, sens, ordonnees]);

  useEffect(() => { if (!choisieALaMain) setCategorieId(suggestion); }, [suggestion, choisieALaMain, ajout]);

  const centimes = versCentimes(saisie);
  const categorie = donnees.categories.find((c) => c.id === categorieId);

  function touche(t: string) {
    setSaisie((s) => {
      if (t === "⌫") return s.slice(0, -1);
      if (t === ",") return s.includes(",") ? s : (s || "0") + ",";
      const [, d] = s.split(",");
      if (d !== undefined && d.length >= 2) { setSecousse((x) => x + 1); return s; }
      if (!s.includes(",") && s.replace(/^0+/, "").length >= 7) { setSecousse((x) => x + 1); return s; }
      return s === "0" ? t : s + t;
    });
  }

  // Clavier physique : chiffres, virgule ou point, retour arrière, Entrée
  useEffect(() => {
    if (!ajout) return;
    const f = (e: KeyboardEvent) => {
      const cible = e.target as HTMLElement;
      if (cible.tagName === "INPUT" || cible.tagName === "TEXTAREA" || cible.tagName === "SELECT") return;
      if (/^[0-9]$/.test(e.key)) touche(e.key);
      else if (e.key === "," || e.key === ".") touche(",");
      else if (e.key === "Backspace") touche("⌫");
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [ajout]);

  async function valider() {
    if (!centimes || !categorieId) { setSecousse((x) => x + 1); return; }
    const montant = sens === "depense" ? -centimes : centimes;
    const nomCat = donnees.categories.find((c) => c.id === categorieId)?.nom ?? "";
    if (edition) {
      const avant = edition;
      await enregistrerOperation({ ...edition, montant, categorieId, date, note: note || undefined, libelle: libelle || edition.libelle || nomCat, compteId }, edition);
      annoncer("Modification enregistrée", () => enregistrerOperation(avant));
    } else {
      const o = nouvelleOperation({ montant, categorieId, date, note: note || undefined, libelle: libelle || note || nomCat, compteId });
      await enregistrerOperation(o);
      annoncer(`${sens === "depense" ? "Dépense" : "Revenu"} de ${euros(centimes)} ajouté${sens === "depense" ? "e" : ""}`, () => supprimerOperation(o.id));
    }
    if ("vibrate" in navigator) navigator.vibrate?.(12);
    fermerAjout();
  }

  const comptes = donnees.comptes.filter((c) => !c.archive);
  const titre = edition ? "Modifier l'opération" : sens === "depense" ? "Nouvelle dépense" : "Nouveau revenu";

  return (
    <Feuille ouverte={!!ajout} onFermer={fermerAjout} titre={titre}>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
        {/* Dépense / revenu */}
        <div role="radiogroup" aria-label="Type d'opération" className="relative grid grid-cols-2 rounded-full bg-surface-forte p-1">
          {(["depense", "revenu"] as const).map((s) => (
            <button key={s} role="radio" aria-checked={sens === s} onClick={() => { setSens(s); setChoisieALaMain(false); }} className={`relative z-10 min-h-9 rounded-full font-semibold ${sens === s ? "" : "text-doux"}`}>
              {sens === s && <m.span layoutId="sens-ajout" className="absolute inset-0 -z-10 rounded-full bg-fond-2 shadow" />}
              {s === "depense" ? "Dépense" : "Revenu"}
            </button>
          ))}
        </div>

        {/* Montant */}
        <m.output
          key={secousse}
          animate={secousse && !reduit ? { x: [0, -8, 8, -5, 5, 0] } : {}}
          transition={{ duration: 0.35 }}
          aria-live="polite"
          className={`chiffres block text-center text-[44px] font-bold leading-none tracking-tight ${sens === "revenu" ? "text-ok" : ""}`}
        >
          {sens === "depense" ? "− " : "+ "}
          {saisie ? saisie : "0"}
          <span className="text-doux"> €</span>
        </m.output>

        {/* Catégories, la plus probable en premier */}
        <div>
          <p className="mb-2 text-sm text-doux">
            {categorie ? <>Catégorie : <strong className="text-texte">{categorie.nom}</strong>{!choisieALaMain && " (suggérée)"}</> : "Choisis une catégorie"}
          </p>
          <div role="radiogroup" aria-label="Catégorie" className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
            {ordonnees.map((c) => (
              <button
                key={c.id} role="radio" aria-checked={categorieId === c.id}
                onClick={() => { setCategorieId(c.id); setChoisieALaMain(true); }}
                className={`flex shrink-0 items-center gap-2 rounded-2xl border py-1.5 pl-1.5 pr-3 text-sm font-medium transition ${categorieId === c.id ? "border-transparent bg-surface-forte ring-2 ring-turquoise" : "border-bord"}`}
              >
                <PastilleIcone nom={c.icone} couleur={c.couleur} taille="sm" />
                {c.nom}
              </button>
            ))}
          </div>
        </div>

        {/* Détails facultatifs */}
        <div className="flex flex-wrap gap-2 text-sm">
          <button onClick={() => setDetails((d) => !d)} aria-expanded={details} className="flex items-center gap-1.5 rounded-full bg-surface-forte px-3 py-2">
            <Calendar className="size-4" aria-hidden /> {texteRelatif(date)}
          </button>
          <button onClick={() => setDetails((d) => !d)} aria-expanded={details} className="flex items-center gap-1.5 rounded-full bg-surface-forte px-3 py-2">
            <NotebookPen className="size-4" aria-hidden /> {note ? "Note ajoutée" : "Note"}
          </button>
          {comptes.length > 1 && (
            <button onClick={() => setDetails((d) => !d)} aria-expanded={details} className="flex items-center gap-1.5 rounded-full bg-surface-forte px-3 py-2">
              <Wallet className="size-4" aria-hidden /> {comptes.find((c) => c.id === compteId)?.nom ?? "Compte"}
            </button>
          )}
        </div>
        <AnimatePresence initial={false}>
          {details && (
            <m.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="grid grid-cols-1 gap-3 overflow-hidden">
              {edition && (
                <label className="grid grid-cols-1 gap-1 text-sm"><span className="text-doux">Libellé</span>
                  <input className="champ" value={libelle} onChange={(e) => setLibelle(e.target.value)} />
                </label>
              )}
              <div className="grid grid-cols-2 gap-3">
                <label className="grid grid-cols-1 gap-1 text-sm"><span className="text-doux">Date</span>
                  <input type="date" className="champ" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
                </label>
                <label className="grid grid-cols-1 gap-1 text-sm"><span className="text-doux">Compte</span>
                  <select className="champ" value={compteId} onChange={(e) => setCompteId(e.target.value)}>
                    {comptes.map((c) => <option key={c.id} value={c.id}>{c.nom}</option>)}
                  </select>
                </label>
              </div>
              <label className="grid grid-cols-1 gap-1 text-sm"><span className="text-doux">Note (facultative)</span>
                <input className="champ" value={note} onChange={(e) => setNote(e.target.value)} placeholder="ex. boulangerie, cadeau pour Léa…" maxLength={140} />
              </label>
            </m.div>
          )}
        </AnimatePresence>

        {/* Pavé numérique maison */}
        <div className="grid grid-cols-3 gap-2" aria-label="Pavé numérique">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9", ",", "0", "⌫"].map((t) => (
            <m.button
              key={t} whileTap={reduit ? undefined : { scale: 0.92 }} onClick={() => touche(t)}
              aria-label={t === "⌫" ? "Effacer" : t === "," ? "Virgule" : t}
              className="chiffres grid h-12 place-items-center rounded-2xl bg-surface-forte text-2xl font-semibold active:bg-surface"
            >
              {t === "⌫" ? <Delete className="size-6" aria-hidden /> : t}
            </m.button>
          ))}
        </div>

        <div className="flex gap-2">
          {edition && (
            <button onClick={async () => { const o = edition; await supprimerOperation(o.id); fermerAjout(); annoncer("Opération supprimée", () => enregistrerOperation(o)); }} className="bouton bouton-danger" aria-label="Supprimer l'opération">
              <Trash2 className="size-5" aria-hidden />
            </button>
          )}
          <button onClick={valider} disabled={!centimes} className="bouton bouton-principal flex-1 text-lg">
            {edition ? "Enregistrer" : `Ajouter ${centimes ? euros(centimes) : ""}`}
          </button>
        </div>
      </div>
    </Feuille>
  );
}
