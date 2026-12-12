import { waHref } from "@/lib/wa";
import { Link } from "@tanstack/react-router";
import { motion, useScroll, useTransform, AnimatePresence } from "framer-motion";
import gsap from "gsap";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { ArrowRight, MessageCircle } from "lucide-react";
import heroVideo from "@/assets/hero-meditation.mp4.asset.json";
import { useLang } from "@/lib/language";
import { SOCIAL } from "@/lib/social";

// AmbientCanvas (three.js) is the largest non-critical chunk; only load it on
// desktop, after first paint. Mobile users never download or execute it.
const AmbientCanvas = lazy(() =>
  import("@/components/site/AmbientCanvas").then((m) => ({ default: m.AmbientCanvas })),
);

const WHATSAPP_URL = waHref("general");

const QUOTES = [
  { q: "Yoga is the journey of the self, through the self, to the self.", a: "Bhagavad Gita" },
  { q: "Yoga does not just change the way we see things. It transforms the person who sees.", a: "B.K.S. Iyengar" },
  { q: "Stillness is where creativity and solutions are found.", a: "Patanjali" },
  { q: "When you inhale, you are taking the strength from God. When you exhale, it represents the service you give.", a: "B.K.S. Iyengar" },
];

// Precomputed, rounded sacred-geometry coordinates. Kept as literals so SSR and
// client render byte-identical markup (Math.cos/sin drifted at the last decimal).
const GEO_CIRCLES = [60, 80, 100, 120, 140, 160, 180, 200, 220, 240, 260, 280] as const;
const GEO_LINES = [
  { k: 0, x: 580.0, y: 300.0 },
  { k: 1, x: 570.459, y: 372.469 },
  { k: 2, x: 542.487, y: 440.0 },
  { k: 3, x: 497.99, y: 497.99 },
  { k: 4, x: 440.0, y: 542.487 },
  { k: 5, x: 372.469, y: 570.459 },
  { k: 6, x: 300.0, y: 580.0 },
  { k: 7, x: 227.531, y: 570.459 },
  { k: 8, x: 160.0, y: 542.487 },
  { k: 9, x: 102.01, y: 497.99 },
  { k: 10, x: 57.513, y: 440.0 },
  { k: 11, x: 29.541, y: 372.469 },
  { k: 12, x: 20.0, y: 300.0 },
  { k: 13, x: 29.541, y: 227.531 },
  { k: 14, x: 57.513, y: 160.0 },
  { k: 15, x: 102.01, y: 102.01 },
  { k: 16, x: 160.0, y: 57.513 },
  { k: 17, x: 227.531, y: 29.541 },
  { k: 18, x: 300.0, y: 20.0 },
  { k: 19, x: 372.469, y: 29.541 },
  { k: 20, x: 440.0, y: 57.513 },
  { k: 21, x: 497.99, y: 102.01 },
  { k: 22, x: 542.487, y: 160.0 },
  { k: 23, x: 570.459, y: 227.531 },
] as const;


function isConstrainedConnection(): boolean {
  if (typeof navigator === "undefined") return false;
  // @ts-expect-error - NetworkInformation API
  const conn = navigator.connection;
  if (!conn) return false;
  return Boolean(
    conn.saveData ||
    conn.effectiveType === "slow-2g" ||
    conn.effectiveType === "2g" ||
    conn.effectiveType === "3g"
  );
}

function isVideoEligible(): boolean {
  if (typeof window === "undefined") return false;
  const isWide = window.matchMedia("(min-width: 1024px)").matches;
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!isWide || prefersReduced) return false;
  return !isConstrainedConnection();
}

function useIsDesktop() {
  const [isDesktop, set] = useState(false);
  useEffect(() => {
    const mqWidth = window.matchMedia("(min-width: 1024px)");
    const mqMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => set(mqWidth.matches && !mqMotion.matches);
    update();
    mqWidth.addEventListener?.("change", update);
    mqMotion.addEventListener?.("change", update);
    return () => {
      mqWidth.removeEventListener?.("change", update);
      mqMotion.removeEventListener?.("change", update);
    };
  }, []);
  return isDesktop;
}

