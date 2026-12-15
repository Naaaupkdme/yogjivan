import { masterImages, socialImageMeta } from "@/lib/images";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Programs } from "@/components/site/Programs";
import { FurtherReading } from "@/components/site/FurtherReading";
import { breadcrumbSchema, serviceSchema } from "@/lib/schema";
import { PRIVATE_PRICING } from "@/lib/facts/pricing";

const TITLE = "Yoga Programs & Pricing in Hai Duong | Yog Jivan";
// The static search index reads this literal. Pricing parity is tested against PRIVATE_PRICING.
const DESCRIPTION =
  "Compare Yog Jivan studio classes in Hai Duong, 60-minute private online yoga packages, and live small-group online yoga.";

export const Route = createFileRoute("/programs")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:url", content: "https://www.yogjivan.com/programs" },
      { property: "og:type", content: "website" },
      ...socialImageMeta(masterImages.groupCelebration),
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESCRIPTION },
    ],
    links: [{ rel: "canonical", href: "https://www.yogjivan.com/programs" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify(breadcrumbSchema("Programs", "/programs")),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify(
          serviceSchema({
            name: "Studio Yoga Classes in Hai Duong",
            serviceType: "Yoga Class",
            description:
              "Group yoga classes at the Yog Jivan studios in the Hai Duong urban area of Hai Phong, taught by the Yog Jivan teaching team founded and led by Master Anil Choudhary, with attention to alignment and steady progression.",
            areaServed: "Hai Duong, Vietnam",
            url: "/programs",
          }),
        ),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify(
          serviceSchema({
            name: "Private Yoga Sessions",
            serviceType: "Private Yoga Session",
            description: `Live ${PRIVATE_PRICING.sessionMinutes}-minute one-on-one yoga sessions with a matched Yog Jivan teacher, in studio or online, adapted to your experience and goals. Ask about schedule, packages or a custom plan.`,
            areaServed: "Hai Duong, Vietnam",
            url: "/private-online-yoga",
          }),
        ),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify(
          serviceSchema({
            name: "Online Yoga Classes",
            serviceType: "Online Yoga Class",
            description:
              "Live small-group online yoga classes with a maximum of 8 students, led by a Yog Jivan teacher in English for students worldwide.",
            areaServed: "Worldwide",
            url: "/online-yoga-classes",
          }),
        ),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify(
          serviceSchema({
            name: "Corporate Wellness Yoga",
            serviceType: "Corporate Wellness Program",
            description:
              "On-site and online yoga sessions for teams in Vietnam — guided movement, breathing practice and relaxation suitable for workplace settings.",
            areaServed: "Vietnam",
            url: "/corporate",
          }),
        ),
      },
    ],
  }),
  component: () => (
    <>
      <Programs />
      <section className="section-pad-sm">
        <div className="container-luxe">
          <p className="eyebrow">
            <span className="h-px w-10 bg-[color:var(--gold)]" />
            Classes for organisations
          </p>
          <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
            <span>
              Workplace movement:{" "}
              <Link
                to="/corporate"
                className="text-[color:var(--gold)] font-medium hover:underline"
              >
                Corporate Yoga
              </Link>
              .
            </span>
            <span>
              Play-based school sessions:{" "}
              <Link
                to="/school-yoga"
                className="text-[color:var(--gold)] font-medium hover:underline"
              >
                School Yoga
              </Link>
              .
            </span>
          </div>
          <div className="mt-6">
            <p className="eyebrow">
              <span className="h-px w-10 bg-[color:var(--gold)]" />
              Focus areas
            </p>
            <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
              <span>
                <Link to="/yoga-for-back-pain" className="text-[color:var(--gold)] hover:underline">
                  Yoga for back pain
                </Link>
              </span>
              <span>
                <Link to="/yoga-for-stress" className="text-[color:var(--gold)] hover:underline">
                  Yoga for stress & anxiety
                </Link>
              </span>
              <span>
                <Link
                  to="/yoga-for-weight-loss"
                  className="text-[color:var(--gold)] hover:underline"
                >
                  Yoga for weight loss
                </Link>
              </span>
            </div>
          </div>
        </div>
      </section>
      <FurtherReading
        heading="Choosing your first class"
        intro="Guides that explain the studio, online and private options in more detail."
        slugs={[
          "yoga-classes-hai-duong-beginners-guide",
          "private-online-yoga-vs-group-classes",
          "live-online-yoga-vs-youtube",
        ]}
      />
      <div className="container-luxe flex flex-wrap items-center justify-center gap-5 pb-16">
        <Link to="/contact" hash="consultation" className="btn-gold">
          Ask about classes
        </Link>
        <a href="#compare-online" className="btn-ghost-gold">
          Compare online plans
        </a>
      </div>
    </>
  ),
});
