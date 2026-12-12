import { Link } from "@tanstack/react-router";
import { ArrowRight, User, Users, MapPin, Heart, Home, Briefcase, Baby } from "lucide-react";
import { ONLINE_CLASS } from "@/lib/facts/online-class";
import { TEACHER } from "@/lib/facts/teacher";
import { STUDIO_HOURS } from "@/lib/facts/locations";

/**
 * Online formats directly under the hero (worldwide-first), then the
 * Corporate / Kids / Hai Duong studio paths. Private 1-on-1 stays the
 * flagship. Verified facts only — no expiring prices, no invented availability.
 */
const card =
  "glass-soft group flex flex-col rounded-[1.75rem] border border-white/10 p-6 transition-transform hover:-translate-y-1";
const more =
  "mt-auto pt-6 inline-flex items-center gap-2 text-[0.7rem] uppercase tracking-[0.24em] text-[color:var(--gold)]";

export function PrimaryPaths() {
  return (
    <section id="online-formats" className="section-tight scroll-mt-24" aria-labelledby="primary-paths-heading">
      <div className="container-luxe">
        <p className="eyebrow"><span className="h-px w-10 bg-[color:var(--gold)]" />Online formats</p>
        <h2
          id="primary-paths-heading"
          className="mt-4 font-display leading-[1.12]"
          style={{ fontSize: "clamp(1.5rem, 3vw, 2.4rem)" }}
        >
          Choose how you practise <span className="italic text-gold-gradient">live online</span>
        </h2>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Link
            to="/private-online-yoga"
            data-cta-location="home_path_private"
            className="glass-luxe group relative flex flex-col rounded-[1.75rem] border border-[color:var(--gold)]/40 bg-[color-mix(in_oklab,var(--gold)_8%,var(--onyx))] p-6 transition-transform hover:-translate-y-1"
          >
            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-[color:var(--gold)]/40 px-3 py-1 text-[0.62rem] uppercase tracking-[0.24em] text-[color:var(--gold)]">
              <User className="h-3.5 w-3.5" /> One-to-one
            </span>
            <h3 className="mt-4 font-display text-xl leading-tight">Private 1-on-1 Online Yoga</h3>
            <p className="mt-3 text-sm leading-relaxed text-foreground/85">
              Live {ONLINE_CLASS.durationMinutes}-minute one-to-one sessions with a matched Yog Jivan teacher,
              built around your level, goals and schedule. Free private demo available on request.
            </p>
            <span className={more}>Private 1-on-1 <ArrowRight className="h-3.5 w-3.5" /></span>
          </Link>

          <Link to="/online-yoga-classes" data-cta-location="home_path_online_group" className={card}>
            <Users className="h-5 w-5 text-[color:var(--gold)]" />
            <h3 className="mt-4 font-display text-xl leading-tight">Live Online Group Yoga</h3>
            <p className="mt-3 text-sm leading-relaxed text-foreground/80">
              {ONLINE_CLASS.durationMinutes}-minute video classes with {TEACHER.name}, with up to {ONLINE_CLASS.maxGroupSize} students and live feedback.
            </p>
            <span className={more}>See group classes <ArrowRight className="h-3.5 w-3.5" /></span>
          </Link>

          <Link to="/online-couples-yoga" data-cta-location="home_path_couples" className={card}>
            <Heart className="h-5 w-5 text-[color:var(--gold)]" />
            <h3 className="mt-4 font-display text-xl leading-tight">Online Couples Yoga</h3>
            <p className="mt-3 text-sm leading-relaxed text-foreground/80">
              One private live session for two adults — partners, friends or family — sharing one teacher.
            </p>
            <span className={more}>Yoga for two <ArrowRight className="h-3.5 w-3.5" /></span>
          </Link>

          <Link to="/online-family-yoga" data-cta-location="home_path_family" className={card}>
            <Home className="h-5 w-5 text-[color:var(--gold)]" />
            <h3 className="mt-4 font-display text-xl leading-tight">Online Family Yoga</h3>
            <p className="mt-3 text-sm leading-relaxed text-foreground/80">
              Private live sessions for a household of 3–4, including parent-and-child practice.
            </p>
            <span className={more}>Family yoga <ArrowRight className="h-3.5 w-3.5" /></span>
          </Link>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <Link to="/corporate" data-cta-location="home_path_corporate" className="glass-soft flex items-start gap-3 rounded-2xl border border-white/10 p-4">
            <Briefcase className="mt-0.5 h-4 w-4 shrink-0 text-[color:var(--gold)]" />
            <span className="text-sm leading-snug"><strong className="font-medium">Corporate Yoga</strong><br /><span className="text-foreground/75">Workplace wellbeing sessions — enquire for your team.</span></span>
          </Link>
          <Link to="/online-family-yoga" data-cta-location="home_path_kids" className="glass-soft flex items-start gap-3 rounded-2xl border border-white/10 p-4">
            <Baby className="mt-0.5 h-4 w-4 shrink-0 text-[color:var(--gold)]" />
            <span className="text-sm leading-snug"><strong className="font-medium">Kids Yoga with a Parent</strong><br /><span className="text-foreground/75">Children practise alongside a participating adult.</span></span>
          </Link>
          <Link to="/programs" data-cta-location="home_path_studio" className="glass-soft flex items-start gap-3 rounded-2xl border border-white/10 p-4">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[color:var(--gold)]" />
            <span className="text-sm leading-snug"><strong className="font-medium">Hai Duong Studio Classes</strong><br /><span className="text-foreground/75">Two in-person studios · {STUDIO_HOURS.label}</span></span>
          </Link>
        </div>
      </div>
    </section>
  );
}
