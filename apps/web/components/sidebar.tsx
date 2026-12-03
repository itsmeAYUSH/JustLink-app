"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { deleteSavedSearch, signOut } from "@/app/actions";
import { readFilters, sectionHref, type Filters } from "@/lib/filters";
import type { Collection, LibraryStats } from "@/lib/links";
import { savedSearchHref, type SavedSearch } from "@/lib/saved-searches";
import { shortName, type Profile } from "@/lib/profile";
import { Avatar } from "./avatar";
import { ThemeToggle } from "./theme-toggle";
import { FolderMenu } from "./folder-menu";
import { NewFolderButton } from "./folders";
import { EyesOnlyButton } from "./vault";
import { useLibraryFilters } from "./use-library-filters";
import { InboxIcon, LayersIcon, LinkOffIcon, LockIcon, LogOutIcon, SearchIcon, StarIcon, TrashIcon, XIcon } from "./icons";

export type SidebarFolder = Pick<Collection, "id" | "name" | "icon" | "is_public" | "is_locked" | "share_id">;

function Item({
  href,
  active,
  icon,
  label,
  count,
  folderRow = false,
}: {
  href: string;
  active: boolean;
  icon: ReactNode;
  label: string;
  /** A number, or "locked" for a locked folder that isn't open. */
  count?: number | "locked";
  /** A folder, with its ⋯ menu over the right end of the row. */
  folderRow?: boolean;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`group flex items-center gap-2.5 rounded-lg py-1.5 pl-2.5 text-sm transition-colors ${
        folderRow ? "pr-10 lg:pr-2.5" : "pr-2.5"
      } ${active ? "bg-brand-soft font-medium text-brand-ink" : "text-ink/85 hover:bg-subtle hover:text-ink"}`}
    >
      <span
        className={`grid size-5 shrink-0 place-items-center text-[15px] leading-none ${
          active ? "text-brand" : "text-muted group-hover:text-ink"
        }`}
      >
        {icon}
      </span>
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {/* On a large screen the folder's ⋯ button takes the count's place on hover. */}
      <span
        className={`flex items-center ${
          folderRow ? "lg:group-focus-within/row:invisible lg:group-hover/row:invisible" : ""
        }`}
      >
        {count === "locked" ? (
          <LockIcon className="size-3.5 text-muted" aria-label="Locked" />
        ) : (
          count !== undefined && (
            <span className={`text-xs tabular-nums ${active ? "text-brand-ink/70" : "text-muted"}`}>{count}</span>
          )
        )}
      </span>
    </Link>
  );
}

function Heading({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mt-6 mb-1.5 flex items-center justify-between gap-2 pr-1 pl-2.5">
      <h3 className="text-[11px] font-medium tracking-wider text-muted uppercase">{children}</h3>
      {action}
    </div>
  );
}

/** A folder in the sidebar, with its ⋯ menu over the right end of the row. */
function FolderRow({
  folder,
  filters,
  stats,
  openFolders,
}: {
  folder: SidebarFolder;
  filters: Filters | null;
  stats: LibraryStats;
  openFolders: string[];
}) {
  const current = filters ?? readFilters({});
  const locked = folder.is_locked && !openFolders.includes(folder.id);
  return (
    <div className="group/row relative">
      <Item
        href={sectionHref(current, { collection: folder.id })}
        active={filters?.collection === folder.id}
        icon={folder.icon}
        label={folder.is_public ? `${folder.name} · shared` : folder.name}
        count={locked ? "locked" : (stats.collections[folder.id] ?? 0)}
        folderRow
      />
      <div className="absolute inset-y-0 right-1 flex items-center lg:opacity-0 lg:group-focus-within/row:opacity-100 lg:group-hover/row:opacity-100">
        <FolderMenu
          variant="row"
          folder={{
            id: folder.id,
            name: folder.name,
            icon: folder.icon,
            isPublic: folder.is_public,
            isLocked: folder.is_locked,
            shareId: folder.share_id,
          }}
          linkCount={locked ? null : (stats.collections[folder.id] ?? 0)}
          current={filters?.collection === folder.id}
        />
      </div>
    </div>
  );
}

/**
 * The sidebar's sections, folders (each with a ⋯ menu: rename, share, delete) and tags.
 * Locked folders sit under My eyes only at the end of Folders, listed only while it's open.
 * It lives in the layout, so it reads the current section from the URL; off the library page
 * nothing is marked as current.
 */
