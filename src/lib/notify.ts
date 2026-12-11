"use client";

/** Petit système de notifications (remplace alert(), bloqué dans certains contextes). */
export const TOAST_EVENT = "em-toast";

export function notify(message: string) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<string>(TOAST_EVENT, { detail: message }));
}
