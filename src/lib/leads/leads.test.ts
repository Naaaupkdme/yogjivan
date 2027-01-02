import { describe, expect, it } from "vitest";
import { normalizePhone, waMeLink } from "./phone";
import { generateReply, safeGoals } from "./reply";
import { buildLeadPayload, type LeadRow } from "./payload";
import { formatTelegramAlert } from "./telegram-format";
import { formOwnedValues, planSheetUpsert, MANUAL_HEADERS, colLetter } from "./sheet-plan";
import { telegramOutcome, sheetOutcome } from "./outcomes";

const HEADER = [
  "CRM Lead ID","Name","Age","WhatsApp","WhatsApp Link","Email","Goals","Preferred Experience","Preferred Time",
  "Health Notes","Health Tags","Experience Level","Status","Source","Market","Timezone","Funnel","Landing First Touch",
  "Landing Page","UTM Source","First Touch At","Created At (UTC)","Updated At (UTC)","Session ID","Meta JSON",
  "Country/Region (inferred)","Record Type","Priority","Funnel Stage","Contact Status","Last Contact","Next Follow-up",
  "Owner","Notes","Duplicate Key","Source UUID","Lead Status","Demo Status","Next Action","Response Status",
  "Contacted Via","Country Code","Mobile Number","WhatsApp Full Number","Phone Original Input","Phone Validation","AI Score","AI Summary","Worth a Call",
];

function lead(over: Partial<LeadRow> = {}): LeadRow {
  return {
    id: "11111111-1111-4111-8111-111111111111",
    crm_lead_id: "YJ-WEB-0007",
    name: "Test Synthetic",
    whatsapp: "+12025550123",
    email: null,
    goals: ["Private 1-on-1 online yoga"],
    preferred_experience: "Private 1-on-1 online yoga",
    preferred_time: null,
    experience_level: "Beginner",
    status: "submitted",
    source: "website",
    session_id: null,
    meta: { timezone: "America/New_York", landing_page: "/private-online-yoga" },
    created_at: "2026-09-26T00:00:00Z",
    updated_at: "2026-09-26T00:00:00Z",
    health_present: false,
    ...over,
  };
}

describe("phone normalization", () => {
  it.each([
    ["+1 202 555 0123", "+1", false],
    ["+32465118574", "+32", true],
    ["+84782555589", "+84", true],
    ["+971589929878", "+971", true],
  ])("parses %s", (input, cc, mustBeValid) => {
    const r = normalizePhone(input);
    expect(r.country_code).toBe(cc);
    if (mustBeValid) {
      expect(r.phone_validation).toBe("valid");
      expect(r.whatsapp_full_number).toMatch(/^\+\d+$/);
      expect(r.mobile_number).toMatch(/^\d+$/);
    }
    expect(r.phone_original).toBe(input);
  });
  it("keeps 00 prefix as international", () => {
    expect(normalizePhone("0084782555589").whatsapp_full_number).toBe("+84782555589");
  });
  it("rejects invalid input with no link", () => {
    const r = normalizePhone("hello123");
    expect(r.phone_validation).toBe("needs_review");
    expect(r.whatsapp_full_number).toBeNull();
    expect(waMeLink(r.whatsapp_full_number)).toBeNull();
  });
  it("never guesses a country for an ambiguous national number", () => {
    const r = normalizePhone("0912345678");
    expect(r.phone_validation).toBe("needs_review");
    expect(r.reason).toBe("no_country_code_ambiguous");
    expect(r.country_code).toBeNull();
  });
  it("does not silently fix a trunk zero after +84", () => {
    const r = normalizePhone("+840505477892");
    expect(r.phone_validation).toBe("needs_review");
    expect(r.reason).toBe("trunk_zero_after_country_code");
    expect(r.whatsapp_full_number).toBeNull();
  });
});