export function Sidebar({
  stats,
  collections,
  openFolders,
  eyesOnlyOpen,
  savedSearches = [],
}: {
  stats: LibraryStats;
  /** Every folder the page may name: locked ones only while My eyes only is open. */
  collections: SidebarFolder[];
  /** Locked folders opened with the PIN for this visit. */
  openFolders: string[];
  /** My eyes only is open, so the locked folders in `collections` are listed under it. */
  eyesOnlyOpen: boolean;
  savedSearches?: SavedSearch[];
}) {
  const filters = useLibraryFilters();
  const current = filters ?? readFilters({});
  const inSection = filters !== null && !filters.collection && !filters.tag;
  const icon = "size-4";
  const folders = collections.filter((collection) => !collection.is_locked);
  const hidden = collections.filter((collection) => collection.is_locked);

  return (
    <nav aria-label="Library" className="text-sm">
      <div className="space-y-0.5">
        <Item href={sectionHref(current, {})} active={inSection && current.scope === "all"} icon={<LayersIcon className={icon} />} label="All links" count={stats.total} />
        <Item href={sectionHref(current, { scope: "favorites" })} active={inSection && current.scope === "favorites"} icon={<StarIcon className={icon} />} label="Favorites" count={stats.favorites} />
        <Item href={sectionHref(current, { scope: "unsorted" })} active={inSection && current.scope === "unsorted"} icon={<InboxIcon className={icon} />} label="No folder" count={stats.unsorted} />
        <Item href={sectionHref(current, { scope: "broken" })} active={inSection && current.scope === "broken"} icon={<LinkOffIcon className={icon} />} label="Broken links" />
        <Item href={sectionHref(current, { scope: "trash" })} active={inSection && current.scope === "trash"} icon={<TrashIcon className={icon} />} label="Trash" count={stats.trash} />
      </div>

      <Heading action={<NewFolderButton variant="icon" />}>Folders</Heading>
      <div className="space-y-0.5">
        {folders.map((folder) => (
          <FolderRow key={folder.id} folder={folder} filters={filters} stats={stats} openFolders={openFolders} />
        ))}
        {folders.length === 0 && <NewFolderButton />}
        <EyesOnlyButton open={eyesOnlyOpen} />
        {eyesOnlyOpen && (
          <div className="ml-5 space-y-0.5 border-l border-line pl-1.5">
            {hidden.map((folder) => (
              <FolderRow key={folder.id} folder={folder} filters={filters} stats={stats} openFolders={openFolders} />
            ))}
            {hidden.length === 0 && (
              <p className="px-2.5 py-1.5 text-xs text-muted">
                Nothing hidden yet.{" "}
                <Link href="/profile#locked-folders" className="font-medium text-brand hover:underline">
                  Choose folders
                </Link>
              </p>
            )}
          </div>
        )}
      </div>

      {savedSearches.length > 0 && (
        <>
          <Heading>Saved searches</Heading>
          <div className="space-y-0.5">
            {savedSearches.map((search) => (
              <div key={search.id} className="group/row relative">
                <Item href={savedSearchHref(search, current)} active={false} icon={<SearchIcon className={icon} />} label={search.name} folderRow />
                <form action={deleteSavedSearch} className="absolute inset-y-0 right-1 flex items-center lg:opacity-0 lg:group-focus-within/row:opacity-100 lg:group-hover/row:opacity-100">
                  <input type="hidden" name="id" value={search.id} />
                  <button
                    type="submit"
                    aria-label={`Remove saved search ${search.name}`}
                    title="Remove"
                    className="grid size-7 place-items-center rounded-md text-muted hover:bg-subtle hover:text-ink"
                  >
                    <XIcon className="size-3.5" />
                  </button>
                </form>
              </div>
            ))}
          </div>
        </>
      )}

      {stats.tags.length > 0 && (
        <>
          <Heading>Tags</Heading>
          <div className="flex flex-wrap gap-1 px-2">
            {stats.tags.slice(0, 40).map(({ tag, count }) => (
              <Link
                key={tag}
                href={sectionHref(current, { tag })}
                className={`rounded-md px-2 py-0.5 text-xs transition-colors ${
                  filters?.tag === tag ? "bg-brand-soft font-medium text-brand-ink" : "text-muted hover:bg-subtle hover:text-ink"
                }`}
              >
                #{tag} <span className="opacity-60">{count}</span>
              </Link>
            ))}
          </div>
        </>
      )}
    </nav>
  );
}

/** The bottom of the sidebar: the person's photo (or first initial) and name, and Log out. */
export function SidebarUser({ user }: { user: Profile }) {
  return (
    <div className="space-y-2">
      <Link
        href="/profile"
        title="Your profile"
        className="flex items-center gap-3 rounded-lg px-1.5 py-1.5 transition-colors hover:bg-subtle"
      >
        <Avatar profile={user} size={36} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-ink">{shortName(user)}</span>
          <span className="block truncate text-xs text-muted">Profile &amp; settings</span>
        </span>
      </Link>
      <ThemeToggle />
      <form action={signOut}>
        <button
          type="submit"
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-line bg-surface px-3 py-2 text-sm font-medium text-muted transition-colors hover:bg-subtle hover:text-ink focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:outline-none"
        >
          <LogOutIcon className="size-4" />
          Log out
        </button>
      </form>
    </div>
  );
}
