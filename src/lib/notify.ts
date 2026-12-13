"use client";

/** Petit système de notifications (remplace alert(), bloqué dans certains contextes). */
export const TOAST_EVENT = "em-toast";

export interface ToastDetail {
  text: string;
  /** Action « Annuler » facultative. */
  undo?: () => void;
}

export function notify(message: string, undo?: () => void) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<ToastDetail>(TOAST_EVENT, { detail: { text: message, undo } }));
}
