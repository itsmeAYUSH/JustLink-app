import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

type SharedLink = {
  id: string;
  url: string;
  title: string | null;
  description: string | null;
  image: string | null;
  image_alt: string | null;
  favicon: string | null;
  site_name: string | null;
  theme_color: string | null;
  tags: string[];
};

type SharedCollection = { name: string; icon: string; links: SharedLink[] };

const UUID = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i;

/** Reads a public collection through a security-definer function: no login needed. */
export const getShared = cache(async (shareId: string): Promise<SharedCollection | null> => {
  if (!UUID.test(shareId)) return null;
  const supabase = await createClient();
  const { data } = await supabase.rpc("get_shared_collection", { p_share_id: shareId });
  return (data as SharedCollection | null) ?? null;
});
