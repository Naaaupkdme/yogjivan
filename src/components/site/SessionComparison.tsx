import { privatePackagesFor, PRIVATE_DEADLINE, SHARED_DEADLINE } from "@/lib/facts/pricing";
import { sharedPackagesFor } from "@/lib/facts/shared-offers";
import { usePrivatePhase, useSharedPhase } from "@/lib/pricing/phase";

export function SessionComparison() {
  const solo = usePrivatePhase();
  const shared = useSharedPhase();
  const rows = [
    { label: "One-to-one", people: 1, total: privatePackagesFor(solo).find(p => p.sessions === 12)!.totalUSD, href: "/private-online-yoga#private-plans" },
    ...(["couples", "family3", "family4"] as const).map((kind, i) => ({
      label: kind === "couples" ? "Two adults" : i === 1 ? "Family of three" : "Family of four",
      people: i + 2,
      total: sharedPackagesFor(kind, shared).find(p => p.sessions === 12)!.totalUSD,
      href: kind === "couples" ? "/online-couples-yoga#couples-plans" : "/online-family-yoga#family-plans",
    })),
  ];
  return (
    <div className="rounded-2xl border border-border bg-card p-5 text-foreground">
      <p>These are full prices for 12 private sessions. The smaller figure assumes everyone attends every session and splits the price equally.</p>
      <ul className="mt-3 divide-y divide-border">
        {rows.map(row => (
          <li key={row.label}>
            <a className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-4 focus-visible:outline-2" href={row.href}>
              <span className="font-semibold underline underline-offset-4">{row.label}</span>
              <span className="tabular-nums">
                <strong>US${row.total} total</strong>
                <span className="block text-sm">≈ US${(row.total / (12 * row.people)).toFixed(2)} per person per session</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
      {solo !== "regular" && shared !== "regular" && PRIVATE_DEADLINE === SHARED_DEADLINE ?
        <p className="text-sm">These 12-session offers run until {SHARED_DEADLINE}.</p> :
        <>
          {solo !== "regular" && <p>One-to-one offer until {PRIVATE_DEADLINE}.</p>}
          {shared !== "regular" && <p>Couples and family offers until {SHARED_DEADLINE}.</p>}
        </>}
    </div>
  );
}
