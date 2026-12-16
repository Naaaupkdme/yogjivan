import { createFileRoute, notFound } from "@tanstack/react-router";
import { workspaceLabels } from "@/lib/member/portal-model";

const isWorkspace = (value: string): value is keyof typeof workspaceLabels =>
  Object.prototype.hasOwnProperty.call(workspaceLabels, value);

export const Route = createFileRoute("/member/$workspace")({
  ssr: "data-only",
  beforeLoad: ({ params }) => { if (!isWorkspace(params.workspace)) throw notFound(); },
  headers: () => ({ "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow", "Referrer-Policy": "no-referrer" }),
  head: ({ params }) => ({
    meta: [{ title: `${isWorkspace(params.workspace) ? workspaceLabels[params.workspace] : "Portal"} | Yog Jivan` },
      { name: "robots", content: "noindex, nofollow" }],
  }),
  component: () => null,
});
