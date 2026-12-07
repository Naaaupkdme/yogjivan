import { useEffect, useState } from "react";
import { ApplyLink, RecruitmentWhatsApp, CAREERS_BTN } from "./ui";

/** Careers-only mobile sticky bar: Apply to Teach + WhatsApp recruitment help. Appears after the hero. */
export function CareersStickyCTA() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const on = () => setShow(window.scrollY > 520);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  if (!show) return null;
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 md:hidden" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
      <div className="mx-3 mb-3 grid grid-cols-2 gap-2 rounded-2xl border border-[color:var(--antique-gold)]/40 bg-[color:var(--pine-deep)] p-2 shadow-lg">
        <ApplyLink location="careers_sticky" className={`${CAREERS_BTN} px-3 text-xs`} />
        <RecruitmentWhatsApp location="careers_sticky" label="WhatsApp help" className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-full border border-[color:var(--careers-ivory)]/50 px-3 text-xs font-semibold text-[color:var(--careers-ivory)] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-[color:var(--antique-gold)]" />
      </div>
    </div>
  );
}
