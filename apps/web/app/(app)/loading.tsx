import { AppHeader } from "@/components/app-shell";
import { Bar } from "@/components/library-skeleton";
import { LogoLoader } from "@/components/logo-loader";

/**
 * What shows while a page of the app loads. The sidebar is in the layout around this, so it
 * stays put; only the header's title and the page beside the sidebar wait.
 */
export default function Loading() {
  return (
    <>
      <AppHeader>
        <Bar className="h-5 w-32" />
      </AppHeader>
      <div className="grid flex-1 place-items-center pb-14">
        <LogoLoader className="size-16" />
      </div>
    </>
  );
}
