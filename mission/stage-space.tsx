// Espace « Recherche de stage » : portage React de l'application de stage d'origine
// (tableau, liste, fiche, recherche de pistes, lettres, profil), mêmes données et mêmes règles.
"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowUpRight, ChevronLeft, ChevronRight, Plus, Search, Star, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button, Input, Select, Textarea } from "@/components/ui";
import { notify } from "@/lib/notify";
import { cn } from "@/lib/utils";
import { Meter, SegmentBar } from "./ds";
import {
  STAGE_CHECK,
  STAGE_SENT,
  STAGE_STATUSES,
  deleteItem,
  frDate,
  getDownloads,
  getSample,
  needRelance,
  newStageId,
  putItem,
  safeUrl,
  saveProfil,
  setStageStatus,
  shortName,
  stageActions,
  todayISO,
  useStage,
  type StageItem,
  type StageProfil,
  type StageStatus,
} from "./stage";

export const STAGE_COLOR: Record<string, string> = {
  "À étudier": "color-mix(in oklab, var(--muted) 45%, transparent)",
  "À postuler": "var(--muted)",
  "LM prête": "var(--violet)",
  Envoyée: "color-mix(in oklab, var(--accent) 55%, transparent)",
  Relance: "var(--warn)",
  Entretien: "var(--accent)",
  Accepté: "var(--positive)",
  Refus: "color-mix(in oklab, var(--negative) 60%, transparent)",
};

const TYPES = ["Laboratoire", "Entreprise"];
const stars = (n?: number) => (n ? "★".repeat(n) + "☆".repeat(3 - n) : "");
const match = (c: StageItem, q: string) => !q || [c.nom, c.ville, c.domaine, c.notes, c.type].join(" ").toLowerCase().includes(q);
const errCode = (e: unknown) => (e && typeof e === "object" ? (e as { code?: string; name?: string }) : {});

function moveStatus(c: StageItem, s: StageStatus) {
  setStageStatus(c, s, (prev) => notify(`${shortName(c.nom)} → ${s}`, () => putItem(prev)));
}

// ───────── Mise en page commune ─────────
function Head({ kicker, title, children, action }: { kicker: string; title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <header className="mb-10 flex flex-wrap items-end justify-between gap-6 border-b border-border pb-8">
      <div className="min-w-0">
        <p className="mono text-[12px] text-violet">{kicker}</p>
        <h1 className="mt-3 text-[36px] leading-[1.02] font-light tracking-[-0.03em] sm:text-[52px]">{title}</h1>
        {children && <div className="mt-4 max-w-[62ch] text-[15px] leading-relaxed text-text-2">{children}</div>}
      </div>
      {action}
    </header>
  );
}

function Label({ children, htmlFor }: { children: React.ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-[12.5px] text-muted">
      {children}
    </label>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        "h-8 rounded-full border px-3 text-[13px] transition-colors duration-150",
        on ? "border-text bg-text text-bg" : "border-border text-text-2 hover:border-text-2 hover:text-text",
      )}
    >
      {children}
    </button>
  );
}

function Loading({ state }: { state: ReturnType<typeof useStage> }) {
  return (
    <p className="py-24 text-center text-[14px] text-muted">
      {state.status === "error" ? "Impossible de charger les données de stage." : "Chargement des pistes…"}
    </p>
  );
}

function Num({ children }: { children: React.ReactNode }) {
  return <span className="mono text-text">{children}</span>;
}

