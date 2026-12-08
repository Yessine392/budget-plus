import type { Metadata } from "next";
import { Operations } from "@/components/ecrans/Operations";

export const metadata: Metadata = { title: "Opérations" };
export default function Page() { return <Operations />; }
