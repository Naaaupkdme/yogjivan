import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { X, Sunrise, ArrowRight } from "lucide-react";

const STORAGE_KEY = "yj_exit_intent_dismissed";

export function ExitIntentModal() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  // Only invite visitors browsing English online classes. Don't interrupt
  // forms, private demos, recruitment, account, consent or regional flows.
  const eligible = ["/", "/online-yoga-classes", "/yoga-for-beginners"].includes(pathname);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const panel = dialog.current;
    if (!eligible || !panel) return;
    try {
      if (localStorage.getItem(STORAGE_KEY) === "1") return;
    } catch {}
    let shown = false;
    const onExit = (e: MouseEvent) => {
      if (shown || e.clientY > 0 || e.relatedTarget || window.scrollY < 120) return;
      if (
        document.body.classList.contains("consent-open") ||
        document.querySelector('dialog[open], [aria-modal="true"]:not(dialog)') ||
        document.activeElement?.closest("form, input, select, textarea, [contenteditable]")
      )
        return;
      if (!panel.isConnected || !panel.showModal) return;
      panel.showModal();
      shown = true;
      try {
        localStorage.setItem(STORAGE_KEY, "1");
      } catch {}
    };
    // Scrolling a touchscreen is not an exit signal.
    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches)
      document.addEventListener("mouseout", onExit);
    return () => {
      document.removeEventListener("mouseout", onExit);
      panel.close();
    };
  }, [eligible, pathname]);

  if (!eligible) return null;
  const close = () => dialog.current?.close();
  return (
    <dialog
      ref={dialog}
      className="yj-invite"
      aria-labelledby="trial-heading"
      aria-describedby="trial-details"
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div>
        <button className="yj-dismiss" type="button" onClick={close} aria-label="Close invitation">
          <X size={21} />
        </button>
        <Sunrise size={36} strokeWidth={1.35} aria-hidden="true" />
        <h2 id="trial-heading">
          Try your first live
          <br />
          <em>group class free</em>
        </h2>
        <p id="trial-details">
          Join up to seven other students for 60 minutes of guided online yoga in English. One free
          class per new student. No card needed.
        </p>
        <Link
          to="/online-yoga-classes"
          hash="schedule"
          onClick={close}
          data-cta-location="exit_group_trial"
          className="btn-gold"
        >
          See local class times <ArrowRight size={17} />
        </Link>
        <button type="button" onClick={close} className="yj-continue">
          Continue exploring
        </button>
      </div>
    </dialog>
  );
}
