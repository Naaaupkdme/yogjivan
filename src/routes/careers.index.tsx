import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect } from "react";
import { getRoleState } from "@/lib/careers/role.functions";
import { careersMeta } from "@/lib/careers/head";
import { careersEvent } from "@/lib/careers/analytics";
import { ApplyBand, CareersHero } from "@/components/careers/RoleContent";
import { useCareersUtm } from "@/components/careers/ui";

export const Route = createFileRoute("/careers/")({
  loader: () => getRoleState(),
  head: () => careersMeta({
    title: "Online Yoga Teacher Careers | Yog Jivan",
    description: "Teach authentic yoga live online from your home in India. Yog Jivan is hiring Online Yoga Teachers across its live online programmes.",
    path: "/careers",
  }),
  component: CareersPage,
});

function CareersPage() {
  const role = Route.useLoaderData();
  const utm = useCareersUtm();
  useEffect(() => { careersEvent("careers_page_view", { page_type: "landing" }); }, []);
  return (
    <div className="bg-surface">
      <CareersHero role={role} title="Teach live online yoga from India" lead="Teach from home with the Yog Jivan team. Guide students around the world in English and adapt each practice to the people in front of you." />
      <section id="requirements" aria-labelledby="open-role" className="scroll-mt-28 bg-surface text-foreground">
        <div className="mx-auto max-w-4xl px-5 py-12 sm:px-8">
          <h2 id="open-role" className="font-display text-3xl">Online Yoga Teacher</h2>
          <p className="my-4 max-w-2xl leading-relaxed">
            We look for teachers based in India with at least three years of professional yoga teaching experience, a completed Degree or Diploma in Yoga and excellent spoken English.
          </p>
          <p className="mb-3 max-w-2xl">Check the teaching space, responsibilities and selection process before you apply.</p>
          <Link to="/careers/online-yoga-teacher" search={utm} className="inline-flex min-h-[44px] items-center font-semibold text-[color:var(--careers-accent)] underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--careers-accent)]">
            Read the full Online Yoga Teacher role description →
          </Link>
        </div>
      </section>
      <ApplyBand role={role} />
    </div>
  );
}
