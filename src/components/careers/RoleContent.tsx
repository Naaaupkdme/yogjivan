import { Check } from "lucide-react";
import type { RoleState } from "@/lib/careers/content";
import { SELECTION_STAGES } from "@/lib/careers/content";
import { ApplyLink, CAREERS_BTN_GHOST, RecruitmentWhatsApp, RoleStatusNotice, Section, roleIsOpen } from "./ui";

export function CareersHero({ role, headingLevel = 1, title, lead }: { role: RoleState; headingLevel?: 1 | 2; title: string; lead: string }) {
  const H = headingLevel === 1 ? "h1" : "h2";
  const open = roleIsOpen(role);
  return (
    <section className="bg-[color:var(--pine-deep)] text-[color:var(--careers-ivory)]">
      <div className="mx-auto grid max-w-6xl gap-8 px-5 pb-12 pt-28 sm:px-8 md:grid-cols-[1fr_1.15fr] md:items-center md:gap-12 md:pb-16 md:pt-32">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[color:var(--antique-gold)]">Careers at Yog Jivan</p>
          <H className="mt-3 font-display text-4xl leading-[1.08] sm:text-5xl">{title}</H>
          <p className="mt-4 max-w-xl text-lg leading-relaxed text-[color:var(--careers-ivory)]/90">{lead}</p>
          <ul className="mt-5 flex flex-wrap gap-2 text-sm" aria-label="Role highlights">
            {open && <li className="rounded-full border border-[color:var(--antique-gold)]/60 px-3 py-1">{role.openings} openings</li>}
            <li className="rounded-full border border-[color:var(--antique-gold)]/60 px-3 py-1">India-based</li>
            <li className="rounded-full border border-[color:var(--antique-gold)]/60 px-3 py-1">Work from home</li>
          </ul>
          <div className="mt-6"><RoleStatusNotice role={role} /></div>
          <div className="mt-6 flex flex-wrap gap-3">
            {open && <ApplyLink location="careers_hero" />}
            <a href="#requirements" className={CAREERS_BTN_GHOST}>View Requirements</a>
          </div>
        </div>
        <figure className="m-0">
          <picture>
            <source media="(min-width: 768px)" srcSet={`/assets/careers/teacher-careers-hero.webp 1440w`} sizes="(min-width: 1152px) 600px, 55vw" width={1440} height={1080} />
            <img
              src="/assets/careers/teacher-careers-hero-mobile.webp"
              width={720}
              height={540}
              alt="Illustrative image: an Indian yoga teacher in a side stretch on a mat at home, with a laptop and tripod camera in front of a large Yog Jivan wall backdrop."
              fetchPriority="high"
              decoding="async"
              className="h-auto w-full rounded-2xl border border-[color:var(--antique-gold)]/30 object-cover"
            />
          </picture>
          <figcaption className="mt-2 text-sm text-[color:var(--careers-ivory)]/80">Illustrative image of a home teaching space. Not a named Yog Jivan teacher or student.</figcaption>
        </figure>
      </div>
    </section>
  );
}

const FORMAT_COPY = [
  { t: "Private 1-on-1", d: "60-minute personalised sessions with an individual camera view, live corrections and continuity from week to week." },
  { t: "Live group", d: "Pacing a class of mixed levels, offering options so everyone can follow safely on a shared screen." },
  { t: "Couples / partners", d: "Supporting two adults in one camera frame, with clear cues for each person and safe partner work." },
  { t: "Family / parent–child", d: "Adult-led family classes, including participating adults with children, kept playful, calm and safe." },
];

export function Opportunity() {
  return (
    <Section id="opportunity" eyebrow="The opportunity" title="One role, every online format we teach">
      <p className="max-w-3xl">
        Yog Jivan teaches authentic Indian yoga live online to students around the world. We are building a team of Online Yoga Teachers, based in India and teaching from home, across all of our current online formats. Assignments depend on agreed needs and your verified experience; nobody is assigned to every format automatically, and classes that are advertised as led by Master Anil Choudhary stay with him.
      </p>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2">
        {FORMAT_COPY.map((f) => (
          <li key={f.t} className="careers-rise rounded-2xl border border-[color:var(--pine)]/20 bg-white/60 p-5">
            <h3 className="font-display text-xl">{f.t}</h3>
            <p className="mt-1 text-[0.95rem]">{f.d}</p>
          </li>
        ))}
      </ul>
      <p className="mt-6 text-sm">Online corporate sessions or other specialities are offered only where they are part of our current service and you hold relevant verified training.</p>
    </Section>
  );
}

