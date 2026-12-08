/** Les icônes des catégories et objectifs sont stockées par leur nom : on les retrouve ici. */
import {
  Baby, Bike, Briefcase, Bus, Car, CircleEllipsis, Coins, Gift, GraduationCap, HandCoins, Heart, HeartPulse, House, Landmark,
  PartyPopper, PawPrint, PiggyBank, Plane, Repeat, Shield, Shirt, ShoppingBag, ShoppingCart, Smartphone, Sparkles, Umbrella,
  Undo2, Utensils, Zap, type LucideIcon,
} from "lucide-react";

const ICONES: Record<string, LucideIcon> = {
  Baby, Bike, Briefcase, Bus, Car, CircleEllipsis, Coins, Gift, GraduationCap, HandCoins, Heart, HeartPulse, House, Landmark,
  PartyPopper, PawPrint, PiggyBank, Plane, Repeat, Shield, Shirt, ShoppingBag, ShoppingCart, Smartphone, Sparkles, Umbrella,
  Undo2, Utensils, Zap,
};

export function Icone({ nom, className = "size-5", ...props }: { nom: string; className?: string; strokeWidth?: number }) {
  const I = ICONES[nom] ?? CircleEllipsis;
  return <I className={className} aria-hidden {...props} />;
}

/** Pastille ronde colorée avec l'icône d'une catégorie. */
export function PastilleIcone({ nom, couleur, taille = "md" }: { nom: string; couleur: string; taille?: "sm" | "md" | "lg" }) {
  const t = taille === "sm" ? "size-8 rounded-xl" : taille === "lg" ? "size-14 rounded-2xl" : "size-10 rounded-2xl";
  const i = taille === "sm" ? "size-4" : taille === "lg" ? "size-7" : "size-5";
  return (
    <span className={`${t} grid shrink-0 place-items-center`} style={{ background: `color-mix(in srgb, ${couleur} 20%, transparent)`, color: couleur }}>
      <Icone nom={nom} className={i} strokeWidth={2.2} />
    </span>
  );
}
