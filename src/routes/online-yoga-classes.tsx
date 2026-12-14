import { hreflangLinks, PAIR_ONLINE_GROUP } from "@/lib/locale-routes";
import { createFileRoute, Link } from "@tanstack/react-router";
import { FurtherReading } from "@/components/site/FurtherReading";
import { TRIAL, ONLINE_CLASS } from "@/lib/facts";
import {
  ONLINE_PLANS,
  PRIVATE_ONLINE_PRICING_SUMMARY,
  groupDescription,
} from "@/lib/facts/pricing";
import { masterImages, socialImageMeta } from "@/lib/images";
import { GroupSchedule } from "@/components/site/GroupSchedule";
const CANONICAL = "https://www.yogjivan.com/online-yoga-classes";
const ONLINE_TITLE = "Live Online Yoga Classes Before & After Work | Yog Jivan";
const ONLINE_DESC =
  "Try a free 60-minute online group yoga class in English. Up to eight students, live feedback and local times. Choose 8 classes for US$19 or 16 for US$29.";
const FAQS = [
  {
    q: "How does the free trial work?",
    a:
      TRIAL.summary +
      " Choose a plan to preview your timetable. We’ll contact you on WhatsApp to confirm an available class. There’s no obligation to join.",
  },
  {
    q: "Which plan fits a busy workweek?",
    a: "Bronze meets twice a week for four weeks. Silver meets four times a week and adds strength, slow flow and restorative practice. Both include hip mobility, meditation and Yoga Nidra.",
  },
  {
    q: "Can beginners and experienced students join?",
    a: "Yes. Everyone follows a shared sequence with supported options and optional challenges. These classes are taught in English. You can also register interest in a future specialist group.",
  },
  {
    q: "What do I need at home?",
    a: "A mat, room to move and a camera showing your full body. Keep your camera on for live feedback. Choose a private space and keep personal details out of view. We confirm the video link and setup before class.",
  },
  {
    q: "Can I take an evening class if I miss my morning group?",
    a: "Yes, when a suitable group has a spare place in the same four-week block. Ask us to confirm the switch before joining. The sequence may differ. A confirmed make-up uses the original class credit.",
  },
  {
    q: "How do I renew or change plans?",
    a: "Choose whether to renew before your next block. There is no automatic charge. If you want more or fewer days, we’ll check the new schedule with you before payment.",
  },
  {
    q: "Can I choose another time?",
    a: "Choose Suggest another time, enter your preferred local time and select the days that work. We’ll check whether we can offer a suitable group.",
  },
  {
    q: "How are longer plans scheduled?",
    a: "Gold covers 48 classes over 12 teaching weeks. Platinum includes 96 classes over 24 teaching weeks within six months. Check the full calendar, breaks and local clock changes with us before paying.",
  },
];
export const Route = createFileRoute("/online-yoga-classes")({
  head: () => ({
    meta: [
      { title: ONLINE_TITLE },
      { name: "description", content: ONLINE_DESC },
      { property: "og:title", content: ONLINE_TITLE },
      { property: "og:description", content: ONLINE_DESC },
      { property: "og:url", content: CANONICAL },
      { property: "og:type", content: "website" },
      ...socialImageMeta(masterImages.meditationPortrait),
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: ONLINE_TITLE },
      { name: "twitter:description", content: ONLINE_DESC },
    ],
    links: [{ rel: "canonical", href: CANONICAL }, ...hreflangLinks(PAIR_ONLINE_GROUP)],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Course",
          name: "Small Group Live Online Yoga Classes",
          description:
            "Live, interactive small-group online yoga classes with a Yog Jivan teacher. Beginner-friendly, with real-time posture correction.",
          provider: {
            "@type": "Organization",
            name: "Yog Jivan",
            url: "https://www.yogjivan.com",
            sameAs: "https://www.yogjivan.com",
          },
          url: CANONICAL,
          image: masterImages.meditationPortrait,
          educationalLevel: "Mixed level, beginner-friendly",
          teaches: ["Mobility", "Yin yoga", "Yoga Nidra", "Meditation"],
          inLanguage: ["en"],
          hasCourseInstance: {
            "@type": "CourseInstance",
            courseMode: "Online",
            courseWorkload: `PT${ONLINE_CLASS.durationMinutes}M`,
            location: { "@type": "VirtualLocation", url: CANONICAL },
            maximumAttendeeCapacity: ONLINE_CLASS.maxGroupSize,
          },
          offers: ONLINE_PLANS.map((p) => ({
            "@type": "Offer",
            name: `${p.label} · ${groupDescription(p)}`,
            price: p.priceUSD.toFixed(2),
            priceCurrency: "USD",
            category: "Membership",
            url: CANONICAL,
          })),
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: "https://www.yogjivan.com/" },
            { "@type": "ListItem", position: 2, name: "Online Yoga Classes", item: CANONICAL },
          ],
        }),
      },
      {
        // Mirrors the Q&A visible on this page (Quick answers + FAQ accordion).
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          url: CANONICAL,
          mainEntity: FAQS.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        }),
      },
    ],
  }),
  component: OnlineYogaClassesPage,
});

function OnlineYogaClassesPage() {
  return (
    <>
      <header className="container-luxe max-w-5xl pb-8 pt-28 sm:pt-36">
        <p className="mb-4 text-sm font-semibold uppercase tracking-[0.16em] text-[#edcc90]">
          Live in English · 60 min · Max 8
        </p>
        <h1 className="max-w-4xl font-display text-4xl leading-[1.06] sm:text-6xl">
          Live online yoga classes <span className="text-[#edcc90]">before or after work</span>
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed sm:text-lg">
          Practise at home with live teacher feedback. Start with one free group class. Plans from
          US$19 every 4 weeks.
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-4">
          <a className="btn-gold" href="#schedule" data-cta-location="online_group_hero_enquiry">
            Pick a free trial time ↓
          </a>
          <a className="py-2 underline underline-offset-4" href="#pricing">
            Compare plans
          </a>
        </div>
      </header>
      <GroupSchedule />
      <div className="container-luxe max-w-5xl">
        <h2 className="mb-4 font-display text-3xl">Before your first group class</h2>
        {FAQS.map(({ q, a }) => (
          <details key={q} className="border-t border-white/15">
            <summary className="cursor-pointer py-5 font-medium">{q}</summary>
            <p className="max-w-3xl pb-5 leading-relaxed">{a}</p>
          </details>
        ))}
        <p className="my-6 text-sm leading-relaxed">
          {PRIVATE_ONLINE_PRICING_SUMMARY}{" "}
          <Link to="/private-online-yoga" className="underline">
            View private options
          </Link>
          . Corporate groups remain quoted individually.{" "}
          <Link to="/corporate" className="underline">
            Plan a team class
          </Link>
          .
        </p>
      </div>
      <FurtherReading
        heading="Yoga around your working day"
        slugs={[
          "online-yoga-before-or-after-work",
          "live-online-yoga-canadian-winter",
          "online-yoga-camera-setup",
          "first-live-online-yoga-class",
          "how-much-do-online-yoga-classes-cost",
          "private-online-yoga-vs-group-classes",
        ]}
      />
    </>
  );
}