const REQUIRED = [
  "Currently based in India, teaching remotely from home",
  "At least three years of professional yoga teaching experience",
  "A completed Degree or Diploma in Yoga (a certificate-only course does not replace this)",
  "Excellent spoken English, clear instruction and professional communication",
  "Strong knowledge of alignment, sequencing, anatomy awareness and safe modifications",
  "Ability to personalise live online sessions, including 60-minute private sessions",
];
const PREFERRED = ["Experience teaching international students", "Previous online teaching experience"];

export function Requirements() {
  return (
    <Section id="requirements" eyebrow="Requirements" title="Who we are looking for">
      <h3 className="font-display text-xl">Essential</h3>
      <ul className="mt-3 space-y-2">
        {REQUIRED.map((r) => <li key={r} className="flex gap-3"><Check className="mt-1 h-4 w-4 shrink-0 text-[color:var(--pine)]" aria-hidden="true" />{r}</li>)}
      </ul>
      <h3 className="mt-8 font-display text-xl">Preferred, not required</h3>
      <ul className="mt-3 space-y-2">
        {PREFERRED.map((r) => <li key={r} className="flex gap-3"><Check className="mt-1 h-4 w-4 shrink-0 text-[color:var(--pine)]" aria-hidden="true" />{r}</li>)}
      </ul>
      <p className="mt-6 text-sm">Male and female teachers are welcome. We never ask applicants to pay anything.</p>
    </Section>
  );
}

const RESPONSIBILITIES = [
  "Personalised instruction with appropriate modifications for each student",
  "Teaching individual and shared-camera layouts: one student, two partners, or a family on screen",
  "Pacing groups of different levels and supporting two people safely at once",
  "Leading family classes through the participating adults",
  "Punctuality, clear English communication and professional boundaries",
  "Student continuity, with short progress notes after sessions",
  "Specialised teaching (for example prenatal or children) only with verified relevant training",
];

export function Responsibilities() {
  return (
    <Section id="responsibilities" eyebrow="Responsibilities" title="What the work involves">
      <ul className="space-y-2">
        {RESPONSIBILITIES.map((r) => <li key={r} className="flex gap-3"><Check className="mt-1 h-4 w-4 shrink-0 text-[color:var(--pine)]" aria-hidden="true" />{r}</li>)}
      </ul>
    </Section>
  );
}

const SETUP_REQUIRED = [
  "A suitable laptop or desktop",
  "Stable internet",
  "A quiet, well-lit room",
  "A stable camera mount",
  "A clear microphone",
  "Enough open space to show standing and floor movements",
];

export function TeachingSpace() {
  return (
    <section id="teaching-space" className="bg-[color:var(--pine-deep)] text-[color:var(--careers-ivory)]">
      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-14 sm:px-8 sm:py-20 md:grid-cols-2 md:items-center">
        <div className="rounded-2xl bg-[color:var(--careers-ivory)] p-6 text-[color:var(--careers-ink)] sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[color:var(--pine)]">Your teaching space</p>
          <h2 className="mt-2 font-display text-3xl leading-tight">What your home setup needs</h2>
          <ul className="mt-4 space-y-2">
            {SETUP_REQUIRED.map((r) => <li key={r} className="flex gap-3"><Check className="mt-1 h-4 w-4 shrink-0 text-[color:var(--pine)]" aria-hidden="true" />{r}</li>)}
          </ul>
          <p className="mt-4 text-[0.95rem]"><strong>Useful contingency:</strong> a backup internet connection or power source helps keep sessions running, but it is not a requirement.</p>
          <p className="mt-4 text-[0.95rem]">After selection, Yog Jivan couriers a branded backdrop poster with setup instructions to you in India as part of onboarding. You do not buy it, you do not need it to apply, and we never ask for a shipping address before selection.</p>
        </div>
        <figure className="careers-rise m-0">
          <img src="/assets/careers/yog-jivan-wall-backdrop.webp" width={1440} height={960} loading="lazy" decoding="async"
            alt="Example of the full-width Yog Jivan backdrop: a gold emblem on deep green with a seated meditation figure, lotus and flowing lines."
            className="h-auto w-full rounded-2xl border border-[color:var(--antique-gold)]/30" />
          <figcaption className="mt-2 text-sm text-[color:var(--careers-ivory)]/85">Example backdrop design. The actual onboarding poster and instructions are sent after selection.</figcaption>
        </figure>
      </div>
    </section>
  );
}

