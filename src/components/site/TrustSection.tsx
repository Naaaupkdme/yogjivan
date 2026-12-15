import { motion, useInView, useMotionValue, useTransform, animate, useReducedMotion } from "framer-motion";
import { useEffect, useRef, type CSSProperties } from "react";
import { Award, Globe2, Heart, Star, Trophy, Users2 } from "lucide-react";
import { useLang } from "@/lib/language";
import { PUBLIC_TRUST } from "@/lib/facts";
// Background imagery temporarily replaced with luxury onyx + gold gradients.
// New optimized imagery will be wired back through `metric.image` later.

/** Parses a central trust literal such as "10,000+" into { value, suffix }. */
function fromTrust(raw: string): { value: number; suffix?: string } {
  const suffix = raw.replace(/[\d,.\s]/g, "") || undefined;
  return { value: Number(raw.replace(/[^\d.]/g, "")), suffix };
}

type Metric = {
  Icon: typeof Star;
  value: number;
  suffix?: string;
  prefix?: string;
  label: string;
  decimals?: number;
  /** Per-card luxury gradient (ivory base + gold accent). */
  gradient: string;
};

const IVORY_GOLD = (angle: number, accent: string) =>
  `radial-gradient(circle at ${accent}, rgba(212,175,55,0.22), transparent 50%), linear-gradient(${angle}deg, #fffef9 0%, #fff6e1 55%, #e5f1e6 100%)`;

// Only confirmed, supportable metrics. Unsupported figures (95% retention,
// self-reported average rating) removed — see src/lib/facts/trust.ts.
const METRICS: Metric[] = [
  { Icon: Heart, ...fromTrust(PUBLIC_TRUST.yearsTeaching), label: "Years Teaching", gradient: IVORY_GOLD(150, "28% 22%") },
  { Icon: Users2, ...fromTrust(PUBLIC_TRUST.studentsTaught), label: "Students Guided", gradient: IVORY_GOLD(160, "72% 28%") },
  { Icon: Globe2, ...fromTrust(PUBLIC_TRUST.countries), label: "Countries Reached", gradient: IVORY_GOLD(140, "50% 18%") },
  { Icon: Star, value: PUBLIC_TRUST.maxGroupSize, label: "Max Students Per Live Class", gradient: IVORY_GOLD(170, "20% 70%") },
  { Icon: Trophy, value: 2, label: "Studios In Vietnam", gradient: IVORY_GOLD(155, "50% 50%") },
  { Icon: Award, value: 60, label: "Minutes Per Live Session", gradient: IVORY_GOLD(165, "78% 76%") },
];

const PARTICLES = [
  { left: "12%", top: "18%", size: 3, duration: 22, delay: 0 },
  { left: "78%", top: "22%", size: 2, duration: 26, delay: 3 },
  { left: "24%", top: "66%", size: 2.5, duration: 24, delay: 5 },
  { left: "86%", top: "70%", size: 3, duration: 28, delay: 2 },
  { left: "58%", top: "14%", size: 2, duration: 20, delay: 6 },
  { left: "46%", top: "82%", size: 2.5, duration: 30, delay: 4 },
];

function CountUp({ value, decimals = 0, prefix = "", suffix = "" }: { value: number; decimals?: number; prefix?: string; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "40px" });
  // Start directly with the verified factual value to avoid displaying transient false numbers
  const reduce = useReducedMotion();
  const mv = useMotionValue(value);
  const rounded = useTransform(mv, (v) => {
    const formatted = decimals ? v.toFixed(decimals) : Math.round(v).toLocaleString("en-US");
    return `${prefix}${formatted}${suffix}`;
  });

  useEffect(() => {
    if (!inView || reduce) return;
    // Factual limits, durations and studio counts (value <= 60) stay immediately accurate
    if (value <= 60) return;
    // Cumulative metrics (e.g. 10,000+ students) perform a tight, non-misleading count-up
    const startVal = Math.floor(value * 0.75);
    mv.set(startVal);
    const controls = animate(mv, value, {
      duration: 0.7,
      ease: [0.16, 1, 0.3, 1],
    });
    return () => controls.stop();
  }, [inView, value, mv, reduce]);

  return <motion.span ref={ref}>{rounded}</motion.span>;
}

export function TrustSection() {
  const { t } = useLang();

  return (
    <section className="section-tight relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_20%,color-mix(in_oklab,var(--gold)_8%,transparent),transparent_50%)]" />
      <div className="container-luxe relative">
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow justify-center">
            <span className="h-px w-10 bg-primary" />
            {t.trust.eyebrow}
            <span className="h-px w-10 bg-primary" />
          </p>
          <h2 className="trust-section-title mt-4 fluid-title">{t.trust.title}</h2>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
          {METRICS.map((m, idx) => (
            <motion.article
              key={m.label}
              initial={{ opacity: 0.95, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "20px" }}
              transition={{ duration: 0.45, delay: idx * 0.04, ease: "easeOut" }}
              className="trust-card group relative flex min-h-[180px] flex-col items-center justify-center overflow-hidden rounded-2xl p-5 text-center"
              style={{
                maxHeight: 216,
                minHeight: 180,
                ["--trust-bg" as string]: m.gradient,
              } as CSSProperties}
            >
              <div className="trust-card__bg absolute inset-0" />
              <div className="trust-card__overlay absolute inset-0" />
              <div className="trust-card__vignette absolute inset-0" />
              <div className="trust-card__particles absolute inset-0">
                {PARTICLES.map((particle, particleIdx) => (
                  <span
                    key={`${m.label}-${particleIdx}`}
                    className="trust-card__particle"
                    style={{
                      left: particle.left,
                      top: particle.top,
                      width: particle.size,
                      height: particle.size,
                      animationDelay: `${particle.delay + idx * 0.6}s`,
                      animationDuration: `${particle.duration}s`,
                    }}
                  />
                ))}
              </div>
              <div className="trust-card__shimmer absolute inset-y-0 -left-1/2 w-1/2" style={{ animationDelay: `${idx * 1.25}s` }} />

              <div className="relative z-10 flex flex-col items-center">
                <span className="trust-card__icon grid h-11 w-11 place-items-center rounded-full">
                  <m.Icon className="h-5 w-5" strokeWidth={1.5} />
                </span>
                <div className="mt-3 font-display text-4xl leading-none text-gold-gradient md:text-5xl">
                  <CountUp value={m.value} decimals={m.decimals} prefix={m.prefix} suffix={m.suffix} />
                </div>
                <div className="mt-2 h-px w-10 bg-gradient-to-r from-transparent via-[color:var(--gold)] to-transparent" />
                <p className="trust-card__label mt-2 text-[0.78rem] uppercase tracking-[0.18em]">{m.label}</p>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
