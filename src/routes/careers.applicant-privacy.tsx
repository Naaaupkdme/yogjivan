import { createFileRoute, Link } from "@tanstack/react-router";
import { careersMeta } from "@/lib/careers/head";
import { NOTICE_VERSION } from "@/lib/careers/content";

export const Route = createFileRoute("/careers/applicant-privacy")({
  head: () => careersMeta({ title: "Applicant privacy | Yog Jivan Careers", description: "How Yog Jivan handles teacher applications.", path: "/careers/applicant-privacy", noindex: true }),
  component: ApplicantPrivacy,
});

function ApplicantPrivacy() {
  return (
    <section className="bg-surface px-5 pb-16 pt-28 text-foreground">
      <article className="mx-auto max-w-3xl space-y-5">
        <h1 className="font-display text-4xl">Applicant privacy notice</h1>
        <p>Notice version {NOTICE_VERSION}</p>
        <p>Yog Jivan uses the details you provide to review your application, contact you about selection stages, and verify your qualifications if shortlisted. We record how you found the role where available.</p>
        <p>Authorized recruitment staff can access applications. Our website and database providers help store and operate the application service. We keep applicant answers and contact details out of advertising analytics and do not use automated hiring decisions.</p>
        <p>If you opt in to WhatsApp recruitment updates, WATI and WhatsApp process your number and the details needed to deliver application messages, such as your first name and application reference. Reply STOP or email us to stop WhatsApp updates. You can apply without choosing WhatsApp.</p>
        <p>If you previously opted in to hear about future teaching vacancies, you can withdraw that preference at any time.</p>
        <p>Contact <a className="underline" href="mailto:hello@yogjivan.com">hello@yogjivan.com</a> to ask about retention or request access, correction or deletion. Our <Link to="/privacy" className="underline">website privacy policy</Link> explains how to contact us about personal information.</p>
      </article>
    </section>
  );
}