export function Selection() {
  return (
    <Section id="selection" eyebrow="Selection process" title="Five clear stages">
      <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {SELECTION_STAGES.map((s, i) => (
          <li key={s.title} className="rounded-2xl border border-[color:var(--pine)]/20 bg-white/60 p-5">
            <p className="font-display text-2xl text-[color:var(--pine)]">{i + 1}</p>
            <h3 className="mt-1 font-semibold">{s.title}</h3>
            <p className="mt-1 text-[0.95rem]">{s.body}</p>
          </li>
        ))}
      </ol>
      <p className="mt-6 max-w-3xl text-[0.95rem]">Schedule is discussed after selection. Compensation and contractual terms are discussed privately after selection, before any agreement is finalised.</p>
    </Section>
  );
}

export const CAREERS_FAQ = [
  { q: "Who can apply?", a: "Yoga teachers currently based in India with at least three years of professional teaching experience, a completed Degree or Diploma in Yoga and excellent spoken English. If your answers do not match, you can still submit honestly and a person will review it." },
  { q: "Is this a remote role?", a: "Yes. You teach live online from your home in India. This is not a relocation role and does not involve moving to Vietnam." },
  { q: "Does a yoga certificate count as a diploma?", a: "No. A certificate-only course does not replace a completed Degree or Diploma in Yoga. We verify qualifications after shortlisting." },
  { q: "Which formats will I teach?", a: "The role covers private 1-on-1, live group, couples and family classes. What you actually teach depends on agreed needs and your verified experience." },
  { q: "What happens after I apply?", a: "A team member reviews your application. Shortlisted candidates are invited to an English screening, a technical interview and a live teaching demonstration, followed by qualification verification." },
  { q: "Do I need a CV or video to apply?", a: "No. A professional profile link and an existing introduction video link are optional. Documents are collected and verified privately after shortlisting." },
  { q: "When is the schedule discussed?", a: "After selection. Availability you share in the form is not an assigned shift or a promise of paid classes." },
  { q: "Does applying guarantee selection?", a: "No. Submitting an application does not guarantee selection." },
];

export function CareersFaq() {
  return (
    <Section id="faq" eyebrow="FAQ" title="Questions applicants ask">
      <div className="divide-y divide-[color:var(--pine)]/15 border-y border-[color:var(--pine)]/15">
        {CAREERS_FAQ.map((f) => (
          <details key={f.q} className="group py-4">
            <summary className="flex min-h-[44px] cursor-pointer items-center justify-between gap-4 font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--pine)]">
              {f.q}<span aria-hidden="true" className="text-[color:var(--pine)] transition-transform group-open:rotate-45">+</span>
            </summary>
            <p className="mt-2 text-[0.95rem]">{f.a}</p>
          </details>
        ))}
      </div>
    </Section>
  );
}

export function ApplyBand({ role }: { role: RoleState }) {
  const open = roleIsOpen(role);
  return (
    <section className="bg-[color:var(--pine)] text-[color:var(--careers-ivory)]">
      <div className="mx-auto flex max-w-5xl flex-col items-start gap-5 px-5 py-14 sm:px-8 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="font-display text-3xl">{open ? "Ready to teach with Yog Jivan?" : "Interested in teaching with Yog Jivan?"}</h2>
          <p className="mt-2 max-w-xl">{open ? "The application takes place right here on our website. No account, Google login or fee is needed." : "Applications are not open right now. You are welcome to ask us a question on WhatsApp."}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          {open && <ApplyLink location="careers_band" />}
          <RecruitmentWhatsApp location="careers_band" />
        </div>
      </div>
    </section>
  );
}
