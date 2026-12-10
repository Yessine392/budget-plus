"use client";
import Link from "next/link";
import { ArrowLeft, HeartHandshake, Lock, Save, ShieldCheck } from "lucide-react";
import { LIEN_CODE_COMMUN, LIEN_MQDA, LIEN_PCB } from "@/lib/liens";
import { Carte } from "../ui";
import { PiedDePage } from "../Coque";

/** Page « À propos » : mission, vie privée expliquée simplement, comment sauvegarder ses données. */
export function APropos() {
  // Page autonome (affichée sans attendre les données) : on revient à l'appli par le lien « Retour ».
  return (
    <main className="mx-auto max-w-3xl px-5 py-8">
      <Link href="/" className="mb-4 inline-flex min-h-11 items-center gap-2 text-doux"><ArrowLeft className="size-4" aria-hidden />Retour à l&apos;appli</Link>
      <header className="mb-6 pt-2">
        <img src="/icons/icone.svg" alt="" className="mb-4 size-16 rounded-[20px]" />
        <h1 className="text-[34px] font-bold tracking-tight">À propos de <span className="texte-aurore">Budget +</span></h1>
        <p className="mt-2 text-lg text-doux">Une application libre de la communauté Code Commun.</p>
      </header>
      <div className="grid grid-cols-1 gap-4">
        <Carte>
          <h2 className="mb-2 flex items-center gap-2 text-xl font-semibold"><HeartHandshake className="size-6 text-turquoise" aria-hidden />La mission</h2>
          <p>Budget + t&apos;aide à savoir, en un coup d&apos;œil, <strong>combien il te reste pour finir le mois</strong>, où part ton argent et comment mettre un peu de côté.</p>
          <p className="mt-2">C&apos;est une alternative libre aux applis de budget qui poussent vers des offres payantes ou se nourrissent de tes données bancaires. Budget + est gratuit, sans publicité, sans abonnement, et le restera.</p>
          <p className="mt-2 text-doux">Budget + t&apos;aide à suivre et à prévoir. Il ne donne aucun conseil financier ou en investissement et ne recommande aucun produit.</p>
        </Carte>
        <Carte>
          <h2 className="mb-2 flex items-center gap-2 text-xl font-semibold"><ShieldCheck className="size-6 text-ok" aria-hidden />Ta vie privée, simplement</h2>
          <ul className="grid grid-cols-1 gap-2">
            <li><strong>Tout reste sur ton téléphone.</strong> Tes montants, libellés et catégories sont enregistrés dans le navigateur de ton appareil. Aucun serveur ne les reçoit, jamais.</li>
            <li><strong>Pas de compte, pas de cookie, pas de mesure d&apos;audience.</strong> On ne sait pas qui tu es, ni même combien de personnes utilisent l&apos;appli.</li>
            <li><strong>Pas de connexion à ta banque.</strong> Tu saisis tes dépenses ou tu importes le fichier téléchargé depuis ta banque. Le fichier est lu sur ton appareil.</li>
            <li><strong>Un verrou si tu veux.</strong> Avec un code (ou la biométrie si ton appareil le permet), tes données sont aussi chiffrées sur l&apos;appareil.</li>
          </ul>
        </Carte>
        <Carte>
          <h2 className="mb-2 flex items-center gap-2 text-xl font-semibold"><Save className="size-6 text-attention" aria-hidden />Sauvegarder ses données</h2>
          <p>Comme tout reste sur ton appareil, <strong>si tu perds ton téléphone ou effaces les données du navigateur, tes données disparaissent</strong>. Pour éviter ça :</p>
          <ol className="mt-2 grid list-decimal gap-1 pl-5">
            <li>Va dans <Link href="/reglages/#sauvegarde" className="text-turquoise underline">Réglages, Sauvegarde</Link>, puis « Exporter ».</li>
            <li>Choisis un mot de passe : le fichier sera chiffré avec.</li>
            <li>Garde le fichier où tu veux (clé USB, cloud, e-mail à toi-même). Sans le mot de passe, personne ne peut le lire.</li>
            <li>Sur un nouveau téléphone, « Importer » puis « Tout remplacer ».</li>
          </ol>
          <p className="mt-2 text-doux">Une sauvegarde par mois, c&apos;est un bon rythme.</p>
        </Carte>
        <Carte>
          <h2 className="mb-2 flex items-center gap-2 text-xl font-semibold"><Lock className="size-6 text-turquoise" aria-hidden />Besoin d&apos;aide pour ton budget ?</h2>
          <p>Si les fins de mois sont difficiles, tu n&apos;es pas seul·e. Les <a href={LIEN_PCB} target="_blank" rel="noopener noreferrer" className="text-turquoise underline">points conseil budget</a> accompagnent gratuitement et en toute confidentialité. La Banque de France propose aussi des repères sur <a href={LIEN_MQDA} target="_blank" rel="noopener noreferrer" className="text-turquoise underline">Mes questions d&apos;argent</a>.</p>
        </Carte>
        <Carte>
          <p>Budget + est un logiciel libre : son code est public sur <a href={LIEN_CODE_COMMUN} target="_blank" rel="noopener noreferrer" className="text-turquoise underline">GitHub</a>. Une idée, un souci ? La communauté Code Commun t&apos;attend.</p>
        </Carte>
      </div>
      <PiedDePage />
    </main>
  );
}
