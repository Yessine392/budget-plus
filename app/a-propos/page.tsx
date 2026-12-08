import type { Metadata } from "next";
import { APropos } from "@/components/ecrans/APropos";

export const metadata: Metadata = { title: "À propos" };
export default function Page() { return <APropos />; }
