import type { Metadata } from "next";
import { Enveloppes } from "@/components/ecrans/Enveloppes";

export const metadata: Metadata = { title: "Enveloppes" };
export default function Page() { return <Enveloppes />; }
