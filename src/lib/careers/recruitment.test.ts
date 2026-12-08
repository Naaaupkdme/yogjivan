import { describe, expect, it, vi } from "vitest";
import { applicationMode, REQUIRED_SETUP, ROLE_SLUG } from "./content";
import { csvCell, SCORE_FIELDS, scorePatchSchema, scoreTotal, statusSchema } from "./scorecard";
import { applicationSchema, type ApplicationInput } from "./schema";
import { handleApplication, type IntakeDeps } from "./submit.server";
import { isWhatsAppPilotActive, sendWhatsAppReceipt } from "./whatsapp-receipt.server";

function application(): ApplicationInput {
  return {
    role: ROLE_SLUG,
    idempotencyKey: "synthetic-careers-test-001",
    utm: { utm_campaign: "teacher-recruitment", utm_source: "person@example.invalid" },
    step1: {
      fullName: "Synthetic Applicant", email: "applicant@example.invalid", whatsappCountry: "+91",
      whatsappLocal: "9990000000", city: "Pune", state: "Maharashtra", basedInIndia: "yes",
      qualificationLevel: "diploma", qualificationTitle: "Diploma in Yoga", institution: "Example University",
      completionYear: "2020", experience: "3_5", english: "advanced",
    },
    step2: {
      styles: ["hatha"], formats: ["private", "group", "couples", "family"],
      onlineExperience: "1_2", international: "occasionally",
      answerBeginner: "I would show a simple option and check their comfort throughout.",
      answerPain: "I would stop the movement and offer a comfortable alternative.",
    },
    step3: {
      days: ["mon"], timeWindows: ["08_12"], capacity: "1_2", start: "2w",
      setup: [...REQUIRED_SETUP], willingInterview: "yes",
    },
    step4: { accuracy: true, privacyAck: true },
  };
}

