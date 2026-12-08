import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { from, rpc, notify } = vi.hoisted(() => ({
  from: vi.fn(),
  rpc: vi.fn(),
  notify: vi.fn(),
}));

vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { from, rpc } }));
vi.mock("@/lib/help/notify.server", () => ({ notifyFeedback: notify }));

import { Route as Ask } from "@/routes/api/public/help/ask";
import { Route as Feedback } from "@/routes/api/public/help/feedback";

function handler(route: typeof Ask | typeof Feedback) {
  const handlers = route.options.server?.handlers as unknown as {
    POST: (context: { request: Request }) => Promise<Response>;
  };
  return (body: object) => handlers.POST({
    request: new Request("https://www.yogjivan.com", {
      method: "POST",
      headers: { origin: "https://www.yogjivan.com", "content-type": "application/json" },
      body: JSON.stringify(body),
    }),
  });
}

function settings(key: string | null = "fixture-key") {
  return { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { fingerprint_key: key } }) }) }) };
}

describe("public Help response privacy", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv("LOVABLE_API_KEY", "unused-fixture");
  });
  afterEach(() => vi.unstubAllEnvs());

  it.each(["global_cap", "user_cap"])("keeps %s in internal counters", async (cap) => {
    from.mockReturnValue(settings());
    rpc.mockResolvedValueOnce({ data: cap }).mockResolvedValueOnce({});
    const response = await handler(Ask)({ q: "What styles do you teach?", lang: "EN" });
    expect(await response.json()).toEqual({ ok: true, kind: "unavailable", lang: "EN" });
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(rpc).toHaveBeenLastCalledWith("help_ai_outcome", { p_outcome: cap });
  });

  it("keeps staff notification state out of feedback receipts", async () => {
    from.mockImplementation((table: string) => table === "automation_settings" ? settings() : ({
      select: () => ({ eq: () => ({ gte: async () => ({ count: 0 }) }) }),
      insert: () => ({ select: () => ({ single: async () => ({ data: { id: "internal", ticket_id: "YJ-FB-TEST" } }) }) }),
    }));
    notify.mockResolvedValue("sent");
    const response = await handler(Feedback)({ kind: "suggestion", message: "Synthetic suggestion." });
    expect(await response.json()).toEqual({ ok: true, ticket_id: "YJ-FB-TEST" });
    expect(notify).toHaveBeenCalledOnce();
  });

  it("keeps the feedback rate limit without returning the limit or count", async () => {
    from.mockImplementation((table: string) => table === "automation_settings" ? settings() : ({
      select: () => ({ eq: () => ({ gte: async () => ({ count: 3 }) }) }),
    }));
    const response = await handler(Feedback)({ kind: "suggestion", message: "Synthetic suggestion." });
    expect(response.status).toBe(429);
    expect(await response.json()).toEqual({ ok: false });
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(notify).not.toHaveBeenCalled();
  });

  it("does not use a predictable fingerprint when its private key is missing", async () => {
    from.mockReturnValue(settings(null));
    const result = await handler(Ask)({ q: "What styles do you teach?", lang: "EN" });
    expect(await result.json()).toEqual({ ok: true, kind: "unavailable", lang: "EN" });
    const feedback = await handler(Feedback)({ kind: "suggestion", message: "Synthetic suggestion." });
    expect(feedback.status).toBe(503);
    expect(rpc).not.toHaveBeenCalled();
    expect(from.mock.calls).toEqual([["automation_settings"], ["automation_settings"]]);
  });
});
