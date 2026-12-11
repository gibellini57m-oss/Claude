// Remplace `next/navigation` dans la version autonome.
import { useMemo, useSyncExternalStore } from "react";
import { getRoute, navigate, subscribeRoute } from "../router";

const useRoute = () => useSyncExternalStore(subscribeRoute, getRoute, getRoute);

export function usePathname() {
  return useRoute().path;
}

export function useSearchParams() {
  const { search } = useRoute();
  return useMemo(() => new URLSearchParams(search), [search]);
}

export function useRouter() {
  return {
    push: (href: string) => navigate(href),
    replace: (href: string) => navigate(href),
    back: () => history.back(),
    forward: () => history.forward(),
    refresh: () => {},
    prefetch: () => {},
  };
}
