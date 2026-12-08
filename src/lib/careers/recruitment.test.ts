import { describe, expect, it, vi } from "vitest";
import { applicationMode, REQUIRED_SETUP, ROLE_SLUG } from "./content";
import { csvCell, SCORE_FIELDS, scorePatchSchema, scoreTotal, statusSchema } from "./scorecard";
import { applicationSchema, type ApplicationInput } from "./schema";
import { handleApplication, type IntakeDeps } from "./submit.server";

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
  it("accepts the shorter submission with all seven days and without written screening answers", async () => {
    const legacy = application();
    const { fullName, email, whatsappCountry, whatsappLocal, basedInIndia, qualificationLevel, experience, english } = legacy.step1;
    const days = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
    const short = {
      ...legacy,
      step1: { fullName, email, whatsappCountry, whatsappLocal, basedInIndia, qualificationLevel, experience, english },
      step2: { formats: ["private", "group", "couples", "family"] },
      step3: { days, timeWindows: ["08_12"], setupReady: "discuss" },
    };
    const rpc = vi.fn<IntakeDeps["rpc"]>().mockResolvedValue({ outcome: "accepted", reference: "YJT-AAAAA-BBBBB" });
    await expect(handleApplication(short, null, { rpc, ipKey: async () => "key" })).resolves.toMatchObject({ status: 200 });
    expect(rpc).toHaveBeenCalledWith(expect.objectContaining({
      p_flags: ["setup_incomplete"], p_future_consent: false,
      p_answers: expect.objectContaining({ step3: expect.objectContaining({ days, setupReady: "discuss" }) }),
    }));
    expect((rpc.mock.calls[0]?.[0].p_answers as { step2: object }).step2).not.toHaveProperty("answerBeginner");
    expect(applicationSchema.safeParse({ ...short, step3: { days, timeWindows: ["08_12"] } }).success).toBe(false);
  });
});
