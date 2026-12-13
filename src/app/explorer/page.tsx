"use client";

import { Hydrated } from "@/components/hydrated";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { useMemo, useState } from "react";
import { SchoolTile } from "@/components/school-tile";
import { Button, Card, EmptyState, Input, PageHeader, Select } from "@/components/ui";
import { ALL_DOMAINS, CURRENT_ACADEMIC_YEAR, DOMAIN_LABEL } from "@/lib/domains";
import { useSchools, useScores } from "@/lib/hooks";
import type { DomainTag, School } from "@/lib/types";

type Tri = "pertinence" | "compatibilite" | "localisation" | "cout";
type Tri3 = "" | "oui" | "non";

interface Filters {
  q: string;
  country: string;
  region: string;
  city: string;
  sector: "" | "public" | "private";
  maxCost: number;
  domain: "" | DomainTag;
  level: "" | "BUT2" | "BUT3";
  apprenticeship: Tri3;
  research: boolean;
  international: boolean;
  includeUnknown: boolean;
}

const EMPTY: Filters = {
  q: "",
  country: "",
  region: "",
  city: "",
  sector: "",
  maxCost: 20000,
  domain: "",
  level: "",
  apprenticeship: "",
  research: false,
  international: false,
  includeUnknown: true,
};

const norm = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

function textOf(s: School) {
  return norm(
    [s.name, s.shortName, s.city, s.region, s.parentInstitution, ...(s.domains.value ?? []).map((d) => DOMAIN_LABEL[d]), ...s.specialties.flatMap((sp) => [sp.name, ...(sp.tracks ?? [])])]
      .filter(Boolean)
      .join(" "),
  );
}

/** Filtre tri-état : true = conforme, false = non conforme, null = inconnu. */
function check(known: boolean | null, includeUnknown: boolean) {
  return known === null ? includeUnknown : known;
}

