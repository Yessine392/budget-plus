import type { Metadata } from "next";
import { Comptes } from "@/components/ecrans/Comptes";

export const metadata: Metadata = { title: "Comptes" };
export default function Page() { return <Comptes />; }
