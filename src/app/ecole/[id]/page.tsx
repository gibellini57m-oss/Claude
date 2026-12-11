import { ALL_SCHOOLS } from "@/data";
import { SchoolView } from "./school-view";

// Une page statique par école du catalogue.
export function generateStaticParams() {
  return ALL_SCHOOLS.map((s) => ({ id: s.id }));
}


export default async function SchoolPage({ params }: PageProps<"/ecole/[id]">) {
  const { id } = await params;
  return <SchoolView id={id} />;
}
