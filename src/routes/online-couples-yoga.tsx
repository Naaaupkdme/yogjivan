import { ProgressSample } from "@/components/site/ProgressSample";
import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { scrollBehavior } from "@/lib/motion";
import { HeroOfferStrip } from "@/components/site/HeroOfferStrip";
import { PageHero } from "@/components/site/PageHero";
import { SharedYogaEnquiryForm } from "@/components/site/SharedYogaEnquiryForm";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { socialImageMeta } from "@/lib/images";
import { breadcrumbSchema, serviceSchema } from "@/lib/schema";
import { waHref } from "@/lib/wa";
import { COUPLES_OFFER, COUPLES_PLANS, SHARED_PRICING_TABLE, sharedPlansFor } from "@/lib/facts/shared-offers";
import { useSharedPhase } from "@/lib/pricing/phase";
import { DecemberOfferNote } from "@/components/site/DecemberOfferNote";
import { Users, Video, Clock, Globe2, ShieldCheck, HeartHandshake, Sparkles, CheckCircle2 } from "lucide-react";

const TITLE = "Online Couples Yoga Classes | Private Yoga for Two | Yog Jivan";
const DESCRIPTION =
  "Live online yoga classes for couples or friends. Share one private teacher, practise at different levels and see the full price for two adults.";
const CANONICAL = "https://www.yogjivan.com/online-couples-yoga";

const FAQS = [
  {
    q: "Do we each need a membership for 12 couples classes?",
    a: "One shared booking covers two people practising together. A 12-session pack gives you 12 dates together. If you want separate lesson times, compare individual private plans before you book.",
  },
  {
    q: "What is couples yoga online?",
    a: "Two adults share one private video class with a teacher. You can be partners, friends or relatives. Each person can practise a different version of the same movement on their own mat.",
  },
  {
    q: "Can we be beginners?",
    a: "Yes. If you are both new, start side by side on separate mats. Ask your teacher to check the camera view before you begin. You can pause separately and neither person needs to support the other’s weight.",
  },
  {
    q: "Do we need to be a couple?",
    a: "No. This is a private session for two adults, including friends, spouses, or family relatives.",
  },
  {
    q: "How do we set up?",
    a: "Put the device sideways and stand at opposite ends of the practice area. Check that both pairs of feet are visible, then sit down and check the view again. If space is tight, tell us before booking.",
  },
  {
    q: "What if one of us is new to yoga?",
    a: "You can do the same sequence at two levels. In a balance, one person might hold a chair while the other practises without support. Your instructor can check both versions on screen.",
  },
  {
    q: "Do we need partner poses or special equipment?",
    a: "Start with clear space to move and a camera that can show both people. Ask the teacher about any equipment for the session. Movements can be guided individually within the same class, with no acrobatic lifts or forced stretches.",
  },
  {
    q: "Can we join from two homes?",
    a: "The standard setup is two mats in the same space sharing one camera. Ask us before booking if you need two locations.",
  },
  {
    q: "How much does online couples yoga cost?",
    a: "A live 60-minute session is US$36 total for two adults (covers both participants — US$18 each). We also offer 6-, 12- and 24-session plans, with current totals (covering both adults) shown in the plans section of this page, as well as custom schedules by enquiry. Both adults share one camera feed and practise together.",
  },
  {
    q: "How are sessions booked and scheduled?",
    a: "Share your preferred times on WhatsApp or through the enquiry form below. We confirm availability and discuss booking details directly.",
  },
];

