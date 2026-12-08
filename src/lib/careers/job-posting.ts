// JobPosting JSON-LD for the single role page only. Emitted only while the role
// is open AND the owner has set the real publication date. No salary,
// employmentType or deadline is claimed (none are confirmed).
import { SITE, type RoleState } from "./content";

export function jobPostingJsonLd(role: RoleState) {
  if (role.status !== "open" || !role.datePosted || !/^\d{4}-\d{2}-\d{2}$/.test(role.datePosted)) return null;
  return {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: "Online Yoga Teacher",
    description:
      "<p>Teach authentic yoga live online from your home in India across Yog Jivan’s programmes. Class assignments and times are confirmed after selection.</p><p>Requirements: based in India; at least three years of professional yoga teaching; a completed Degree or Diploma in Yoga; excellent spoken English; strong knowledge of alignment, sequencing, anatomy awareness and safe modifications; ability to personalise live 60-minute sessions; reliable internet and a suitable home teaching space.</p><p>Selection: application review, English screening, technical interview, teaching demonstration and qualification verification.</p>",
    datePosted: role.datePosted,
    hiringOrganization: { "@type": "Organization", "@id": `${SITE}/#organization`, name: "Yog Jivan", sameAs: SITE },
    jobLocationType: "TELECOMMUTE",
    applicantLocationRequirements: { "@type": "Country", name: "India" },
    totalJobOpenings: role.openings,
    directApply: true,
    url: `${SITE}/careers/online-yoga-teacher`,
  };
}
