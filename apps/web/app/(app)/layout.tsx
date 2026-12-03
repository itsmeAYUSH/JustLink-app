import type { ReactNode } from "react";
import { Frame, loadFrameData } from "@/components/app-frame";

/**
 * The signed-in app. The sidebar lives here rather than in each page, so moving between
 * pages keeps it on screen and only the page beside it shows a loading state.
 */
export default async function AppLayout({ children }: { children: ReactNode }) {
  return <Frame data={await loadFrameData()}>{children}</Frame>;
}