describe("reply generator + privacy", () => {
  const qCount = (r: string) => (r.match(/\?/g) ?? []).length;
  it("private beginner: Master Anil assessment, asks only timing", () => {
    const r = generateReply({ name: "Asha K", preferred_experience: "Private 1-on-1 online yoga", funnel: null, source: "website",
      goals: [], preferred_time: null, timezone: "Asia/Dubai", experience_level: "Beginner", health_present: false });
    expect(r).toMatch(/Master Anil/);
    expect(r).toMatch(/Asia\/Dubai/);
    expect(r).not.toMatch(/pain|injury|restriction/i);
    expect(qCount(r)).toBe(1);
    expect(r).not.toMatch(/\$|USD|price/i);
  });
  it("health present => care-first, no conditions, one question max", () => {
    const r = generateReply({ name: "B", preferred_experience: "Private", funnel: null, source: null,
      goals: ["Back, neck or posture support", "Thyroid"], preferred_time: "Evening", timezone: null,
      experience_level: null, health_present: true });
    expect(r).toMatch(/health information/);
    expect(r).not.toMatch(/thyroid|back|neck/i);
    expect(r).not.toMatch(/\bcure|\bheal\b|\bheals|treat/i);
    expect(r).toMatch(/evening/);
    expect(qCount(r)).toBeLessThanOrEqual(1);
  });
  it("group: no availability promise, asks only days/time (YJ-WEB-0008 style)", () => {
    const r = generateReply({ name: "Simra", preferred_experience: "Live online group classes", funnel: "online_group_inline",
      source: "website", goals: [], preferred_time: null, timezone: null, experience_level: null, health_present: false });
    expect(r).toBe("Hi Simra 😊 Thank you for your interest in Yog Jivan's live online group classes.\nWhich days and times usually suit you best? 🙏");
    expect(r).not.toMatch(/guarantee|reserved|available now|injury|practised/i);
  });
  it("studio asks studio + time as one question", () => {
    const r = generateReply({ name: "D", preferred_experience: "Studio classes", funnel: null, source: null, goals: [],
      preferred_time: null, timezone: null, experience_level: null, health_present: false });
    expect(r).toMatch(/Which studio and time/);
    expect(qCount(r)).toBe(1);
  });
  it("every reply is 2–4 lines with at most one question", () => {
    for (const pe of ["Private 1-on-1", "Live online group classes", "Studio classes", null]) for (const t of [null, "Morning"]) for (const h of [true, false]) {
      const r = generateReply({ name: "E", preferred_experience: pe, funnel: null, source: null, goals: ["Flexibility"],
        preferred_time: t, timezone: "Asia/Ho_Chi_Minh", experience_level: null, health_present: h });
      const n = r.split("\n").length;
      expect(n).toBeGreaterThanOrEqual(2); expect(n).toBeLessThanOrEqual(4);
      expect(qCount(r)).toBeLessThanOrEqual(1);
    }
  });
  it("safeGoals drops sensitive goals", () => {
    expect(safeGoals(["Stress and sleep", "Back pain", "Live group classes"])).toEqual(["Stress and sleep", "Live group classes"]);
  });
  it("telegram alert: exact blank-line sections, no body URLs, no health text, full CRM keyboard", () => {
    const { payload, reply } = buildLeadPayload(lead({ health_present: true, goals: ["Thyroid support"] }));
    const m = formatTelegramAlert(payload, reply, "https://docs.google.com/x");
    expect(m.parse_mode).toBe("HTML");
    const sections = m.text.split("\n\n");
    expect(sections[0]).toBe("🚨 <b>NEW YOG JIVAN LEAD</b>");
    expect(sections[1]).toMatch(/^🆔 <b>ID:<\/b> YJ-WEB-0007\n👤 <b>Name:<\/b> .+\n🌍 <b>Location:<\/b> /);
    expect(sections[2]).toMatch(/^📞 <b>PHONE<\/b>\n• Country Code: <code>\+1<\/code>\n• Entered Number: <code>\+12025550123<\/code>\n• WhatsApp Number: <code>\+12025550123<\/code>\n• Validation: Valid$/);
    expect(sections[3]).toMatch(/^🎯 <b>ENQUIRY<\/b>\n• Service: .+\n• Goal: .+\n• Experience: .+\n• Preferred Time: .+\n• Source: .+\n• Priority: .+$/);
    expect(sections[4]).toBe("🔒 <b>Health information provided:</b> Yes");
    expect(sections[5]).toMatch(/^💬 <b>READY TO COPY<\/b>\n<blockquote>[\s\S]+<\/blockquote>$/);
    expect(m.text).not.toMatch(/https?:|wa\.me/);
    expect(m.text).not.toMatch(/thyroid/i);
    expect(m.reply_markup.inline_keyboard).toEqual([
      [
        { text: "💬 Reply on WhatsApp", url: "https://wa.me/12025550123" },
        { text: "📊 Open CRM", url: "https://docs.google.com/x" },
      ],
      [
        { text: "📞 Contacted", callback_data: "Contacted:YJ-WEB-0007" },
        { text: "⏳ No Response", callback_data: "No Response:YJ-WEB-0007" },
      ],
      [
        { text: "🌟 Interested", callback_data: "Interested:YJ-WEB-0007" },
        { text: "📅 Trial Booked", callback_data: "Trial Booked:YJ-WEB-0007" },
      ],
      [
        { text: "🧘 Trial Attended", callback_data: "Trial Attended:YJ-WEB-0007" },
        { text: "🎉 Converted", callback_data: "Converted:YJ-WEB-0007" },
      ],
      [{ text: "❌ Lost", callback_data: "Lost:YJ-WEB-0007" }],
    ]);
  });
  it("invalid phone (YJ-WEB-0008 style): original digits kept, needs review, same CRM controls", () => {
    const { payload, reply } = buildLeadPayload(lead({ name: "Simra", whatsapp: "+84 0505 477 892", preferred_experience: "Live online group classes", goals: [], experience_level: null }));
    const m = formatTelegramAlert(payload, reply, "https://docs.google.com/x");
    expect(m.text).toContain("• Entered Number: <code>+840505477892</code>");
    expect(m.text).toContain("• WhatsApp Number: <b>Needs review</b>");
    expect(m.text).toContain("• Validation: Invalid");
    expect(m.text).toContain("⚠️ <b>Verify phone number</b>");
    expect(m.text).not.toMatch(/Entered Number: —/);
    expect(m.reply_markup.inline_keyboard).toHaveLength(5);
    expect(m.reply_markup.inline_keyboard[0]).toEqual([{ text: "📊 Open CRM", url: "https://docs.google.com/x" }]);
    expect(m.reply_markup.inline_keyboard[1].map((b) => b.text)).toEqual(["📞 Contacted", "⏳ No Response"]);
    expect(m.reply_markup.inline_keyboard[3].map((b) => b.text)).toEqual(["🧘 Trial Attended", "🎉 Converted"]);
    expect(m.reply_markup.inline_keyboard[4]).toEqual([{ text: "❌ Lost", callback_data: "Lost:YJ-WEB-0007" }]);
    expect(reply.match(/\?/g)?.length).toBe(1);
  });
  it("national number without country code => Ambiguous", () => {
    const { payload } = buildLeadPayload(lead({ whatsapp: "0905 123 456" }));
    const m = formatTelegramAlert(payload, "", null);
    expect(m.text).toContain("• Validation: Ambiguous");
    expect(m.text).toContain("• Entered Number: <code>0905123456</code>");
    expect(m.reply_markup.inline_keyboard).toHaveLength(4);
    expect(m.reply_markup.inline_keyboard.flat().every((b) => "callback_data" in b)).toBe(true);
  });
  it("telegram alert escapes user content and shows dashes for missing values", () => {
    const { payload } = buildLeadPayload(lead({ name: "<b>Evil</b> & co", preferred_time: null, experience_level: null }));
    const m = formatTelegramAlert(payload, "Hi <script>x</script>", null);
    expect(m.text).toContain("&lt;b&gt;Evil&lt;/b&gt; &amp; co");
    expect(m.text).not.toContain("<script>");
    expect(m.text).toContain("• Preferred Time: —");
    const tags = m.text.match(/<\/?[a-z]+>/g) ?? [];
    expect(tags.every((t) => ["<b>", "</b>", "<code>", "</code>", "<blockquote>", "</blockquote>"].includes(t))).toBe(true);
  });
  it("payload stores the playbook version", () => {
    expect(buildLeadPayload(lead()).payload.playbook_version).toMatch(/^yj-first-reply-v2/);
  });
  it("payload never contains health note fields", () => {
    const { payload } = buildLeadPayload({ ...lead(), health_notes: "SECRET", health_tags: ["x"] } as never);
    expect(JSON.stringify(payload)).not.toContain("SECRET");
    expect(payload).not.toHaveProperty("health_notes");
  });
  it("bad phone => low priority, no reply link", () => {
    const { payload } = buildLeadPayload(lead({ name: "Dd", whatsapp: "12345" }));
    expect(payload.priority).toBe("Low");
    expect(payload.reply_link).toBeNull();
  });
});

