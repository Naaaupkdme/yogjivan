import { ProgressSample } from "@/components/site/ProgressSample";
import { waHref } from "@/lib/wa";
import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { hreflangLinks, PAIR_PRIVATE } from "@/lib/locale-routes";
import { scrollBehavior } from "@/lib/motion";
import { HeroOfferStrip } from "@/components/site/HeroOfferStrip";
import { PageHero } from "@/components/site/PageHero";
import { FurtherReading } from "@/components/site/FurtherReading";
import { PrivateYogaEnquiryForm } from "@/components/site/PrivateYogaEnquiryForm";
import type { MouseEvent } from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { masterImages, socialImageMeta } from "@/lib/images";
import { breadcrumbSchema, serviceSchema } from "@/lib/schema";
import { TEAM_MODEL, TEACHING_TEAM } from "@/lib/facts/team";
import { PUBLIC_TRUST } from "@/lib/facts/trust";
import { ONLINE_CLASS } from "@/lib/facts/online-class";
import { CONTACT } from "@/lib/facts/contact";
import {
  formatUSD,
  perSessionUSD,
  PRIVATE_PRICING,
  privatePackagesFor,
  privatePriceAnswer,
  type PrivatePhase,
} from "@/lib/facts/pricing";
import { usePrivatePhase } from "@/lib/pricing/phase";
import { DecemberOfferNote } from "@/components/site/DecemberOfferNote";
import teachingAdjustment from "@/assets/paid/teaching-adjustment.webp.asset.json";
import liveGuidanceFloor from "@/assets/paid/live-guidance-floor.webp.asset.json";

/* ---------------------------------------------------------------------------
   MEDIA SLOTS — replaceable without redesign.
   1) HERO BACKDROP — currently masterImages.studioAdjustment (studio teaching
      attention, NOT presented as an online session). Ideal replacement: a real
      private ONLINE session frame, 16:9 1920x1080 WebP.
   2) LIVE-GUIDANCE DEMO — currently paid/live-guidance-floor.webp, framed as
      "teacher attention in practice" (studio). Replacement target: real private
      online session clip, 16:9 1920x1080, 30-60s MP4/WebM + 1600x900 WebP
      poster. No autoplay background video. No AI/fake people or screenshots.
   3) TEACHER PORTRAIT — per TEACHING_TEAM record. Ideal: real 4:5 1200x1500
      WebP. Later teacher fields: name, public role, verified years of
      experience, languages they truly teach in, specialties, suitable levels,
      photo + alt, factual 1-2 sentence bio, optional profile link.
   4) STUDENT PROOF (NOT RENDERED) — only once written permission exists.
--------------------------------------------------------------------------- */

const PT_TITLE = "Private Online Yoga Classes | Free 1-to-1 Demo | Yog Jivan";
const PT_DESC =
  "Meet a private yoga instructor online for a free 60-minute demo. Try one-to-one guidance at your pace, ask about times and compare lesson packages.";
const PT_URL = "https://www.yogjivan.com/private-online-yoga";

/** AEO/GEO direct-answer capsule. Fact-first and chunkable. */
const DIRECT_ANSWER =
  "Yog Jivan offers live, 60-minute private online yoga sessions for one person. Request a free 60-minute private yoga demo, or choose a structured package of 12, 20 or 24 sessions (current totals are shown in the plans section) or a custom plan. You are matched with a dedicated teacher based on your level and goals, and sessions are generally kept with that same teacher for continuity. Booking, scheduling and payment are arranged directly on WhatsApp.";

/** Short, self-contained answers (40–60 words) for search and answer engines. */
const QUICK_ANSWERS: { q: string; a: string }[] = [
  {
    q: "How do I find a private yoga instructor who suits me?",
    a: "Share your schedule, preferred language and one thing you want to practise. In the free demo, ask the teacher to explain a movement a second way. Notice whether you can follow the cue and feel comfortable asking for a change before you choose a package.",
  },
  {
    q: "How does a private 1-on-1 online yoga session work?",
    a: `You are matched with a Yog Jivan teacher based on your level, goals and language. Sessions run live on video for ${ONLINE_CLASS.durationMinutes} minutes, with the full hour shaped around you. Times are arranged around your week, and sessions are generally kept with the same matched teacher.`,
  },
  {
    q: "How much does private online yoga cost?",
    a: "Yog Jivan offers 12-, 20- and 24-session private online yoga packages in USD. The plans section shows the current total for each package. You can separately request a free 60-minute demo, and the team will confirm a time with you.",
  },
  {
    q: "Can I arrange private online yoga around my office hours?",
    a: "Yes. Send your city, workdays and two suitable time windows with your free demo request. We check teacher availability with you before confirming a session. If your rota changes, ask about the next available times.",
  },
  {
    q: "Is private online yoga better than a group class?",
    a: `It depends on what you want. A private session gives you the whole hour, a practice built around your body and level, and flexible timing. Live group classes cost less per session, follow a fixed schedule and are capped at ${ONLINE_CLASS.maxGroupSize} students so corrections are still personal.`,
  },
  {
    q: "Can complete beginners take private online yoga?",
    a: "Yes. Beginners often benefit most, because the pace, the postures and the cues are set entirely by what you can do today. No flexibility or previous experience is needed, and your teacher adapts each movement as your practice develops session by session.",
  },
  {
    q: "What language are private online yoga sessions taught in?",
    a: `Sessions are taught in ${ONLINE_CLASS.languages.join(", ")}, depending on the teacher you are matched with. Tell us your preferred language when you enquire and we match you with a teacher who genuinely teaches in it, so instructions and corrections stay clear throughout the session.`,
  },
];

const TRUST_STRIP = [
  { v: PUBLIC_TRUST.yearsTeaching, l: "Years teaching" },
  { v: PUBLIC_TRUST.studentsTaught, l: "Students guided" },
  { v: PUBLIC_TRUST.countries, l: "Countries" },
  { v: "Beginner → Advanced", l: "Every stage of practice" },
];

const CONTINUITY = [
  {
    t: "Learns how you move",
    d: "Your teacher sees your range, habits and what you are currently working on, rather than starting from zero each time.",
  },
  {
    t: "Remembers the last session",
    d: "What needed more attention last week is picked up again, instead of being explained from scratch.",
  },
  {
    t: "Consistent cues and progression",
    d: "The same language, the same alignment references and a progression that follows on from where you stopped.",
  },
  {
    t: "Easier to ask questions",
    d: "A familiar teacher makes it far more comfortable to say what feels difficult, unclear or uncomfortable.",
  },
];