// ───────── Tableau ─────────
export function StageBoard() {
  const st = useStage();
  const sp = useSearchParams();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [dragId, setDragId] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  if (st.status !== "ready") return <Loading state={st} />;
  const { items, profil, offline } = st;
  const sheetId = sp.get("piste");
  const open = (id: string) => router.push("/stage?piste=" + encodeURIComponent(id));
  const sent = items.filter((c) => STAGE_SENT.includes(c.statut)).length;
  const goal = Math.max(1, Number(profil.objectif) || 15);
  const todo = stageActions(items).slice(0, 10);
  const ql = q.trim().toLowerCase();
  const count = (pred: (c: StageItem) => boolean) => items.filter(pred).length;

  return (
    <div>
      <Head
        kicker="Recherche de stage · tableau"
        title="Mes candidatures"
        action={
          <Button variant="violet" onClick={() => open(newStageId())}>
            <Plus className="size-4" /> Nouvelle piste
          </Button>
        }
      >
        <Num>{items.length}</Num> pistes suivies, <Num>{count((c) => !!c.lm)}</Num> lettres prêtes, <Num>{count((c) => c.statut === "Entretien" || c.statut === "Accepté")}</Num>{" "}
        entretien(s) et <Num>{count(needRelance)}</Num> relance(s) à faire.
        {offline && <span className="mt-2 block text-[13px] text-warn">Hors connexion : les modifications restent sur cet appareil.</span>}
      </Head>

      <div className="grid gap-10 lg:grid-cols-[280px_minmax(0,1fr)]">
        <div className="space-y-8">
          <Meter value={sent} max={goal} label="Candidatures envoyées" />
          <SegmentBar segments={STAGE_STATUSES.map((s) => ({ label: s, value: count((c) => c.statut === s), color: STAGE_COLOR[s] }))} empty="Aucune piste pour l'instant." />
        </div>
        <section aria-labelledby="todo-h">
          <h2 id="todo-h" className="text-[13px] text-muted">
            À faire maintenant
          </h2>
          <ul className="mt-3 divide-y divide-border border-y border-border">
            {todo.length ? (
              todo.map((a) => (
                <li key={a.kind + a.item.id}>
                  <Link
                    href={a.letter ? "/stage-lettres?piste=" + encodeURIComponent(a.item.id) : "/stage?piste=" + encodeURIComponent(a.item.id)}
                    className="group flex items-baseline gap-4 py-3 transition-colors duration-150 hover:bg-surface-2/50"
                  >
                    <span className={cn("w-40 shrink-0 text-[13px]", a.hot ? "text-warn" : "text-violet")}>{a.kind}</span>
                    <span className="min-w-0 flex-1 truncate text-[15px]">{shortName(a.item.nom)}</span>
                    <span className="hidden shrink-0 text-[13px] text-muted sm:block">{a.detail}</span>
                  </Link>
                </li>
              ))
            ) : (
              <li className="py-3 text-[14px] text-muted">Rien d&apos;urgent. Cherchez de nouvelles pistes dans l&apos;onglet Recherche.</li>
            )}
          </ul>
        </section>
      </div>

      <div className="mt-14 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[22px] font-light tracking-[-0.02em]">Tableau</h2>
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher une piste" aria-label="Rechercher une piste" className="pl-9" />
        </div>
      </div>

      <div className="-mx-4 mt-5 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
        <div className="grid auto-cols-[minmax(220px,1fr)] grid-flow-col gap-3">
          {STAGE_STATUSES.map((s) => {
            const cs = items
              .filter((c) => c.statut === s && match(c, ql))
              .sort((a, b) => Number(needRelance(b)) - Number(needRelance(a)) || (b.prio || 0) - (a.prio || 0) || String(a.nom).localeCompare(b.nom));
            return (
              <div
                key={s}
                onDragOver={(e) => {
                  if (!dragId) return;
                  e.preventDefault();
                  setOver(s);
                }}
                onDrop={(e) => {
                  if (!dragId) return;
                  e.preventDefault();
                  moveStatus(items.find((x) => x.id === dragId)!, s);
                  setDragId(null);
                  setOver(null);
                }}
                className={cn("min-h-40 rounded-xl border border-transparent p-2 transition-colors duration-150", over === s ? "border-violet/50 bg-violet/5" : "bg-surface-2/40")}
              >
                <div className="flex items-center gap-2 px-1.5 pt-1 pb-2.5 text-[13px] text-text-2">
                  <span className="size-2 rounded-full" style={{ background: STAGE_COLOR[s] }} />
                  {s}
                  <span className="mono ml-auto text-muted">{cs.length}</span>
                </div>
                <div className="space-y-2">
                  {cs.map((c) => {
                    const i = STAGE_STATUSES.indexOf(c.statut);
                    return (
                      <div
                        key={c.id}
                        draggable
                        tabIndex={0}
                        onDragStart={(e) => {
                          setDragId(c.id);
                          e.dataTransfer.effectAllowed = "move";
                          try {
                            e.dataTransfer.setData("text/plain", c.id);
                          } catch {}
                        }}
                        onDragEnd={() => {
                          setDragId(null);
                          setOver(null);
                        }}
                        onClick={() => open(c.id)}
                        onKeyDown={(e) => e.key === "Enter" && e.target === e.currentTarget && open(c.id)}
                        className={cn(
                          "cursor-pointer rounded-lg border border-border bg-surface p-3 transition-[border-color,opacity] duration-150 hover:border-text-2/40 focus-visible:ring-2 focus-visible:ring-violet/50 focus-visible:outline-none",
                          dragId === c.id && "opacity-40",
                        )}
                      >
                        <div className="flex flex-wrap gap-1.5 text-[11px]">
                          {needRelance(c) && <span className="rounded bg-warn/15 px-1.5 py-0.5 text-warn">Relance</span>}
                          {c.type && <span className="rounded bg-surface-2 px-1.5 py-0.5 text-text-2">{c.type}</span>}
                          {c.lm && <span className="rounded bg-violet/12 px-1.5 py-0.5 text-violet">LM</span>}
                        </div>
                        <div className="mt-2 text-[14px] leading-snug">{shortName(c.nom)}</div>
                        <div className="mt-1 flex items-center gap-2 text-[12px] text-muted">
                          <span className="truncate">{c.ville}</span>
                          <span className="ml-auto text-warn">{stars(c.prio)}</span>
                        </div>
                        <div className="mt-2 flex justify-between">
                          <button
                            type="button"
                            aria-label="Statut précédent"
                            disabled={i === 0}
                            onClick={(e) => {
                              e.stopPropagation();
                              moveStatus(c, STAGE_STATUSES[Math.max(0, i - 1)]);
                            }}
                            className="grid size-7 place-items-center rounded-md text-muted hover:bg-surface-2 hover:text-text disabled:opacity-30"
                          >
                            <ChevronLeft className="size-4" />
                          </button>
                          <button
                            type="button"
                            aria-label="Statut suivant"
                            disabled={i === STAGE_STATUSES.length - 1}
                            onClick={(e) => {
                              e.stopPropagation();
                              moveStatus(c, STAGE_STATUSES[Math.min(STAGE_STATUSES.length - 1, i + 1)]);
                            }}
                            className="grid size-7 place-items-center rounded-md text-muted hover:bg-surface-2 hover:text-text disabled:opacity-30"
                          >
                            <ChevronRight className="size-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {sheetId && <StageSheet key={sheetId} id={sheetId} items={items} onClose={() => router.push("/stage")} />}
    </div>
  );
}

// ───────── Fiche ─────────
const FIELDS: [keyof StageItem, string][] = [
  ["nom", "Nom"],
  ["ville", "Ville"],
  ["domaine", "Domaine"],
  ["contact", "Contact (nom, e-mail)"],
  ["url", "Lien (site ou offre)"],
  ["dateEnvoi", "Date d'envoi"],
];

function StageSheet({ id, items, onClose }: { id: string; items: StageItem[]; onClose: () => void }) {
  const c = items.find((x) => x.id === id);
  const [draftType, setDraftType] = useState("Laboratoire");
  const ref = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);

  const save = (patch: Partial<StageItem>) => {
    let base = c;
    if (!base) {
      const nom = String(patch.nom || "").trim();
      if (!nom) return;
      base = { id, nom, statut: "À étudier", type: draftType, hist: [{ d: todayISO(), s: "À étudier" }] };
    }
    putItem({ ...base, ...patch, maj: todayISO() });
  };
  const needName = () => notify("Donnez d'abord un nom à la piste");
  const u = safeUrl(c?.url);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current?.close()}
      aria-labelledby="sheet-title"
      className="m-0 ml-auto h-dvh max-h-none w-[min(540px,100%)] max-w-none bg-bg p-0 text-text backdrop:bg-black/50 backdrop:backdrop-blur-[2px] open:animate-[sheet-in_.24s_cubic-bezier(.2,.8,.2,1)]"
    >
      <style>{`@keyframes sheet-in{from{transform:translateX(32px);opacity:0}}@media (prefers-reduced-motion:reduce){dialog{animation:none!important}}`}</style>
      <div className="sticky top-0 z-10 flex items-start gap-3 border-b border-border bg-bg/90 px-6 py-5 backdrop-blur">
        <div className="min-w-0 flex-1">
          <p className="mono text-[12px] text-violet">{c ? c.statut : "Nouvelle piste"}</p>
          <h2 id="sheet-title" className="mt-1 text-[26px] leading-tight font-light tracking-[-0.02em]">
            {c?.nom || "Nouvelle piste"}
          </h2>
        </div>
        <Button variant="ghost" size="icon" aria-label="Fermer" onClick={() => ref.current?.close()}>
          <X className="size-5" />
        </Button>
      </div>

      <div className="space-y-6 px-6 pt-5 pb-12">
        <div>
          <Label>Statut</Label>
          <div className="flex flex-wrap gap-1.5">
            {STAGE_STATUSES.map((s) => (
              <Chip key={s} on={c?.statut === s} onClick={() => (c ? moveStatus(c, s) : needName())}>
                {s}
              </Chip>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Label>Priorité</Label>
            <div className="flex gap-1">
              {[1, 2, 3].map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-label={`${n} étoile${n > 1 ? "s" : ""}`}
                  aria-pressed={(c?.prio || 0) >= n}
                  onClick={() => (c ? putItem({ ...c, prio: c.prio === n ? 0 : n, maj: todayISO() }) : needName())}
                  className="grid size-9 place-items-center rounded-md hover:bg-surface-2"
                >
                  <Star className={cn("size-5", (c?.prio || 0) >= n ? "fill-warn text-warn" : "text-muted")} strokeWidth={1.5} />
                </button>
              ))}
            </div>
          </div>
          <div className="w-44">
            <Label htmlFor="f_type">Type</Label>
            <Select id="f_type" value={c?.type || draftType} onChange={(e) => (c ? save({ type: e.target.value }) : setDraftType(e.target.value))}>
              {TYPES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </Select>
          </div>
        </div>

        {FIELDS.map(([k, l]) => (
          <div key={k}>
            <Label htmlFor={"f_" + k}>{l}</Label>
            <Input
              id={"f_" + k}
              autoFocus={k === "nom" && !c}
              type={k === "dateEnvoi" ? "date" : k === "url" ? "url" : "text"}
              placeholder={k === "url" ? "https://" : undefined}
              defaultValue={String(c?.[k] ?? "")}
              onChange={k === "dateEnvoi" ? (e) => save({ dateEnvoi: e.target.value }) : undefined}
              onBlur={k === "dateEnvoi" ? undefined : (e) => e.target.value.trim() !== String(c?.[k] ?? "") && save({ [k]: e.target.value.trim() })}
            />
          </div>
        ))}
        <div>
          <Label htmlFor="f_notes">Notes</Label>
          <Textarea id="f_notes" rows={4} defaultValue={c?.notes || ""} onBlur={(e) => e.target.value.trim() !== (c?.notes || "") && save({ notes: e.target.value.trim() })} />
        </div>

        <fieldset>
          <legend className="mb-1.5 text-[12.5px] text-muted">Check-list</legend>
          <div className="grid gap-1.5">
            {STAGE_CHECK.map(([k, l]) => (
              <label key={k} className="flex items-center gap-2.5 text-[14px]">
                <input
                  type="checkbox"
                  className="size-4 accent-[var(--violet)]"
                  disabled={!c}
                  checked={!!(c?.check?.[k] || (k === "lm" && c?.lm))}
                  onChange={(e) => c && putItem({ ...c, check: { ...(c.check || {}), [k]: e.target.checked } })}
                />
                {l}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="flex flex-wrap gap-2">
          <Button variant="violet" disabled={!c} onClick={() => c && router.push("/stage-lettres?piste=" + encodeURIComponent(c.id))}>
            {c?.lm ? "Voir la lettre" : "Écrire la lettre"}
          </Button>
          {u && (
            <a href={u} target="_blank" rel="noopener" className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-border px-4 text-sm hover:bg-surface-2">
              Ouvrir le lien <ArrowUpRight className="size-4" />
            </a>
          )}
          <Button
            variant="danger"
            onClick={() => {
              if (c) {
                const prev = { ...c };
                deleteItem(c.id);
                notify(`${shortName(c.nom)} supprimée`, () => putItem(prev));
              }
              ref.current?.close();
            }}
          >
            Supprimer
          </Button>
        </div>

        {!!c?.hist?.length && (
          <div>
            <Label>Historique</Label>
            <ul className="space-y-1.5 border-l border-border pl-4">
              {c.hist
                .slice()
                .reverse()
                .map((h, i) => (
                  <li key={i} className="relative text-[13.5px]">
                    <span className="absolute top-1.5 -left-[21px] size-2 rounded-full" style={{ background: STAGE_COLOR[h.s] || "var(--violet)" }} />
                    {h.s} <span className="mono text-muted">· {frDate(h.d)}</span>
                  </li>
                ))}
            </ul>
          </div>
        )}
      </div>
    </dialog>
  );
}

// ───────── Liste ─────────
type SortKey = "nom" | "ville" | "type" | "prio" | "statut" | "dateEnvoi";
const COLS: [SortKey, string][] = [
  ["nom", "Nom"],
  ["ville", "Ville"],
  ["type", "Type"],
  ["prio", "Priorité"],
  ["statut", "Statut"],
  ["dateEnvoi", "Envoi"],
];

export function StageList() {
  const st = useStage();
  const [q, setQ] = useState("");
  const [fType, setFType] = useState("Tous");
  const [fStat, setFStat] = useState("Tous");
  const [sortK, setSortK] = useState<SortKey>("prio");
  const [sortD, setSortD] = useState(-1);
  const items = st.status === "ready" ? st.items : null;
  const rows = useMemo(() => {
    if (!items) return [];
    const ql = q.trim().toLowerCase();
    const key = (c: StageItem) => (sortK === "statut" ? STAGE_STATUSES.indexOf(c.statut) : sortK === "prio" ? c.prio || 0 : String(c[sortK] || ""));
    return items
      .filter((c) => (fType === "Tous" || c.type === fType) && (fStat === "Tous" || c.statut === fStat) && match(c, ql))
      .sort((a, b) => {
        const A = key(a),
          B = key(b);
        return (A > B ? 1 : A < B ? -1 : 0) * sortD || String(a.nom).localeCompare(b.nom);
      });
  }, [items, q, fType, fStat, sortK, sortD]);
  if (!items) return <Loading state={st} />;

  return (
    <div>
      <Head kicker="Recherche de stage · liste" title="Toutes les pistes">
        <Num>{rows.length}</Num> sur <Num>{items.length}</Num> affichées. Cliquez une ligne pour ouvrir la fiche, un en-tête pour trier.
      </Head>
      <div className="flex flex-wrap items-center gap-2">
        {["Tous", ...TYPES].map((t) => (
          <Chip key={t} on={fType === t} onClick={() => setFType(t)}>
            {t === "Tous" ? "Tous types" : t + "s"}
          </Chip>
        ))}
        <div className="relative ml-auto w-full max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher" aria-label="Rechercher une piste" className="pl-9" />
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {["Tous", ...STAGE_STATUSES].map((s) => (
          <Chip key={s} on={fStat === s} onClick={() => setFStat(s)}>
            {s === "Tous" ? "Tous statuts" : s}
          </Chip>
        ))}
      </div>
      <div className="mt-8 overflow-x-auto">
        <table className="w-full min-w-[720px] border-collapse text-left text-[14px]">
          <thead>
            <tr className="border-b border-border text-[12.5px] text-muted">
              {COLS.map(([k, l]) => (
                <th key={k} aria-sort={sortK === k ? (sortD > 0 ? "ascending" : "descending") : "none"} className="py-2.5 pr-4 font-normal">
                  <button
                    type="button"
                    className="hover:text-text"
                    onClick={() => {
                      if (sortK === k) setSortD(-sortD);
                      else {
                        setSortK(k);
                        setSortD(1);
                      }
                    }}
                  >
                    {l}
                    {sortK === k ? (sortD > 0 ? " ↑" : " ↓") : ""}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length ? (
              rows.map((c) => (
                <tr key={c.id} className="border-b border-border transition-colors duration-150 hover:bg-surface-2/50">
                  <td className="py-3 pr-4">
                    <Link href={"/stage?piste=" + encodeURIComponent(c.id)} className="hover:text-violet">
                      {c.nom}
                    </Link>
                    {needRelance(c) && <span className="ml-2 rounded bg-warn/15 px-1.5 py-0.5 text-[11px] text-warn">Relance</span>}
                  </td>
                  <td className="py-3 pr-4 text-text-2">{c.ville}</td>
                  <td className="py-3 pr-4 text-text-2">{c.type}</td>
                  <td className="py-3 pr-4 text-warn">{stars(c.prio)}</td>
                  <td className="py-3 pr-4 whitespace-nowrap">
                    <span className="mr-2 inline-block size-2 rounded-full" style={{ background: STAGE_COLOR[c.statut] }} />
                    {c.statut}
                  </td>
                  <td className="mono py-3 text-text-2">{frDate(c.dateEnvoi)}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} className="py-6 text-muted">
                  Aucune piste pour ces filtres.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ───────── Recherche de pistes ─────────
const PRESETS: [string, string, string][] = [
  ["Métrologie Grand Est", "métrologie, étalonnage, qualification d'instruments", "Grand Est (Metz, Nancy, Strasbourg, Thionville)"],
  ["Nucléaire France", "physique nucléaire, radioprotection, mesure de rayonnements", "France entière"],
  ["Accélérateurs", "accélérateurs de particules, instrumentation de faisceau", "France entière"],
  ["Nanoparticules", "nanoparticules, caractérisation des matériaux", "France entière"],
  ["Spectrométrie", "spectrométrie de masse, spectroscopie, analyse élémentaire", "Grand Est et Île-de-France"],
];
interface Suggestion {
  nom?: string;
  ville?: string;
  type?: string;
  domaine?: string;
  pourquoi?: string;
  url?: string;
}

export function StageResearch() {
  const st = useStage();
  const [dom, setDom] = useState("métrologie, instrumentation, physique nucléaire");
  const [zone, setZone] = useState("Grand Est (Metz, Nancy, Strasbourg)");
  const [type, setType] = useState("Laboratoires et entreprises");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [res, setRes] = useState<Suggestion[]>([]);
  const [added, setAdded] = useState<Set<number>>(new Set());
  if (st.status !== "ready") return <Loading state={st} />;
  const { items, profil } = st;

  const go = async () => {
    const sample = await getSample();
    if (!sample) return setMsg("L'assistant n'est pas disponible ici.");
    setBusy(true);
    setMsg("Recherche de pistes…");
    setRes([]);
    setAdded(new Set());
    const prompt = `Tu aides un étudiant en 3e année de BUT Mesures Physiques (IUT de Metz) à trouver un stage de fin d'études (environ 15 semaines).
Expériences : ${profil.exp || ""}. Compétences : ${profil.comp || ""}.
Propose 8 structures RÉELLES susceptibles d'accueillir ce stagiaire. Domaine : ${dom}. Zone : ${zone}. Type : ${type}.
Exclure : CEA Cadarache, et ces structures déjà suivies : ${items.map((c) => c.nom).join("; ") || "aucune"}.
N'invente rien : uniquement des structures dont tu es sûr de l'existence. Pas d'adresse e-mail.
Réponds uniquement en JSON : un tableau d'objets {"nom","ville","type":"Laboratoire"|"Entreprise","domaine","pourquoi" (1 phrase sur le lien avec les mesures physiques),"url" (page d'accueil officielle en https si tu en es sûr, sinon "")}.`;
    try {
      const r = (await sample.json(prompt, { modelTier: "default" })) as Suggestion[] | { items?: Suggestion[] };
      const list = Array.isArray(r) ? r : (r && r.items) || [];
      setRes(list);
      setMsg(list.length ? list.length + " pistes, à vérifier avant d'écrire." : "Aucune piste, essayez d'autres mots.");
    } catch (e) {
      const c = errCode(e).code;
      setMsg(c === "rate_limited" ? "Trop de demandes, réessayez dans un moment." : c === "not_granted" ? "Accès à l'assistant refusé." : "La recherche a échoué.");
    }
    setBusy(false);
  };

  const add = (s: Suggestion, i: number) => {
    putItem({
      id: newStageId(),
      nom: String(s.nom || ""),
      ville: String(s.ville || ""),
      type: s.type === "Entreprise" ? "Entreprise" : "Laboratoire",
      domaine: String(s.domaine || ""),
      url: safeUrl(s.url),
      notes: String(s.pourquoi || "") + "\n(Suggestion à vérifier)",
      statut: "À étudier",
      dateEnvoi: "",
      contact: "",
      maj: todayISO(),
      hist: [{ d: todayISO(), s: "À étudier" }],
    });
    setAdded((a) => new Set(a).add(i));
    notify(shortName(s.nom) + " ajoutée au tableau");
  };

  return (
    <div>
      <Head kicker="Recherche de stage · nouvelles pistes" title="Trouver des structures">
        Les suggestions viennent des connaissances de Claude, sans recherche web en direct : vérifiez le site avant d&apos;écrire. Pour des offres réelles et à jour, demandez dans la
        conversation : les résultats peuvent être ajoutés directement ici.
      </Head>
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <Label htmlFor="rDom">Domaine</Label>
          <Input id="rDom" value={dom} onChange={(e) => setDom(e.target.value)} />
        </div>
        <div>
          <Label htmlFor="rZone">Zone</Label>
          <Input id="rZone" value={zone} onChange={(e) => setZone(e.target.value)} />
        </div>
        <div>
          <Label htmlFor="rType">Type de structure</Label>
          <Select id="rType" value={type} onChange={(e) => setType(e.target.value)}>
            <option>Laboratoires et entreprises</option>
            <option>Laboratoires de recherche</option>
            <option>Entreprises industrielles</option>
          </Select>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <Chip
            key={p[0]}
            on={dom === p[1] && zone === p[2]}
            onClick={() => {
              setDom(p[1]);
              setZone(p[2]);
            }}
          >
            {p[0]}
          </Chip>
        ))}
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <Button variant="violet" onClick={go} disabled={busy}>
          Proposer des pistes
        </Button>
        <span className="text-[13.5px] text-muted" role="status">
          {msg}
        </span>
      </div>

      <ul className="mt-10 divide-y divide-border border-y border-border">
        {busy &&
          Array.from({ length: 4 }, (_, i) => (
            <li key={i} className="py-5">
              <div className="h-4 w-1/3 animate-pulse rounded bg-surface-2" />
              <div className="mt-3 h-3 w-2/3 animate-pulse rounded bg-surface-2" />
            </li>
          ))}
        {res.map((s, i) => {
          const u = safeUrl(s.url);
          return (
            <li key={i} className="grid gap-3 py-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
              <div className="min-w-0">
                <p className="text-[12px] text-muted">
                  {s.type}
                  {[s.ville, s.domaine].filter(Boolean).length ? " · " + [s.ville, s.domaine].filter(Boolean).join(" · ") : ""}
                </p>
                <h3 className="mt-1 text-[18px] font-light tracking-[-0.01em]">{s.nom}</h3>
                <p className="mt-1 text-[14px] leading-relaxed text-text-2">{s.pourquoi}</p>
              </div>
              <div className="flex items-center gap-2">
                {u && (
                  <a href={u} target="_blank" rel="noopener" className="inline-flex h-8 items-center gap-1 px-2 text-[13px] text-violet hover:underline">
                    Site <ArrowUpRight className="size-3.5" />
                  </a>
                )}
                <Button size="sm" variant={added.has(i) ? "outline" : "violet"} disabled={added.has(i)} onClick={() => add(s, i)}>
                  {added.has(i) ? "Ajoutée" : "+ Ajouter"}
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// ───────── Lettres ─────────
export function StageLetters() {
  const st = useStage();
  const sp = useSearchParams();
  const router = useRouter();
  if (st.status !== "ready") return <Loading state={st} />;
  const sorted = st.items.slice().sort((a, b) => String(a.nom).localeCompare(b.nom));
  const sel = sorted.find((c) => c.id === sp.get("piste")) || sorted[0];
  return (
    <div>
      <Head kicker="Recherche de stage · lettres" title="Lettre de motivation">
        Claude rédige à partir de votre profil et de la fiche de la piste, sans rien inventer. Relisez toujours avant d&apos;enregistrer.
      </Head>
      <LetterEditor
        key={sel?.id || "none"}
        item={sel}
        items={sorted}
        profil={st.profil}
        onPick={(id) => router.replace("/stage-lettres?piste=" + encodeURIComponent(id))}
      />
    </div>
  );
}

function LetterEditor({ item, items, profil, onPick }: { item?: StageItem; items: StageItem[]; profil: StageProfil; onPick: (id: string) => void }) {
  const [out, setOut] = useState(item?.lm || "");
  const [kind, setKind] = useState("spontanee");
  const [tone, setTone] = useState("sobre et professionnel");
  const [offre, setOffre] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const ctl = useRef<AbortController | null>(null);
  const confirmT = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(confirmT.current), []);
  const words = (out.match(/\S+/g) || []).length;

  const run = async (prompt: string, label: string) => {
    const sample = await getSample();
    if (!sample) return setMsg("L'assistant n'est pas disponible ici.");
    ctl.current = new AbortController();
    setBusy(true);
    setMsg(label);
    try {
      const r = await sample(prompt, { signal: ctl.current.signal, cache: false, modelTier: "default", onText: ({ text }: { text: string }) => setOut(text) });
      setOut(r.text);
      setMsg("Prête : relisez-la, puis Enregistrer.");
    } catch (e) {
      const x = errCode(e);
      setMsg(x.name === "AbortError" ? "Arrêté." : x.code === "rate_limited" ? "Trop de demandes, réessayez dans un moment." : "Échec de la rédaction.");
    }
    setBusy(false);
  };

  const write = () => {
    const c = item;
    if (!c) return setMsg("Choisissez d'abord une piste.");
    if (out.trim() && !confirm) {
      setConfirm(true);
      confirmT.current = setTimeout(() => setConfirm(false), 3500);
      return;
    }
    setConfirm(false);
    const k = kind === "offre" ? "en réponse à une offre de stage" : "spontanée";
    run(
      `Rédige une lettre de motivation ${k} pour un stage, en français, ton ${tone}, sincère et sans formules creuses.
CANDIDAT : ${profil.nom || "(nom)"} — ${profil.ville || ""} — ${profil.email || "(e-mail)"} — ${profil.tel || "(téléphone)"}
Formation : ${profil.formation || "BUT Mesures Physiques, 3e année, IUT de Metz"}
Stage recherché : ${profil.stage || ""}
Expériences : ${profil.exp || ""}
Compétences : ${profil.comp || ""}
Qualités / motivations : ${profil.qual || ""}
DESTINATAIRE : ${c.nom} (${c.type || ""}, ${c.ville || ""}). Domaine : ${c.domaine || ""}. Contact : ${c.contact || "non connu"}. Notes : ${c.notes || ""}
${offre.trim() ? "OFFRE / CE QUI ATTIRE LE CANDIDAT :\n" + offre.trim() : ""}
Structure : coordonnées du candidat, destinataire, lieu et date (${new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}), objet, formule d'appel, 3 paragraphes (vous : la structure et pourquoi elle ; moi : expériences et compétences précises reliées à ses besoins ; nous : ce que j'apporterais et disponibilité), formule de politesse, signature. 280 à 350 mots. N'invente aucune expérience ni aucun fait sur la structure absent ci-dessus. Texte brut, sans markdown.`,
      "Rédaction…",
    );
  };

  const rewrite = (instr: string) => {
    const t = out.trim();
    if (!t) return setMsg("Rédigez ou collez d'abord une lettre.");
    run(`Voici une lettre de motivation. ${instr} Garde la même structure, les mêmes faits, n'invente rien. Renvoie uniquement la lettre complète, en texte brut.\n\n${t}`, "Retouche en cours…");
  };

  const save = () => {
    const c = item;
    if (!c || !out.trim()) return setMsg("Rien à enregistrer.");
    const early = c.statut === "À étudier" || c.statut === "À postuler";
    putItem({
      ...c,
      lm: out,
      check: { ...(c.check || {}), lm: true },
      statut: early ? "LM prête" : c.statut,
      hist: early ? [...(c.hist || []), { d: todayISO(), s: "LM prête" }] : c.hist || [],
      maj: todayISO(),
    });
    notify("Lettre enregistrée pour " + shortName(c.nom));
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(out);
      notify("Lettre copiée");
    } catch {
      (document.getElementById("lOut") as HTMLTextAreaElement | null)?.select();
      notify("Sélectionnée : copiez avec Ctrl+C");
    }
  };

  const word = async () => {
    if (!out.trim()) return notify("La lettre est vide");
    const downloads = await getDownloads();
    if (!downloads) return notify("Téléchargement indisponible ici : utilisez Copier");
    const base = ("LM " + shortName(item?.nom || "stage")).replace(/[^\p{L}\p{N} ._-]/gu, "").trim().slice(0, 60);
    setMsg("Préparation du fichier…");
    try {
      let blob: Blob, name: string;
      try {
        const D = await loadDocx();
        const doc = new D.Document({
          styles: { default: { document: { run: { font: "Calibri", size: 22 } } } },
          sections: [
            {
              properties: { page: { margin: { top: 1134, bottom: 1134, left: 1247, right: 1247 } } },
              children: out.split("\n").map((l) => new D.Paragraph({ children: [new D.TextRun(l)], spacing: { after: l.trim() ? 80 : 0 } })),
            },
          ],
        });
        blob = await D.Packer.toBlob(doc);
        name = base + ".docx";
      } catch {
        const esc = (v: string) => v.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
        blob = new Blob(
          ["<html><meta charset='utf-8'><body style='font-family:Calibri;font-size:11pt'>" + out.split("\n").map((l) => "<p style='margin:0 0 4pt'>" + esc(l) + "</p>").join("") + "</body></html>"],
          { type: "application/msword" },
        );
        name = base + ".doc";
      }
      await downloads.save({ filename: name, data: blob });
      setMsg("Fichier " + name + " prêt.");
    } catch {
      setMsg("Téléchargement annulé ou refusé.");
    }
  };

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[320px_minmax(0,1fr)]">
      <div className="space-y-4 lg:sticky lg:top-24">
        <div>
          <Label htmlFor="lCo">Pour</Label>
          <Select id="lCo" value={item?.id || ""} onChange={(e) => onPick(e.target.value)}>
            {items.length ? (
              items.map((c) => (
                <option key={c.id} value={c.id}>
                  {(c.lm ? "✓ " : "") + shortName(c.nom) + (c.ville ? " — " + c.ville : "")}
                </option>
              ))
            ) : (
              <option value="">Ajoutez d&apos;abord une piste</option>
            )}
          </Select>
        </div>
        <div>
          <Label htmlFor="lKind">Type</Label>
          <Select id="lKind" value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="spontanee">Candidature spontanée</option>
            <option value="offre">Réponse à une offre</option>
          </Select>
        </div>
        <div>
          <Label htmlFor="lTone">Ton</Label>
          <Select id="lTone" value={tone} onChange={(e) => setTone(e.target.value)}>
            <option>sobre et professionnel</option>
            <option>enthousiaste mais sérieux</option>
            <option>très formel</option>
          </Select>
        </div>
        <div>
          <Label htmlFor="lOffre">Offre ou ce qui vous attire</Label>
          <Textarea id="lOffre" rows={4} value={offre} onChange={(e) => setOffre(e.target.value)} placeholder="Collez l'annonce, ou notez ce qui vous intéresse." />
        </div>
        <div className="flex gap-2">
          <Button variant="violet" onClick={write} disabled={busy}>
            {confirm ? "Remplacer la lettre ?" : "Rédiger"}
          </Button>
          {busy && (
            <Button variant="outline" onClick={() => ctl.current?.abort()}>
              Arrêter
            </Button>
          )}
        </div>
        <div>
          <Label>Retoucher</Label>
          <div className="flex flex-wrap gap-1.5">
            {[
              ["Plus courte", "Rends-la plus courte (220 à 260 mots) sans perdre les éléments concrets."],
              ["Plus formelle", "Rends le ton plus formel."],
              ["Plus motivée", "Rends le ton plus chaleureux et motivé, sans exagération."],
              ["Corriger", "Corrige uniquement l'orthographe, la grammaire et la ponctuation, sans rien reformuler d'autre."],
            ].map(([l, p]) => (
              <Button key={l} size="sm" variant="outline" disabled={busy} onClick={() => rewrite(p)}>
                {l}
              </Button>
            ))}
          </div>
        </div>
        <p className="min-h-5 text-[13px] text-muted" role="status">
          {msg}
        </p>
        <div className="flex flex-wrap gap-2 border-t border-border pt-4">
          <Button variant="violet" onClick={save}>
            Enregistrer
          </Button>
          <Button variant="outline" onClick={word}>
            Word
          </Button>
          <Button variant="outline" onClick={copy}>
            Copier
          </Button>
        </div>
      </div>

      <div className="relative rounded-sm bg-[#fdfcf9] px-[clamp(20px,5vw,64px)] py-[clamp(24px,5vw,60px)] text-[#16181d] shadow-[0_1px_0_rgb(0_0_0/.04),0_24px_60px_-30px_rgb(0_0_0/.45)] ring-1 ring-black/5">
        <span className="mono absolute top-3 right-4 text-[12px] text-[#6b7280]">
          {words} mot{words > 1 ? "s" : ""}
          {words ? (words < 260 ? " · un peu court" : words > 380 ? " · un peu long" : " · bonne longueur") : ""}
        </span>
        <textarea
          id="lOut"
          aria-label="Lettre (modifiable)"
          value={out}
          onChange={(e) => setOut(e.target.value)}
          placeholder="Choisissez une piste puis « Rédiger ». La lettre apparaît ici, et vous pouvez la modifier directement."
          className="min-h-[520px] w-full resize-y border-0 bg-transparent p-0 text-[15px] leading-[1.7] text-inherit placeholder:text-[#9aa1ad] focus:outline-none lg:min-h-[780px]"
        />
      </div>
    </div>
  );
}

type DocxLib = {
  Document: new (o: object) => object;
  Paragraph: new (o: object) => object;
  TextRun: new (t: string) => object;
  Packer: { toBlob(d: object): Promise<Blob> };
};
function loadDocx(): Promise<DocxLib> {
  return new Promise((ok, ko) => {
    const w = window as unknown as { docx?: DocxLib };
    if (w.docx) return ok(w.docx);
    const s = document.createElement("script");
    s.src = "https://cdn.jsdelivr.net/npm/docx@8.5.0/build/index.umd.js";
    s.onload = () => (w.docx ? ok(w.docx) : ko());
    s.onerror = ko;
    document.head.appendChild(s);
  });
}

// ───────── Profil ─────────
const PROFIL_FIELDS: [keyof StageProfil, string, "input" | "email" | "area", number?][] = [
  ["nom", "Nom complet", "input"],
  ["email", "E-mail", "email"],
  ["tel", "Téléphone", "input"],
  ["ville", "Adresse / ville", "input"],
  ["formation", "Formation", "input"],
  ["stage", "Période et durée du stage", "input"],
  ["exp", "Expériences", "area", 5],
  ["comp", "Compétences techniques", "area", 3],
  ["qual", "Qualités et motivations", "area", 3],
];

export function StageProfilPage() {
  const st = useStage();
  if (st.status !== "ready") return <Loading state={st} />;
  return <ProfilForm key="p" profil={st.profil} />;
}

function ProfilForm({ profil }: { profil: StageProfil }) {
  const [msg, setMsg] = useState("");
  return (
    <div>
      <Head kicker="Recherche de stage · profil" title="Mon profil">
        Sert à rédiger les lettres : plus c&apos;est précis, plus elles sont personnelles.
      </Head>
      <form
        className="grid max-w-[880px] gap-5 sm:grid-cols-2"
        onSubmit={async (e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          const p: StageProfil = { ...profil };
          PROFIL_FIELDS.forEach(([k]) => ((p as Record<string, unknown>)[k] = String(fd.get(k) || "").trim()));
          p.objectif = Math.max(1, Number(fd.get("objectif")) || 15);
          setMsg(await saveProfil(p));
        }}
      >
        {PROFIL_FIELDS.slice(0, 4).map(([k, l, t]) => (
          <div key={k}>
            <Label htmlFor={"p_" + k}>{l}</Label>
            <Input id={"p_" + k} name={k} type={t === "email" ? "email" : "text"} defaultValue={String(profil[k] ?? "")} />
          </div>
        ))}
        <div>
          <Label htmlFor="p_obj">Objectif de candidatures envoyées</Label>
          <Input id="p_obj" name="objectif" type="number" min={1} max={200} defaultValue={profil.objectif || 15} />
        </div>
        {PROFIL_FIELDS.slice(4).map(([k, l, t, rows]) => (
          <div key={k} className="sm:col-span-2">
            <Label htmlFor={"p_" + k}>{l}</Label>
            {t === "area" ? <Textarea id={"p_" + k} name={k} rows={rows} defaultValue={String(profil[k] ?? "")} /> : <Input id={"p_" + k} name={k} defaultValue={String(profil[k] ?? "")} />}
          </div>
        ))}
        <div className="flex items-center gap-4 sm:col-span-2">
          <Button variant="violet" type="submit">
            Enregistrer le profil
          </Button>
          <span className="text-[13.5px] text-muted" role="status">
            {msg}
          </span>
        </div>
      </form>
    </div>
  );
}
