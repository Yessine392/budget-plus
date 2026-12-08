import type { Metadata } from "next";
import { Abonnements } from "@/components/ecrans/Abonnements";

export const metadata: Metadata = { title: "Abonnements" };
export default function Page() { return <Abonnements />; }