export const PRIVATE_PLANS = [
  {
    id: "plan-12",
    planValue: "12-Session Plan",
    badge: "12-Session Plan",
    sessions: 12,
    sessionLabel: "12 Sessions",
    duration: "60 min each",
    title: "Practice Foundation",
    subtitle: "Ideal for beginners or those resetting their alignment",
    points: [
      "12 live 1-on-1 private video sessions (60 min each)",
      "Same matched teacher; rescheduling or any teacher adjustment agreed with you",
      "Essential posture foundations, breathwork & safe modifications",
      "Pacing & times arranged around your local time zone",
    ],
    cta: "Enquire About 12 Sessions",
  },
  {
    id: "plan-20",
    planValue: "20-Session Plan",
    badge: "20-Session Plan",
    featured: true,
    sessions: 20,
    sessionLabel: "20 Sessions",
    duration: "60 min each",
    title: "Guided Progression",
    subtitle: "For consistent habit formation, mobility & deeper technique",
    points: [
      "20 live 1-on-1 private video sessions (60 min each)",
      "Same matched teacher; rescheduling or any teacher adjustment agreed with you",
      "Refine transitions, posture depth, stamina and balance",
      "Adaptive progression that builds directly on previous sessions",
    ],
    cta: "Enquire About 20 Sessions",
  },
  {
    id: "plan-24",
    planValue: "24-Session Plan",
    badge: "24-Session Plan",
    sessions: 24,
    sessionLabel: "24 Sessions",
    duration: "60 min each",
    title: "Practice Immersion",
    subtitle: "Complete personal practice evolution across every stage",
    points: [
      "24 live 1-on-1 private video sessions (60 min each)",
      "Same matched teacher; rescheduling or any teacher adjustment agreed with you",
      "Advanced technique, inversions or targeted personal focus",
      "Full personal practice curriculum evolving session by session",
    ],
    cta: "Enquire About 24 Sessions",
  },
  {
    id: "plan-custom",
    planValue: "Custom Sessions",
    badge: "Custom Plan",
    sessions: 0,
    sessionLabel: "Custom Plan",
    duration: "Flexible pacing",
    title: "Custom Private Sessions",
    subtitle: "A session count and practice rhythm shaped around your goals and availability.",
    points: [
      "Custom session count and schedule tailored to your availability",
      "Tell us what you have in mind; we will confirm teacher, schedule & quote on WhatsApp",
      "Same matched teacher; rescheduling or any teacher adjustment agreed with you",
      "Sessions guided live on 1-on-1 video worldwide (60 min each)",
    ],
    pricing: "Request a custom plan",
    effective: "Quoted before booking",
    comparison: "Tailored to your needs",
    note: "Show total in WhatsApp before booking. Schedule agreed directly.",
    cta: "Discuss a Custom Plan",
  },
] as const;

/**
 * Plan cards with time-aware prices from the central pricing facts.
 * December: offer totals, no savings comparison. Regular: totals plus the
 * existing single-rate comparison. Plan ids/values are unchanged.
 */
export function privatePlansFor(phase: PrivatePhase) {
  const pk = privatePackagesFor(phase);
  return PRIVATE_PLANS.map((plan) => {
    const p = pk.find((x) => x.sessions === plan.sessions);
    if (!p) return { pricing: "", effective: "", note: "", ...plan };
    return {
      ...plan,
      pricing: `US${formatUSD(p.totalUSD)} total`,
      effective: `US$${perSessionUSD(p.totalUSD, p.sessions)} / session`,
      note: `Payable total US${formatUSD(p.totalUSD)}. Schedule agreed directly.`,
    };
  });
}

const LEVELS = [
  {
    key: "beginner",
    label: "Beginner",
    heading: "One-on-one yoga for beginners",
    points: [
      "Posture foundations, step by step",
      "Basic breathing and how to use it while you move",
      "Alignment and safe modifications for your body",
      "Props when they genuinely help",
      "Repeat a movement and ask questions without group pressure",
      "Build confidence at a pace that is entirely your own",
    ],
    read: {
      slug: "private-online-yoga-for-beginners",
      label: "Read how a beginner's first private sessions are structured",
    },
  },
  {
    key: "intermediate",
    label: "Intermediate",
    heading: "Private yoga for intermediate students",
    points: [
      "Refine alignment and the transitions between postures",
      "Mobility, strength, balance and steady consistency",
      "Revisit the movements that still feel awkward",
      "Understand plateaus and the practice habits behind them",
      "Build a clearer personal progression rather than a random practice",
    ],
  },
  {
    key: "advanced",
    label: "Advanced",
    heading: "Advanced private yoga classes online",
    points: [
      "Advanced asana progression according to your current ability",
      "Inversions, arm balances and backbends",
      "Balance work and controlled transitions",
      "Precision, technique and individual feedback on what you are practising",
    ],
    note: "Progression depends on your body and your practice. We do not promise specific poses or fixed timelines.",
  },
] as const;

/** Three clusters instead of nine near-identical cards. */
const FOCUS_CLUSTERS = [
  {
    t: "Build foundations",
    d: "Where most students begin, whatever their age or flexibility.",
    rows: [
      "Beginner foundations and alignment",
      "Flexibility and mobility, guided in real time",
      "Sustainable strength and balance for your level",
    ],
  },
  {
    t: "Refine performance",
    d: "For students who already practise and want their practice to be sharper.",
    rows: [
      "Transitions and technique between postures",
      "Advanced asana progression by current ability",
      "Consistency and optional home-practice guidance",
    ],
  },
  {
    t: "Calm and restore",
    d: "Slower, breath-led work when that is what your week needs.",
    rows: [
      "Pranayama and breathwork taught individually",
      "Meditation and relaxation practices",
      "Stress support and a gentler, calmer session",
    ],
  },
];

const COMPARISON = [
  {
    t: "Private 1-on-1",
    highlight: true,
    rows: [
      "One student",
      "Full individual attention for the whole hour",
      "Generally the same matched teacher for continuity",
      "Your pace and your goals",
      "Live feedback as you move",
      "Free demo request or paid 12/20/24-session packages",
      "Scheduling and booking arranged on WhatsApp",
    ],
  },
  {
    t: "Live small group",
    rows: [
      "Live teacher on video",
      `Attention shared with a small group — maximum ${ONLINE_CLASS.maxGroupSize} students`,
      "A shared timetable and a shared class plan",
      "Published group pricing and an introductory offer",
    ],
    link: { to: "/online-yoga-classes" as const, label: "See live online group classes →" },
  },
  {
    t: "Recorded classes & apps",
    rows: [
      "Self-paced, practise whenever you like",
      "No live teacher watching your session",
      "No real-time individual feedback",
      "A useful option for some people at some stages",
    ],
  },
];

/** The Yog Jivan Personal Practice Method — the seven steps that replace the
 *  former generic "how it works" list. Non-clinical wording only. */
const METHOD_NAME = "Yog Jivan Personal Practice Method";

const METHOD = [
  {
    n: "01",
    t: "Understand",
    d: "Your current practice level, what you want to work on, the times that fit your week, and any limitation or clinician instruction that affects how you move. A full medical history is not required; share only relevant limitations or clinician instructions that affect movement.",
  },
  {
    n: "02",
    t: "Match",
    d: "A Yog Jivan teacher is matched to your level, goals, language and availability. The match is agreed with you before anything is confirmed.",
  },
  {
    n: "03",
    t: "Build",
    d: "Your starting practice is shaped around movement, mobility, strength, balance, breath and relaxation — at the level you are actually at today.",
  },
  {
    n: "04",
    t: "Guide",
    d: "A live 60-minute 1-on-1 session with real-time verbal guidance while you practise. Your teacher watches the whole hour and adapts as you move.",
  },
  {
    n: "05",
    t: "Integrate",
    d: "An optional short home practice, plus general non-clinical guidance on practice rhythm, sleep routine and everyday habits. No prescribed diets or clinical nutrition.",
  },
  {
    n: "06",
    t: "Review",
    d: "Consistency, technique, confidence, comfort and range in practice, your questions and the practice goals you agreed — reviewed together, without medical claims.",
  },
  {
    n: "07",
    t: "Evolve",
    d: "Difficulty, sequencing and focus change as your practice develops, so the next session follows on from the last.",
  },
];

const SESSION_DETAILS = [
  {
    t: "Format",
    d: `A live ${ONLINE_CLASS.durationMinutes}-minute one-to-one video session with your teacher.`,
  },
  { t: "Where", d: "Online worldwide, wherever you have space for a mat and a stable connection." },
  {
    t: "Your teacher",
    d: "Matched from the Yog Jivan teaching team, and sessions are generally kept with that same teacher for continuity.",
  },
  {
    t: "Languages",
    d: "Teacher matching is available across English, Vietnamese and Hindi, subject to availability. Tell us your preference in your enquiry.",
  },
  {
    t: "Camera & setup",
    d: "Camera on, positioned so your full body is visible from the side. A mat, clear floor space and optional blocks, strap or a chair.",
  },
  { t: "Suitability", d: "Beginner, intermediate and advanced practitioners." },
  {
    t: "Pricing",
    d: "Packages of 12, 20 and 24 sessions, with current totals in the plans section. Custom plans quoted by enquiry.",
  },
  { t: "Scheduling", d: "Arranged on WhatsApp around your time zone and preferred days." },
];