describe("sheet upsert plan", () => {
  const { payload } = buildLeadPayload(lead());
  it("appends after last non-empty row and preserves extra rows", () => {
    const values = [HEADER, ["YJ-WEB-0001"], ["YJ-WEB-0002"], [], ["MANUAL-EXTRA"]];
    const plan = planSheetUpsert(values, payload);
    expect(plan.isNew).toBe(true);
    expect(plan.row).toBe(6);
    expect(plan.missingHeaders).toEqual([]);
  });
  it("initializes CRM Status only on a fresh append, even with reordered columns", () => {
    const header = ["CRM Status", ...HEADER];
    const plan = planSheetUpsert([header], payload);
    expect(plan.writes.filter((w) => w.col === 0)).toEqual([{ col: 0, row: 2, value: "New" }]);
  });
  it.each(["", "Contacted", "Paid", "Lost"])("preserves an existing CRM Status of %s on retry", (status) => {
    const header = [...HEADER, "CRM Status"];
    const row = header.map((h) => (h === "Source UUID" ? payload.lead_id : h === "CRM Status" ? status : ""));
    expect(planSheetUpsert([header, row], payload).writes.some((w) => w.col === HEADER.length)).toBe(false);
  });
  it("does not guess between duplicate CRM Status headers", () => {
    const header = [...HEADER, "CRM Status", "CRM Status"];
    expect(planSheetUpsert([header], payload).writes.every((w) => w.col < HEADER.length)).toBe(true);
  });
  it("updates matched row by UUID and never touches manual columns", () => {
    const row = HEADER.map(() => "");
    row[HEADER.indexOf("Source UUID")] = payload.lead_id;
    row[HEADER.indexOf("Owner")] = "Anil";
    row[HEADER.indexOf("Priority")] = "Hot";
    row[HEADER.indexOf("Lead Status")] = "Demo booked";
    const plan = planSheetUpsert([HEADER, ["other"], row], payload);
    expect(plan.isNew).toBe(false);
    expect(plan.row).toBe(3);
    const written = plan.writes.map((w) => HEADER[w.col]);
    for (const m of MANUAL_HEADERS) expect(written).not.toContain(m);
    expect(written).not.toContain("Priority");
    expect(written).not.toContain("Lead Status");
    expect(written).toContain("Name");
  });
  it("falls back to CRM ID match", () => {
    const row = HEADER.map(() => "");
    row[0] = payload.crm_lead_id;
    expect(planSheetUpsert([HEADER, row], payload).row).toBe(2);
  });
  it("formula-looking values are written as plain strings (RAW)", () => {
    const { payload: p } = buildLeadPayload(lead({ name: "=HYPERLINK(\"x\")" }));
    const plan = planSheetUpsert([HEADER], p);
    const nameW = plan.writes.find((w) => HEADER[w.col] === "Name");
    expect(typeof nameW?.value).toBe("string");
  });
  it("column letters", () => {
    expect(colLetter(0)).toBe("A");
    expect(colLetter(35)).toBe("AJ");
    expect(colLetter(45)).toBe("AT");
  });
});

