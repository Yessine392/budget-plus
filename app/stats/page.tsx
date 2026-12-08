import type { Metadata } from "next";
import { Stats } from "@/components/ecrans/Stats";

export const metadata: Metadata = { title: "Statistiques" };
export default function Page() { return <Stats />; }
