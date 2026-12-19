import { createMiddleware } from "@tanstack/react-start";
import { requireSupabaseAuth } from "./auth-middleware";

/**
 * Server-function middleware that requires the caller to be signed in AND
 * have an approved account (profiles.approval_status = 'approved'). The
 * approval check in the UI only redirects; this keeps the boundary on the
 * server so a signed-up but unapproved user cannot call the function directly.
 */
export const requireApprovedUser = createMiddleware({ type: "function" })
  .middleware([requireSupabaseAuth])
  .server(async ({ next, context }) => {
    const { data, error } = await context.supabase
      .from("profiles")
      .select("approval_status")
      .eq("id", context.userId)
      .maybeSingle();
    if (error) throw new Error(`Approval check failed: ${error.message}`);
    if (data?.approval_status !== "approved") {
      throw new Error("Forbidden: account not approved");
    }
    return next();
  });