/** Rendered answers also supply the page FAQ structured data. */
const PT_FAQS = [
  {
    q: "Can I start as a complete beginner?",
    a: "Yes. Your teacher can start with simple movements and adapt the pace as you practise.",
  },
  {
    q: "Is each session live?",
    a: "Yes. You and your teacher meet on a video call for 60 minutes.",
  },
  {
    q: "What should I ask a private yoga instructor during my demo?",
    a: "Pick one movement you find hard to follow on video. Ask the teacher to watch you try it, explain one change and check your next attempt. Then decide whether the pace and explanations suit you before choosing a plan.",
  },
  {
    q: "Can I take private online yoga classes if my work hours change?",
    a: "Yes. For example, if you work shifts, send your city and two times that suit you this week. We’ll check teacher availability and confirm a time with you on WhatsApp. If a shift changes, ask us to check another slot before you change your plans.",
  },
  {
    q: "How do I schedule and pay?",
    a: "Tell us your preferred times on WhatsApp. We confirm availability and explain payment there.",
  },
  {
    q: "Can I practise with a friend?",
    a: "For two adults, choose a private class for two. You share the hour and the camera, and each of you can practise a different version of a movement.",
  },
  {
    q: "Will I have the same teacher every session?",
    a: "Usually. You are matched with a teacher from the Yog Jivan team based on your level and goals, and sessions are generally kept with that same teacher for continuity, unless you and the team agree to a change or availability requires an adjustment.",
  },
  {
    q: "Can a teacher really correct me online?",
    a: "Your teacher watches your live camera view throughout the session and gives real-time verbal guidance — where to shift weight, how to place a hand or foot, when to ease off. Every session is led by an experienced, certified Yog Jivan yoga teacher.",
  },
  {
    q: "What camera setup and equipment do I need?",
    a: "A yoga mat, clear floor space and a device with a stable connection. Place your phone, tablet or laptop so your full body is visible, usually side-on and a couple of metres back, with enough light. Blocks, a strap or a chair help but household substitutes are fine.",
  },
  {
    q: "What does my teacher need to see on camera?",
    a: "Set your device far enough away for the teacher to see you standing and on the mat. Do a quick framing check at the start.",
  },
  {
    q: "How are session times and languages arranged?",
    a: "When we reply to your demo request, tell us your city, two possible dates with local times and your preferred language. For example, “I’m in Seattle. Could we meet on Tuesday or Thursday at 6 pm Pacific time?” We’ll check the teacher’s availability and confirm the date and time with you. You can request English, Vietnamese or Hindi.",
  },
];

const PT_FAQS_MORE = [
  {
    q: "Can I practise while travelling?",
    a: "Yes. Sessions are online, so you can practise from another city or country as long as you have space and a stable connection. Let your teacher know your temporary time zone.",
  },
  {
    q: "What if I have an injury or a medical condition?",
    a: "Please follow your clinician's advice. Yoga at Yog Jivan is a wellness practice and does not replace medical care. Tell your teacher about any relevant limitations before you practise so movements can be adapted.",
  },
  {
    q: "Can I change teacher later?",
    a: "Yes. Continuity is the default, not a lock-in. If a different teacher would suit your practice better, tell us and we will arrange a new match.",
  },
  {
    q: "Is the session live?",
    a: "Yes. A private session is a live one-to-one video session with your teacher, so guidance happens in real time. If you have any questions about how your session data is handled, ask us before you book.",
  },
];

/** Kept deliberately short — the strongest four journey links only. Other
 *  useful paths are linked contextually inside the page body. */
const CONTINUE_EXPLORING = [
  {
    to: "/yoga-for-beginners" as const,
    label: "Yoga for beginners",
    d: "A structured starting path if you have never practised.",
  },
  {
    to: "/online-yoga-classes" as const,
    label: "Live online group classes",
    d: "Small live groups with published membership plans.",
  },
  {
    to: "/programs" as const,
    label: "Programs & pricing",
    d: "Compare studio, online and private options.",
  },
  {
    to: "/about" as const,
    label: "About Yog Jivan",
    d: "The teaching approach and Indian yoga background behind Yog Jivan.",
  },
];

export const Route = createFileRoute("/private-online-yoga")({
  head: () => ({
    meta: [
      { title: PT_TITLE },
      { name: "description", content: PT_DESC },
      { property: "og:title", content: PT_TITLE },
      { property: "og:description", content: PT_DESC },
      { property: "og:url", content: PT_URL },
      { property: "og:type", content: "website" },
      ...socialImageMeta(masterImages.studioAdjustment),
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: PT_TITLE },
      { name: "twitter:description", content: PT_DESC },
    ],
    links: [
      { rel: "canonical", href: PT_URL },
      {
        rel: "preload",
        as: "image",
        href: "/assets/hero/private-online-yoga-live-1to1-768.webp",
        type: "image/webp",
        media: "(max-width: 768px)",
      },
      {
        rel: "preload",
        as: "image",
        href: "/assets/hero/private-online-yoga-live-1to1-1440.webp",
        type: "image/webp",
        media: "(min-width: 769px)",
      },
      ...hreflangLinks(PAIR_PRIVATE),
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify(breadcrumbSchema("Private Online Yoga", "/private-online-yoga")),
      },
      {
        // Mirrors the Q&A visible on this page (Quick answers + both FAQ lists).
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          url: PT_URL,
          mainEntity: [...QUICK_ANSWERS, ...PT_FAQS, ...PT_FAQS_MORE].map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        }),
      },
      {
        type: "application/ld+json",
        // Provider is Yog Jivan (the organisation / teaching team) — NOT a single instructor.
        children: JSON.stringify(
          serviceSchema({
            name: "Private Online Yoga Classes (1-on-1)",
            serviceType: "Online Private Yoga Session",
            description:
              "Live 60-minute one-to-one online yoga sessions taught by the Yog Jivan teaching team. Matched teacher for continuity across beginner, intermediate and advanced practice. packages of 12, 20 and 24 sessions available. Booking and scheduling arranged on WhatsApp.",
            areaServed: "Worldwide",
            url: "/private-online-yoga",
          }),
        ),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify(
          serviceSchema({
            name: "Private In-Studio Yoga Sessions",
            serviceType: "Private Yoga Session",
            description:
              "Private one-to-one yoga sessions at the Yog Jivan studios serving the Hai Duong urban area, taught by the Yog Jivan teaching team and shaped around your level and goals. Scheduling by enquiry.",
            areaServed: "Hai Phong, Vietnam",
            url: "/private-online-yoga",
          }),
        ),
      },
    ],
  }),
  component: PrivateYogaPage,
});