function ExplorerPage() {
  const schools = useSchools();
  const scores = useScores();
  const [f, setF] = useState<Filters>(EMPTY);
  const [sort, setSort] = useState<Tri>("pertinence");
  const [open, setOpen] = useState(false);
  const set = <K extends keyof Filters>(k: K, v: Filters[K]) => setF((p) => ({ ...p, [k]: v }));

  const opts = useMemo(() => {
    const uniq = (a: string[]) => [...new Set(a)].sort((x, y) => x.localeCompare(y, "fr"));
    return {
      countries: uniq(schools.map((s) => s.country)),
      regions: uniq(schools.filter((s) => !f.country || s.country === f.country).map((s) => s.region)),
      cities: uniq(schools.filter((s) => (!f.country || s.country === f.country) && (!f.region || s.region === f.region)).map((s) => s.city)),
    };
  }, [schools, f.country, f.region]);

  const results = useMemo(() => {
    const q = norm(f.q.trim());
    const list = schools.filter((s) => {
      if (q && !textOf(s).includes(q)) return false;
      if (f.country && s.country !== f.country) return false;
      if (f.region && s.region !== f.region) return false;
      if (f.city && s.city !== f.city) return false;
      if (f.sector && !check(s.sector.value === null ? null : s.sector.value === f.sector, f.includeUnknown)) return false;
      if (f.maxCost < 20000 && !check(s.tuition.value === null ? null : s.tuition.value.amountEUR <= f.maxCost, f.includeUnknown)) return false;
      if (f.domain && !(s.domains.value ?? []).includes(f.domain) && !s.specialties.some((sp) => sp.domains.includes(f.domain as DomainTag))) return false;
      if (f.level) {
        const session = s.admissions.find((a) => a.academicYear === CURRENT_ACADEMIC_YEAR);
        const routes = session?.routes ?? [];
        const known = routes.length ? routes.some((r) => r.fromLevel === f.level && r.butMPEligible.value === true) : null;
        if (!check(known, f.includeUnknown)) return false;
      }
      if (f.apprenticeship) {
        const v = s.apprenticeshipAvailable.value;
        if (!check(v === null ? null : f.apprenticeship === "oui" ? v : !v, f.includeUnknown)) return false;
      }
      if (f.research && !check(s.research.level.value === null ? null : s.research.level.value !== "faible", f.includeUnknown)) return false;
      if (f.international && !check(s.internationalProgram.value, f.includeUnknown)) return false;
      return true;
    });
    const cost = (s: School) => s.tuition.value?.amountEUR ?? Number.POSITIVE_INFINITY;
    return list.sort((a, b) => {
      switch (sort) {
        case "compatibilite":
          return scores[b.id].total - scores[a.id].total;
        case "localisation":
          return a.country.localeCompare(b.country) || a.region.localeCompare(b.region, "fr") || a.city.localeCompare(b.city, "fr");
        case "cout":
          return cost(a) - cost(b);
        default: {
          // Pertinence : correspondance du nom avec la recherche, puis compatibilité.
          const ra = q && norm(a.name).includes(q) ? 1 : 0;
          const rb = q && norm(b.name).includes(q) ? 1 : 0;
          return rb - ra || scores[b.id].total - scores[a.id].total;
        }
      }
    });
  }, [schools, f, sort, scores]);

  const active = (Object.keys(EMPTY) as (keyof Filters)[]).filter((k) => k !== "q" && f[k] !== EMPTY[k]).length;

  return (
    <div>
      <PageHeader kicker="Écoles d'ingénieurs · catalogue" title="Explorer" subtitle={`${results.length} école${results.length > 1 ? "s" : ""} sur ${schools.length} dans le catalogue`} />

      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <Input placeholder="Rechercher une école, une ville, une spécialité, un domaine…" value={f.q} onChange={(e) => set("q", e.target.value)} className="pl-9" />
        </div>
        <div className="flex gap-2">
          <Select value={sort} onChange={(e) => setSort(e.target.value as Tri)} className="w-48" aria-label="Trier">
            <option value="pertinence">Tri : pertinence</option>
            <option value="compatibilite">Tri : compatibilité</option>
            <option value="localisation">Tri : localisation</option>
            <option value="cout">Tri : coût croissant</option>
          </Select>
          <Button variant={open ? "default" : "secondary"} onClick={() => setOpen((o) => !o)}>
            <SlidersHorizontal className="size-4" /> Filtres{active ? ` (${active})` : ""}
          </Button>
        </div>
      </div>

      {open && (
        <Card className="mb-6 grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Pays">
            <Select value={f.country} onChange={(e) => setF((p) => ({ ...p, country: e.target.value, region: "", city: "" }))}>
              <option value="">Tous</option>
              {opts.countries.map((c) => <option key={c}>{c}</option>)}
            </Select>
          </Field>
          <Field label="Région">
            <Select value={f.region} onChange={(e) => setF((p) => ({ ...p, region: e.target.value, city: "" }))}>
              <option value="">Toutes</option>
              {opts.regions.map((c) => <option key={c}>{c}</option>)}
            </Select>
          </Field>
          <Field label="Ville">
            <Select value={f.city} onChange={(e) => set("city", e.target.value)}>
              <option value="">Toutes</option>
              {opts.cities.map((c) => <option key={c}>{c}</option>)}
            </Select>
          </Field>
          <Field label="Statut">
            <Select value={f.sector} onChange={(e) => set("sector", e.target.value as Filters["sector"])}>
              <option value="">Public et privé</option>
              <option value="public">Public</option>
              <option value="private">Privé</option>
            </Select>
          </Field>
          <Field label="Domaine scientifique / spécialité">
            <Select value={f.domain} onChange={(e) => set("domain", e.target.value as Filters["domain"])}>
              <option value="">Tous</option>
              {ALL_DOMAINS.map((d) => <option key={d} value={d}>{DOMAIN_LABEL[d]}</option>)}
            </Select>
          </Field>
          <Field label={`Admission (${CURRENT_ACADEMIC_YEAR})`}>
            <Select value={f.level} onChange={(e) => set("level", e.target.value as Filters["level"])}>
              <option value="">Peu importe</option>
              <option value="BUT2">Accessible après BUT2</option>
              <option value="BUT3">Accessible après BUT3</option>
            </Select>
          </Field>
          <Field label="Formation">
            <Select value={f.apprenticeship} onChange={(e) => set("apprenticeship", e.target.value as Tri3)}>
              <option value="">Initiale ou apprentissage</option>
              <option value="non">Formation initiale</option>
              <option value="oui">Apprentissage disponible</option>
            </Select>
          </Field>
          <Field label={`Frais max : ${f.maxCost >= 20000 ? "sans limite" : f.maxCost.toLocaleString("fr-FR") + " €"}`}>
            <input type="range" min={500} max={20000} step={500} value={f.maxCost} onChange={(e) => set("maxCost", Number(e.target.value))} className="mt-3 w-full accent-[var(--accent)]" />
          </Field>
          <Toggle label="Recherche possible (orientation recherche)" checked={f.research} onChange={(v) => set("research", v)} />
          <Toggle label="Formation internationale" checked={f.international} onChange={(v) => set("international", v)} />
          <Toggle label="Inclure les écoles dont l'info est « À vérifier »" checked={f.includeUnknown} onChange={(v) => set("includeUnknown", v)} />
          <div className="flex items-end">
            <Button variant="ghost" onClick={() => setF({ ...EMPTY, q: f.q })}>
              <X className="size-4" /> Réinitialiser
            </Button>
          </div>
        </Card>
      )}

      {results.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {results.map((s) => <SchoolTile key={s.id} school={s} score={scores[s.id]} />)}
        </div>
      ) : (
        <EmptyState icon={<Search className="size-6" />} title="Aucune école ne correspond">
          Essayez d&apos;élargir les filtres ou d&apos;inclure les écoles dont l&apos;information est à vérifier.
        </EmptyState>
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5 text-xs font-medium text-muted">
      {label}
      {children}
    </label>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-3 self-end rounded-xl bg-surface-2/60 px-3 py-2.5 text-sm">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="size-4 accent-[var(--accent)]" />
      {label}
    </label>
  );
}

export default function Page() {
  return (
    <Hydrated>
      <ExplorerPage />
    </Hydrated>
  );
}