describe("teacher application intake", () => {
  it("persists WhatsApp opt-in and attempts a receipt only for a newly accepted application", async () => {
    const a = application();
    const id = "fake-id";
    const reference = "YJT-AAAAA-BBBBB";
    const rpc = vi.fn<IntakeDeps["rpc"]>()
      .mockResolvedValueOnce({ outcome: "accepted", id, reference })
      .mockResolvedValueOnce({ outcome: "accepted", id, reference })
      .mockResolvedValueOnce({ outcome: "replay", id, reference });
    const whatsappReceipt = vi.fn().mockRejectedValue(new Error("transport unavailable"));
    const deps = { rpc, ipKey: async () => "key", whatsappReceipt };
    await handleApplication(a, null, deps);
    expect(whatsappReceipt).not.toHaveBeenCalled();
    a.step4.whatsappConsent = true;
    expect((await handleApplication(a, null, deps)).status).toBe(200);
    expect(rpc).toHaveBeenLastCalledWith(expect.objectContaining({
      p_answers: expect.objectContaining({ contact: { whatsapp_application_updates: true } }),
    }));
    expect((await handleApplication(a, null, deps)).status).toBe(200);
    expect(whatsappReceipt).toHaveBeenCalledExactlyOnceWith({
      id, reference, firstName: "Synthetic", whatsapp: "+919990000000",
    });
  });

  it("gates WATI delivery to the six-day pilot window", () => {
    const start = "2026-12-08T12:00:00Z";
    const first = Date.parse(start);
    const end = Date.parse("2026-12-14T12:00:00Z");
    expect(isWhatsAppPilotActive(undefined, first)).toBe(false);
    expect(isWhatsAppPilotActive("2026-12-08T12:00", first)).toBe(false);
    expect(isWhatsAppPilotActive(start, first - 1)).toBe(false);
    expect(isWhatsAppPilotActive(start, first)).toBe(true);
    expect(isWhatsAppPilotActive(start, end - 1)).toBe(true);
    expect(isWhatsAppPilotActive(start, end)).toBe(false);
  });

  it("sends only approved template variables and does not report API acceptance as delivery", async () => {
    const request = vi.fn<typeof fetch>().mockResolvedValue(Response.json({ result: true }));
    const recipient = { reference: "YJT-AAAAA-BBBBB", firstName: "Synthetic", whatsapp: "+919990000000" };
    expect(await sendWhatsAppReceipt(recipient, "test-token", request)).toBe("whatsapp_receipt_accepted");
    expect(request).toHaveBeenCalledTimes(1);
    const [url, init] = request.mock.calls[0]!;
    expect(String(url)).toContain("whatsappNumber=919990000000");
    expect(JSON.parse(String(init?.body))).toEqual({
      template_name: "yogjivan_teacher_application_received",
      channel_number: "84782046066",
      broadcast_name: "Yog Jivan Careers",
      parameters: [{ name: "name", value: "Synthetic" }, { name: "application_reference", value: "YJT-AAAAA-BBBBB" }],
    });
    request.mockResolvedValueOnce(Response.json({ result: false }));
    expect(await sendWhatsAppReceipt(recipient, "test-token", request)).toBe("whatsapp_receipt_rejected");
    request.mockRejectedValueOnce(new Error("timeout"));
    expect(await sendWhatsAppReceipt(recipient, "test-token", request)).toBe("whatsapp_receipt_uncertain");
    expect(request).toHaveBeenCalledTimes(3);
  });

  it("saves all four formats with minimal campaign data and private answers", async () => {
    const a = application();
    const rpc = vi.fn<IntakeDeps["rpc"]>().mockResolvedValue({ outcome: "accepted", reference: "YJT-AAAAA-BBBBB" });
    const result = await handleApplication(a, "192.0.2.1", { rpc, ipKey: async () => "fake-test-key" });
    expect(result).toEqual({ status: 200, body: { ok: true, reference: "YJT-AAAAA-BBBBB" } });
    expect(rpc).toHaveBeenCalledWith(expect.objectContaining({
      p_attribution: { utm_campaign: "teacher-recruitment" }, p_ip_hash: expect.stringMatching(/^[a-f0-9]{64}$/),
      p_whatsapp: "+919990000000", p_flags: [], p_future_consent: false,
      p_answers: expect.objectContaining({ step2: expect.objectContaining({ formats: a.step2.formats }) }),
    }));
    expect((rpc.mock.calls[0]?.[0].p_answers as { step1: object }).step1).not.toHaveProperty("email");
  });

  it("keeps review flags separate from acceptance", async () => {
    const a = application();
    a.step1.experience = "lt3";
    a.step3.setup = ["device"];
    const rpc = vi.fn<IntakeDeps["rpc"]>().mockResolvedValue({ outcome: "accepted", reference: "YJT-AAAAA-BBBBB" });
    await expect(handleApplication(a, null, { rpc, ipKey: async () => "fake-test-key" })).resolves.toMatchObject({ status: 200 });
    expect(rpc).toHaveBeenCalledWith(expect.objectContaining({ p_flags: ["under_3_years_experience", "setup_incomplete"] }));
  });

  it("rejects invalid acknowledgement, unsafe links and automated honeypot submissions", async () => {
    const a = application();
    expect(applicationSchema.safeParse({ ...a, step4: { accuracy: true, privacyAck: false } }).success).toBe(false);
    expect(applicationSchema.safeParse({ ...a, step2: { ...a.step2, videoLink: "http://example.invalid" } }).success).toBe(false);
    const rpc = vi.fn<IntakeDeps["rpc"]>();
    await expect(handleApplication({ ...a, hp: "filled" }, null, { rpc, ipKey: async () => null })).resolves.toMatchObject({ status: 400 });
    expect(rpc).not.toHaveBeenCalled();
  });

  it("returns the original reference on retry without another receipt", async () => {
    const rpc = vi.fn<IntakeDeps["rpc"]>().mockResolvedValue({ outcome: "replay", reference: "YJT-AAAAA-BBBBB" });
    const record = vi.fn();
    const result = await handleApplication(application(), null, {
      rpc, ipKey: async () => "key", receipt: { enabled: async () => true, provider: null, record },
    });
    expect(result.body.reference).toBe("YJT-AAAAA-BBBBB");
    expect(record).not.toHaveBeenCalled();
  });

  it.each([["conflict", 409], ["closed", 409], ["rate_limited", 429]] as const)("maps %s to %i", async (outcome, status) => {
    const rpc = vi.fn<IntakeDeps["rpc"]>().mockResolvedValue({ outcome });
    await expect(handleApplication(application(), null, { rpc, ipKey: async () => "key" })).resolves.toMatchObject({ status });
  });

  it("does not claim success if persistence or throttling configuration is unavailable", async () => {
    const rpc = vi.fn<IntakeDeps["rpc"]>().mockRejectedValue(new Error("unavailable"));
    await expect(handleApplication(application(), null, { rpc, ipKey: async () => "key" })).resolves.toMatchObject({ status: 503 });
    await expect(handleApplication(application(), null, { rpc, ipKey: async () => null })).resolves.toMatchObject({ status: 503 });
    expect(rpc).toHaveBeenCalledTimes(1);
  });
});

