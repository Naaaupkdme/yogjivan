import { Link } from "@tanstack/react-router";
import { ArrowRight, MessageCircle } from "lucide-react";
import { useLang } from "@/lib/language";
import { waHref } from "@/lib/wa";

const WHATSAPP_URL = waHref("general");

export function Hero() {
  const { t } = useLang();

  return (
    <section
      aria-labelledby="home-hero-title"
      className="relative isolate overflow-hidden pt-[calc(var(--hdr-h,72px)+1.75rem)] pb-8 sm:pt-[calc(var(--hdr-h,72px)+3.75rem)] sm:pb-12 lg:pb-16"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,color-mix(in_oklab,var(--gold)_14%,transparent),transparent_68%)]" />

      <div className="container-luxe mx-auto max-w-4xl text-center">
        <p className="eyebrow justify-center">
          <span className="h-px w-8 bg-primary" aria-hidden="true" />
          {t.hero.eyebrow}
          <span className="h-px w-8 bg-primary" aria-hidden="true" />
        </p>
        <h1 id="home-hero-title" className="mt-4 font-display text-[clamp(2.2rem,5.5vw,5.4rem)] leading-[1.06] tracking-[-0.025em]">
          {t.hero.title[0]}{" "}
          <span className="block italic text-[color:color-mix(in_oklab,var(--gold)_55%,var(--foreground))]">{t.hero.title[1]}</span>
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-foreground/85 sm:mt-5 sm:text-lg">{t.hero.sub}</p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/private-online-yoga"
            hash="private-enquiry"
            data-cta-location="home_hero_private_demo"
            className="btn-gold text-center"
          >
            {t.hero.primary} <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </Link>
          <a href="#online-formats" data-cta-location="home_hero_online_formats" className="btn-ghost-gold text-center">
            {t.hero.online}
          </a>
        </div>

        <p className="mt-3 text-sm text-muted-foreground">{t.hero.confirmation}</p>
        <a
          href={WHATSAPP_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-1 inline-flex min-h-11 items-center gap-2 text-sm text-foreground/80 underline-offset-4 hover:underline"
        >
          <MessageCircle className="h-4 w-4" aria-hidden="true" /> {t.hero.secondary}
        </a>
      </div>
    </section>
  );
}
