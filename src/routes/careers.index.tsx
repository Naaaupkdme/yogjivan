import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect } from "react";
import { getRoleState } from "@/lib/careers/role.functions";
import { careersMeta } from "@/lib/careers/head";
import { careersEvent } from "@/lib/careers/analytics";
import { ApplyBand, CareersFaq, CareersHero, Opportunity, Requirements, Selection, TeachingSpace } from "@/components/careers/RoleContent";
import { useCareersUtm } from "@/components/careers/ui";

export const Route = createFileRoute("/careers/")({
  loader: () => getRoleState(),
  head: () => careersMeta({
    title: "Online Yoga Teacher Careers | Yog Jivan",
    description: "Teach authentic yoga live online from your home in India. Yog Jivan is hiring Online Yoga Teachers for private, group, couples and family classes.",
    path: "/careers",
  }),
  component: CareersPage,
});

function CareersPage() {
  const role = Route.useLoaderData();
  const utm = useCareersUtm();
  useEffect(() => { careersEvent("careers_page_view", { page_type: "landing" }); }, []);
  return (
    <div className="bg-[color:var(--careers-ivory)]">
      <CareersHero role={role} title="Teach Yoga. Inspire the World." lead="Join Yog Jivan’s international online teaching team and share authentic yoga with students worldwide." />
      <Opportunity />
      <div className="bg-[color:var(--careers-ivory)] text-[color:var(--careers-ink)]">
        <div className="mx-auto max-w-5xl px-5 pb-2 sm:px-8">
          <Link to="/careers/online-yoga-teacher" search={utm} className="inline-flex min-h-[44px] items-center font-semibold text-[color:var(--pine)] underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--pine)]">
            Read the full Online Yoga Teacher role description →
          </Link>
        </div>
      </div>
      <Requirements />
      <TeachingSpace />
      <Selection />
      <CareersFaq />
      <ApplyBand role={role} />
    </div>
  );
}
