import { NextRequest, NextResponse } from "next/server";

import { getRequestIdentity } from "@/lib/auth/server-identity";
import type { Character } from "@/lib/db/schema";
import { supabaseAdmin } from "@/lib/supabase";

// Sign-in claim: lift any anonymous state up to the now-signed-in user.
//
// Anonymous players keep a single character in localStorage. We INSERT it
// into characters with user_id set, preserving the client-side UUID so the
// bootstrap can transition cleanly.
//
// Idempotency: the client guards against repeat calls via
// `dnd-last-claimed-user-id`. If the id already exists and belongs to this
// user, it's a retry and we skip it. If the existing row isn't theirs (e.g.
// a local copy of an old session-only row), we never touch that row and
// save the local copy under a fresh id instead.
export async function POST(request: NextRequest) {
  const { userId, sessionId } = await getRequestIdentity(request);
  if (!userId) {
    return NextResponse.json({ error: "not signed in" }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    localCharacter?: Character;
  };

  let localClaimedId: string | null = null;
  let localClaimSkipped = false;

  if (body.localCharacter) {
    const insert = {
      ...body.localCharacter,
      user_id: userId,
      session_id: sessionId ?? body.localCharacter.session_id ?? "",
      // Set only by the avatar route, after it stores the file.
      avatar_url: null,
    };
    let { data, error } = await supabaseAdmin
      .from("characters")
      .insert(insert)
      .select("id")
      .maybeSingle();

    // 23505 = unique_violation: a row with this id already exists.
    if (error?.code === "23505") {
      const existing = await supabaseAdmin
        .from("characters")
        .select("user_id")
        .eq("id", insert.id)
        .maybeSingle();
      if (existing.error) {
        return NextResponse.json(
          { error: existing.error.message },
          { status: 500 },
        );
      }
      if (existing.data?.user_id === userId) {
        localClaimSkipped = true;
        error = null;
      } else {
        ({ data, error } = await supabaseAdmin
          .from("characters")
          .insert({ ...insert, id: crypto.randomUUID() })
          .select("id")
          .maybeSingle());
      }
    }

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    if (data) localClaimedId = data.id as string;
  }

  return NextResponse.json({
    localClaimedId,
    localClaimSkipped,
  });
}
