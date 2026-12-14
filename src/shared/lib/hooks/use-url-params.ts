"use client";

import { useCallback } from "react";
import { useSearchParams } from "next/navigation";

type Updates = Record<string, string | number | null | undefined>;

/**
 * Filters kept in the URL of a page that loads its data in the browser. The
 * native history call keeps useSearchParams in sync without asking the server
 * for the page again (see "Native History API" in the Next.js docs).
 */
export function useUrlParams() {
  const searchParams = useSearchParams();

  /** an empty value removes the parameter */
  const setParams = useCallback((updates: Updates) => {
    // read from the address bar: a debounced caller may hold an older render
    const params = new URLSearchParams(window.location.search);
    Object.entries(updates).forEach(([key, value]) => {
      if (value === null || value === undefined || value === "") params.delete(key);
      else params.set(key, String(value));
    });
    const query = params.toString();
    window.history.replaceState(null, "", query ? `?${query}` : window.location.pathname);
  }, []);

  return { searchParams, setParams };
}

/** a page number from the URL: anything that is not a positive whole number is page 1 */
export function parsePage(value: string | null) {
  const page = Number(value);
  return Number.isInteger(page) && page > 0 ? page : 1;
}
