import { cookies } from "next/headers";
import { cache, type ReactNode } from "react";
import { readStats, type LibraryStats } from "@/lib/links";
import { SIDEBAR_COLLAPSED_COOKIE } from "@/lib/preferences";
import { profileFromUser, type Profile } from "@/lib/profile";
import { createClient } from "@/lib/supabase/server";
import { SAVED_SEARCH_COLUMNS, type SavedSearch } from "@/lib/saved-searches";
import { readVaultStatus, visibleFolders, type VaultStatus } from "@/lib/vault";
import { AppPalette } from "./app-palette";
import { AppShell } from "./app-shell";
import { FoldersProvider } from "./folders";
import { Sidebar, SidebarUser, type SidebarFolder } from "./sidebar";
import { ToastProvider } from "./toast";
import { VaultProvider } from "./vault";

/** What the sidebar shows. */
type FrameData = {
  user: Profile | null;
  /** Already passed through visibleFolders(): no locked folder while My eyes only is closed. */
  collections: SidebarFolder[];
  stats: LibraryStats;
  vault: VaultStatus;
  savedSearches: SavedSearch[];
};

/**
 * The signed-in frame around every page, from data already loaded: the toast, PIN and folder
 * providers, the sidebar at the left and the command palette. It sits in the (app) layout, so
 * it stays on screen while a page loads; each page draws its own header with <AppHeader>.
 */
export async function Frame({ data, children }: { data: FrameData; children: ReactNode }) {
  const collapsed = (await cookies()).get(SIDEBAR_COLLAPSED_COOKIE)?.value === "1";
  const folders = data.collections.map(({ id, name, icon, is_locked }) => ({ id, name, icon, locked: is_locked }));

  return (
    <ToastProvider>
      <VaultProvider status={data.vault}>
        <FoldersProvider folders={folders}>
          <AppShell
            initiallyCollapsed={collapsed}
            sidebar={
              <Sidebar
                stats={data.stats}
                collections={data.collections}
                openFolders={data.vault.openFolders}
                eyesOnlyOpen={data.vault.eyesOnlyOpen}
                savedSearches={data.savedSearches}
              />
            }
            footer={data.user && <SidebarUser user={data.user} />}
          >
            {children}
          </AppShell>
          <AppPalette
            folders={data.collections.map(({ id, name, icon }) => ({ id, name, icon }))}
            tags={data.stats.tags.slice(0, 40).map(({ tag }) => tag)}
            savedSearches={data.savedSearches}
          />
        </FoldersProvider>
      </VaultProvider>
    </ToastProvider>
  );
}

/**
 * The sidebar's data. Cached for the request, so when the layout and the library page both
 * need it on the same load, it's fetched once. `allFolders` includes locked folders, for
 * server-side checks only: never pass it to the browser.
 */
export const loadFrameData = cache(async () => {
  const supabase = await createClient();
  const [{ data: userData }, { data: collectionRows }, { data: statsJson }, { data: vaultJson }, { data: searchRows }] = await Promise.all([
    supabase.auth.getUser(),
    supabase.from("collections").select("id, name, icon, is_public, is_locked, share_id").order("name"),
    supabase.rpc("get_library_stats"),
    supabase.rpc("vault_status"),
    supabase.from("saved_searches").select(SAVED_SEARCH_COLUMNS).order("created_at"),
  ]);
  const vault = readVaultStatus(vaultJson);
  const allFolders = collectionRows ?? [];
  const savedSearches: SavedSearch[] = searchRows ?? [];
  return {
    user: profileFromUser(userData.user),
    allFolders,
    collections: visibleFolders(allFolders, vault),
    stats: readStats(statsJson),
    vault,
    savedSearches,
  };
});
