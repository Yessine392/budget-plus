import { Suspense } from "react";
import { MonMois } from "@/components/ecrans/MonMois";

export default function Page() {
  return (
    <Suspense>
      <MonMois />
    </Suspense>
  );
}