export function Hero() {
  const rootRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const rvfcRef = useRef<number | null>(null);
  const { t } = useLang();
  const isDesktop = useIsDesktop();
  const { scrollYProgress } = useScroll({ target: rootRef, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [0, 120]);
  const scale = useTransform(scrollYProgress, [0, 1], [1, 1.08]);

  const [qIdx, setQIdx] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const [videoSrc, setVideoSrc] = useState<string | null>(null);
  const [videoReady, setVideoReady] = useState(false);
  const [showCanvas, setShowCanvas] = useState(false);
  const [canvasInView, setCanvasInView] = useState(true);

  // Essential heading, body, and CTA entrance:
  // Text is naturally 100% visible on initial paint / SSR so FCP & LCP elementRenderDelay is 0ms.
  // When motion is enabled, apply a subtle entrance translation without hiding initial opacity.
  useEffect(() => {
    if (!contentRef.current) return;
    const isWide = window.matchMedia("(min-width: 1024px)").matches;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!isWide || reducedMotion) {
      return;
    }
    const ctx = gsap.context(() => {
      gsap.from(".hero-reveal", {
        y: 16,
        duration: 0.85,
        stagger: 0.08,
        ease: "power2.out",
      });
    }, contentRef);
    return () => ctx.revert();
  }, []);

  // Defer AmbientCanvas (three.js WebGL) until browser idle AFTER window load event,
  // cancel on eligibility loss, unmount on mobile/reduced-motion, and pause when offscreen or hidden.
  useEffect(() => {
    if (typeof window === "undefined") return;

    let idleId: number | undefined;
    let timerId: number | undefined;
    let isCancelled = false;

    const cancelPending = () => {
      isCancelled = true;
      if (idleId !== undefined && "cancelIdleCallback" in window) {
        window.cancelIdleCallback(idleId);
        idleId = undefined;
      }
      if (timerId !== undefined) {
        window.clearTimeout(timerId);
        timerId = undefined;
      }
    };

    const scheduleMount = () => {
      cancelPending();
      if (!isVideoEligible()) {
        setShowCanvas(false);
        return;
      }
      isCancelled = false;

      const executeMount = () => {
        if (isCancelled || !isVideoEligible()) return;
        setShowCanvas(true);
      };

      if (typeof window.requestIdleCallback === "function") {
        idleId = window.requestIdleCallback(executeMount, { timeout: 3000 });
      } else {
        timerId = window.setTimeout(executeMount, 1500);
      }
    };

    const onWindowLoaded = () => {
      scheduleMount();
    };

    if (document.readyState === "complete") {
      scheduleMount();
    } else {
      window.addEventListener("load", onWindowLoaded, { once: true });
    }

    // React to viewport, reduced-motion, or connection changes
    const mqWidth = window.matchMedia("(min-width: 1024px)");
    const mqMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onEligibilityChange = () => {
      if (!isVideoEligible()) {
        cancelPending();
        setShowCanvas(false);
      } else if (!showCanvas) {
        scheduleMount();
      }
    };
    mqWidth.addEventListener?.("change", onEligibilityChange);
    mqMotion.addEventListener?.("change", onEligibilityChange);

    // Track intersection and document visibility to pause R3F frameloop
    let isIntersecting = true;
    const updateInView = () => {
      const isVisible = typeof document !== "undefined" ? document.visibilityState === "visible" : true;
      setCanvasInView(isIntersecting && isVisible);
    };

    let observer: IntersectionObserver | undefined;
    if (rootRef.current && "IntersectionObserver" in window) {
      observer = new IntersectionObserver(([entry]) => {
        isIntersecting = entry.isIntersecting;
        updateInView();
      }, { threshold: 0.05 });
      observer.observe(rootRef.current);
    }

    const onVisibilityChange = () => {
      updateInView();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      cancelPending();
      window.removeEventListener("load", onWindowLoaded);
      mqWidth.removeEventListener?.("change", onEligibilityChange);
      mqMotion.removeEventListener?.("change", onEligibilityChange);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      observer?.disconnect();
    };
  }, []);

  // Explicit hero video loading policy & guard lifecycle:
  // - Retain poster-only on mobile (<1024px), reduced-motion, save-data, or slow-2g/2g/3g connections
  // - On desktop, defer video attachment until browser idle after load event to reduce competition with initial render
  // - Pending callbacks are canceled immediately on connection degradation, viewport resize, or reduced-motion
  // - Callbacks re-verify isVideoEligible() at execution time to guard against race conditions
  useEffect(() => {
    if (typeof window === "undefined") return;

    let idleId: number | undefined;
    let timeoutId: number | undefined;
    let isCancelled = false;

    const cancelPendingWork = () => {
      isCancelled = true;
      if (idleId !== undefined && "cancelIdleCallback" in window) {
        window.cancelIdleCallback(idleId);
        idleId = undefined;
      }
      if (timeoutId !== undefined) {
        window.clearTimeout(timeoutId);
        timeoutId = undefined;
      }
    };

    const cancelFrameCallback = () => {
      if (videoRef.current && rvfcRef.current !== null && "cancelVideoFrameCallback" in videoRef.current) {
        videoRef.current.cancelVideoFrameCallback(rvfcRef.current);
      }
      rvfcRef.current = null;
    };

    const detachVideo = () => {
      cancelPendingWork();
      cancelFrameCallback();
      if (videoRef.current) {
        try { videoRef.current.pause(); } catch {}
      }
      setVideoSrc(null);
      setVideoReady(false);
    };

    const executeAttachment = () => {
      if (isCancelled || !isVideoEligible()) {
        detachVideo();
        return;
      }
      setVideoSrc(heroVideo.url);
    };

    const scheduleAttachment = () => {
      cancelPendingWork();
      isCancelled = false;

      if (!isVideoEligible()) {
        detachVideo();
        return;
      }

      if (typeof window.requestIdleCallback === "function") {
        idleId = window.requestIdleCallback(() => {
          idleId = undefined;
          executeAttachment();
        }, { timeout: 3500 });
      } else {
        timeoutId = window.setTimeout(() => {
          timeoutId = undefined;
          executeAttachment();
        }, 2000);
      }
    };

    if (isVideoEligible()) {
      if (document.readyState === "complete") {
        scheduleAttachment();
      } else {
        window.addEventListener("load", scheduleAttachment, { once: true });
      }
    } else {
      detachVideo();
    }

    const mqWidth = window.matchMedia("(min-width: 1024px)");
    const mqMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    // @ts-expect-error - NetworkInformation API
    const conn = navigator.connection;

    const onConditionChange = () => {
      if (isVideoEligible()) {
        if (!videoSrc && idleId === undefined && timeoutId === undefined) {
          scheduleAttachment();
        }
      } else {
        detachVideo();
      }
    };

    mqWidth.addEventListener?.("change", onConditionChange);
    mqMotion.addEventListener?.("change", onConditionChange);
    conn?.addEventListener?.("change", onConditionChange);

    return () => {
      window.removeEventListener("load", scheduleAttachment);
      mqWidth.removeEventListener?.("change", onConditionChange);
      mqMotion.removeEventListener?.("change", onConditionChange);
      conn?.removeEventListener?.("change", onConditionChange);
      detachVideo();
    };
  }, [isDesktop]);

  // Rotate quotes — desktop only (mobile saves the timer + re-renders).
  useEffect(() => {
    if (!isDesktop) return;
    const id = window.setInterval(() => setQIdx((i) => (i + 1) % QUOTES.length), 8000);
    return () => window.clearInterval(id);
  }, [isDesktop]);

  useEffect(() => {
    const onScroll = () => { if (window.scrollY > 40) setScrolled(true); };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Seamless loop once the video element has its src.
  useEffect(() => {
    const v = videoRef.current;
    if (!v || !videoSrc) return;
    v.loop = true;
    v.muted = true;
    v.playsInline = true;
    v.playbackRate = 0.95;
    const onEnded = () => { try { v.currentTime = 0; v.play().catch(() => {}); } catch {} };
    v.addEventListener("ended", onEnded);
    v.play().catch(() => {});
    return () => v.removeEventListener("ended", onEnded);
  }, [videoSrc]);

  const onVideoPlaying = () => {
    const v = videoRef.current;
    if (v && "requestVideoFrameCallback" in v) {
      rvfcRef.current = v.requestVideoFrameCallback(() => {
        rvfcRef.current = null;
        if (videoRef.current === v && isVideoEligible()) {
          setVideoReady(true);
        }
      });
    } else {
      setVideoReady(true);
    }
  };

  return (
    <section ref={rootRef} className="relative overflow-hidden" style={{ minHeight: "100svh", paddingTop: "var(--hdr-h,72px)" }}>
      <motion.div style={{ y, scale }} className="absolute inset-0">
        {/* Luxury dark gradient foundation */}
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 20% 30%, color-mix(in oklab, var(--gold) 12%, transparent), transparent 55%), radial-gradient(circle at 80% 70%, color-mix(in oklab, var(--gold-soft) 10%, transparent), transparent 60%), linear-gradient(180deg, color-mix(in oklab, var(--onyx) 96%, black), color-mix(in oklab, var(--onyx) 100%, black))",
          }}
        />

        {/* Genuine lightweight static poster extracted from authentic hero video frame */}
        <picture>
          <source media="(max-width: 768px)" srcSet="/assets/hero/hero-meditation-poster-720.webp" type="image/webp" />
          <source srcSet="/assets/hero/hero-meditation-poster-1280.webp" type="image/webp" />
          <img
            src="/assets/hero/hero-meditation-poster-1280.jpg"
            alt=""
            aria-hidden
            width={1280}
            height={720}
            loading="eager"
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover"
          />
        </picture>

        {videoSrc && (
          <video
            ref={videoRef}
            src={videoSrc}
            poster="/assets/hero/hero-meditation-poster-1280.webp"
            autoPlay
            muted
            playsInline
            preload="metadata"
            aria-hidden
            className="absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ease-out"
            style={{ opacity: videoReady ? 1 : 0 }}
            onPlaying={onVideoPlaying}
            onError={() => {
              setVideoReady(false);
              setVideoSrc(null);
            }}
          />
        )}
      </motion.div>

      {/* Cinematic overlays */}
      <div className="absolute inset-0 bg-[linear-gradient(180deg,color-mix(in_oklab,var(--onyx)_42%,transparent),color-mix(in_oklab,var(--onyx)_72%,transparent)_55%,color-mix(in_oklab,var(--onyx)_94%,transparent))]" />
      <div className="absolute inset-0 hidden lg:block bg-[linear-gradient(90deg,transparent,transparent_40%,color-mix(in_oklab,var(--onyx)_72%,transparent)_75%,color-mix(in_oklab,var(--onyx)_88%,transparent))]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_30%,color-mix(in_oklab,var(--gold)_12%,transparent),transparent_38%),radial-gradient(circle_at_85%_75%,color-mix(in_oklab,var(--gold-soft)_10%,transparent),transparent_42%)]" />
      <div className="pointer-events-none absolute inset-0 ambient-grid opacity-[0.06]" />

      {/* Sacred geometry — desktop only (heavy on mobile paint) */}
      <div className="pointer-events-none absolute inset-0 hidden lg:grid place-items-center opacity-[0.07]">
        <svg viewBox="0 0 600 600" className="h-[80vmin] w-[80vmin] animate-[spin_120s_linear_infinite]" aria-hidden>
          <g fill="none" stroke="currentColor" strokeWidth="0.6" className="text-primary">
            {GEO_CIRCLES.map((r) => (
              <circle key={r} cx="300" cy="300" r={r} />
            ))}
            {GEO_LINES.map((l) => (
              <line key={l.k} x1="300" y1="300" x2={l.x} y2={l.y} />
            ))}
          </g>
        </svg>
      </div>


      {/* Ambient three.js layer — desktop only, deferred until browser idle after initial paint */}
      {isDesktop && showCanvas && (
        <div className="pointer-events-none absolute inset-0 opacity-60">
          <Suspense fallback={null}><AmbientCanvas inView={canvasInView} /></Suspense>
        </div>
      )}

      <div className="container-luxe relative z-10 grid min-h-[calc(100svh-var(--hdr-h,72px))] lg:grid-cols-[65fr_35fr] items-end lg:items-center py-8 sm:py-12">
        <div className="hidden lg:block" aria-hidden />
        <div ref={contentRef} className="w-full text-center lg:text-left lg:pl-6 xl:pl-10">
          <div className="hero-reveal eyebrow justify-center lg:justify-start">
            <span className="h-px w-10 bg-primary" />
            {t.hero.eyebrow}
          </div>
          <h1 className="mt-5 lg:mx-0" style={{ fontFamily: "var(--font-display, serif)", textShadow: "0 2px 30px color-mix(in oklab, var(--gold) 25%, transparent)", maxWidth: "min(100%, 650px)", marginInline: "auto", lineHeight: 1.05 }}>
            <span className="block" style={{ fontSize: "clamp(1.85rem, 3.4vw, 3.4rem)", lineHeight: 1.05 }}>{t.hero.title[0]}</span>
            <span className="block italic text-gold-gradient mt-1" style={{ fontSize: "clamp(1.85rem, 3.4vw, 3.4rem)", lineHeight: 1.05 }}>{t.hero.title[1]}</span>
            {t.hero.title[2] && <span className="block mt-1" style={{ fontSize: "clamp(1.85rem, 3.4vw, 3.4rem)", lineHeight: 1.05 }}>{t.hero.title[2]}</span>}
          </h1>
          <p className="hero-reveal mt-6 lg:mx-0 leading-relaxed text-muted-foreground" style={{ maxWidth: "min(100%, 560px)", marginInline: "auto", fontSize: "clamp(0.92rem, 1.1vw, 1.05rem)" }}>
            {t.hero.sub}
          </p>

          <div className="hero-reveal mt-7 flex flex-wrap items-center justify-center lg:justify-start gap-3">
            <Link to="/private-online-yoga" hash="private-enquiry" data-cta-location="home_hero_private_demo" className="btn-gold">
              {t.hero.primary} <ArrowRight className="h-4 w-4" />
            </Link>
            <a href="#online-formats" data-cta-location="home_hero_online_formats" className="btn-ghost-gold">
              {t.hero.online}
            </a>
            <a href={WHATSAPP_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-muted-foreground transition-colors hover:text-foreground">
              <MessageCircle className="h-3.5 w-3.5 text-[#25D366]" /> {t.hero.secondary}
            </a>
          </div>


          <div className="hero-reveal mt-6 flex flex-wrap justify-center lg:justify-start gap-2">
            {t.hero.trust.map((item) => (
              <div key={item} className="glass-soft rounded-full px-3 py-1.5 text-[0.55rem] uppercase tracking-[0.24em] text-foreground/88">
                {item}
              </div>
            ))}
          </div>

          {isDesktop && (
            <div className="hero-reveal mt-7 hidden lg:block min-h-[3.5rem]">
              <AnimatePresence mode="wait">
                <motion.blockquote key={qIdx}
                  initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 1.1, ease: "easeOut" }}
                  className="text-[0.72rem] italic text-muted-foreground/85 max-w-sm">
                  "{QUOTES[qIdx].q}"
                  <footer className="not-italic mt-1 text-[0.5rem] uppercase tracking-[0.28em] text-primary/80">— {QUOTES[qIdx].a}</footer>
                </motion.blockquote>
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>

      <AnimatePresence>
        {!scrolled && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.6 }}
            className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 z-10 hidden md:flex flex-col items-center gap-2 text-muted-foreground">
            <span className="text-[0.5rem] uppercase tracking-[0.32em]">Scroll</span>
            <motion.div
              animate={{ scaleY: [0.3, 1, 0.3], opacity: [0.4, 1, 0.4] }}
              transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
              className="h-10 w-px origin-top bg-gradient-to-b from-primary/90 via-primary/40 to-transparent" />
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
