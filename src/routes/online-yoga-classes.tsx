import { ProgressSample } from "@/components/site/ProgressSample";
import { ArrowRight, Clock3, ChevronDown, UsersRound, Sunrise } from "lucide-react";
import { groupLanguageLinks } from "@/lib/locale-routes";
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
const ONLINE_TITLE = "Live Online Group Yoga Classes | Free Trial | Yog Jivan";
const ONLINE_DESC =
  `Try a free 60-minute online group yoga class before or after work. Up to 8 people. See local times and plans from US$${ONLINE_PLANS[0].priceUSD} for ${ONLINE_PLANS[0].classes} classes in ${ONLINE_PLANS[0].weeks} weeks.`;
const FAQS = [
  {
    q: "How can I try live online yoga classes before joining?",
    a: TRIAL.summary + " Choose your city and select a class in local time. Request a place with your name and WhatsApp number. We’ll confirm availability and send the video link. Selecting a plan only changes the preview.",
  },
  {
    q: "Can the teacher see me in a live online group yoga class?",
    a: "Yes. Up to eight students practise together with cameras on. For example, if a standing balance is difficult, you can ask for a supported version while the rest of the group continues. Choose a private demo if you want the teacher’s full attention for the hour.",
  },
  {
    q: "How do small group yoga classes work for office workers?",
    a: "Pick an hour that fits your commute. In January 2027, Toronto and New York have 06:30 and 19:00 starts. London has 07:00 and 19:30 starts. Sydney and Melbourne have 06:30 and 18:00 starts. The timetable shows the date in your city.",
  },
  {
    q: "What can beginners practise after a day at a desk?",
    a: "Try a supported balance, gentle hip and shoulder mobility, or a short breathing practice. Your teacher can offer a seated variation or a slower transition. Open a lesson in the weekly plan to see its focus.",
  },
  {
    q: "What if I can’t make any of the times?",
    a: "Choose Suggest another time and share your preferred days and start time. We’ll check what’s possible before confirming a place. If your shifts change every week, ask about a private lesson instead.",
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
    a: ONLINE_CLASS.makeup,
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
  head: ({ match }) => ({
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
    links: [{ rel: "preload", as: "image", href: "/morning.svg" }, { rel: "canonical", href: CANONICAL }, ...groupLanguageLinks(match.search)],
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
      <header className="container-luxe yj-sunrise">
        <div className="yj-landscape" aria-hidden="true"></div>
        <div className="yj-copy">
          <div className="yj-eyebrow">
            <Sunrise aria-hidden="true" size={22} />
            Small groups · Live in English
          </div>
          <h1>
            Live online yoga classes <em>before or after work</em>
          </h1>
          <p>
            Choose two or four classes a week. Your teacher watches on video and suggests a version you can try at home. Beginners are welcome.
          </p>
          <ul>
            <li>
              <Clock3 />
              60 minutes
            </li>
            <li>
              <UsersRound />
              Up to 8 people
            </li>
            <li>
              {ONLINE_PLANS[0].classes} classes in {ONLINE_PLANS[0].weeks} weeks for <strong>US${ONLINE_PLANS[0].priceUSD}</strong>
            </li>
          </ul>
          <div className="yj-actions">
            <a className="btn-gold" href="#schedule" data-cta-location="online_group_hero_enquiry">
              See free trial times <ArrowRight size={17} />
            </a>
            <a href="#pricing">
              Compare plans <ChevronDown size={16} />
            </a>
          </div>
          <p className="yj-free">One free class per new student. No card needed. Choose your city to see local times.</p>
        </div>
      </header>
      <GroupSchedule />
      <ProgressSample page="group" />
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
          "missed-live-online-yoga-class",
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
