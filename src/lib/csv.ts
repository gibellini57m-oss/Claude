import { getSchool } from "@/data";
import { APP_STATUS_LABEL } from "./domains";
import { notify } from "./notify";
import type { CompatibilityScore } from "./scoring";
import type { Application } from "./types";

function esc(v: unknown): string {
  const s = v === undefined || v === null ? "" : String(v);
  return /[";\n,]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function applicationsToCsv(apps: Application[], scores: Record<string, CompatibilityScore>): string {
  const header = [
    "École",
    "Ville",
    "Pays",
    "Démo",
    "Statut",
    "Compatibilité",
    "Ouverture",
    "Date limite",
    "Envoyée le",
    "Entretien",
    "Résultat",
    "Checklist",
    "Documents",
    "Notes",
    "Site",
  ];
  const rows = apps.map((a) => {
    const s = getSchool(a.schoolId);
    const done = a.checklist.filter((c) => c.done).length;
    return [
      s?.name ?? a.schoolId,
      s?.city,
      s?.country,
      s?.isDemo ? "oui" : "non",
      APP_STATUS_LABEL[a.status],
      scores[a.schoolId]?.total,
      a.opensAt,
      a.deadline,
      a.sentAt,
      a.interviewAt,
      a.result,
      `${done}/${a.checklist.length}`,
      a.documents,
      a.notes,
      s?.website.value,
    ].map(esc);
  });
  // BOM pour une ouverture correcte des accents dans Excel ; séparateur « ; » (Excel FR)
  return "﻿" + [header.map(esc), ...rows].map((r) => r.join(";")).join("\n");
}

/** Télécharge un fichier ; dans une page intégrée (iframe, où les téléchargements sont
 *  bloqués), copie le contenu dans le presse-papiers à la place. */
export async function downloadText(filename: string, text: string, mime = "text/csv;charset=utf-8") {
  const embedded = (() => {
    try {
      return window.self !== window.top;
    } catch {
      return true;
    }
  })();
  if (embedded) {
    try {
      await navigator.clipboard.writeText(text);
      notify(`Contenu de ${filename} copié dans le presse-papiers (collez-le dans un tableur ou un fichier texte).`);
    } catch {
      notify("Copie impossible dans ce contexte.");
    }
    return;
  }
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
  notify(`${filename} téléchargé.`);
}
