import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { ROLE_OPENINGS_DEFAULT, ROLE_SLUG, type RoleState } from "./content";

/** Public, read-only role status (open/paused/closed). Fails soft to "unknown". */
export const getRoleState = createServerFn({ method: "GET" }).handler(async (): Promise<RoleState> => {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) return { status: "unknown", openings: ROLE_OPENINGS_DEFAULT, datePosted: null };
  try {
    const sb = createClient(url, key, {
      auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) => {
          const h = new Headers(init?.headers);
          if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
          h.set("apikey", key);
          return fetch(input, { ...init, headers: h });
        },
      },
    });
    const { data, error } = await sb.from("recruitment_job_roles").select("status, openings, date_posted").eq("slug", ROLE_SLUG).maybeSingle();
    if (error || !data) return { status: "unknown", openings: ROLE_OPENINGS_DEFAULT, datePosted: null };
    return { status: data.status as RoleState["status"], openings: data.openings, datePosted: data.date_posted };
  } catch {
    return { status: "unknown", openings: ROLE_OPENINGS_DEFAULT, datePosted: null };
  }
});
