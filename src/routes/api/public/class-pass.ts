import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/api/public/class-pass")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { classPass } = await import("@/lib/class-pass/bridge.server");
        return classPass(request);
      },
    },
  },
});
