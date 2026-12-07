import { Link, useRouterState } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { MessageCircle } from "lucide-react";
import { RECRUITMENT_WA_HREF, ROLE_SLUG, pickCareersUtm, type RoleState } from "@/lib/careers/content";
import { careersEvent } from "@/lib/careers/analytics";

export const CAREERS_BTN =
  "inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-[color:var(--antique-gold)] px-6 py-3 text-sm font-semibold tracking-wide text-[color:var(--careers-ink)] transition-colors hover:bg-[color:var(--careers-ivory)] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[color:var(--careers-ivory)]";
export const CAREERS_BTN_GHOST =
  "inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-[color:var(--careers-ivory)]/60 px-6 py-3 text-sm font-semibold tracking-wide text-[color:var(--careers-ivory)] transition-colors hover:bg-[color:var(--careers-ivory)]/10 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[color:var(--antique-gold)]";

/** Current page's allowed campaign labels, carried in memory via the link URL only. */
export function useCareersUtm() {
  return useRouterState({ select: (s) => pickCareersUtm(s.location.search as Record<string, unknown>) });
}

export function ApplyLink({ className = CAREERS_BTN, children = "Apply to Teach", location }: { className?: string; children?: ReactNode; location: string }) {
  const utm = useCareersUtm();
  return (
    <Link to="/careers/apply" search={{ role: ROLE_SLUG, ...utm }} className={className} data-recruitment data-cta-location={location}>
      {children}
    </Link>
  );
}

export function RecruitmentWhatsApp({ className = CAREERS_BTN_GHOST, location, label = "Ask a question on WhatsApp" }: { className?: string; location: string; label?: string }) {
  return (
    <a
      href={RECRUITMENT_WA_HREF}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
      data-recruitment
      onClick={() => careersEvent("recruitment_whatsapp_click", { cta_location: location })}
    >
      <MessageCircle className="h-4 w-4" aria-hidden="true" /> {label}
    </a>
  );
}

export function roleIsOpen(r: RoleState) { return r.status === "open"; }

export function RoleStatusNotice({ role }: { role: RoleState }) {
  if (role.status === "open") return null;
  const msg = role.status === "paused"
    ? "Applications are paused for now. Please check back soon or ask us on WhatsApp."
    : role.status === "closed"
      ? "Applications for this role are currently closed."
      : "We could not confirm whether applications are open right now. You can still read the role details.";
  return (
    <p role="status" className="rounded-xl border border-[color:var(--antique-gold)]/50 bg-[color:var(--pine-deep)] px-4 py-3 text-sm text-[color:var(--careers-ivory)]">
      {msg}
    </p>
  );
}

export function Section({ id, title, eyebrow, children, tone = "ivory" }: { id?: string; title: string; eyebrow?: string; children: ReactNode; tone?: "ivory" | "pine" }) {
  const pine = tone === "pine";
  return (
    <section id={id} className={pine ? "bg-[color:var(--pine-deep)] text-[color:var(--careers-ivory)]" : "bg-[color:var(--careers-ivory)] text-[color:var(--careers-ink)]"}>
      <div className="mx-auto max-w-5xl px-5 py-14 sm:px-8 sm:py-20">
        {eyebrow && <p className={`text-xs font-semibold uppercase tracking-[0.2em] ${pine ? "text-[color:var(--antique-gold)]" : "text-[color:var(--pine)]"}`}>{eyebrow}</p>}
        <h2 className="mt-2 font-display text-3xl leading-tight sm:text-4xl">{title}</h2>
        <div className="mt-6 text-base leading-relaxed">{children}</div>
      </div>
    </section>
  );
}
