import { cookies } from "next/headers";
import { Suspense } from "react";
import { loadFrameData } from "@/components/app-frame";
import { LibrarySkeleton } from "@/components/library-skeleton";
import { LibraryView } from "@/components/library-view";
import { parseQuery, readFilters } from "@/lib/filters";
import { LIST_COLUMNS, trashCutoff } from "@/lib/links";
import { GRID_COLUMNS_COOKIE, HIDE_IMAGES_COOKIE, readGridColumns } from "@/lib/preferences";
import { siteUrl } from "@/lib/site-url";
import { createClient } from "@/lib/supabase/server";

// Background preview fetching (after()) for imports started from this page may run this long.
export const maxDuration = 300;

const PAGE_SIZE = 48;

/**
 * The library is wrapped in Suspense keyed by the URL, so every change of view, filter, search or
 * page shows the skeleton while the new links load (a page-level loading screen only covers moving
 * between routes, not changing the query). The sidebar is in the layout, so it stays put meanwhile.
 */
export default async function HomePage({ searchParams }: PageProps<"/">) {
  const params = await searchParams;
  const gridColumns = readGridColumns((await cookies()).get(GRID_COLUMNS_COOKIE)?.value);
  return (
    <Suspense key={JSON.stringify(params)} fallback={<LibrarySkeleton gridColumns={gridColumns} />}>
      <Library params={params} />
    </Suspense>
  );
}

async function Library({ params }: { params: Awaited<PageProps<"/">["searchParams"]> }) {
  const filters = readFilters(params);
  const prefillUrl = typeof params.url === "string" ? params.url.slice(0, 2000) : "";
  const supabase = await createClient();
  const cookieStore = await cookies();
  const hideImages = cookieStore.get(HIDE_IMAGES_COOKIE)?.value === "1";
  const gridColumns = readGridColumns(cookieStore.get(GRID_COLUMNS_COOKIE)?.value);
  const inTrash = !filters.collection && filters.scope === "trash";
  // The same load as the sidebar's in the layout: on a full page load it's fetched only once.
  const { allFolders, collections, stats, vault, savedSearches } = await loadFrameData();
  const lockedIds = allFolders.filter((collection) => collection.is_locked).map((collection) => collection.id);
  // Locked folders go to the page only while My eyes only is open, so their names stay hidden.
  const current = filters.collection ? collections.find((collection) => collection.id === filters.collection) : undefined;
  // A folder in My eyes only while it's closed: its lock screen, without its name. The database
  // hides such a folder's row (*_my_eyes_only.sql), so ask it whether this id is a locked folder.
  const hiddenFolder = Boolean(
    filters.collection &&
      !current &&
      (lockedIds.includes(filters.collection) ||
        (await supabase.rpc("is_locked_folder", { folder: filters.collection })).data === true),
  );

  let query = supabase
    .from("links")
    .select(LIST_COLUMNS, { count: "exact" })
    // The Trash lists the most recently deleted first.
    .order(inTrash ? "deleted_at" : "created_at", { ascending: false })
    .range((filters.page - 1) * PAGE_SIZE, filters.page * PAGE_SIZE - 1);

  // Links past their 7 days never show, even in the moment before the purge below removes them.
  if (inTrash) query = query.gt("deleted_at", trashCutoff());
  else query = query.is("deleted_at", null);

  if (filters.collection) query = query.eq("collection_id", filters.collection);
  else if (filters.scope === "favorites") query = query.eq("is_favorite", true);
  else if (filters.scope === "unsorted") query = query.is("collection_id", null);
  // Pages that failed to load or answered with an error the last time they were checked.
  else if (filters.scope === "broken") {
    query = query.or("fetch_status.eq.failed,status_code.gte.400");
  }
  // Links in locked folders only ever show inside their folder (and only once unlocked).
  if (!filters.collection && lockedIds.length > 0) {
    query = query.or(`collection_id.is.null,collection_id.not.in.(${lockedIds.join(",")})`);
  }

  const search = parseQuery(filters.q);
  for (const tag of [filters.tag, ...search.tags]) {
    if (tag) query = query.contains("tags", [tag]);
  }
  // websearch syntax: "exact phrase", -exclude, or. Ranked by title/tags > description/notes > URL.
  if (search.text) query = query.textSearch("search", search.text, { type: "websearch", config: "english" });

  const [{ data: links, count, error }] = await Promise.all([
    query,
    // Deletes this user's links that have been in the Trash for over 7 days. A scheduled
    // job does this hourly where pg_cron is enabled; this covers projects without it.
    supabase.rpc("purge_expired_trash"),
  ]);

  const total = count ?? 0;
  const shareUrl = current?.is_public ? `${await siteUrl()}/s/${current.share_id}` : null;

  return (
    <LibraryView
      filters={filters}
      collections={collections}
      hiddenFolder={hiddenFolder}
      vault={vault}
      stats={stats}
      links={links ?? []}
      total={total}
      pages={Math.max(1, Math.ceil(total / PAGE_SIZE))}
      error={error?.message ?? null}
      hideImages={hideImages}
      gridColumns={gridColumns}
      prefillUrl={prefillUrl}
      shareUrl={shareUrl}
      savedSearches={savedSearches}
    />
  );
}
