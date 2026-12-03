import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@/lib/safe-next";
import { createClient } from "@/lib/supabase/server";

/**
 * Target of the email confirmation link. Handles both link styles:
 *  - `?code=...`                 (default Supabase email template, PKCE)
 *  - `?token_hash=...&type=...`  (recommended template, works across browsers)
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  // Same-site paths only, so a crafted confirmation link can't send someone elsewhere.
  const next = safeNextPath(searchParams.get("next"));

  const supabase = await createClient();
  let errorMessage: string | null = "The confirmation link is invalid or has expired.";

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    errorMessage = error?.message ?? null;
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    errorMessage = error?.message ?? null;
  }

  if (errorMessage) {
    const login = new URL("/login", origin);
    login.searchParams.set("error", errorMessage);
    return NextResponse.redirect(login);
  }

  // A deleted (switched-off) account can't get back in through an email link either.
  const { data: active } = await supabase.rpc("account_is_active");
  if (active === false) {
    await supabase.auth.signOut();
    return NextResponse.redirect(new URL("/login?account=deleted", origin));
  }
  return NextResponse.redirect(new URL(next, origin));
}
