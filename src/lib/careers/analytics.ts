// First-party aggregate recruitment events via the existing GA4 consent-mode path.
// Never include names, contact details, answers or document links. Meta is never called.
import { gaEvent } from "@/lib/analytics";

export type CareersEvent =
  | "careers_page_view"
  | "teacher_apply_start"
  | "teacher_apply_step_complete"
  | "teacher_application_submitted"
  | "recruitment_whatsapp_click";

const ALLOWED_PARAMS = new Set(["page_type", "step", "cta_location"]);

export function careersEvent(name: CareersEvent, params: Record<string, string | number> = {}) {
  const safe: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(params)) if (ALLOWED_PARAMS.has(k)) safe[k] = v;
  gaEvent(name, { role: "online_yoga_teacher", ...safe });
}
