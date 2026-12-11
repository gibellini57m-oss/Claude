import { Suspense } from "react";
import { Hydrated } from "@/components/hydrated";
import { ALL_SCHOOLS } from "@/data";
import { SchoolView } from "./school-view";

// Une page statique par école du catalogue.
export function generateStaticParams() {
  return ALL_SCHOOLS.map((s) => ({ id: s.id }));
}

const Skeleton = () => <div className="h-[60vh] animate-pulse rounded-2xl bg-surface" />;

async function SchoolContent({ params }: { params: PageProps<"/ecole/[id]">["params"] }) {
  const { id } = await params;
  return (
    <Hydrated>
      <SchoolView id={id} />
    </Hydrated>
  );
}

export default function SchoolPage({ params }: PageProps<"/ecole/[id]">) {
  // La lecture de `params` (donnée d'URL) reste dans un Suspense : navigation instantanée.
  return (
    <Suspense fallback={<Skeleton />}>
      <SchoolContent params={params} />
    </Suspense>
  );
}
