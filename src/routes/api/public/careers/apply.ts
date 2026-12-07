import { createFileRoute } from "@tanstack/react-router";
import { clientIp, isAllowedOrigin } from "@/lib/leads/intake";

const MAX = 24_000;

async function readApplicationBody(request: Request): Promise<string | null> {
  const reader = request.body?.getReader();
  if (!reader) return "";
  const decoder = new TextDecoder();
  let bytes = 0;
  let text = "";
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) return text + decoder.decode();
      bytes += value.byteLength;
      if (bytes > MAX) {
        await reader.cancel();
        return null;
      }
      text += decoder.decode(value, { stream: true });
    }
  } finally {
    reader.releaseLock();
  }
}

// Native teacher application endpoint. Browser-only (allowed Origin), no CORS,
// persists through submit_teacher_application() before returning success.
export const Route = createFileRoute("/api/public/careers/apply")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const headers = { "cache-control": "no-store" };
        const origin = request.headers.get("origin");
        if (origin !== new URL(request.url).origin || !isAllowedOrigin(origin)) return Response.json({ ok: false, error: "Forbidden" }, { status: 403, headers });
        if (!(request.headers.get("content-type") ?? "").includes("application/json")) return Response.json({ ok: false, error: "Unsupported" }, { status: 415, headers });
        if (Number(request.headers.get("content-length") ?? 0) > MAX) return Response.json({ ok: false, error: "Too large" }, { status: 413, headers });
        const text = await readApplicationBody(request);
        if (text === null) return Response.json({ ok: false, error: "Too large" }, { status: 413, headers });
        let json: unknown = null;
        try { json = JSON.parse(text); } catch { /* invalid */ }
        const { handleApplication, liveDeps } = await import("@/lib/careers/submit.server");
        let deps;
        try { deps = await liveDeps(); } catch {
          return Response.json({ ok: false, error: "We could not save your application right now. Please try again shortly." }, { status: 503, headers });
        }
        const r = await handleApplication(json, clientIp(request.headers), deps);
        return Response.json(r.body, { status: r.status, headers });
      },
    },
  },
});
