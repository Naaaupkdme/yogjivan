import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHero } from "@/components/site/PageHero";
import { About } from "@/components/site/About";
import { masterImages, socialImageMeta } from "@/lib/images";
import { breadcrumbSchema } from "@/lib/schema";
import { Leadership } from "@/components/site/Leadership";
import { sonuSchema } from "@/lib/leadership";
import { hreflangLinks, PAIR_ABOUT } from "@/lib/locale-routes";
import { PRIVATE_ONLINE_PRICING_SUMMARY } from "@/lib/facts/pricing";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About Master Anil & Sonu Ghanghas — Yog Jivan Leadership" },
      { name: "description", content: "Meet Master Anil, founder and lead yoga teacher, and Sonu Ghanghas, co-founder & growth partner working on Yog Jivan’s website, search and enquiry workflows." },
      { property: "og:title", content: "Master Anil & Sonu Ghanghas — Yog Jivan Leadership" },
      { property: "og:description", content: "Meet the people behind Yog Jivan’s teaching and online experience: Master Anil and Sonu Ghanghas." },
      { property: "og:url", content: "https://www.yogjivan.com/about" },
      { property: "og:type", content: "website" },
      ...socialImageMeta(masterImages.founderPortrait),
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "About Master Anil Choudhary — Yog Jivan" },
      { name: "twitter:description", content: "Authentic Indian yoga rooted in tradition, taught in Hai Duong, Vietnam by Master Anil Choudhary." },
    ],
    links: [{ rel: "canonical", href: "https://www.yogjivan.com/about" }, ...hreflangLinks(PAIR_ABOUT)],
    scripts: [{
      type: "application/ld+json",
      children: JSON.stringify(breadcrumbSchema("About", "/about")),
    }, {
      type: "application/ld+json",
      children: JSON.stringify(sonuSchema("en")),
    }],
  }),
  component: AboutPage,
});

const ABOUT_CAPSULE =
  "Master Anil Choudhary is the Founder & Lead Yoga Teacher of Yog Jivan, an authentic Indian yoga school with two studios in the Hai Duong urban area of Hai Phong, Vietnam, and live classes online worldwide. He has taught classical Hatha, Ashtanga, pranayama and meditation for over 12 years, and Yog Jivan has guided 10,000+ students across 20+ countries. He teaches in English, Hindi and Vietnamese, and sets the teaching standard every Yog Jivan teacher follows.";

const ABOUT_FACTS = [
  { label: "Role", text: "Founder & Lead Yoga Teacher, Yog Jivan Sanctuary." },
  { label: "Experience", text: "12+ years teaching authentic Indian yoga, beginning in India." },
  { label: "Tradition taught", text: "Classical Hatha, Ashtanga, pranayama and meditation, adapted for modern lifestyles." },
  { label: "Languages", text: "English, Hindi and Vietnamese." },
  { label: "Where he teaches", text: "Two studios serving the Hai Duong urban area of Hai Phong, Vietnam, and live online worldwide." },
  { label: "Teaching team", text: "Private 1-on-1 sessions are taught by a matched Yog Jivan teacher, generally kept the same for continuity." },
];

function AnswerCapsule() {
  return (
    <section className="section-tight">
      <div className="container-luxe">
        <div className="glass-luxe mx-auto max-w-4xl rounded-[2rem] border border-[color:var(--gold)]/25 p-6 md:p-10">
          <h2 className="sr-only">Who is Master Anil Choudhary?</h2>
          <p className="text-base leading-relaxed text-foreground/90 md:text-lg">{ABOUT_CAPSULE}</p>
          <dl className="mt-6 grid gap-3 border-t border-white/10 pt-6 sm:grid-cols-2">
            {ABOUT_FACTS.map((f) => (
              <div key={f.label} className="glass-soft rounded-2xl p-4">
                <dt className="text-[0.58rem] uppercase tracking-[0.22em] text-[color:var(--gold)]">{f.label}</dt>
                <dd className="mt-1.5 text-sm leading-relaxed text-foreground/90">{f.text}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-5 text-sm leading-relaxed">
            Interested in teaching with us?{" "}
            <Link to="/careers" className="font-semibold underline underline-offset-4">
              Explore careers at Yog Jivan
            </Link>{" "}
            or{" "}
            <Link to="/careers/online-yoga-teacher" className="font-semibold underline underline-offset-4">
              check the online yoga teacher requirements
            </Link>.
          </p>
        </div>
      </div>
    </section>
  );
}

function AboutPage() {
  return (
    <>
      <PageHero eyebrow="The Founder" title="A life devoted to the" accent="path." sub="Master Anil Choudhary brings 12+ years of authentic Indian yoga teaching, careful progression and safety-first guidance — and sets the teaching standard every Yog Jivan teacher follows." image={masterImages.meditationPortrait} />
      <AnswerCapsule />
      <Leadership detailed />
      <About />
      <section className="section-pad-sm">
        <div className="container-luxe">
          <p className="eyebrow"><span className="h-px w-10 bg-[color:var(--gold)]" />Continue exploring</p>
          <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
            <span>See how the practice is structured in our <Link to="/programs" className="text-[color:var(--gold)] hover:underline">yoga programs</Link>,</span>
            <span>or see <Link to="/testimonials" className="text-[color:var(--gold)] hover:underline">our student community and reviews</Link>.</span>
          </div>
        </div>
      </section>
      <section className="section-tight">
        <div className="container-luxe">
          <div className="glass-luxe relative overflow-hidden rounded-[2rem] p-8 text-center md:p-14">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle,color-mix(in_oklab,var(--gold)_16%,transparent),transparent_70%)]" />
            <p className="eyebrow justify-center">Begin Today</p>
            <h2 className="mt-4 text-[clamp(1.9rem,3.8vw,3rem)] leading-tight">Practise the Yog Jivan way.</h2>
            <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
              Start with a private 1-on-1 practice shaped around you, or join a live class. {PRIVATE_ONLINE_PRICING_SUMMARY}
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link to="/private-online-yoga" data-cta-location="about_private_primary" className="btn-gold">See Private 1-on-1 Rates</Link>
              <Link to="/online-yoga-classes" data-cta-location="about_online_secondary" className="btn-ghost-gold">Live Online Group Classes</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}


