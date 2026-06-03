"use server";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export type DeleteAccountResult = { error: string } | { ok: true };

// Permanently deletes the signed-in user. Deleting the `auth.users` row
// cascades to every table (all FK `on delete cascade` to auth.users), so this
// removes all of the user's data in one shot. Requires the service-role admin
// client. The caller must re-authenticate that this is intentional via a typed
// confirmation in the UI.
export async function deleteAccount(
  confirmation: unknown,
): Promise<DeleteAccountResult> {
  if (confirmation !== "DELETE") {
    return { error: "Type DELETE to confirm." };
  }

  const sb = await createSupabaseServerClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return { error: "Not signed in" };

  let admin;
  try {
    admin = createSupabaseAdminClient();
  } catch {
    return { error: "Account deletion is not configured on this server." };
  }

  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) return { error: error.message };

  // Best-effort: clear the now-orphaned session cookies. The user row is gone,
  // so this won't fail the request even if it no-ops.
  await sb.auth.signOut();

  return { ok: true };
}
