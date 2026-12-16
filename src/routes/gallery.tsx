import { createFileRoute } from "@tanstack/react-router";
import { Gallery } from "@/components/site/Gallery";
import { STUDIO_LIST } from "@/lib/facts/locations";
import { breadcrumbSchema } from "@/lib/schema";

export const Route = createFileRoute("/gallery")({
  head: () => ({
    meta: [
      { title: "Yoga Studio Gallery & Directions in Hải Dương | Yog Jivan" },
      { name: "description", content: "Photographs from inside the Yog Jivan yoga studio in Hai Duong, Vietnam — our sanctuary, Master Anil, outdoor classes and students in practice." },
      { property: "og:title", content: "Yoga Studio Gallery & Directions in Hải Dương | Yog Jivan" },
      { property: "og:description", content: "See the practice spaces and find directions to both Yog Jivan studios in Hải Dương." },
      { property: "og:url", content: "https://www.yogjivan.com/gallery" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Yoga Studio Gallery & Directions in Hải Dương | Yog Jivan" },
      { name: "twitter:description", content: "See the practice spaces and find directions to both Yog Jivan studios in Hải Dương." },
    ],
    links: [{ rel: "canonical", href: "https://www.yogjivan.com/gallery" }],
    scripts: [{
      type: "application/ld+json",
      children: JSON.stringify(breadcrumbSchema("Gallery", "/gallery")),
    }],
  }),
  component: () => (
    <>
      <Gallery standalone />
      <section className="container-luxe py-8" aria-labelledby="gallery-visit">
        <h2 id="gallery-visit" className="scroll-mt-28 font-display text-3xl">Which studio is closer to you?</h2>
        <p className="mt-3 max-w-2xl leading-relaxed">
          Check the route from home or work before choosing a class. Confirm the venue and start time
          with our team, especially if you’re joining a class for the first time.
        </p>
        <ul className="my-4 grid gap-4 md:grid-cols-2">
          {STUDIO_LIST.map((studio) => (
            <li key={studio.id} className="glass-soft rounded-2xl p-5">
              <h3 className="font-display text-2xl">{studio.name}</h3>
              <p className="mt-2 text-sm leading-relaxed">{studio.full}</p>
              <a className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
                href={studio.googleMaps} target="_blank" rel="noreferrer"
                aria-label={`Directions to ${studio.name} on Google Maps`}>
                Get directions
              </a>
            </li>
          ))}
        </ul>
        <a className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4" href="/vi/yoga-hai-duong#lich-lop">
          View the studio timetable in Vietnamese
        </a>
      </section>
    </>
  ),
});
