import { Link } from "@tanstack/react-router";
import { MapPin, Globe2 } from "lucide-react";
import { STUDIO_LIST } from "@/lib/facts";

/**
 * Concise, answer-style introduction directly under the hero.
 * Purpose: make local (Hai Duong urban area) intent unmistakable to both
 * readers and search engines, with the live-online pathway as a clear second.
 * Plain visible text + contextual internal links — no hidden or duplicated copy.
 */
export function LocalIntro() {
  return (
    <section className="section-tight" aria-labelledby="local-intro-heading">
      <div className="container-luxe">
        <div className="glass-luxe mx-auto max-w-4xl rounded-[2rem] border border-[color:var(--gold)]/25 p-6 md:p-9">
          <h2
            id="local-intro-heading"
            className="font-display leading-[1.15]"
            style={{ fontSize: "clamp(1.25rem, 2.4vw, 1.9rem)" }}
          >
            Yoga studios in the Hai Duong area
          </h2>

          <p className="mt-4 text-sm md:text-base leading-relaxed text-foreground/90">
            Join us in Hai Phong, Vietnam. Both studios welcome beginners. Choose the branch closest to you and ask about this week’s classes.
          </p>

          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {STUDIO_LIST.map((s) => (
              <li key={s.id} className="glass-soft flex items-start gap-3 rounded-2xl p-4">
                <MapPin className="mt-0.5 h-4 w-4 flex-shrink-0 text-[color:var(--gold)]" />
                <div>
                  <p className="text-sm font-medium text-foreground">{s.name}</p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{s.full}</p>
                  <a
                    href={s.googleMaps}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-block text-xs text-[color:var(--gold)] hover:underline"
                  >
                    View on Google Maps →
                  </a>
                </div>
              </li>
            ))}
          </ul>

          <p className="mt-6 flex flex-wrap items-center gap-2 text-sm leading-relaxed text-foreground/85">
            <Globe2 className="h-4 w-4 flex-shrink-0 text-[color:var(--gold)]" />
            <span>
              <Link to="/contact" hash="consultation" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
                Ask about studio classes
              </Link>
              {" · "}
              <Link to="/vi/yoga-hai-duong" hash="lich-lop" lang="vi" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
                Lịch học tại Hải Dương
              </Link>
              {" · "}
              <Link to="/yoga-for-beginners" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
                New to yoga?
              </Link>
            </span>
          </p>
        </div>
      </div>
    </section>
  );
}
