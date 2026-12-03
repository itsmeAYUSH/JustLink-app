import { LogoLoader } from "@/components/logo-loader";

/**
 * What shows while a page outside the app loads, or while the app itself first opens: the logo
 * curling into a ring and back. Moving between pages inside the app uses (app)/loading.tsx.
 */
export default function Loading() {
  return (
    <div className="grid min-h-dvh flex-1 place-items-center">
      <LogoLoader className="size-16" />
    </div>
  );
}
