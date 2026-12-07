import { createFileRoute, Link } from "@tanstack/react-router";
import { TeacherApplicationForm } from "@/components/careers/TeacherApplicationForm";
import { getRoleState } from "@/lib/careers/role.functions";
import { careersMeta } from "@/lib/careers/head";
import { applicationMode, pickCareersUtm, ROLE_SLUG } from "@/lib/careers/content";

export const Route = createFileRoute("/careers/apply")({
  validateSearch: (search: Record<string, unknown>) => ({
    ...pickCareersUtm(search),
    role: typeof search.role === "string" ? search.role : ROLE_SLUG,
  }),
  loader: () => getRoleState(),
  head: () => careersMeta({
    title: "Apply to Teach | Yog Jivan Careers",
    description: "Apply for the remote Online Yoga Teacher role.",
    path: "/careers/apply",
    noindex: true,
  }),
  component: ApplyPage,
});

function ApplyPage() {
  const search = Route.useSearch();
  const role = Route.useLoaderData();
  const mode = applicationMode(role);
  return (
    <section className="bg-surface px-5 pb-16 pt-28 text-foreground sm:px-8">
      <div className="mx-auto max-w-3xl">
        <Link to="/careers" className="text-sm font-semibold underline">Back to Careers</Link>
        <h1 className="mt-4 font-display text-4xl sm:text-5xl">Apply to teach online</h1>
        <p className="mb-7 mt-3 text-base">Online Yoga Teacher · Remote from India</p>
        {search.role !== ROLE_SLUG
          ? <p role="status">This role is unavailable. <Link to="/careers" className="underline">View Careers</Link></p>
          : mode === "unavailable"
            ? <p role="status" className="rounded-xl bg-surface-2 p-5">{role.status === "paused" ? "Applications are paused for now." : "Applications for this role are currently closed."}</p>
            : <TeacherApplicationForm utm={pickCareersUtm(search)} preview={mode === "preview"} />}
      </div>
    </section>
  );
}
