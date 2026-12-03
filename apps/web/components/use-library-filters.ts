"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useMemo } from "react";
import { readFilters, type Filters } from "@/lib/filters";

/** Pages that show the library, so the sidebar marks the current section on them. */
const LIBRARY_PATHS = new Set(["/", "/design"]);

/**
 * The library's filters from the address bar, or null off the library page. The sidebar sits in
 * the layout, which doesn't re-render on navigation, so it reads the URL here instead of from props.
 */
export function useLibraryFilters(): Filters | null {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  return useMemo(() => {
    if (!LIBRARY_PATHS.has(pathname)) return null;
    // The first value of each, as the page reads them on the server.
    const params: Record<string, string> = {};
    searchParams.forEach((value, key) => {
      if (!(key in params)) params[key] = value;
    });
    return readFilters(params);
  }, [pathname, searchParams]);
}
