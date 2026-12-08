const WATI_URL = "https://live-mt-server.wati.io/10308851/api/v1/sendTemplateMessage";
const WATI_CHANNEL = "84782046066";
const TEMPLATE = "yogjivan_teacher_application_received";

type Recipient = { reference: string; firstName: string; whatsapp: string };
type Outcome = "whatsapp_receipt_accepted" | "whatsapp_receipt_rejected" | "whatsapp_receipt_uncertain";

export function isWhatsAppPilotActive(startsAt: string | undefined, now: number): boolean {
  if (!startsAt || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/.test(startsAt)) return false;
  const start = Date.parse(startsAt);
  return now >= start && now < start + 6 * 24 * 60 * 60 * 1000;
}

export async function sendWhatsAppReceipt(
  recipient: Recipient,
  token: string,
  request: typeof fetch = fetch,
): Promise<Outcome> {
  const url = new URL(WATI_URL);
  url.searchParams.set("whatsappNumber", recipient.whatsapp.slice(1));
  try {
    const response = await request(url, {
      method: "POST",
      headers: { Authorization: "Bearer " + token.trim(), "Content-Type": "application/json" },
      body: JSON.stringify({
        template_name: TEMPLATE,
        channel_number: WATI_CHANNEL,
        broadcast_name: "Yog Jivan Careers",
        parameters: [
          { name: "name", value: recipient.firstName },
          { name: "application_reference", value: recipient.reference },
        ],
      }),
      signal: AbortSignal.timeout(3500),
      redirect: "error",
    });
    if (response.status >= 400 && response.status < 500 && response.status !== 408) return "whatsapp_receipt_rejected";
    if (!response.ok) return "whatsapp_receipt_uncertain";
    const acknowledgement = await response.json() as { result?: boolean };
    if (acknowledgement.result === true) return "whatsapp_receipt_accepted";
    if (acknowledgement.result === false) return "whatsapp_receipt_rejected";
    return "whatsapp_receipt_uncertain";
  } catch {
    // A timeout can occur after WATI accepted the request. Never retry it blindly.
    return "whatsapp_receipt_uncertain";
  }
}
