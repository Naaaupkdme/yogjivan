import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import {
  ONLINE_PLANS,
  formatUSD,
  groupDescription,
  PRIVATE_PRICING,
  privatePackagesFor,
  STUDIO_PRICING_NOTE,
  PRIVATE_DEADLINE,
  SHARED_DEADLINE,
} from "@/lib/facts/pricing";
import { sharedPackagesFor, type SharedKind } from "@/lib/facts/shared-offers";
import { usePrivatePhase, useSharedPhase } from "@/lib/pricing/phase";

export function Programs() {
  const privatePhase = usePrivatePhase();
  const sharedPhase = useSharedPhase();
  const group = ONLINE_PLANS[0];
  const solo = privatePackagesFor(privatePhase)[0];
  const sharedTotal = (kind: SharedKind) =>
    sharedPackagesFor(kind, sharedPhase).find((plan) => plan.sessions === 12)!.totalUSD;
  const options = [
    {
      label: "Small group",
      to: "/online-yoga-classes",
      hash: "pricing",
      description: `${group.classes / group.weeks} live classes a week in English. Up to 8 students.`,
      total: group.priceUSD,
      unit: "per person",
      details: groupDescription(group),
      action: "See group plans",
    },
    {
      label: "One-to-one",
      to: "/private-online-yoga",
      hash: "private-plans",
      description: "Work on your own goals with a matched teacher.",
      total: solo.totalUSD,
      unit: "for one",
      details: solo.sessions + " sessions of " + PRIVATE_PRICING.sessionMinutes + " minutes",
      action: "See private plans",
    },
    {
      label: "Yoga for two",
      to: "/online-couples-yoga",
      hash: "couples-plans",
      description: "Two adults can follow different variations with the same teacher.",
      total: sharedTotal("couples"),
      unit: "total for two",
      details: "12 sessions for two adults",
      action: "See couples plans",
    },
    {
      label: "Family",
      to: "/online-family-yoga",
      hash: "family-plans",
      description: "Share a private class with your household.",
      total: sharedTotal("family3"),
      unit: "total for three",
      details: "12 sessions · US" + formatUSD(sharedTotal("family4")) + " for four",
      action: "See family plans",
    },
  ] as const;

  return (
    <section className="container-luxe pt-[calc(var(--hdr-h,70px)+2rem)]">
      <h1 className="font-display text-4xl leading-tight md:text-6xl">
        Yoga programs &amp; pricing
      </h1>
      <p className="mt-3 text-base text-foreground/85">
        Compare prices in US dollars for the full package or{" "}
        <a href="#studio-rates" className="font-semibold underline underline-offset-4">
          ask about classes in Hai Duong
        </a>
        .
      </p>
      <div
        id="compare-online"
        className="mt-6 grid scroll-mt-28 gap-3 md:grid-cols-2 xl:grid-cols-4"
      >
        {options.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            hash={item.hash}
            className="group flex min-w-0 flex-col rounded-2xl border border-border bg-card p-5 transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-4"
          >
            <h2 className="font-display text-2xl">{item.label}</h2>
            <p className="mt-1 grow text-sm leading-relaxed text-foreground/80">
              {item.description}
            </p>
            <p className="mt-4 text-base">
              <strong className="text-2xl font-semibold">US{formatUSD(item.total)}</strong>{" "}
              {item.unit}
            </p>
            <p className="mt-1 text-sm text-foreground/80">{item.details}</p>
            <span className="mt-4 flex items-center gap-2 border-t border-border pt-3 text-sm font-semibold group-hover:underline">
              {item.action}
              <ArrowRight size={16} aria-hidden />
            </span>
          </Link>
        ))}
      </div>
      <div className="mt-5 flex flex-wrap gap-x-6 gap-y-3 text-sm font-semibold">
        <Link
          to="/blog/$slug"
          params={{ slug: "how-much-do-online-yoga-classes-cost" }}
          className="underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4"
        >
          Compare the cost per person and per class
        </Link>
        <Link
          to="/online-family-yoga"
          hash="parent-child"
          className="underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4"
        >
          Practising with a child? See parent and child options
        </Link>
      </div>
      {privatePhase !== "regular" && (
        <p className="mt-4 text-sm">
          The {solo.sessions}-session one-to-one offer ends {PRIVATE_DEADLINE}.
        </p>
      )}
      {sharedPhase !== "regular" && (
        <p className="mt-1 text-sm">
          Couples and family offers end {SHARED_DEADLINE}.
        </p>
      )}
      <div
        id="studio-rates"
        className="mt-8 flex scroll-mt-28 flex-wrap items-center justify-between gap-4 border-y border-border py-7"
      >
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl">Studio classes in Hai Duong</h2>
          <p className="mt-2 leading-relaxed text-foreground/85">
            Join us Monday to Saturday at either of our two studios. {STUDIO_PRICING_NOTE}
          </p>
        </div>
        <Link to="/contact" hash="consultation" className="btn-gold">
          Ask for studio rates
        </Link>
      </div>
    </section>
  );
}
