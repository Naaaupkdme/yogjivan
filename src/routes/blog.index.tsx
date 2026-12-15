import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHero } from "@/components/site/PageHero";
import { motion } from "framer-motion";
import { useMemo, useState } from "react";
import { matchesJournal } from "@/lib/journal-search";
import { BLOG_POSTS, postsByDate, readingTime, isVietnamesePost } from "@/lib/blog-posts";
import { breadcrumbSchema } from "@/lib/schema";

export const Route = createFileRoute("/blog/")({
  head: () => ({
    meta: [
      { title: "Yoga, Wellness & Meditation Journal — Yog Jivan" },
      { name: "description", content: "Practical writing on yoga for beginners, therapeutic yoga, breathwork, meditation, weight loss and wellness from Master Anil Choudhary and the Yog Jivan team." },
      { property: "og:title", content: "Journal — Yog Jivan" },
      { property: "og:description", content: "Notes from the practice — yoga, wellness and meditation." },
      { property: "og:url", content: "https://www.yogjivan.com/blog" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Journal — Yog Jivan" },
      { name: "twitter:description", content: "Notes from the practice — yoga, wellness and meditation." },
    ],
    links: [{ rel: "canonical", href: "https://www.yogjivan.com/blog" }],
    scripts: [{
      type: "application/ld+json",
      children: JSON.stringify(breadcrumbSchema("Blog", "/blog")),
    }],
  }),
  component: BlogIndex,
});

function BlogIndex() {
  const [language, setLanguage] = useState("all");
  const categories = useMemo(() => {
    const set = new Set<string>();
    BLOG_POSTS.forEach((p) => {
      if (language === "all" || (isVietnamesePost(p) ? "vi" : "en") === language) set.add(p.cat);
    });
    return ["All", ...Array.from(set)];
  }, [language]);

  const [active, setActive] = useState<string>("All");
  const [query, setQuery] = useState("");

  // Newest first
  const sorted = useMemo(() => postsByDate(), []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sorted.filter((p) => {
      const catOk = active === "All" || p.cat === active;
      const qOk = matchesJournal(p, q);
      const locale = isVietnamesePost(p) ? "vi" : "en";
      return catOk && qOk && (language === "all" || locale === language);
    });
  }, [sorted, active, query, language]);

  const featured = active === "All" && !query.trim() && language === "all" ? sorted[0] : undefined;
  const rest = filtered.filter((p) => p.slug !== featured?.slug);

  return (
    <>
      <PageHero
        eyebrow="The Journal"
        title="What would you like"
        accent="to learn?"
        sub="Start with a practical guide or search all articles below."
      />

      <nav aria-label="Popular yoga guides" className="container-luxe pb-6">
        <div className="mx-auto grid max-w-5xl grid-cols-2 gap-3 sm:grid-cols-3">
          {[
            ["First online class", "first-live-online-yoga-class"],
            ["Yoga before or after work", "online-yoga-before-or-after-work"],
            ["Compare prices", "how-much-do-online-yoga-classes-cost"],
            ["Group or private?", "private-online-yoga-vs-group-classes"],
            ["Hai Duong studios", "yoga-classes-hai-duong-beginners-guide"],
          ].map(([label, slug]) => (
            <Link key={slug} to="/blog/$slug" params={{ slug }}
              className="flex min-h-12 items-center rounded-xl border border-border bg-card px-4 py-3 text-sm font-semibold hover:underline">
              {label}
            </Link>
          ))}
          <Link to="/research/yoga-participation-statistics"
            className="flex min-h-12 items-center rounded-xl border border-border bg-card px-4 py-3 text-sm font-semibold hover:underline">
            Yoga statistics
          </Link>
        </div>
      </nav>

      <section className="container-luxe pb-6" aria-label="Find articles">
        <div className="mx-auto grid max-w-5xl gap-3 md:grid-cols-[2fr_1fr_1fr]">
          <label className="text-sm font-semibold">Search the journal
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)}
              placeholder="Try London, camera setup or shift work" className="mt-1 block min-h-12 w-full rounded-xl border border-border bg-card px-3 text-base" />
          </label>
          <label className="min-w-0 text-sm font-semibold">Topic
            <select value={active} onChange={(e) => setActive(e.target.value)}
              className="mt-1 block min-h-12 w-full rounded-xl border border-border bg-card px-3 text-base">
              {categories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <label className="text-sm font-semibold">Language
            <select value={language} onChange={(e) => { setLanguage(e.target.value); setActive("All"); }}
              className="mt-1 block min-h-12 w-full rounded-xl border border-border bg-card px-3 text-base">
              <option value="all">All languages</option>
              <option value="en">English</option>
              <option value="vi">Tiếng Việt</option>
            </select>
          </label>
        </div>
        <div className="mx-auto mt-2 flex max-w-5xl items-center justify-between text-sm">
          <span role="status">{filtered.length} {filtered.length === 1 ? "article" : "articles"}</span>
          {!featured && <button type="button" className="min-h-11 underline" onClick={() => {
            setLanguage("all");
            setActive("All");
            setQuery("");
          }}>Clear filters</button>}
        </div>
      </section>
      {/* Featured post — only on the unfiltered default view */}
      {active === "All" && !query.trim() && featured && (
        <section className="section-tight">
          <div className="container-luxe">
            <Link
              to="/blog/$slug"
              params={{ slug: featured.slug }}
              className="group glass-luxe mx-auto flex max-w-5xl flex-col overflow-hidden rounded-[2rem] border border-[color:var(--gold)]/25 p-8 md:p-12 transition-all hover:border-[color:var(--gold)]/50 hover:-translate-y-1"
            >
              <div className="flex flex-wrap items-center gap-3 text-[0.6rem] uppercase tracking-[0.28em]">
                <span className="rounded-full border border-[color:var(--gold)]/40 px-3 py-1 text-[color:var(--gold)]">Latest article</span>
                <span className="text-[color:var(--gold)]/80">{featured.cat}</span>
                <span className="text-muted-foreground">· {readingTime(featured)}</span>
              </div>
              <h2 className="mt-5 font-display leading-[1.15]" style={{ fontSize: "clamp(1.6rem, 3.4vw, 2.6rem)" }}>
                {featured.title}
              </h2>
              <p className="mt-4 max-w-3xl text-base leading-relaxed text-muted-foreground">{featured.excerpt}</p>
              <div className="mt-6 inline-flex items-center gap-2 text-[0.7rem] uppercase tracking-[0.24em] text-[color:var(--gold)]">
                Read the article →
              </div>
            </Link>
          </div>
        </section>
      )}

      {/* Grid */}
      <section className="section-pad pt-0">
        <div className="container-luxe">
          {rest.length === 0 ? (
            <p className="mx-auto max-w-md py-16 text-center text-sm text-muted-foreground">
              No articles match that search yet. Try another topic — or{" "}
              <Link to="/contact" hash="consultation" className="text-[color:var(--gold)] hover:underline">
                message us
              </Link>{" "}
              with what you'd like us to write about.
            </p>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {rest.map((p, i) => (
                <motion.article
                  key={p.slug}
                  initial={false}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-50px" }}
                  transition={{ duration: 0.5, delay: (i % 3) * 0.06 }}
                >
                  <Link
                    to="/blog/$slug"
                    params={{ slug: p.slug }}
                    className="group block h-full overflow-hidden rounded-2xl border border-white/8 bg-card p-7 transition-all hover:-translate-y-1 hover:border-[color:var(--gold)]/40"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium tracking-wide">
                      <span className="text-[color:var(--gold)]">{p.cat}</span>
                      <span className="text-muted-foreground">{readingTime(p)}</span>
                    </div>
                    <h3 className="mt-5 font-display text-xl leading-tight">{p.title}</h3>
                    <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{p.excerpt}</p>
                    <div className="mt-6 inline-flex items-center gap-2 text-[0.7rem] uppercase tracking-[0.22em] text-[color:var(--gold)]">
                      {isVietnamesePost(p) ? "Đọc bài viết" : "Read article"} →
                    </div>
                  </Link>
                </motion.article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Topic clusters — helps SEO by cross-linking to core support pages */}
      <section className="section-tight">
        <div className="container-luxe">
          <div className="mx-auto max-w-5xl rounded-[2rem] border border-white/8 bg-white/[0.02] p-8 md:p-10">
            <div className="text-[0.6rem] uppercase tracking-[0.28em] text-[color:var(--gold)]/80">Explore by topic</div>
            <h2 className="mt-3 font-display text-2xl leading-tight md:text-3xl">Find a class for your needs</h2>
            <div className="mt-6 grid gap-3 sm:grid-cols-2 md:grid-cols-3">
              {[
                { to: "/online-yoga-classes", label: "Live Online Yoga Classes" },
                { to: "/yoga-for-beginners", label: "Yoga for Beginners" },
                { to: "/yoga-for-back-pain", label: "Yoga for Back Pain" },
                { to: "/yoga-for-stress", label: "Yoga for Stress" },
                { to: "/yoga-for-weight-loss", label: "Yoga for Weight Loss" },
                { to: "/yoga-for-pcod", label: "Yoga for PCOD & PCOS" },
                { to: "/yoga-for-thyroid", label: "Yoga for Thyroid Health" },
                { to: "/period-safe-yoga", label: "Period-Safe Yoga" },
                { to: "/yoga-for-expats-in-vietnam", label: "Yoga for Expats in Vietnam" },
              ].map((l) => (
                <Link
                  key={l.to}
                  to={l.to}
                  className="rounded-xl border border-white/8 px-4 py-3 text-sm text-foreground/85 transition-colors hover:border-[color:var(--gold)]/40 hover:text-[color:var(--gold)]"
                >
                  {l.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
