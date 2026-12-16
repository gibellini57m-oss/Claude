"use client";

// Annuaire : toutes les écoles d'ingénieurs recensées par l'ONISEP, avec nom, lieu et domaine.
import { ArrowUpRight, Search } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";
import { Button, Input, PageHeader, Select } from "@/components/ui";
import { CATALOG, CATALOG_SOURCE, type CatalogSchool } from "@/data/catalog";
import { cn } from "@/lib/utils";

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const REGIONS = [...new Set(CATALOG.map((s) => s.region))].sort((a, b) => a.localeCompare(b, "fr"));
const FAMILLES = [...new Set(CATALOG.flatMap((s) => s.familles))].sort((a, b) => a.localeCompare(b, "fr"));
const STATUTS = ["Tous", "public", "privé"];
const STEP = 60;

function haystack(s: CatalogSchool) {
  return norm([s.nom, s.sigle, s.commune, s.departement, s.region, s.universite ?? "", ...s.specialites, ...s.domaines].join(" "));
}
const INDEX = CATALOG.map((s) => ({ s, h: haystack(s) }));

export default function AnnuairePage() {
  const [q, setQ] = useState("");
  const [region, setRegion] = useState("");
  const [famille, setFamille] = useState("");
  const [statut, setStatut] = useState("Tous");
  const [shown, setShown] = useState(STEP);
  const dq = useDeferredValue(q);

  const results = useMemo(() => {
    const words = norm(dq).split(/\s+/).filter(Boolean);
    return INDEX.filter(
      ({ s, h }) =>
        (!region || s.region === region) &&
        (!famille || s.familles.includes(famille)) &&
        (statut === "Tous" || (statut === "privé" ? s.statut.startsWith("privé") : s.statut === statut)) &&
        words.every((w) => h.includes(w)),
    ).map((x) => x.s);
  }, [dq, region, famille, statut]);

  const reset = (f: () => void) => {
    f();
    setShown(STEP);
  };

  return (
    <div>
      <PageHeader
        kicker="Écoles d'ingénieurs · annuaire"
        title="Annuaire"
        subtitle={
          <>
            {CATALOG.length} écoles et sites d&apos;écoles d&apos;ingénieurs recensés par l&apos;ONISEP, avec leur lieu et le domaine de leurs diplômes d&apos;ingénieur. Pour
            les admissions et les dates, consultez la fiche officielle de chaque école.
          </>
        }
      />

      <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_220px_260px]">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
          <Input
            value={q}
            onChange={(e) => reset(() => setQ(e.target.value))}
            placeholder="Nom, ville, spécialité (ex. physique, nucléaire, Metz)…"
            aria-label="Rechercher une école"
            className="pl-9"
          />
        </div>
        <Select value={region} onChange={(e) => reset(() => setRegion(e.target.value))} aria-label="Région">
          <option value="">Toutes les régions</option>
          {REGIONS.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </Select>
        <Select value={famille} onChange={(e) => reset(() => setFamille(e.target.value))} aria-label="Domaine">
          <option value="">Tous les domaines</option>
          {FAMILLES.map((f) => (
            <option key={f}>{f}</option>
          ))}
        </Select>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {STATUTS.map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={statut === s}
            onClick={() => reset(() => setStatut(s))}
            className={cn(
              "h-8 rounded-full border px-3 text-[13px] transition-colors duration-150",
              statut === s ? "border-text bg-text text-bg" : "border-border text-text-2 hover:border-text-2 hover:text-text",
            )}
          >
            {s === "Tous" ? "Public et privé" : s === "public" ? "Public" : "Privé"}
          </button>
        ))}
        <span className="ml-auto font-mono text-[12.5px] text-muted" role="status">
          {results.length} résultat{results.length > 1 ? "s" : ""}
        </span>
      </div>

      <ul className="mt-6 divide-y divide-border border-y border-border">
        {results.slice(0, shown).map((s) => {
          const tags = s.specialites.length ? s.specialites : s.domaines;
          return (
            <li key={s.id} className="grid gap-x-6 gap-y-2 py-4 md:grid-cols-[minmax(0,1.3fr)_minmax(0,0.8fr)_minmax(0,1.4fr)_auto] md:items-baseline">
              <div className="min-w-0">
                <p className="text-[15.5px] leading-snug text-text">
                  {s.nom}
                  {s.sigle && <span className="ml-2 font-mono text-[12px] text-muted">{s.sigle}</span>}
                </p>
                <p className="mt-0.5 text-[12.5px] text-muted">
                  {s.statut}
                  {s.universite ? ` · ${s.universite}` : ""}
                </p>
              </div>
              <p className="text-[13.5px] text-text-2">
                {s.commune}
                <span className="block text-[12.5px] text-muted">
                  {s.departement} · {s.region}
                </span>
              </p>
              <div className="flex flex-wrap gap-1.5">
                {tags.length ? (
                  tags.slice(0, 5).map((t) => (
                    <span key={t} className="rounded-md bg-surface-2 px-2 py-0.5 text-[12px] text-text-2">
                      {t}
                    </span>
                  ))
                ) : (
                  <span className="rounded-md bg-warn/12 px-2 py-0.5 text-[12px] text-warn">Domaine à vérifier</span>
                )}
                {tags.length > 5 && <span className="px-1 text-[12px] text-muted">+{tags.length - 5}</span>}
              </div>
              <a
                href={s.onisep}
                target="_blank"
                rel="noopener"
                className="inline-flex items-center gap-1 text-[13px] text-accent hover:underline md:justify-self-end"
                aria-label={`Fiche ONISEP de ${s.nom}`}
              >
                Fiche ONISEP <ArrowUpRight className="size-3.5" />
              </a>
            </li>
          );
        })}
        {!results.length && <li className="py-8 text-[14px] text-muted">Aucune école pour ces critères.</li>}
      </ul>
      {results.length > shown && (
        <div className="mt-6 flex justify-center">
          <Button variant="outline" onClick={() => setShown((n) => n + STEP)}>
            Afficher {Math.min(STEP, results.length - shown)} écoles de plus
          </Button>
        </div>
      )}

      <p className="mt-10 max-w-[80ch] text-[12.5px] leading-relaxed text-muted">
        Source :{" "}
        <a href={CATALOG_SOURCE.url} target="_blank" rel="noopener" className="underline hover:text-text">
          {CATALOG_SOURCE.label}
        </a>
        , données mises à jour par l&apos;ONISEP le {CATALOG_SOURCE.updated.split("-").reverse().join("/")}, licence {CATALOG_SOURCE.licence}. Les spécialités reprennent le libellé
        officiel des diplômes ; « Domaine à vérifier » signifie qu&apos;aucun diplôme d&apos;ingénieur n&apos;est rattaché à ce site dans ces données.
      </p>
    </div>
  );
}
