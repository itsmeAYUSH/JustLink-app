"use client";

import { useMemo } from "react";
import { readFilters, sectionHref } from "@/lib/filters";
import { savedSearchHref, type SavedSearch } from "@/lib/saved-searches";
import { CommandPalette, type PaletteItem } from "./command-palette";
import { useLibraryFilters } from "./use-library-filters";

/**
 * The command palette with the app's places in it. Its links keep the current view (grid or
 * list), read from the URL, so they stay right while the layout around them doesn't re-render.
 */
export function AppPalette({
  folders,
  tags,
  savedSearches,
}: {
  folders: { id: string; name: string; icon: string }[];
  tags: string[];
  savedSearches: SavedSearch[];
}) {
  const filters = useLibraryFilters();
  const items = useMemo<PaletteItem[]>(() => {
    const base = filters ?? readFilters({});
    return [
      { id: "do-add", group: "Do", label: "Add a link", action: "add", hint: "n", keywords: "save paste new" },
      { id: "do-search", group: "Do", label: "Search your links", action: "search", hint: "/", keywords: "find" },
      { id: "theme-light", group: "Theme", label: "Light theme", action: "theme-light", keywords: "appearance day" },
      { id: "theme-dark", group: "Theme", label: "Dark theme", action: "theme-dark", keywords: "appearance night" },
      { id: "theme-system", group: "Theme", label: "Match system theme", action: "theme-system", keywords: "appearance auto" },
      { id: "go-all", group: "Go to", label: "All links", href: sectionHref(base, {}) },
      { id: "go-fav", group: "Go to", label: "Favorites", href: sectionHref(base, { scope: "favorites" }), keywords: "starred" },
      { id: "go-unsorted", group: "Go to", label: "No folder", href: sectionHref(base, { scope: "unsorted" }) },
      { id: "go-broken", group: "Go to", label: "Broken links", href: sectionHref(base, { scope: "broken" }), keywords: "dead error 404" },
      { id: "go-trash", group: "Go to", label: "Trash", href: sectionHref(base, { scope: "trash" }), keywords: "deleted" },
      { id: "go-import", group: "Go to", label: "Import / Export", href: "/import-export", keywords: "bookmarks backup" },
      { id: "go-profile", group: "Go to", label: "Profile & settings", href: "/profile", keywords: "account pin" },
      ...folders.map((folder) => ({
        id: `folder-${folder.id}`,
        group: "Folders",
        label: `${folder.icon} ${folder.name}`,
        href: sectionHref(base, { collection: folder.id }),
        keywords: folder.name,
      })),
      ...tags.map((tag) => ({
        id: `tag-${tag}`,
        group: "Tags",
        label: `#${tag}`,
        href: sectionHref(base, { tag }),
      })),
      ...savedSearches.map((search) => ({
        id: `search-${search.id}`,
        group: "Saved searches",
        label: search.name,
        href: savedSearchHref(search, base),
      })),
    ];
  }, [filters, folders, tags, savedSearches]);

  return <CommandPalette items={items} />;
}