export const Route = createFileRoute("/online-couples-yoga")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:url", content: CANONICAL },
      { property: "og:type", content: "website" },
      ...socialImageMeta("https://www.yogjivan.com/assets/preview/couples-yoga-1400.webp"),
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESCRIPTION },
    ],
    links: [
      { rel: "canonical", href: CANONICAL },
      {
        rel: "preload",
        as: "image",
        href: "/assets/hero/couples-online-yoga-live-for-two-768.webp",
        type: "image/webp",
        media: "(max-width: 768px)",
      },
      {
        rel: "preload",
        as: "image",
        href: "/assets/hero/couples-online-yoga-live-for-two-1440.webp",
        type: "image/webp",
        media: "(min-width: 769px)",
      },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify(breadcrumbSchema("Couples Yoga", "/online-couples-yoga")),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify(
          serviceSchema({
            name: "Live Online Couples Yoga for Two",
            serviceType: "Private Shared Yoga Session",
            description: DESCRIPTION,
            areaServed: "Worldwide",
            url: "/online-couples-yoga",
          })
        ),
      },
    ],
  }),
  component: CouplesYogaPage,
});

function CouplesYogaPage() {
  const [selectedPlan, setSelectedPlan] = useState<string>("");
  const couplesPlans = sharedPlansFor(COUPLES_PLANS, "couples", useSharedPhase());

  function handleSelectPlan(plan: string) {
    setSelectedPlan(plan);
    const el = document.getElementById("book-session");
    if (el) {
      el.scrollIntoView({ behavior: scrollBehavior() });
      const planSelect = document.getElementById("shared-plan-select") as HTMLSelectElement | null;
      planSelect?.focus();
    }
  }

  return (
    <>
      {/* 1 — FIRST SCREEN: HERO */}
      <PageHero
        eyebrow="Partner & Couples Yoga · Live Online"
        title="Online Couples Yoga Classes for Two"
        sub={`One teacher, two adults and one shared camera. You can use a chair while your partner stands. A single 60-minute class costs US$${SHARED_PRICING_TABLE.couples.singleUSD} total for both of you.`}
        image768="/assets/hero/couples-online-yoga-live-for-two-768.webp"
        image1400="/assets/hero/couples-online-yoga-live-for-two-1440.webp"
        frame16x9
        imageAlt="Illustrative image: two adults seated on yoga mats at home doing a side stretch together while following a teacher on a laptop"
      >
        <div className="mt-5 flex flex-wrap items-center gap-4">
          <a
            href="#book-session"
            onClick={(e) => {
              const el = document.getElementById("book-session");
              if (el) {
                e.preventDefault();
                el.scrollIntoView({ behavior: scrollBehavior() });
                window.history.pushState(null, "", "#book-session");
                const planSelect = document.getElementById("shared-plan-select") as HTMLSelectElement | null;
                planSelect?.focus();
              }
            }}
            data-cta-location="couples_hero"
            className="btn-gold"
          >
            Enquire for two
          </a>
          <a
            href="#couples-plans"
            onClick={(e) => {
              const el = document.getElementById("couples-plans");
              if (el) {
                e.preventDefault();
                el.scrollIntoView({ behavior: scrollBehavior() });
                window.history.pushState(null, "", "#couples-plans");
              }
            }}
            data-cta-location="couples_hero"
            className="btn-ghost-gold"
          >
            See plans and pricing
          </a>
          <a
            href="#how-it-works"
            onClick={(e) => {
              const el = document.getElementById("how-it-works");
              if (el) {
                e.preventDefault();
                el.scrollIntoView({ behavior: scrollBehavior() });
              }
            }}
            data-cta-location="couples_hero"
            className="text-xs text-[color:var(--gold)] hover:underline inline-flex items-center gap-1 self-center"
          >
            See how the session works &rarr;
          </a>
        </div>
        <div className="mt-5"><HeroOfferStrip variant="couples" /></div>
        <p className="mt-3 text-xs font-semibold text-foreground/90">
          Every session is led by an experienced, certified Yog Jivan yoga teacher. Friends, partners and household pairs welcome.
        </p>
        <a className="yj-example-jump" href="#progress-sample">See a sample progress report <span aria-hidden="true">↓</span></a>
      </PageHero>
      <ProgressSample page="couples" />

      {/* 2 — SECOND SWIPE: DIFFERENT LEVELS? YOU CAN STILL PRACTISE TOGETHER */}
      <section id="how-it-works" className="section-pad border-b border-border/40 bg-card/20">
        <div className="container-luxe">
          <div className="mx-auto max-w-3xl text-center">
            <p className="eyebrow justify-center">
              <span className="h-px w-10 bg-[color:var(--gold)]" />
              Shared Practice
              <span className="h-px w-10 bg-[color:var(--gold)]" />
            </p>
            <h2 className="mt-3 font-display text-2xl font-bold text-foreground md:text-3xl">
              Different levels? You can still practise together.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground md:text-base">
              Start with the same guided warm-up. If one person is newer, the teacher can give each of you a version of the same movement. Your teacher provides live visual cues when both participants are in view. A partner can be a friend, spouse or another adult.
            </p>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-3">
            <div className="glass-luxe rounded-2xl p-6 border border-white/10 text-left">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[color:var(--gold)]/15 text-[color:var(--gold)]">
                <Users className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-semibold text-foreground text-base">One session together</h3>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                Share a dedicated practice time and one experienced teacher from the comfort and privacy of your home.
              </p>
            </div>

            <div className="glass-luxe rounded-2xl p-6 border border-white/10 text-left">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[color:var(--gold)]/15 text-[color:var(--gold)]">
                <HeartHandshake className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-semibold text-foreground text-base">Options for each person</h3>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                Your teacher provides dual-track cues and variations so beginners and experienced practitioners both thrive safely.
              </p>
            </div>

            <div className="glass-luxe rounded-2xl p-6 border border-white/10 text-left">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[color:var(--gold)]/15 text-[color:var(--gold)]">
                <Video className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-semibold text-foreground text-base">Guidance in real time</h3>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                Live, two-way video where your teacher observes both mats continuously and provides real-time verbal alignment cues.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2B — FRIENDS YOGA SUBSECTION */}
      <section id="friends-yoga" className="section-pad-sm border-b border-border/40 bg-card/10">
        <div className="container-luxe">
          <div className="mx-auto max-w-3xl rounded-2xl border border-[color:var(--gold)]/30 bg-white/[0.02] p-6 text-center md:p-8">
            <p className="eyebrow justify-center"><span className="h-px w-10 bg-[color:var(--gold)]" />Yoga With A Friend<span className="h-px w-10 bg-[color:var(--gold)]" /></p>
            <h2 className="mt-2 font-display text-2xl font-bold text-foreground md:text-3xl">
              Book a private online yoga session with a friend
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground md:text-base">
              Book a private online yoga session with a friend. One teacher guides both adults and can offer a different version of the same movement to each person. A partner can be a friend, spouse or another adult.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
              <button
                type="button"
                onClick={() => {
                  const el = document.getElementById("book-session");
                  el?.scrollIntoView({ behavior: scrollBehavior() });
                }}
                className="btn-gold"
              >
                Enquire for two friends
              </button>
              <Link
                to="/blog/$slug"
                params={{ slug: "online-yoga-for-two-camera-setup" }}
                className="btn-ghost-gold"
              >
                Read two-person setup guide
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 3 — WHAT HAPPENS IN YOUR FIRST SESSION */}
      <section className="section-pad border-b border-border/40">
        <div className="container-luxe">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
            <div>
              <p className="eyebrow">
                <span className="h-px w-10 bg-[color:var(--gold)]" />
                First Session Walkthrough
              </p>
              <h2 className="mt-3 font-display text-2xl font-bold text-foreground md:text-3xl">
                What happens in your first session?
              </h2>
              <div className="mt-6 space-y-4 text-sm leading-relaxed text-muted-foreground md:text-base">
                <p>
                  Tell your teacher about your experience and goals. Lay two mats side by side where both people fit in one camera frame, standing and lying down. Start with an easy warm-up. Your teacher can offer a gentler or stronger version of the same movement to each person.
                </p>
                <p>
                  Sessions focus on authentic, grounded yoga practice side by side. No acrobatic partner lifts, forced stretches, or awkward partner gymnastics are required.
                </p>
              </div>

              <div className="mt-6 space-y-3">
                {COUPLES_OFFER.keyPoints.map((point) => (
                  <div key={point} className="flex items-start gap-2.5 text-sm text-foreground/90">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[color:var(--gold)]" />
                    <span>{point}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-border/60 bg-card/40 p-6 md:p-8 overflow-hidden">
              <div className="overflow-hidden rounded-xl border border-[color:var(--gold)]/20 shadow-md mb-6 aspect-[3/2] bg-muted/20">
                <picture>
                  <source
                    media="(max-width: 768px)"
                    srcSet="/assets/preview/couples-friends-seated-session-mobile.webp"
                    type="image/webp"
                    width={768}
                    height={512}
                  />
                  <source
                    media="(min-width: 769px)"
                    srcSet="/assets/preview/couples-friends-seated-session-desktop.webp"
                    type="image/webp"
                    width={1440}
                    height={960}
                  />
                  <img
                    src="/assets/preview/couples-friends-seated-session-desktop.webp"
                    alt="Two adults seated on yoga mats in front of a laptop for an online yoga consultation"
                    width={1440}
                    height={960}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                </picture>
              </div>
              <h3 className="text-lg font-semibold text-foreground">Camera & Room Setup for Two</h3>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                Setting up for two is simple with household gear. For step-by-step instructions, see our{" "}
                <Link to="/blog/$slug" params={{ slug: "online-yoga-for-two-camera-setup" }} className="text-[color:var(--gold)] hover:underline">
                  online yoga camera setup guide for two at home
                </Link>. For a first session, see{" "}
                <Link to="/blog/$slug" params={{ slug: "partner-yoga-poses-for-two-beginners" }} className="font-semibold underline underline-offset-4">
                  three partner yoga poses you can try side by side
                </Link>
                .
              </p>
              <ul className="mt-4 space-y-2.5 text-xs text-foreground/80">
                <li className="flex items-start gap-2">
                  <span className="font-semibold text-[color:var(--gold)]">•</span>
                  <span><strong>Device distance:</strong> Place laptop or tablet 2.5 to 3 metres back so both mats are visible in landscape orientation.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-semibold text-[color:var(--gold)]">•</span>
                  <span><strong>Mat placement:</strong> Position mats side by side with roughly 0.5m between them for arm movement.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-semibold text-[color:var(--gold)]">•</span>
                  <span><strong>Lighting:</strong> Keep window or room light in front of you so your teacher can see alignment clearly.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-semibold text-[color:var(--gold)]">•</span>
                  <span><strong>Shared screen & single total price:</strong> Both adults practise together on one camera feed; the US$36 session rate covers both participants.</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 4 — COMPARE ONLINE COUPLES YOGA PLANS */}
      <section id="couples-plans" className="section-pad-sm relative isolate scroll-mt-24">
        <div className="container-luxe">
          <p className="eyebrow"><span className="h-px w-10 bg-[color:var(--gold)]" />Session plans & pricing</p>
          <h2 className="mt-4 font-display leading-[1.15]" style={{ fontSize: "clamp(1.5rem, 3vw, 2.3rem)" }}>
            Compare online couples yoga plans
          </h2>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-foreground/80 md:text-base">
            Book one live session for two, choose a multi-session plan, or ask for a custom schedule.
            Each plan shows the full package total and the effective rate per session for both adults.
          </p>
          <p className="mt-2 text-xs font-semibold text-[color:var(--gold)]">
            Every session is led by an experienced, certified Yog Jivan yoga teacher.
          </p>

          {/* SINGLE SESSION CARD */}
          <div className="mt-6 rounded-2xl border border-[color:var(--gold)]/40 bg-[color-mix(in_oklab,var(--gold)_8%,var(--onyx))] p-5 md:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="inline-block rounded-full bg-[color:var(--gold)]/15 px-3 py-1 text-[0.62rem] font-semibold uppercase tracking-wider text-[color:var(--gold)]">
                  Single Session Rate
                </div>
                <h3 className="mt-2 font-display text-xl text-foreground">
                  Single session for two · US$36 total · 60 minutes
                </h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  Covers both participants (US$18 each). Live 60-minute session on a shared screen with a dedicated teacher.

                </p>
              </div>
              <button
                type="button"
                data-plan-cta="couples-plan-single"
                onClick={() => handleSelectPlan("Single Session")}
                className="btn-gold text-xs shrink-0 self-start sm:self-center"
              >
                Enquire for two &rarr;
              </button>
            </div>
          </div>

          <DecemberOfferNote variant="shared" />

          {/* MULTI-SESSION PACK CARDS */}
          <div className="mt-6 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
            {couplesPlans.map((plan) => (
              <div
                key={plan.id}
                id={plan.id}
                className={`flex flex-col justify-between rounded-[1.75rem] p-6 md:p-8 transition-transform hover:-translate-y-1 ${
                  plan.featured
                    ? "glass-luxe border-2 border-[color:var(--gold)]/60 bg-[color-mix(in_oklab,var(--gold)_8%,var(--onyx))] shadow-[var(--shadow-gold)]"
                    : "glass-soft border border-white/10"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full border border-[color:var(--gold)]/40 bg-[color:var(--gold)]/10 px-3 py-1 text-[0.62rem] uppercase tracking-[0.22em] text-[color:var(--gold)]">
                      {plan.badge}
                    </span>
                    <span className="text-xs text-foreground/70">{plan.duration}</span>
                  </div>
                  <h3 className="mt-4 font-display text-2xl text-foreground">{plan.title}</h3>
                  <div className="mt-1 font-display text-lg text-[color:var(--gold)]">{plan.sessionLabel}</div>
                  <p className="mt-3 text-sm leading-relaxed text-foreground/75">{plan.subtitle}</p>

                  <ul className="mt-6 space-y-2.5 border-t border-white/8 pt-6">
                    {plan.points.map((pt) => (
                      <li key={pt} className="flex items-start gap-2.5 text-sm text-foreground/85">
                        <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[color:var(--gold)]" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-8 border-t border-white/8 pt-6">
                  <div className="text-sm font-semibold text-foreground">{plan.pricing}</div>
                  {plan.effective && <div className="mt-1 text-xs font-medium text-[color:var(--gold)]">{plan.effective}</div>}
                  {plan.comparison && <p className="mt-1 text-[0.7rem] text-muted-foreground">{plan.comparison}</p>}
                  {plan.discountNote && <p className="mt-1 text-[0.7rem] font-medium text-[color:var(--gold)]">{plan.discountNote}</p>}
                  <p className="mt-2 text-xs text-foreground/65">{plan.note}</p>
                  <button
                    type="button"
                    data-plan-cta={plan.id}
                    onClick={() => handleSelectPlan(plan.planValue)}
                    className={`mt-5 w-full justify-center min-h-[44px] ${
                      plan.featured ? "btn-gold" : "btn-ghost-gold"
                    }`}
                  >
                    {plan.cta}
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* PRACTISE ALONE OR TOGETHER STRIP */}
          <div className="mt-8 rounded-2xl border border-white/10 bg-white/[0.02] p-5 text-center">
            <p className="text-xs uppercase tracking-wider text-muted-foreground">Practise alone or together</p>
            <p className="mt-1 text-sm font-medium text-foreground">
              Private solo packages · Two adults US$36 total · Family from US$44 total
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Standard single session reference rates. Every session is led by an experienced, certified Yog Jivan yoga teacher.
            </p>
          </div>

          <div className="mt-6 rounded-xl border border-white/10 bg-white/[0.02] p-4 text-xs text-muted-foreground text-center">
            <span>Practising with a child or a third family member? For 3 or 4 household participants, see </span>
            <Link to="/online-family-yoga" className="text-[color:var(--gold)] hover:underline font-medium">
              Family Yoga for 3 or 4
            </Link>
            <span>.</span>
          </div>

          <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.02] p-4 text-xs text-muted-foreground text-center">
            <span>Planning your first month together? Read our guide on </span>
            <Link to="/blog/$slug" params={{ slug: "planning-online-yoga-together" }} className="text-[color:var(--gold)] hover:underline font-medium">
              how to plan your first month of online yoga together
            </Link>
            <span>.</span>
          </div>
        </div>
      </section>

      {/* 5 — QUESTIONS ABOUT ONLINE COUPLES YOGA */}
      <section className="section-pad border-b border-border/40">
        <div className="container-luxe">
          <div className="mx-auto max-w-3xl">
            <h2 className="text-center font-display text-2xl font-bold tracking-tight text-foreground md:text-3xl">
              Questions about online couples yoga
            </h2>
            <p className="mt-2 text-center text-sm text-muted-foreground">
              Common questions about preparing for and booking private couples yoga online.
            </p>
            <div className="mt-8">
              <Accordion type="single" collapsible className="w-full">
                {FAQS.map((faq, i) => (
                  <AccordionItem key={i} value={`faq-${i}`}>
                    <AccordionTrigger className="text-left text-sm font-medium text-foreground">
                      {faq.q}
                    </AccordionTrigger>
                    <AccordionContent className="text-sm leading-relaxed text-muted-foreground">
                      {faq.a}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
              <Link to="/blog/$slug" params={{ slug: "planning-online-yoga-together" }}
                className="mt-4 inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
                Plan a shared hour and compare costs for two
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 6 — BOOK A SESSION FOR TWO */}
      <section id="book-session" className="section-pad bg-muted/10">
        <div className="container-luxe">
          <div className="mx-auto max-w-2xl">
            <div className="text-center mb-8">
              <h2 className="font-display text-2xl font-bold tracking-tight text-foreground md:text-3xl">
                Book a session for two
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Share your time zone and two preferred times. We’ll confirm teacher availability and the booking details.
              </p>
            </div>

            <SharedYogaEnquiryForm
              initialFormat="couples"
              plan={selectedPlan}
              onPlanChange={setSelectedPlan}
              heading="Enquire About Live Couples Yoga"
              subheading="Share your contact information and two preferred times. We reply with schedule options and confirmation on WhatsApp."
            />

            {/* Cross-linking to Solo and Family Offers */}
            <div className="mt-12 border-t border-border/40 pt-8">
              <h3 className="text-center text-sm font-semibold text-foreground">Looking for a different format?</h3>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Link
                  to="/private-online-yoga"
                  className="glass-luxe flex items-center justify-between rounded-xl p-4 transition hover:border-[color:var(--gold)]/50"
                >
                  <div>
                    <p className="font-semibold text-sm text-foreground">Prefer one-to-one guidance?</p>
                    <p className="text-xs text-muted-foreground">Explore private online yoga</p>
                  </div>
                  <span className="text-xs text-[color:var(--gold)] font-medium">&rarr;</span>
                </Link>
                <Link
                  to="/online-family-yoga"
                  className="glass-luxe flex items-center justify-between rounded-xl p-4 transition hover:border-[color:var(--gold)]/50"
                >
                  <div>
                    <p className="font-semibold text-sm text-foreground">Planning for three or four people?</p>
                    <p className="text-xs text-muted-foreground">See family yoga</p>
                  </div>
                  <span className="text-xs text-[color:var(--gold)] font-medium">&rarr;</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
