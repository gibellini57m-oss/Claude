"use client";

import { Check, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { APP_STATUS_LABEL, STATUS_ORDER } from "@/lib/domains";
import { useApp } from "@/lib/store";
import type { Application, ApplicationStatus, School } from "@/lib/types";
import { cn, formatDate } from "@/lib/utils";
import { Button, Input, Select, Textarea } from "./ui";

export function StatusSelect({ schoolId, value, className }: { schoolId: string; value: ApplicationStatus; className?: string }) {
  const setStatus = useApp((s) => s.setStatus);
  return (
    <Select
      aria-label="Statut"
      value={value}
      onChange={(e) => setStatus(schoolId, e.target.value as ApplicationStatus)}
      className={cn("h-9 w-auto", className)}
      onClick={(e) => e.stopPropagation()}
    >
      {STATUS_ORDER.map((s) => (
        <option key={s} value={s}>
          {APP_STATUS_LABEL[s]}
        </option>
      ))}
    </Select>
  );
}

export function ApplicationEditor({ app, school }: { app: Application; school?: School }) {
  const update = useApp((s) => s.updateApplication);
  const toggle = useApp((s) => s.toggleChecklist);
  const addItem = useApp((s) => s.addChecklistItem);
  const removeItem = useApp((s) => s.removeChecklistItem);
  const [newItem, setNewItem] = useState("");
  const done = app.checklist.filter((c) => c.done).length;
  const id = app.schoolId;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm text-muted">Statut</span>
          <StatusSelect schoolId={id} value={app.status} />
        </div>
        <p className="text-xs text-muted">
          Dates saisies manuellement par vous. {school && !school.isDemo && "Les dates officielles 2027 ne sont pas encore renseignées dans la fiche."}
        </p>
        <div className="grid grid-cols-2 gap-3">
          <DateField label="Ouverture des inscriptions" value={app.opensAt} onChange={(v) => update(id, { opensAt: v })} />
          <DateField label="Date limite" value={app.deadline} onChange={(v) => update(id, { deadline: v })} />
          <DateField label="Date d'envoi" value={app.sentAt} onChange={(v) => update(id, { sentAt: v })} />
          <DateField label="Entretien programmé" value={app.interviewAt} onChange={(v) => update(id, { interviewAt: v })} />
        </div>
        <label className="block text-xs font-medium text-muted">
          Résultat
          <Select className="mt-1.5" value={app.result ?? ""} onChange={(e) => update(id, { result: e.target.value || undefined })}>
            <option value="">— En attente —</option>
            <option>Admissible</option>
            <option>Admis</option>
            <option>Liste d&apos;attente</option>
            <option>Refusé</option>
            <option>Désistement</option>
          </Select>
        </label>
        <label className="block text-xs font-medium text-muted">
          Documents demandés (selon l&apos;école)
          <Textarea className="mt-1.5 min-h-16" placeholder="Ex. : portfolio, certificat de langue…" value={app.documents ?? ""} onChange={(e) => update(id, { documents: e.target.value })} />
        </label>
        <label className="block text-xs font-medium text-muted">
          Commentaires personnels
          <Textarea className="mt-1.5" placeholder="Impressions, contacts, questions à poser…" value={app.notes ?? ""} onChange={(e) => update(id, { notes: e.target.value })} />
        </label>
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <h4 className="text-sm font-medium">Checklist</h4>
          <span className="text-xs text-muted">
            {done}/{app.checklist.length}
          </span>
        </div>
        <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-surface-2">
          <div className="h-full rounded-full bg-positive transition-[width] duration-300 ease-out" style={{ width: `${app.checklist.length ? (done / app.checklist.length) * 100 : 0}%` }} />
        </div>
        <ul className="space-y-1">
          {app.checklist.map((c) => (
            <li key={c.id} className="group flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-surface-2">
              <button
                onClick={() => toggle(id, c.id)}
                aria-label={c.done ? `Décocher ${c.label}` : `Cocher ${c.label}`}
                className={cn("flex size-5 shrink-0 items-center justify-center rounded-md border", c.done ? "border-emerald-500 bg-emerald-500 text-white" : "border-border")}
              >
                {c.done && <Check className="size-3.5" strokeWidth={3} />}
              </button>
              <span className={cn("flex-1 text-sm", c.done && "text-muted line-through")}>{c.label}</span>
              <button onClick={() => removeItem(id, c.id)} className="opacity-0 transition-opacity group-hover:opacity-100" aria-label="Supprimer">
                <Trash2 className="size-3.5 text-muted hover:text-rose-400" />
              </button>
            </li>
          ))}
        </ul>
        <form
          className="mt-2 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            addItem(id, newItem);
            setNewItem("");
          }}
        >
          <Input placeholder="Ajouter un élément…" value={newItem} onChange={(e) => setNewItem(e.target.value)} className="h-9" />
          <Button size="sm" type="submit" variant="secondary" className="h-9">
            <Plus className="size-4" />
          </Button>
        </form>
        <div className="mt-6">
          <h4 className="mb-2 text-sm font-medium">Historique des statuts</h4>
          <ol className="space-y-1 border-l border-border pl-3 text-xs text-muted">
            {[...app.history].reverse().map((h, i) => (
              <li key={i}>
                <span className="text-text">{APP_STATUS_LABEL[h.status]}</span> · {formatDate(h.at)}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}

function DateField({ label, value, onChange }: { label: string; value?: string; onChange: (v: string | undefined) => void }) {
  return (
    <label className="block text-xs font-medium text-muted">
      {label}
      <Input type="date" className="mt-1.5" value={value ?? ""} onChange={(e) => onChange(e.target.value || undefined)} />
    </label>
  );
}
