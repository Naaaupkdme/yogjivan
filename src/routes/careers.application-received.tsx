import { createFileRoute, Link, useRouterState } from "@tanstack/react-router";
import { careersMeta } from "@/lib/careers/head";

declare module "@tanstack/react-router" {
  interface HistoryState {
    careersRef?: string;
  }
}

export const Route = createFileRoute("/careers/application-received")({
  head: () => careersMeta({ title: "Application received | Yog Jivan", description: "Recruitment application receipt.", path: "/careers/application-received", noindex: true }),
  component: ApplicationReceived,
});

function ApplicationReceived() {
  const reference = useRouterState({ select: (state) => state.location.state.careersRef });
  const hasReceipt = typeof reference === "string" && /^YJT-[A-HJ-NP-Z2-9]{5}-[A-HJ-NP-Z2-9]{5}$/.test(reference);
  return (
    <section className="bg-[color:var(--careers-ivory)] px-5 pb-20 pt-32 text-[color:var(--careers-ink)]">
      <div className="mx-auto max-w-xl rounded-2xl border border-[color:var(--pine)]/25 bg-white p-7 sm:p-10">
        <h1 className="font-display text-4xl">{hasReceipt ? "Thank you for applying" : "Application receipt unavailable"}</h1>
        {hasReceipt ? <>
          <p className="mt-4">Your application to Yog Jivan has been received.</p>
          <p className="mt-3">Application reference <strong className="font-mono">{reference}</strong></p>
          <p className="mt-4">Our team reviews applications and contacts shortlisted candidates about an interview and teaching demonstration. Submission does not guarantee selection.</p>
        </> : <p className="mt-4">Your receipt appears immediately after a successful application on this device.</p>}
        <Link to="/careers" className="mt-6 inline-flex min-h-[44px] items-center font-semibold underline">Back to Careers</Link>
      </div>
    </section>
  );
}
