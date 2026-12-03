import { cookies } from "next/headers";
import type { ReactNode } from "react";
import type { Filters } from "@/lib/filters";
import { readStats, type LibraryStats } from "@/lib/links";
import { SIDEBAR_COLLAPSED_COOKIE } from "@/lib/preferences";
import { profileFromUser, type Profile } from "@/lib/profile";
import { createClient } from "@/lib/supabase/server";
import { SAVED_SEARCH_COLUMNS, savedSearchHref, type SavedSearch } from "@/lib/saved-searches";
import { readFilters, sectionHref } from "@/lib/filters";
import { readVaultStatus, type VaultStatus } from "@/lib/vault";
import { AppShell } from "./app-shell";
import { CommandPalette, type PaletteItem } from "./command-palette";
import { FoldersProvider } from "./folders";
import { Sidebar, SidebarUser, type SidebarFolder } from "./sidebar";
import { ToastProvider } from "./toast";
import { VaultProvider } from "./vault";

/** What the sidebar shows. */
type FrameData = {
  user: Profile | null;
  collections: SidebarFolder[];
  stats: LibraryStats;
  vault: VaultStatus;
  savedSearches: SavedSearch[];
};

/**
 * The signed-in frame around a page, from data already loaded: the toast, PIN and folder
 * providers, the sidebar at the left and the header. `filters` marks the current section
 * on the library page; elsewhere it's null.
 */
export async function Frame({
  data,
  filters,
  header,
  children,
}: {
  data: FrameData;
  filters: Filters | null;
  header?: ReactNode;
  children: ReactNode;
}) {
  const collapsed = (await cookies()).get(SIDEBAR_COLLAPSED_COOKIE)?.value === "1";
  const base = filters ?? readFilters({});
  const palette: PaletteItem[] = [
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
    ...data.collections.map((folder) => ({
      id: `folder-${folder.id}`,
      group: "Folders",
      label: `${folder.icon} ${folder.name}`,
      href: sectionHref(base, { collection: folder.id }),
      keywords: folder.name,
    })),
    ...data.stats.tags.slice(0, 40).map(({ tag }) => ({
      id: `tag-${tag}`,
      group: "Tags",
      label: `#${tag}`,
      href: sectionHref(base, { tag }),
    })),
    ...data.savedSearches.map((search) => ({
      id: `search-${search.id}`,
      group: "Saved searches",
      label: search.name,
      href: savedSearchHref(search, base),
    })),
  ];
  const folders = data.collections.map(({ id, name, icon, is_locked }) => ({ id, name, icon, locked: is_locked }));

  return (
    <ToastProvider>
      <VaultProvider status={data.vault}>
        <FoldersProvider folders={folders}>
          <AppShell
            initiallyCollapsed={collapsed}
            header={header}
            sidebar={
              <Sidebar
                filters={filters}
                stats={data.stats}
                collections={data.collections}
                openFolders={data.vault.openFolders}
                savedSearches={data.savedSearches}
              />
            }
            footer={data.user && <SidebarUser user={data.user} />}
          >
            {children}
          </AppShell>
          <CommandPalette items={palette} />
        </FoldersProvider>
      </VaultProvider>
    </ToastProvider>
  );
}

/** The sidebar's data, for pages that don't load it themselves. */
async function loadFrameData(): Promise<FrameData> {
  const supabase = await createClient();
  const [{ data: userData }, { data: collectionRows }, { data: statsJson }, { data: vaultJson }, { data: searchRows }] = await Promise.all([
    supabase.auth.getUser(),
    supabase.from("collections").select("id, name, icon, is_public, is_locked, share_id").order("name"),
    supabase.rpc("get_library_stats"),
    supabase.rpc("vault_status"),
    supabase.from("saved_searches").select(SAVED_SEARCH_COLUMNS).order("created_at"),
  ]);
  return {
    user: profileFromUser(userData.user),
    collections: collectionRows ?? [],
    stats: readStats(statsJson),
    vault: readVaultStatus(vaultJson),
    savedSearches: searchRows ?? [],
  };
}

/** The frame for pages outside the library (profile, import, a link's page): loads its own data. */
export async function AppFrame({ header, children }: { header?: ReactNode; children: ReactNode }) {
  return (
    <Frame data={await loadFrameData()} filters={null} header={header}>
      {children}
    </Frame>
  );
}