function PrivateYogaPage() {
  const [selectedPlan, setSelectedPlan] = useState<string>("");
  const [requestIntent, setRequestIntent] = useState<"demo" | "package">("demo");
  const pricingPhase = usePrivatePhase();
  const plans = privatePlansFor(pricingPhase);
  const fromUSD = formatUSD(
    privatePackagesFor(pricingPhase)[0]?.totalUSD ?? PRIVATE_PRICING.packages[0].totalUSD,
  );

  // Focus the section, not a hidden field or a text input. On mobile the
  // keyboard should stay closed until the visitor chooses to start typing.
  function focusEnquiry() {
    const section = document.getElementById("private-enquiry");
    if (!section) return;
    if (window.location.hash !== "#private-enquiry") {
      window.history.replaceState(window.history.state, "", "#private-enquiry");
    }
    section.focus({ preventScroll: true });
    section.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
  }

  function handleSelectPlan(plan: string) {
    setRequestIntent("package");
    setSelectedPlan(plan);
    focusEnquiry();
  }

  function jumpToEnquiry(event: MouseEvent<HTMLAnchorElement>, demo = false) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0)
      return;
    event.preventDefault();
    if (demo) {
      setRequestIntent("demo");
      setSelectedPlan("");
    }
    focusEnquiry();
  }

  return (
    <>
      {/* 1 — HERO */}
      <PageHero
        eyebrow="60 minutes · Live online"
        title="Private Online Yoga Classes, One-to-One"
        sub="Start with one goal and a time that suits you. In your free demo, your teacher can watch you move, suggest a variation and check how it feels. We’ll confirm your time before class."
        image768="/assets/hero/private-online-yoga-live-1to1-768.webp"
        image1400="/assets/hero/private-online-yoga-live-1to1-1440.webp"
        frame16x9
        imageAlt="Illustrative image: a woman seated cross-legged on a yoga mat at home, following a teacher on a laptop during a live private online yoga session"
      >
        <div className="flex flex-wrap items-center gap-4">
          <a
            href="#private-enquiry"
            onClick={(event) => jumpToEnquiry(event, true)}
            data-cta-location="private_yoga_hero"
            className="btn-gold"
          >
            Request a free 60-minute demo
          </a>
          <a href="#private-plans" data-cta-location="private_yoga_hero" className="btn-ghost-gold">
            Compare private yoga packages
          </a>
          <a
            href={waHref("private")}
            target="_blank"
            rel="noopener noreferrer"
            data-cta-location="private_yoga_hero"
            className="text-sm text-[color:var(--gold)] hover:underline inline-flex items-center gap-1"
          >
            Check times on WhatsApp →
          </a>
          <a
            href="#meet-your-teacher"
            className="text-sm font-semibold underline underline-offset-4"
          >
            Meet your teachers
          </a>
        </div>
        <div className="mt-5">
          <HeroOfferStrip variant="private" />
        </div>
        <p className="mt-3 text-xs font-semibold text-foreground/90">
          Every session is led by an experienced, certified Yog Jivan yoga teacher.
        </p>
        <dl className="mt-8 grid max-w-3xl grid-cols-2 gap-3 sm:grid-cols-4">
          {TRUST_STRIP.map((m) => (
            <div key={m.l} className="glass-soft rounded-2xl px-4 py-3.5">
              <dt className="sr-only">{m.l}</dt>
              <dd className="font-display text-xl leading-tight text-[color:var(--gold)] md:text-2xl">
                {m.v}
              </dd>
              <dd className="mt-1.5 text-[0.78rem] leading-snug text-foreground/75">{m.l}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-xs text-foreground/70">
          Guided in English, Vietnamese or Hindi, subject to teacher availability.
        </p>
        <details className="mt-2 max-w-prose text-sm leading-relaxed">
          <summary className="cursor-pointer py-2 font-semibold underline underline-offset-4" lang="hi">
            क्या मैं हिंदी में ऑनलाइन योग सीख सकता हूँ?
          </summary>
          <p className="mb-3" lang="hi">
            हाँ, निजी क्लास के लिए आप हिंदी बोलने वाले शिक्षक का अनुरोध कर सकते हैं।
            नीचे “Free demo” चुनें, अपना नाम, देश का कोड, WhatsApp नंबर और अनुभव का स्तर जाँचें।
            जब हमारी टीम संपर्क करे, तो अपना शहर, सुविधाजनक समय और हिंदी की पसंद बताएं।
            समय और शिक्षक की उपलब्धता की पुष्टि के बाद ही क्लास तय होगी। ग्रुप क्लास अंग्रेज़ी में होती है।
          </p>
          <a href="#private-enquiry" lang="hi" className="font-semibold underline underline-offset-4">
            निजी डेमो का फ़ॉर्म खोलें
          </a>
        </details>
        <a className="yj-example-jump" href="#progress-sample">See a sample progress report <span aria-hidden="true">↓</span></a>
      </PageHero>
      <ProgressSample page="private" onEnquire={(event) => jumpToEnquiry(event, true)} />

      {/* 2 — COMPARE PRIVATE YOGA PLANS */}
      <section
        id="private-plans"
        tabIndex={-1}
        className="section-pad-sm relative isolate scroll-mt-24"
      >
        <div className="container-luxe">
          <p className="eyebrow">
            <span className="h-px w-10 bg-[color:var(--gold)]" />
            Session plans & pricing
          </p>
          <h2
            className="mt-4 font-display leading-[1.15]"
            style={{ fontSize: "clamp(1.5rem, 3vw, 2.3rem)" }}
          >
            Private online yoga plans and prices
          </h2>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-foreground/80 md:text-base">
            {privatePriceAnswer(pricingPhase)}
          </p>
          <p className="mt-2 text-xs font-semibold text-[color:var(--gold)]">
            Every session is led by an experienced, certified Yog Jivan yoga teacher.
          </p>

          <DecemberOfferNote variant="private" />

          {/* SINGLE SESSION CARD */}
          <div
            id="free-demo"
            tabIndex={-1}
            aria-labelledby="free-demo-heading"
            role="region"
            className="mt-6 scroll-mt-28 rounded-2xl border border-[color:var(--gold)]/40 bg-[color-mix(in_oklab,var(--gold)_8%,var(--onyx))] p-5 md:p-6 focus:outline-none"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="inline-block rounded-full bg-[color:var(--gold)]/15 px-3 py-1 text-[0.62rem] font-semibold uppercase tracking-wider text-[color:var(--gold)]">
                  Free demo request
                </div>
                <h3 id="free-demo-heading" className="mt-2 font-display text-xl text-foreground">
                  Free 60-minute private yoga demo
                </h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  We’ll confirm a time with you on WhatsApp. No payment required.
                </p>
              </div>
              <a
                href="#private-enquiry"
                onClick={(event) => jumpToEnquiry(event, true)}
                className="btn-gold text-xs shrink-0 self-start sm:self-center"
              >
                Request a free demo
              </a>
            </div>
          </div>

          <div className="mt-6 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
            {plans.map((plan) => (
              <div
                key={plan.id}
                id={plan.id}
                className={`flex flex-col justify-between rounded-[1.75rem] p-6 md:p-8 transition-transform hover:-translate-y-1 ${
                  "featured" in plan && plan.featured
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
                  <div className="mt-1 font-display text-lg text-[color:var(--gold)]">
                    {plan.sessionLabel}
                  </div>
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
                  <div className="font-display text-2xl leading-tight text-foreground">
                    {plan.pricing}
                  </div>
                  {"effective" in plan && (
                    <div className="mt-1 text-sm text-foreground/70">{plan.effective}</div>
                  )}
                  {"comparison" in plan && (
                    <p className="mt-1 text-[0.7rem] text-muted-foreground">{plan.comparison}</p>
                  )}
                  <p className="mt-2 text-xs text-foreground/65">{plan.note}</p>
                  <button
                    type="button"
                    data-plan-cta={plan.id}
                    onClick={() => handleSelectPlan(plan.planValue)}
                    className={`mt-5 w-full justify-center min-h-[44px] ${
                      "featured" in plan && plan.featured ? "btn-gold" : "btn-ghost-gold"
                    }`}
                  >
                    {plan.cta}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3 — INLINE ENQUIRY FORM */}
      <div id="private-yoga-enquiry-form" className="scroll-mt-28" />
      <div id="enquiry-form" className="scroll-mt-28" />
      <section
        id="private-enquiry"
        aria-label="Private yoga enquiry"
        className="section-pad-sm relative isolate scroll-mt-28"
        tabIndex={-1}
      >
        <div aria-hidden="true" className="liquid-veil" />
        <div className="container-luxe">
          <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,32rem)]">
            <div className="order-2 lg:order-1">
              <p className="eyebrow">
                <span className="h-px w-10 bg-[color:var(--gold)]" />
                Enquire directly
              </p>
              <h2
                className="mt-4 font-display leading-[1.15]"
                style={{ fontSize: "clamp(1.5rem, 3vw, 2.3rem)" }}
              >
                Book private yoga online — matched teacher & personal schedule
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-foreground/85 md:text-base">
                Request a free 60-minute private yoga demo, or ask about paid packages or a custom
                plan. We’ll match you with a teacher and confirm the time on WhatsApp.
              </p>

              <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.02] p-5">
                <h3 className="font-display text-base text-[color:var(--gold)]">
                  How private matching works
                </h3>
                <ul className="mt-3 space-y-2 text-sm text-foreground/80">
                  <li className="flex items-start gap-2">
                    <span className="text-[color:var(--gold)]">—</span>
                    <span>
                      <strong>1-on-1 live video:</strong> 60 minutes guided in real time worldwide.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-[color:var(--gold)]">—</span>
                    <span>
                      <strong>Dedicated teacher:</strong> Sessions are generally kept with the same
                      matched teacher for continuity.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-[color:var(--gold)]">—</span>
                    <span>
                      <strong>Clear pricing:</strong> Packages from US{fromUSD}. Times and weekly
                      pacing agreed before you begin.
                    </span>
                  </li>
                </ul>
              </div>

              <p className="mt-6 text-sm leading-relaxed text-foreground/70">
                We do not ask for medical details on this form. If anything about your health
                affects your practice, tell your teacher before you begin so movements can be
                adapted.
              </p>
            </div>
            <div className="order-1 lg:order-2">
              <PrivateYogaEnquiryForm
                selectedIntent={requestIntent}
                selectedPlan={selectedPlan}
                onSelectPlan={setSelectedPlan}
                onSelectIntent={setRequestIntent}
              />
            </div>
          </div>
        </div>
      </section>

      <div className="container-luxe">
        <hr className="rule-glow" />
      </div>

      {/* 9 — TEACHING TEAM + MATCHING FLOW */}
      <section id="meet-your-teacher" className="section-pad-sm relative isolate scroll-mt-24">
        <div aria-hidden="true" className="liquid-veil" />
        <div className="container-luxe">
          <p className="eyebrow">
            <span className="h-px w-10 bg-[color:var(--gold)]" />
            The Yog Jivan teaching team
          </p>
          <h2
            className="mt-4 font-display leading-[1.15]"
            style={{ fontSize: "clamp(1.4rem, 2.6vw, 2rem)" }}
          >
            Who will teach your private sessions
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-foreground/75">
            Private sessions are taught by the Yog Jivan teaching team — not exclusively by one
            teacher. Only verified teachers are shown here. You can read exactly{" "}
            <Link
              to="/blog/$slug"
              params={{ slug: "how-yog-jivan-matches-your-private-yoga-teacher" }}
              className="text-[color:var(--gold)] hover:underline"
            >
              how we match your private yoga teacher
            </Link>{" "}
            before you enquire.
          </p>

          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            {/*
              TEACHER CARDS — rendered from the verified TEACHING_TEAM collection
              in src/lib/facts/team.ts. Adding another fully verified record
              renders another card here with no redesign. Never add an unverified
              teacher or a placeholder card.
            */}
            <div className={TEACHING_TEAM.length > 1 ? "grid gap-4 sm:grid-cols-2" : ""}>
              {TEACHING_TEAM.map((t) => (
                <article
                  key={t.id}
                  className="glass-soft rounded-[1.75rem] border border-[color:var(--gold)]/25 p-6 md:p-8"
                >
                  <div>
                    <h3 className="font-display text-2xl text-foreground">{t.name}</h3>
                    <p className="mt-1 text-[0.68rem] uppercase tracking-[0.22em] text-[color:var(--gold)]">
                      {t.role}
                    </p>
                    <p className="mt-3 text-sm leading-relaxed text-foreground/80">{t.shortBio}</p>
                    <ul className="mt-3 grid gap-1.5">
                      {t.specialties.map((q) => (
                        <li key={q} className="text-sm leading-relaxed text-foreground/75">
                          — {q}
                        </li>
                      ))}
                    </ul>
                    <p className="mt-3 text-sm leading-relaxed text-foreground/65">
                      Teaches: {t.suitableLevels.join(" · ")} · {t.languages.join(", ")}
                    </p>
                    <div className="mt-5 flex flex-wrap items-center gap-3">
                      <a
                        href="#private-enquiry"
                        data-cta-location="private_yoga_team"
                        onClick={(event) => jumpToEnquiry(event)}
                        className="btn-ghost-gold text-xs py-2 px-3 inline-flex items-center"
                      >
                        Ask about teacher availability
                      </a>
                      {t.profilePath === "/about" ? (
                        <Link
                          to="/about"
                          className="inline-block text-[0.68rem] uppercase tracking-[0.24em] text-[color:var(--gold)] hover:underline"
                        >
                          Read the Yog Jivan story →
                        </Link>
                      ) : null}
                    </div>
                  </div>
                </article>
              ))}
            </div>

            <div className="glass-luxe rounded-[1.75rem] border border-[color:var(--gold)]/25 p-6 md:p-8">
              <h3 className="font-display text-xl leading-snug text-foreground">
                {TEAM_MODEL.headline}
              </h3>
              <p className="mt-4 text-sm leading-relaxed text-foreground/85 md:text-base">
                {TEAM_MODEL.body}
              </p>
              <a
                href="#private-enquiry"
                className="btn-ghost-gold mt-7"
                data-cta-location="private_yoga_team"
                onClick={(event) => jumpToEnquiry(event)}
              >
                Request a teacher match
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 4 — LEVELS */}
      <LevelSelector />

      <h2 className="container-luxe mb-3 font-display text-3xl">Explore private lessons</h2>
      <details className="border-b border-border">
        <summary className="container-luxe cursor-pointer py-5 text-base font-semibold text-foreground hover:underline md:text-lg">
          Your first session and live feedback
        </summary>
        {/* WHAT HAPPENS IN YOUR FIRST SESSION */}
        <section className="section-pad-sm">
          <div className="container-luxe">
            <p className="eyebrow">
              <span className="h-px w-10 bg-[color:var(--gold)]" />
              First session walkthrough
            </p>
            <h2
              className="mt-4 font-display leading-[1.15]"
              style={{ fontSize: "clamp(1.4rem, 2.6vw, 2rem)" }}
            >
              What happens in your first session?
            </h2>
            <p className="mt-4 max-w-3xl text-sm leading-relaxed text-foreground/85 md:text-base">
              Your teacher asks about your experience and what you want to work on, checks your
              camera setup and guides you through a practice that suits your level. You can ask
              questions during the session.
            </p>
            <div className="mt-6 flex flex-wrap gap-4 text-xs">
              <Link
                to="/blog/$slug"
                params={{ slug: "online-yoga-camera-setup" }}
                className="btn-ghost-gold"
              >
                Read Camera Setup Guide &rarr;
              </Link>
            </div>
          </div>
        </section>

        {/* REAL-TIME FEEDBACK EXAMPLE */}
        <section className="section-pad-sm border-b border-border/40 bg-card/20">
          <div className="container-luxe">
            <div className="grid items-center gap-10 lg:grid-cols-2">
              <div>
                <p className="eyebrow">
                  <span className="h-px w-10 bg-[color:var(--gold)]" />
                  Real-time guidance in practice
                </p>
                <h2 className="mt-3 font-display text-2xl md:text-3xl leading-snug">
                  How live visual adjustments work
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-foreground/80">
                  Unlike pre-recorded videos, your teacher actively observes your alignment through
                  video and offers practical adjustments as you move.
                </p>
                <div className="mt-6 space-y-4">
                  <div className="glass-soft rounded-2xl p-5 border border-white/10">
                    <span className="text-[0.68rem] uppercase tracking-wider text-[color:var(--gold)] font-semibold">
                      1. Camera check
                    </span>
                    <p className="mt-2 text-sm text-foreground/90 font-medium">
                      “Angle your camera slightly downward”
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Your teacher ensures both your feet and pelvis are clearly in frame for
                      standing and floor postures.
                    </p>
                  </div>
                  <div className="glass-soft rounded-2xl p-5 border border-white/10">
                    <span className="text-[0.68rem] uppercase tracking-wider text-[color:var(--gold)] font-semibold">
                      2. Movement cue
                    </span>
                    <p className="mt-2 text-sm text-foreground/90 font-medium">
                      “Ease your front knee back over your ankle”
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      If a posture feels tight or unstable, the teacher offers a simpler, safer
                      variation adapted to your body.
                    </p>
                  </div>
                </div>
              </div>

              <div className="relative overflow-hidden rounded-2xl border border-[color:var(--gold)]/30 bg-card/60 shadow-lg p-2">
                <picture>
                  <source
                    media="(min-width: 769px)"
                    srcSet="/assets/preview/private-live-guided-practice-desktop.webp"
                    type="image/webp"
                  />
                  <source
                    srcSet="/assets/preview/private-live-guided-practice-mobile.webp"
                    type="image/webp"
                  />
                  <img
                    src="/assets/preview/private-live-guided-practice-desktop.webp"
                    alt="Student receiving live posture adjustments during a private online yoga session"
                    width={1440}
                    height={960}
                    loading="lazy"
                    className="w-full h-auto object-cover aspect-[3/2] rounded-xl"
                  />
                </picture>
              </div>
            </div>
          </div>
        </section>
      </details>

      <details className="border-b border-border">
        <summary className="container-luxe cursor-pointer py-5 text-base font-semibold text-foreground hover:underline md:text-lg">
          Is one-to-one yoga right for me?
        </summary>
        {/* 3 — AEO / GEO DIRECT ANSWER */}
        <section className="section-pad-sm">
          <div className="container-luxe">
            <div className="glass-luxe mx-auto max-w-4xl rounded-[2rem] border border-[color:var(--gold)]/25 p-6 md:p-10">
              <p className="eyebrow">
                <span className="h-px w-10 bg-[color:var(--gold)]" />
                Direct answer
              </p>
              <h2
                className="mt-4 font-display leading-[1.15]"
                style={{ fontSize: "clamp(1.5rem, 3vw, 2.3rem)" }}
              >
                What is private online yoga at Yog Jivan?
              </h2>
              <p className="mt-4 text-base leading-relaxed text-foreground/90 md:text-lg">
                {DIRECT_ANSWER}
              </p>
              <p className="mt-4 text-sm text-foreground/70">
                Yoga supports general wellbeing and does not replace medical care.
              </p>
            </div>
          </div>
        </section>

        {/* WHY CHOOSE ONE-TO-ONE */}
        <section className="section-pad-sm">
          <div className="container-luxe">
            <div className="glass-luxe rounded-[2rem] border border-[color:var(--gold)]/20 p-6 md:p-10">
              <p className="eyebrow">
                <span className="h-px w-10 bg-[color:var(--gold)]" />
                Personal attention
              </p>
              <h2
                className="mt-4 font-display leading-[1.15]"
                style={{ fontSize: "clamp(1.4rem, 2.6vw, 2rem)" }}
              >
                Why choose a one-to-one session?
              </h2>
              <p className="mt-4 max-w-3xl text-sm leading-relaxed text-foreground/85 md:text-base">
                Start at a pace that feels manageable. Your teacher can spend time on the movements
                you want to understand, offer simpler or more challenging options, and help you set
                up your camera so they can see how you move.
              </p>
              <p className="mt-3 text-xs text-[color:var(--gold)] font-medium">
                Every session is led by an experienced, certified Yog Jivan yoga teacher.
              </p>
            </div>
          </div>
        </section>

        {/* 7 — COMPARISON */}
        <section className="section-pad-sm relative isolate">
          <div aria-hidden="true" className="liquid-veil" />
          <div className="container-luxe">
            <p className="eyebrow">
              <span className="h-px w-10 bg-[color:var(--gold)]" />
              Choosing a format
            </p>
            <h2
              className="mt-4 font-display leading-[1.15]"
              style={{ fontSize: "clamp(1.4rem, 2.6vw, 2rem)" }}
            >
              Private, small group or recorded — which fits you?
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-foreground/75">
              If you are still weighing up teachers rather than formats, our guide to{" "}
              <Link
                to="/blog/$slug"
                params={{ slug: "how-to-choose-a-private-online-yoga-teacher" }}
                className="text-[color:var(--gold)] hover:underline"
              >
                choosing a private online yoga teacher
              </Link>{" "}
              sets out what to ask before you commit.
            </p>

            <div className="mt-6 grid gap-px overflow-hidden rounded-[1.75rem] border border-white/10 bg-white/8 md:grid-cols-3">
              {COMPARISON.map((c) => (
                <div
                  key={c.t}
                  className={`p-6 ${c.highlight ? "bg-[color-mix(in_oklab,var(--gold)_8%,var(--onyx))]" : "bg-[color:var(--onyx)]"}`}
                >
                  <div className="font-display text-lg text-foreground">{c.t}</div>
                  <ul className="mt-3 grid gap-2">
                    {c.rows.map((r) => (
                      <li key={r} className="text-sm leading-relaxed text-foreground/80">
                        — {r}
                      </li>
                    ))}
                  </ul>
                  {c.link && (
                    <Link
                      to={c.link.to}
                      className="mt-4 inline-block text-[0.68rem] uppercase tracking-[0.24em] text-[color:var(--gold)] hover:underline"
                    >
                      {c.link.label}
                    </Link>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      </details>

      <details className="border-b border-border">
        <summary className="container-luxe cursor-pointer py-5 text-base font-semibold text-foreground hover:underline md:text-lg">
          How the practice changes with your goals
        </summary>
        {/* 5 — CONTINUITY: editorial, asymmetric */}
        <section className="section-pad-sm relative isolate">
          <div aria-hidden="true" className="liquid-veil-alt" />
          <div className="container-luxe">
            <div className="grid gap-10 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
              <div>
                <p className="eyebrow">
                  <span className="h-px w-10 bg-[color:var(--gold)]" />
                  Dedicated teacher continuity
                </p>
                <h2
                  className="mt-4 font-display leading-[1.15]"
                  style={{ fontSize: "clamp(1.4rem, 2.6vw, 2rem)" }}
                >
                  Why continuity with the same matched teacher matters
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-foreground/80 md:text-base">
                  {TEAM_MODEL.continuityShort} It is the difference between being taught and being
                  known.
                </p>
              </div>
              <ol className="grid gap-0 divide-y divide-white/8 border-y border-white/8">
                {CONTINUITY.map((c) => (
                  <li
                    key={c.t}
                    className="grid gap-1 py-5 sm:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] sm:gap-6"
                  >
                    <div className="font-display text-lg text-foreground">{c.t}</div>
                    <p className="text-sm leading-relaxed text-foreground/75">{c.d}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* 6 — FOCUS CLUSTERS */}
        <section className="section-pad-sm">
          <div className="container-luxe">
            <p className="eyebrow">
              <span className="h-px w-10 bg-[color:var(--gold)]" />
              Personalized online yoga classes
            </p>
            <h2
              className="mt-4 font-display leading-[1.15]"
              style={{ fontSize: "clamp(1.4rem, 2.6vw, 2rem)" }}
            >
              What can your private practice focus on?
            </h2>
            <div className="mt-8 grid gap-8 md:grid-cols-3">
              {FOCUS_CLUSTERS.map((c) => (
                <div key={c.t}>
                  <h3 className="font-display text-xl text-[color:var(--gold)]">{c.t}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-foreground/75">{c.d}</p>
                  <ul className="mt-4 grid gap-2 border-t border-white/8 pt-4">
                    {c.rows.map((r) => (
                      <li key={r} className="text-sm leading-relaxed text-foreground/85">
                        — {r}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <p className="mt-6 max-w-3xl text-sm leading-relaxed text-foreground/80">
              Many students arrive with a specific focus — a spine that aches after desk work, or
              weeks that feel relentless. Our guides on{" "}
              <Link to="/yoga-for-back-pain" className="text-[color:var(--gold)] hover:underline">
                yoga for back pain
              </Link>{" "}
              and{" "}
              <Link to="/yoga-for-stress" className="text-[color:var(--gold)] hover:underline">
                yoga for stress support
              </Link>{" "}
              explain how those sessions are usually shaped.
            </p>
            <p className="mt-4 max-w-3xl text-sm leading-relaxed text-foreground/70">
              Yoga at Yog Jivan supports movement, breathing, relaxation and general wellbeing
              alongside medical care where relevant. It is not medical treatment and does not
              replace advice from your doctor.
            </p>
          </div>
        </section>
      </details>

      <details className="border-b border-border">
        <summary className="container-luxe cursor-pointer py-5 text-base font-semibold text-foreground hover:underline md:text-lg">
          Scheduling, equipment and session details
        </summary>
        {/* 3b — QUICK ANSWERS (AEO/GEO) */}
        <section className="section-pad-sm">
          <div className="container-luxe">
            <p className="eyebrow">
              <span className="h-px w-10 bg-[color:var(--gold)]" />
              Quick answers
            </p>
            <h2
              className="mt-4 font-display leading-[1.15]"
              style={{ fontSize: "clamp(1.4rem, 2.6vw, 2rem)" }}
            >
              Private online yoga, answered simply
            </h2>
            <div className="mt-8 grid gap-4 md:grid-cols-2">
              {QUICK_ANSWERS.map(({ q, a }) => (
                <article
                  key={q}
                  className="rounded-[1.5rem] border border-white/10 bg-white/[0.02] p-6"
                >
                  <h3 className="font-display text-lg leading-snug">{q}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-foreground/75">{a}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 8 — HOW IT WORKS: connected timeline */}
        <section className="section-pad-sm">
          <div className="container-luxe">
            <p className="eyebrow">
              <span className="h-px w-10 bg-[color:var(--gold)]" />
              How private 1-on-1 works
            </p>
            <h2
              className="mt-4 font-display leading-[1.15]"
              style={{ fontSize: "clamp(1.4rem, 2.6vw, 2rem)" }}
            >
              The {METHOD_NAME}
            </h2>
            <p className="mt-4 max-w-3xl text-sm leading-relaxed text-foreground/80 md:text-base">
              A video can show a posture. A live teacher can see how you are practising and adapt
              the next step. These seven steps are how a Yog Jivan private practice is set up,
              taught, reviewed and progressed — from your first enquiry onwards.
            </p>
            <ol className="mt-8 grid border-t border-white/10 sm:grid-cols-2">
              {METHOD.map((s) => (
                <li key={s.n} className="flex gap-4 border-b border-white/8 py-5 sm:pr-8">
                  <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full border border-[color:var(--gold)]/40 text-[0.7rem] text-[color:var(--gold)]">
                    {s.n}
                  </span>
                  <div>
                    <div className="font-display text-lg text-foreground">{s.t}</div>
                    <p className="mt-1 text-sm leading-relaxed text-foreground/75">{s.d}</p>
                  </div>
                </li>
              ))}
            </ol>
            <p className="mt-8 max-w-3xl text-sm leading-relaxed text-foreground/75">
              Curious about the hour itself? We have written a full walkthrough of{" "}
              <Link
                to="/blog/$slug"
                params={{ slug: "what-happens-in-a-private-online-yoga-session" }}
                className="text-[color:var(--gold)] hover:underline"
              >
                what happens in a private online yoga session
              </Link>
              , from the first few minutes to how the practice closes.
            </p>
          </div>
        </section>

        {/* 10 — TEACHER ATTENTION MEDIA (MEDIA SLOT 2) */}
        <section className="section-pad-sm">
          <div className="container-luxe">
            <div className="grid items-center gap-8 lg:grid-cols-2">
              <figure className="relative isolate overflow-hidden rounded-[1.75rem] border border-[color:var(--gold)]/25 shadow-[0_40px_90px_-50px_rgba(0,0,0,1)]">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-10 rounded-[1.75rem] ring-1 ring-inset ring-white/10"
                />
                <img
                  src={liveGuidanceFloor.url}
                  alt="A Yog Jivan teacher guiding a student through a floor posture in the studio"
                  width={1920}
                  height={1440}
                  loading="lazy"
                  className="aspect-video w-full object-cover"
                />
                <figcaption className="bg-surface-2 px-4 py-2.5 text-xs text-foreground/70">
                  Photographed in the Yog Jivan studio — not an online session.
                </figcaption>
              </figure>
              <div>
                <p className="eyebrow">
                  <span className="h-px w-10 bg-[color:var(--gold)]" />
                  Teacher attention in practice
                </p>
                <h2
                  className="mt-4 font-display leading-[1.15]"
                  style={{ fontSize: "clamp(1.4rem, 2.6vw, 2rem)" }}
                >
                  How Yog Jivan teaches alignment and attention
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-foreground/85 md:text-base">
                  In a private online session your teacher watches your live camera view for the
                  whole hour and gives real-time verbal guidance as you move — where to shift your
                  weight, how to place a hand or a foot, when to ease out of a posture. Guidance is
                  verbal, not hands-on, and the attention is not shared with anyone else.
                </p>
                <p className="mt-3 text-sm leading-relaxed text-foreground/70">
                  {ONLINE_CLASS.cameraRequired
                    ? "Camera on is required so your alignment can actually be seen. "
                    : ""}
                  Your session is live and private — the hour belongs to you alone.{" "}
                  <Link
                    to="/blog/$slug"
                    params={{ slug: "can-an-online-yoga-teacher-correct-your-posture" }}
                    className="text-[color:var(--gold)] hover:underline"
                  >
                    How much can a teacher actually see and correct on video?
                  </Link>
                </p>

                {/*
                MEDIA SLOT 2 — replacement target: a real private ONLINE session
                clip, 16:9 1920x1080, 30-60s MP4/WebM + 1600x900 WebP poster,
                click-to-play only (no autoplay background video). No AI or stock
                people, no fabricated video-call screenshots.
              */}

                <img
                  src={teachingAdjustment.url}
                  alt="A Yog Jivan teacher adjusting a student's alignment during a studio class"
                  width={1440}
                  height={1920}
                  loading="lazy"
                  className="mt-6 aspect-[16/9] w-full rounded-2xl object-cover opacity-90"
                />
              </div>
            </div>
          </div>
        </section>

        {/* 11 — SESSION DETAILS: dense spec list */}
        <section className="section-pad-sm">
          <div className="container-luxe">
            <p className="eyebrow">
              <span className="h-px w-10 bg-[color:var(--gold)]" />
              Private session details
            </p>
            <h2
              className="mt-4 font-display leading-[1.15]"
              style={{ fontSize: "clamp(1.4rem, 2.6vw, 2rem)" }}
            >
              Everything confirmed, in one place
            </h2>
            <dl className="mt-6 grid gap-x-12 border-t border-white/10 md:grid-cols-2">
              {SESSION_DETAILS.map((d) => (
                <div
                  key={d.t}
                  className="grid gap-1 border-b border-white/8 py-4 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-4"
                >
                  <dt className="text-[0.68rem] uppercase tracking-[0.22em] text-[color:var(--gold)]">
                    {d.t}
                  </dt>
                  <dd className="text-sm leading-relaxed text-foreground/80">{d.d}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      </details>

      {/* SHARED SESSIONS COMPARISON BANNER */}
      <section className="section-pad-sm">
        <div className="container-luxe">
          <div className="glass-luxe rounded-2xl p-6 md:p-8 border border-border/60">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div>
                <p className="eyebrow">
                  <span className="h-px w-10 bg-[color:var(--gold)]" />
                  Practise Together
                </p>
                <h3 className="mt-2 text-xl font-bold text-foreground md:text-2xl">
                  Looking for shared private sessions?
                </h3>
                <p className="mt-2 text-sm text-muted-foreground max-w-2xl">
                  If you prefer to practise alongside a partner or household members, we offer
                  dedicated live online sessions for couples and families.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 shrink-0">
                <Link to="/online-couples-yoga" className="btn-ghost-gold text-xs">
                  Couples Yoga (2 Adults) &rarr;
                </Link>
                <Link to="/online-family-yoga" className="btn-ghost-gold text-xs">
                  Family Yoga (Up to 4) &rarr;
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="container-luxe">
        <hr className="rule-glow" />
      </div>

      {/* 12 — FAQ */}
      <section className="section-pad-sm">
        <div className="container-luxe">
          <div className="mx-auto max-w-3xl">
            <p className="eyebrow">
              <span className="h-px w-10 bg-[color:var(--gold)]" />
              Private yoga questions
            </p>
            <h2
              className="mt-4 font-display leading-[1.15]"
              style={{ fontSize: "clamp(1.4rem, 2.6vw, 2rem)" }}
            >
              Before you book a private session
            </h2>
            <p className="mt-4 text-sm leading-relaxed">
              If you work different hours each week, <a className="font-semibold underline underline-offset-4" href="/blog/online-yoga-for-shift-workers">check two weeks of your rota</a> before choosing a regular time.
              If you prefer fixed days, <a className="font-semibold underline underline-offset-4" href="/online-yoga-classes?plan=essential8#schedule">see the twice-weekly group schedule</a>.
            </p>
            <Accordion type="single" collapsible className="mt-6 w-full">
              {PT_FAQS.map((f, i) => (
                <AccordionItem key={f.q} value={`pt-${i}`}>
                  <AccordionTrigger className="text-left text-base">{f.q}</AccordionTrigger>
                  <AccordionContent className="text-sm leading-relaxed text-foreground/80">
                    {f.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>

            <h3 className="mt-10 text-[0.68rem] uppercase tracking-[0.24em] text-[color:var(--gold)]">
              More questions
            </h3>
            <Accordion type="single" collapsible className="mt-3 w-full">
              {PT_FAQS_MORE.map((f, i) => (
                <AccordionItem key={f.q} value={`ptm-${i}`}>
                  <AccordionTrigger className="text-left text-base">{f.q}</AccordionTrigger>
                  <AccordionContent className="text-sm leading-relaxed text-foreground/80">
                    {f.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </div>
      </section>

      {/* 13 — CLOSING CTA + CONTINUE EXPLORING */}
      <section className="section-pad-sm">
        <div className="container-luxe">
          <div className="glass-luxe mx-auto max-w-3xl rounded-[2rem] border border-[color:var(--gold)]/25 p-6 text-center md:p-10">
            <h2
              className="font-display leading-[1.15]"
              style={{ fontSize: "clamp(1.4rem, 2.6vw, 2rem)" }}
            >
              Start with a simple enquiry
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-foreground/85">
              Request a free 60-minute private yoga demo, or ask about paid packages or a custom
              plan. No payment is requested on this page.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
              <a
                href="#private-enquiry"
                className="btn-gold"
                data-cta-location="private_yoga_closing"
                onClick={(event) => jumpToEnquiry(event)}
              >
                Enquire About Private 1-on-1 Yoga
              </a>
              <Link
                to="/online-yoga-classes"
                className="text-sm text-[color:var(--gold)] hover:underline"
              >
                Compare live group classes
              </Link>
            </div>
          </div>

          {/* Compact editorial related-content row — deliberately not another
              card wall directly above the guides block below. */}
          <div className="mx-auto mt-10 max-w-3xl border-t border-white/8 pt-6">
            <h2 className="text-[0.68rem] uppercase tracking-[0.24em] text-[color:var(--gold)]">
              Continue exploring
            </h2>
            <ul className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:gap-x-6">
              {CONTINUE_EXPLORING.map((l) => (
                <li key={l.to}>
                  <Link
                    to={l.to}
                    title={l.d}
                    className="text-sm text-foreground/80 underline-offset-4 transition-colors hover:text-[color:var(--gold)] hover:underline"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <FurtherReading
        heading="Deciding between private and group"
        intro="Guides that explain how one-to-one sessions compare with our live small-group classes."
        slugs={[
          "private-online-yoga-vs-group-classes",
          "online-yoga-for-shift-workers",
          "how-much-do-online-yoga-classes-cost",
          "online-yoga-with-posture-correction",
          "online-yoga-camera-setup",
          "first-live-online-yoga-class",
        ]}
      />
    </>
  );
}

/** Beginner / Intermediate / Advanced selector with keyboard-accessible tabs. */
function LevelSelector() {
  const [active, setActive] = useState<string>(LEVELS[0].key);
  const current = LEVELS.find((l) => l.key === active) ?? LEVELS[0];

  function onKey(e: React.KeyboardEvent<HTMLButtonElement>, index: number) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = (index + (e.key === "ArrowRight" ? 1 : -1) + LEVELS.length) % LEVELS.length;
    const target = LEVELS[next]!;
    setActive(target.key);
    document.getElementById(`level-tab-${target.key}`)?.focus();
  }

  return (
    <section className="section-pad-sm">
      <div className="container-luxe">
        <p className="eyebrow">
          <span className="h-px w-10 bg-[color:var(--gold)]" />
          Every stage of practice
        </p>
        <h2
          className="mt-4 font-display leading-[1.15]"
          style={{ fontSize: "clamp(1.4rem, 2.6vw, 2rem)" }}
        >
          Private yoga for every stage of practice
        </h2>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-foreground/75">
          If you already practise, see{" "}
          <Link
            to="/blog/$slug"
            params={{ slug: "private-yoga-for-intermediate-and-advanced-students" }}
            className="text-[color:var(--gold)] hover:underline"
          >
            how intermediate and advanced students use private sessions
          </Link>
          .
        </p>

        <div role="tablist" aria-label="Practice level" className="mt-6 flex flex-wrap gap-2">
          {LEVELS.map((l, i) => (
            <button
              key={l.key}
              type="button"
              role="tab"
              id={`level-tab-${l.key}`}
              aria-selected={active === l.key}
              aria-controls={`level-panel-${l.key}`}
              tabIndex={active === l.key ? 0 : -1}
              onKeyDown={(e) => onKey(e, i)}
              onClick={() => setActive(l.key)}
              className={`min-h-[44px] rounded-full px-6 py-2.5 text-[0.72rem] uppercase tracking-[0.22em] transition-colors ${
                active === l.key
                  ? "border border-[color:var(--gold)]/60 bg-[color:var(--gold)]/12 text-[color:var(--gold)]"
                  : "border border-white/10 text-foreground/70 hover:border-[color:var(--gold)]/35"
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>

        <div
          role="tabpanel"
          id={`level-panel-${current.key}`}
          aria-labelledby={`level-tab-${current.key}`}
          className="glass-soft mt-5 rounded-[1.75rem] border border-white/8 p-6 md:p-9"
        >
          <h3 className="font-display text-xl text-foreground md:text-2xl">{current.heading}</h3>
          <ul className="mt-5 grid gap-2.5 sm:grid-cols-2">
            {current.points.map((p) => (
              <li key={p} className="text-sm leading-relaxed text-foreground/85">
                — {p}
              </li>
            ))}
          </ul>
          {"note" in current && current.note ? (
            <p className="mt-5 text-sm leading-relaxed text-foreground/70">{current.note}</p>
          ) : null}
          {"read" in current && current.read ? (
            <p className="mt-5 text-sm leading-relaxed text-foreground/75">
              <Link
                to="/blog/$slug"
                params={{ slug: current.read.slug }}
                className="text-[color:var(--gold)] hover:underline"
              >
                {current.read.label}
              </Link>
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}
