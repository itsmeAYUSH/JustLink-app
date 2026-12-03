import type { GridColumns } from "@/lib/preferences";
import { AppHeader } from "./app-shell";
import { GRID_COLUMNS, PAGE_WIDTH } from "./library-view";

/** A grey block that pulses; the building piece of the loading screens. */
export function Bar({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-md bg-subtle ${className}`} />;
}

function CardSkeleton() {
  return (
    <div className="overflow-hidden rounded-lg border border-line bg-surface" aria-hidden="true">
      <div className="aspect-[16/9] animate-pulse bg-subtle" />
      <div className="space-y-2.5 p-4">
        <Bar className="h-3 w-1/3" />
        <Bar className="h-4 w-4/5" />
        <Bar className="h-3 w-full" />
        <Bar className="h-3 w-2/3" />
      </div>
    </div>
  );
}

/**
 * What the library shows while another view, filter or page of links loads: the header and a
 * grid of cards as grey blocks, at the same width and spacing as the real page. The sidebar is
 * in the layout, so it stays as it is.
 */
export function LibrarySkeleton({ gridColumns }: { gridColumns: GridColumns }) {
  return (
    <>
      <AppHeader>
        <Bar className="h-5 w-32" />
      </AppHeader>
      <main
        role="status"
        aria-label="Loading your links"
        className={`@container mx-auto flex w-full ${PAGE_WIDTH[gridColumns]} min-w-0 flex-1 flex-col gap-4 px-4 pt-4 pb-8 sm:px-6 sm:pt-5 lg:px-8`}
      >
        <Bar className="h-10 w-full" />
        <div className="flex gap-2">
          <Bar className="h-9 flex-1" />
          <Bar className="h-9 w-24" />
          <Bar className="h-9 w-24" />
        </div>
        <div className={`grid gap-4 ${GRID_COLUMNS[gridColumns]}`}>
          {Array.from({ length: 8 }, (_, index) => (
            <CardSkeleton key={index} />
          ))}
        </div>
      </main>
    </>
  );
}
