import { Link } from "@tanstack/react-router";
import { ArrowRight, User, Users, MapPin, Heart, Home, Briefcase, Baby } from "lucide-react";
import { ONLINE_CLASS } from "@/lib/facts/online-class";
import { STUDIO_HOURS } from "@/lib/facts/locations";

/**
 * Online formats directly under the hero (worldwide-first), then the
 * Corporate / Kids / Hai Duong studio paths. Private 1-on-1 stays the
 * flagship. Verified facts only — no expiring prices, no invented availability.
 */
const card =
  "group flex flex-col border-t border-border py-5 transition-colors hover:border-primary";
const more =
  "mt-auto pt-4 inline-flex items-center gap-2 text-sm font-bold text-primary group-hover:underline underline-offset-4";

export function PrimaryPaths() {
  return (
    <section
      id="online-formats"
      className="section-tight scroll-mt-24"
      aria-labelledby="primary-paths-heading"
    >
      <div className="container-luxe">
        <p className="eyebrow">
          <span className="h-px w-10 bg-[color:var(--gold)]" />
          Online formats
        </p>
        <h2
          id="primary-paths-heading"
          className="mt-4 font-display leading-[1.12]"
          style={{ fontSize: "clamp(1.5rem, 3vw, 2.4rem)" }}
        >
          Who will you practise with?
        </h2>

        <div className="mt-6 grid gap-x-8 gap-y-2 sm:grid-cols-2 lg:grid-cols-4">
          <Link to="/private-online-yoga" data-cta-location="home_path_private" className={card}>
            <User className="h-5 w-5 text-[color:var(--gold)]" />
            <h3 className="mt-4 font-display text-2xl leading-tight">Private 1-on-1 Online Yoga</h3>
            <p className="mt-3 text-sm leading-relaxed text-foreground/85">
              Spend {ONLINE_CLASS.durationMinutes} minutes with one teacher. Choose a time and tell
              us what you’d like to work on in your free demo.
            </p>
            <span className={more}>
              Explore private classes <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Link>

          <Link
            to="/online-yoga-classes"
            data-cta-location="home_path_online_group"
            className={card}
          >
            <Users className="h-5 w-5 text-[color:var(--gold)]" />
            <h3 className="mt-4 font-display text-2xl leading-tight">Live Online Group Yoga</h3>
            <p className="mt-3 text-sm leading-relaxed text-foreground/80">
              {ONLINE_CLASS.durationMinutes} minutes in English, up to {ONLINE_CLASS.maxGroupSize}{" "}
              students and live feedback. Try one class free, then choose two or four days a week.
            </p>
            <span className={more}>
              See group classes <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Link>

          <Link to="/online-couples-yoga" data-cta-location="home_path_couples" className={card}>
            <Heart className="h-5 w-5 text-[color:var(--gold)]" />
            <h3 className="mt-4 font-display text-2xl leading-tight">Online Couples Yoga</h3>
            <p className="mt-3 text-sm leading-relaxed text-foreground/80">
              Practise with a partner or a friend. One teacher guides both of you in a private
              class.
            </p>
            <span className={more}>
              Yoga for two <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Link>

          <Link to="/online-family-yoga" data-cta-location="home_path_family" className={card}>
            <Home className="h-5 w-5 text-[color:var(--gold)]" />
            <h3 className="mt-4 font-display text-2xl leading-tight">Online Family Yoga</h3>
            <p className="mt-3 text-sm leading-relaxed text-foreground/80">
              Join as a family of three or four. Children practise alongside a parent in your
              private session.
            </p>
            <span className={more}>
              Family yoga <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Link>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <Link
            to="/corporate"
            data-cta-location="home_path_corporate"
            className="glass-soft flex items-start gap-3 rounded-2xl border border-white/10 p-4"
          >
            <Briefcase className="mt-0.5 h-4 w-4 shrink-0 text-[color:var(--gold)]" />
            <span className="text-sm leading-snug">
              <strong className="font-medium">Corporate Yoga</strong>
              <br />
              <span className="text-foreground/75">
                Workplace wellbeing sessions — enquire for your team.
              </span>
            </span>
          </Link>
          <Link
            to="/online-family-yoga"
            data-cta-location="home_path_kids"
            className="glass-soft flex items-start gap-3 rounded-2xl border border-white/10 p-4"
          >
            <Baby className="mt-0.5 h-4 w-4 shrink-0 text-[color:var(--gold)]" />
            <span className="text-sm leading-snug">
              <strong className="font-medium">Kids Yoga with a Parent</strong>
              <br />
              <span className="text-foreground/75">
                Children practise alongside a participating adult.
              </span>
            </span>
          </Link>
          <Link
            to="/programs"
            data-cta-location="home_path_studio"
            className="glass-soft flex items-start gap-3 rounded-2xl border border-white/10 p-4"
          >
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[color:var(--gold)]" />
            <span className="text-sm leading-snug">
              <strong className="font-medium">Hai Duong Studio Classes</strong>
              <br />
              <span className="text-foreground/75">
                Two in-person studios · {STUDIO_HOURS.label}
              </span>
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}
