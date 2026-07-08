import { useSyncExternalStore } from "react";

function subscribe() {
  return () => {};
}

/**
 * True once hydrated on the client. Used to avoid SSR/CSR mismatches when
 * rendering state that depends on localStorage-persisted stores (e.g. cart).
 */
export function useHasMounted() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
