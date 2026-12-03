import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AppHeader } from "@/components/app-shell";
import { APP_NAME } from "@/lib/brand";
import { siteUrl } from "@/lib/site-url";
import { ImportForm } from "./import-form";

export const metadata: Metadata = { title: "Import & export" };

// The import action keeps fetching previews in the background (after()) for up to this long.
export const maxDuration = 300;

function Card({ title, description, children }: { title: string; description: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-lg border border-line bg-surface p-6">
      <h2 className="font-semibold">{title}</h2>
      <p className="mb-4 mt-1 text-sm text-muted">{description}</p>
      {children}
    </section>
  );
}

const button =
  "inline-flex items-center rounded-lg border border-line bg-surface px-4 py-2 text-sm font-medium hover:bg-subtle";

export default async function ImportExportPage() {
  const origin = await siteUrl();

  // Opens /?url=<current page> in a new tab, where the URL is pre-filled in the save box.
  const bookmarklet = `javascript:(function(){window.open(${JSON.stringify(`${origin}/?url=`)}+encodeURIComponent(location.href),'_blank');})();`;
  const escaped = bookmarklet.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

  return (
    <>
      <AppHeader>
        <h1 className="truncate text-base font-semibold tracking-tight sm:text-lg">Import &amp; export</h1>
      </AppHeader>
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-6 px-4 pt-4 pb-8 sm:pt-5">

        <Card
          title="Import bookmarks"
          description={
            <>
              Upload the bookmarks <code>.html</code> file exported from Chrome, Edge, Firefox, Safari, Raindrop,
              Pocket or linkding, or paste a list of links. Duplicates are skipped, tags and save dates are kept,
              and previews are fetched in the background.
            </>
          }
        >
          <ImportForm />
          <details className="mt-4 text-sm text-muted">
            <summary className="cursor-pointer">Where do I find my bookmarks file?</summary>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li>
                <b>Chrome / Edge / Brave:</b> open <code>chrome://bookmarks</code> → ⋮ menu → <i>Export bookmarks</i>.
              </li>
              <li>
                <b>Firefox:</b> Bookmarks → <i>Manage bookmarks</i> → Import and Backup → <i>Export Bookmarks to HTML</i>.
              </li>
              <li>
                <b>Safari:</b> File → Export → <i>Bookmarks…</i>
              </li>
              <li>
                <b>Raindrop.io:</b> Settings → Backups / Export → <i>HTML</i>.
              </li>
            </ul>
          </details>
        </Card>

        <Card title="Export" description="Download everything you've saved. The HTML file can be imported into any browser or bookmark app.">
          <div className="flex flex-wrap gap-2">
            <a href="/export?format=html" className={button} download>
              ⬇ Bookmarks HTML
            </a>
            <a href="/export?format=json" className={button} download>
              ⬇ JSON (all metadata)
            </a>
          </div>
        </Card>

        <Card
          title="Save from any page"
          description={`Drag this button to your bookmarks bar. Click it on any page to open ${APP_NAME} with that page ready to save.`}
        >
          {/* React refuses javascript: URLs in href, so the bookmarklet is plain HTML. */}
          <div
            dangerouslySetInnerHTML={{
              __html: `<a href="${escaped}" class="inline-flex cursor-grab items-center rounded-lg bg-brand px-4 py-2 text-sm font-medium text-on-brand" onclick="event.preventDefault()" title="Drag me to your bookmarks bar">⛓ Save to ${APP_NAME}</a>`,
            }}
          />
        </Card>
      </main>
    </>
  );
}
