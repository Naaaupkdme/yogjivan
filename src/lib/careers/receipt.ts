// Minimal applicant receipt. Disabled unless explicitly enabled for recruitment
// AND a provider adapter is supplied. Never includes answers or attachments.
export type ReceiptProvider = { send: (msg: { to: string; subject: string; text: string; idempotencyKey: string }) => Promise<void> };
export type ReceiptStatus = "not_configured" | "sent" | "failed";

export function receiptMessage(reference: string) {
  return {
    subject: `Yog Jivan application received — ${reference}`,
    text: `Thank you for applying to Yog Jivan. Your application has been received. Application reference: ${reference}. Our team will review your details and contact shortlisted candidates about an interview and teaching demonstration. Submission does not guarantee selection.`,
  };
}

export async function sendReceipt(provider: ReceiptProvider | null, enabled: boolean, to: string, reference: string): Promise<ReceiptStatus> {
  if (!enabled || !provider) return "not_configured";
  try {
    await provider.send({ to, ...receiptMessage(reference), idempotencyKey: `teacher-receipt-${reference}` });
    return "sent";
  } catch {
    return "failed";
  }
}
