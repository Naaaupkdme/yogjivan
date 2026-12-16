import { createFileRoute, notFound } from "@tanstack/react-router";

export const Route = createFileRoute("/member-preview/$role")({
  beforeLoad: ({ params }) => {
    if (!import.meta.env.DEV || !["member", "teacher", "owner"].includes(params.role)) throw notFound();
  },
  component: () => null,
});
