import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import { getRoleState } from "@/lib/careers/role.functions";
import { careersMeta } from "@/lib/careers/head";
import { careersEvent } from "@/lib/careers/analytics";
import { jobPostingJsonLd } from "@/lib/careers/job-posting";
import { ApplyBand, CareersFaq, CareersHero, Opportunity, Requirements, Responsibilities, Selection, TeachingSpace } from "@/components/careers/RoleContent";

export const Route = createFileRoute("/careers/online-yoga-teacher")({
  loader: () => getRoleState(),
  head: ({ loaderData }) => {
    const base = careersMeta({
      title: "Online Yoga Teacher (Remote, India) | Yog Jivan Careers",
      description: "Full role description: teach private 1-on-1, live group, couples and family yoga online from home in India. Requirements, setup and selection stages.",
      path: "/careers/online-yoga-teacher",
    });
    const ld = loaderData ? jobPostingJsonLd(loaderData) : null;
    return { ...base, scripts: ld ? [{ type: "application/ld+json", children: JSON.stringify(ld) }] : [] };
  },
  component: RolePage,
});

function RolePage() {
  const role = Route.useLoaderData();
  useEffect(() => { careersEvent("careers_page_view", { page_type: "role_detail" }); }, []);
  return (
    <div className="bg-[color:var(--careers-ivory)]">
      <CareersHero role={role} title="Online Yoga Teacher" lead="Remote, from your home in India. Teach authentic yoga live online across private 1-on-1, live group, couples and family classes." />
      <Opportunity />
      <Requirements />
      <Responsibilities />
      <TeachingSpace />
      <Selection />
      <CareersFaq />
      <ApplyBand role={role} />
    </div>
  );
}
