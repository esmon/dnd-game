import type { NextRequest } from "next/server";

import { createClient } from "@/lib/supabase/server";

// Server-side identity for API routes. Reads the auth user (if any) from
// cookies via the SSR Supabase client, and the browser's session id from
// the X-Session-Id header. Only userId grants access to anything: the
// session id is client-supplied and is just recorded on new rows.
export type RequestIdentity = {
  userId: string | null;
  sessionId: string | null;
};

export async function getRequestIdentity(
  request: NextRequest,
): Promise<RequestIdentity> {
  const sessionId = request.headers.get("x-session-id");
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { userId: user?.id ?? null, sessionId };
}

// True when the signed-in user owns the row. Anonymous characters live in
// localStorage, so signed-out requests never own a database row.
export function isOwnedBy(
  row: { user_id: string | null },
  identity: RequestIdentity,
): boolean {
  return identity.userId !== null && row.user_id === identity.userId;
}