describe("delivery outcomes", () => {
  it("telegram timeout => uncertain, never retried", () => {
    expect(telegramOutcome(null, "timeout", 1).kind).toBe("uncertain");
  });
  it("telegram 5xx => uncertain", () => {
    expect(telegramOutcome({ status: 502, body: null }, null, 1).kind).toBe("uncertain");
  });
  it("telegram 429 respects retry_after", () => {
    const o = telegramOutcome({ status: 429, body: { parameters: { retry_after: 17 } } }, null, 1);
    expect(o).toMatchObject({ kind: "retry", afterSeconds: 17 });
  });
  it("telegram 400 => failed", () => {
    expect(telegramOutcome({ status: 400, body: { description: "chat not found" } }, null, 1).kind).toBe("failed");
  });
  it("sheets transient retries, definite 4xx fails, gives up at max", () => {
    expect(sheetOutcome(503, "x", 1).kind).toBe("retry");
    expect(sheetOutcome(null, "net", 1).kind).toBe("retry");
    expect(sheetOutcome(403, "x", 1).kind).toBe("failed");
    expect(sheetOutcome(503, "x", 5).kind).toBe("failed");
  });
});

describe("mirror metadata permissions & private service classification", () => {
  it("allows exact validated plan_sessions and preferred_language in safeMeta", () => {
    const { payload } = buildLeadPayload(
      lead({
        meta: {
          plan_sessions: "20-Session Plan",
          preferred_language: "Vietnamese",
          utm_source: "google",
          landing_page: "/private-online-yoga",
        },
      })
    );
    const parsedMeta = JSON.parse(payload.meta_json);
    expect(parsedMeta.plan_sessions).toBe("20-Session Plan");
    expect(parsedMeta.preferred_language).toBe("Vietnamese");
    expect(parsedMeta.utm_source).toBe("google");
  });

  it("strictly rejects arbitrary plan_* keys from mirror safeMeta", () => {
    const { payload } = buildLeadPayload(
      lead({
        meta: {
          plan_sessions: "12-Session Plan",
          plan_discount: "20% off",
          plan_rate: "$500",
          plan_custom_internal: "secret",
        },
      })
    );
    const parsedMeta = JSON.parse(payload.meta_json);
    expect(parsedMeta.plan_sessions).toBe("12-Session Plan");
    expect(parsedMeta).not.toHaveProperty("plan_discount");
    expect(parsedMeta).not.toHaveProperty("plan_rate");
    expect(parsedMeta).not.toHaveProperty("plan_custom_internal");
  });

  it("strictly rejects unvalidated/unexpected values for plan_sessions and preferred_language", () => {
    const { payload } = buildLeadPayload(
      lead({
        meta: {
          plan_sessions: "50-Session Plan",
          preferred_language: "German",
        },
      })
    );
    const parsedMeta = JSON.parse(payload.meta_json);
    expect(parsedMeta).not.toHaveProperty("plan_sessions");
    expect(parsedMeta).not.toHaveProperty("preferred_language");
  });

  it("omits empty/null optional plan_sessions and preferred_language from safeMeta", () => {
    const { payload } = buildLeadPayload(
      lead({
        meta: {
          plan_sessions: null,
          preferred_language: null,
        },
      })
    );
    const parsedMeta = JSON.parse(payload.meta_json);
    expect(parsedMeta).not.toHaveProperty("plan_sessions");
    expect(parsedMeta).not.toHaveProperty("preferred_language");
  });

  it("classifies all formatted private sessions as service 'private' and priority 'High'", () => {
    const experiences = [
      "Private 1-on-1 online yoga (12-Session Plan · Language: Vietnamese)",
      "Private 1-on-1 online yoga (20-Session Plan · Language: English)",
      "Private 1-on-1 online yoga (24-Session Plan · Language: Hindi)",
      "Private 1-on-1 online yoga (Custom / Undecided · Language: Flexible / Any)",
      "Private 1-on-1 online yoga (20-Session Plan)",
      "Private 1-on-1 online yoga (Language: Vietnamese)",
      "Private 1-on-1 online yoga",
    ];

    for (const exp of experiences) {
      const { payload } = buildLeadPayload(lead({ preferred_experience: exp }));
      expect(payload.service).toBe("private");
      expect(payload.priority).toBe("High");
    }
  });

  describe("Shared Yoga Enquiries downstream mapping (Couples, Family, Parent-Child)", () => {
    it("preserves shared_format and participant_count for Couples fixture in meta_json and generates tailored reply", () => {
      const { payload, reply } = buildLeadPayload(
        lead({
          name: "Rohan & Priya",
          preferred_experience: "Private couples online yoga (2 participants)",
          meta: {
            funnel: "couples_yoga_enquiry",
            landing_page: "/online-couples-yoga",
            shared_format: "couples",
            participant_count: 2,
            preferred_language: "English",
            timezone: "Asia/Kolkata",
          },
        })
      );
      const meta = JSON.parse(payload.meta_json);
      expect(meta.shared_format).toBe("couples");
      expect(meta.participant_count).toBe(2);
      expect(meta.preferred_language).toBe("English");
      expect(meta.timezone).toBe("Asia/Kolkata");
      expect(reply).toMatch(/Thank you for your interest in live online couples yoga with Yog Jivan/);
      expect(reply).not.toMatch(/1-on-1/);
    });

    it("preserves shared_format and participant_count for Family of 3 fixture", () => {
      const { payload, reply } = buildLeadPayload(
        lead({
          name: "Nguyen Family",
          preferred_experience: "Private family online yoga (3 participants)",
          meta: {
            funnel: "family_yoga_enquiry",
            landing_page: "/online-family-yoga",
            shared_format: "family",
            participant_count: 3,
            preferred_language: "Vietnamese",
            timezone: "Asia/Ho_Chi_Minh",
          },
        })
      );
      const meta = JSON.parse(payload.meta_json);
      expect(meta.shared_format).toBe("family");
      expect(meta.participant_count).toBe(3);
      expect(meta.preferred_language).toBe("Vietnamese");
      expect(reply).toMatch(/Thank you for your interest in live online family yoga with Yog Jivan/);
      expect(reply).not.toMatch(/1-on-1/);
    });

    it("preserves shared_format and participant_count for Family of 4 fixture", () => {
      const { payload, reply } = buildLeadPayload(
        lead({
          name: "Sharma Household",
          preferred_experience: "Private family online yoga (4 participants)",
          meta: {
            funnel: "family_yoga_enquiry",
            landing_page: "/online-family-yoga",
            shared_format: "family",
            participant_count: 4,
            preferred_language: "English",
            timezone: "Asia/Singapore",
          },
        })
      );
      const meta = JSON.parse(payload.meta_json);
      expect(meta.shared_format).toBe("family");
      expect(meta.participant_count).toBe(4);
      expect(reply).toMatch(/Thank you for your interest in live online family yoga with Yog Jivan/);
      expect(reply).not.toMatch(/1-on-1/);
    });

    it("preserves shared_format and participant_count for Parent & Child fixture", () => {
      const { payload, reply } = buildLeadPayload(
        lead({
          name: "Ananya & Tara",
          preferred_experience: "Private parent & child online yoga (caregiver + child)",
          meta: {
            funnel: "parent_child_yoga_enquiry",
            landing_page: "/online-family-yoga",
            shared_format: "parent_child",
            participant_count: 2,
            preferred_language: "English",
            timezone: "Asia/Dubai",
          },
        })
      );
      const meta = JSON.parse(payload.meta_json);
      expect(meta.shared_format).toBe("parent_child");
      expect(meta.participant_count).toBe(2);
      expect(reply).toMatch(/Thank you for your interest in private parent & child online yoga with Yog Jivan/);
      expect(reply).not.toMatch(/1-on-1/);
    });

    it("strictly rejects unapproved shared_format or invalid participant counts from meta_json", () => {
      const { payload } = buildLeadPayload(
        lead({
          meta: {
            shared_format: "group_discount",
            participant_count: 8,
          },
        })
      );
      const meta = JSON.parse(payload.meta_json);
      expect(meta).not.toHaveProperty("shared_format");
      expect(meta).not.toHaveProperty("participant_count");
    });
  });
});

describe("Missing website form attribution", () => {
  it("flags missing form attribution in Sheet and Telegram without guessing a demo", () => {
    const {payload, reply} = buildLeadPayload(lead({meta:{ lead_event_id: "synthetic", funnel: " " }}));
    expect(formOwnedValues(payload).Funnel).toBe("website_form_unclassified");
    expect(payload.service).toBe("private");
    expect(formatTelegramAlert(payload, reply, null).text).toContain("Check which form");
    expect(payload.landing_page).toBeNull();
  });
  it("does not relabel other sources, legacy rows or known forms", () => {
    expect(buildLeadPayload(lead()).payload.funnel).toBeNull();
    expect(buildLeadPayload(lead({source:"mcp",meta:{lead_event_id:"x"}})).payload.funnel).toBeNull();
    expect(buildLeadPayload(lead({meta:{funnel:"private_yoga_demo",lead_event_id:"x"}})).payload.funnel).toBe("private_yoga_demo");
  });
});
