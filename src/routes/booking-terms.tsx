import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/booking-terms")({
  head: () => ({ meta: [{ title: "Session booking terms | Yog Jivan" }, { name: "robots", content: "noindex, follow" }] }),
  component: BookingTerms,
});

function BookingTerms() {
  return <section className="mx-auto max-w-3xl px-5 pb-16 pt-28">
    <h1 className="font-display text-4xl">Session booking terms</h1>
    <div className="mt-6 space-y-5">
      <section><h2 className="text-xl font-semibold">Request a session</h2><p className="mt-2 text-muted-foreground">Send your request at least 24 hours before the class you want. Your booking is confirmed when the studio confirms the slot. You can withdraw a pending request without using a session credit.</p></section>
      <section><h2 className="text-xl font-semibold">Cancel a confirmed session</h2><p className="mt-2 text-muted-foreground">For a paid package class, cancel within two hours after the studio confirms the booking to get your session credit back. If you cancel after those two hours, the booked session counts as one session from your package. Use the cancellation control before class starts. A free demo has no package credit.</p></section>
      <section><h2 className="text-xl font-semibold">When your teacher cancels</h2><p className="mt-2 text-muted-foreground">If your teacher cancels a confirmed paid session, the reserved session credit returns to your package. Contact us if you would like to arrange a different time.</p></section>
    </div>
    <a href="/member" className="mt-6 inline-flex min-h-11 items-center text-gold underline underline-offset-4">Return to your account</a>
  </section>;
}
