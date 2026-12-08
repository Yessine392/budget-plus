import Link from "next/link";

export default function Introuvable() {
  return (
    <div className="py-20 text-center">
      <h1 className="text-3xl font-bold">Page introuvable</h1>
      <p className="mt-2 text-doux">Cette page n&apos;existe pas, ou plus.</p>
      <Link href="/" className="bouton bouton-principal mt-6">Retour à mon mois</Link>
    </div>
  );
}