describe("staff notifications", () => {
  const accepted = { outcome: "accepted", id: "synthetic-id", reference: "YJT-AAAAA-BBBBB" } as const;

  it("notifies staff only for a newly saved application and only receives its reference and ID", async () => {
    const rpc = vi.fn<IntakeDeps["rpc"]>()
      .mockResolvedValueOnce(accepted)
      .mockResolvedValueOnce({ outcome: "replay", reference: accepted.reference });
    const notifyStaff = vi.fn().mockResolvedValue(undefined);
    const deps = { rpc, ipKey: async () => "key", notifyStaff };
    const first = await handleApplication(application(), null, deps);
    const retry = await handleApplication(application(), null, deps);
    expect(first).toEqual(retry);
    expect(notifyStaff).toHaveBeenCalledExactlyOnceWith({ id: accepted.id, reference: accepted.reference });
  });

  it("keeps the saved application available even if staff notification errors", async () => {
    const rpc = vi.fn<IntakeDeps["rpc"]>().mockResolvedValue(accepted);
    const notifyStaff = vi.fn().mockRejectedValue(new Error("test notification failure"));
    const log = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      await expect(handleApplication(application(), null, { rpc, ipKey: async () => "key", notifyStaff }))
        .resolves.toEqual({ status: 200, body: { ok: true, reference: accepted.reference } });
      expect(log).toHaveBeenCalledOnce();
    } finally {
      log.mockRestore();
    }
  });
});

describe("staff scorecard and receipts", () => {
  it("enforces the manual score and valid review statuses", () => {
    const full = Object.fromEntries(SCORE_FIELDS.map(({ key, max }) => [key, max]));
    expect(scoreTotal(scorePatchSchema.parse(full))).toBe(100);
    expect(scoreTotal({ score_english: 25 })).toBeNull();
    expect(scorePatchSchema.safeParse({ score_setup: 6 }).success).toBe(false);
    expect(statusSchema.safeParse("shortlisted").success).toBe(true);
    expect(statusSchema.safeParse("automatically_hired").success).toBe(false);
    expect(csvCell(" =2+2")).toBe(`"' =2+2"`);
    expect(csvCell('A "quote"')).toBe('"A ""quote"""');
  });

  it("keeps the saved reference if the optional email provider fails", async () => {
    const send = vi.fn().mockRejectedValue(new Error("offline"));
    const record = vi.fn();
    const rpc = vi.fn<IntakeDeps["rpc"]>().mockResolvedValue({
      outcome: "accepted", reference: "YJT-AAAAA-BBBBB", id: "synthetic-row",
    });
    const result = await handleApplication(application(), null, {
      rpc, ipKey: async () => "key", receipt: { enabled: async () => true, provider: { send }, record },
    });
    expect(result).toMatchObject({ status: 200, body: { reference: "YJT-AAAAA-BBBBB" } });
    expect(record).toHaveBeenCalledWith("synthetic-row", "failed");
  });
});

describe("application preview availability", () => {
  it("shows the form for review if the database is unavailable or the opening is not yet dated", () => {
    expect(applicationMode({ status: "unknown", openings: 10, datePosted: null })).toBe("preview");
    expect(applicationMode({ status: "open", openings: 10, datePosted: null })).toBe("preview");
  });

  it("enables submission only for an explicitly open, dated role", () => {
    const role = { openings: 10, datePosted: "2026-12-08" };
    expect(applicationMode({ ...role, status: "open" })).toBe("apply");
    expect(applicationMode({ ...role, status: "paused" })).toBe("unavailable");
    expect(applicationMode({ ...role, status: "closed" })).toBe("unavailable");
  });
});

describe("short Careers application", () => {
  it("accepts all seven days without teaching-format or fixed time-window selections", async () => {
    const legacy = application();
    const { fullName, email, whatsappCountry, whatsappLocal, basedInIndia, qualificationLevel, experience, english } = legacy.step1;
    const days = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
    const short = {
      ...legacy,
      step1: { fullName, email, whatsappCountry, whatsappLocal, basedInIndia, qualificationLevel, experience, english },
      step2: {},
      step3: { days, setupReady: "discuss" },
    };
    const rpc = vi.fn<IntakeDeps["rpc"]>().mockResolvedValue({ outcome: "accepted", reference: "YJT-AAAAA-BBBBB" });
    await expect(handleApplication(short, null, { rpc, ipKey: async () => "key" })).resolves.toMatchObject({ status: 200 });
    expect(rpc).toHaveBeenCalledWith(expect.objectContaining({
      p_flags: ["setup_incomplete"], p_future_consent: false,
      p_answers: expect.objectContaining({ step3: expect.objectContaining({ days, setupReady: "discuss" }) }),
    }));
    const answers = rpc.mock.calls[0]?.[0].p_answers as { step2: object; step3: object };
    expect(answers.step2).not.toHaveProperty("formats");
    expect(answers.step3).not.toHaveProperty("timeWindows");
    expect(applicationSchema.safeParse({ ...short, step3: { days } }).success).toBe(false);
  });
});
