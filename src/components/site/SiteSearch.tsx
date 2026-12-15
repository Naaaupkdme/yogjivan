import { useEffect, useMemo, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { BodyPortal } from "@/components/site/BodyPortal";
import { useRouterState } from "@tanstack/react-router";
import { FALLBACK_LINKS, POPULAR_SEARCHES, loadSearchEntries, searchSite, type SearchEntry } from "@/lib/site-search";
import { isViPath } from "@/lib/locale-routes";

const OPEN_EVENT = "yj:open-search";

/** Opens the single shared search dialog from anywhere in the app. */
export function openSiteSearch() {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(OPEN_EVENT));
}

export function SiteSearchButton({ className = "", vi = false }: { className?: string; vi?: boolean }) {
  return (
    <button
      type="button"
      data-yj-search-trigger
      onClick={openSiteSearch}
      aria-label={vi ? "Tìm kiếm Yog Jivan" : "Search Yog Jivan"}
      className={`relative grid h-9 w-9 shrink-0 place-items-center rounded-full border border-border/60 text-muted-foreground/90 transition-colors after:absolute after:left-1/2 after:top-1/2 after:h-11 after:w-11 after:-translate-x-1/2 after:-translate-y-1/2 after:content-[''] hover:border-[color:var(--gold)]/40 hover:text-[color:var(--gold)] ${className}`}
    >
      <Search className="h-4 w-4" strokeWidth={1.5} />
    </button>
  );
}

export function SiteSearch({ closeMenu }: { closeMenu: (open: boolean) => void }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const restoreRef = useRef<HTMLElement | null>(null);

  const [entries, setEntries] = useState<SearchEntry[] | null>(null);
  const pathname = useRouterState({ select: (st) => st.location.pathname });
  const lang: "en" | "vi" = isViPath(pathname) ? "vi" : "en";
  const results = useMemo(
    () => {
      return entries ? searchSite(query, entries, { limit: 8, locale: lang }) : [];
    },
    [query, entries, lang],
  );

  useEffect(() => {
    if (open && !entries) loadSearchEntries().then(setEntries).catch(() => setEntries([]));
  }, [open, entries]);

  useEffect(() => {
    const onOpen = () => {
      if (open) {
        inputRef.current?.focus();
        return;
      }
      restoreRef.current = document.activeElement as HTMLElement | null;
      closeMenu(false);
      setOpen(true);
    };
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, [open, closeMenu]);

  // Global shortcuts: "/" and Ctrl/Cmd+K
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const typing =
        !!el &&
        (el.tagName === "INPUT" ||
          el.tagName === "TEXTAREA" ||
          el.tagName === "SELECT" ||
          el.isContentEditable);
      if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        openSiteSearch();
        return;
      }
      if (e.key === "/" && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        openSiteSearch();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const t = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => {
      document.body.style.overflow = prev;
      window.clearTimeout(t);
    };
  }, [open]);

  useEffect(() => {
    setActive(0);
    if (listRef.current) listRef.current.scrollTop = 0;
  }, [query]);

  const close = () => {
    setOpen(false);
    setQuery("");
    const trigger = restoreRef.current;
    if (trigger?.isConnected && trigger !== document.body) trigger.focus();
    else document.querySelector<HTMLElement>("[data-yj-search-trigger]")?.focus();
  };

  if (!open) return null;

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      close();
    } else if (e.target === inputRef.current && !e.nativeEvent.isComposing && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      e.preventDefault();
      if (!results.length) return;
      const step = e.key === "ArrowDown" ? 1 : -1;
      const next = (active + step + results.length) % results.length;
      listRef.current?.querySelectorAll("a[data-result]")[next]?.scrollIntoView({ block: "nearest" });
      setActive(next);
    } else if (e.key === "Enter" && e.target === inputRef.current && !e.nativeEvent.isComposing) {
      const link = listRef.current?.querySelectorAll<HTMLAnchorElement>("a[data-result]")[active];
      if (link) {
        e.preventDefault();
        link.click();
      }
    } else if (e.key === "Tab") {
      // simple focus trap
      const focusables = document.querySelectorAll<HTMLElement>("[data-search-dialog] [data-focusable]");
      if (focusables.length) {
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        } else if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        }
      }
    }
  };

  return (
    <BodyPortal>
    <div className="fixed inset-0 z-[90] h-[100dvh] min-h-screen w-screen" onKeyDown={onKeyDown} data-search-dialog>
      <button tabIndex={-1} aria-label={lang === "vi" ? "Đóng tìm kiếm" : "Close search"} onClick={close} className="absolute inset-0 bg-black/75 backdrop-blur-md" />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={lang === "vi" ? "Tìm kiếm Yog Jivan" : "Search Yog Jivan"}
        className="absolute left-1/2 top-[8vh] w-[min(94vw,42rem)] -translate-x-1/2 overflow-hidden rounded-2xl border border-[color:var(--gold)]/25 bg-[color-mix(in_oklab,var(--onyx)_97%,transparent)] shadow-[0_40px_100px_-30px_rgba(0,0,0,0.8)]"
      >
        <div className="flex items-center gap-3 border-b border-white/8 px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-[color:var(--gold)]" strokeWidth={1.5} />
          <input
            ref={inputRef}
            data-focusable
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={lang === "vi" ? "Tìm lớp học, chủ đề, học phí…" : "Search classes, topics, pricing or locations…"}
            aria-label={lang === "vi" ? "Tìm lớp học, chủ đề, học phí" : "Search classes, topics, pricing or locations"}
            className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
          />
          <button
            data-focusable
            onClick={close}
            aria-label={lang === "vi" ? "Đóng tìm kiếm" : "Close search"}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-border/60 hover:border-primary/40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div ref={listRef} className="max-h-[min(62dvh,calc(100dvh-8vh-5rem))] overflow-y-auto overscroll-contain p-3">
          {!query.trim() && (
            <div>
              <div className="px-2 pb-2 text-[0.6rem] uppercase tracking-[0.28em] text-[color:var(--gold)]/80">
                {lang === "vi" ? "Tìm kiếm phổ biến" : "Popular searches"}
              </div>
              <div className="flex flex-wrap gap-2 px-2 pb-2">
                {POPULAR_SEARCHES[lang].map((term) => (
                  <button
                    key={term}
                    data-focusable
                    onClick={() => {
                      setQuery(term);
                      inputRef.current?.focus();
                    }}
                    className="rounded-full border border-white/10 px-3 py-1.5 text-xs text-foreground/85 transition-colors hover:border-[color:var(--gold)]/40 hover:text-[color:var(--gold)]"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          )}

          {query.trim() && !entries && !results.length && (
            <p className="px-3 py-2 text-sm" role="status">
              {lang === "vi" ? "Đang tìm…" : "Searching…"}
            </p>
          )}
          {query.trim() && results.length > 0 && (
            <>
              <div role="status" className="px-2 pb-2 text-[0.6rem] uppercase tracking-[0.28em] text-muted-foreground">
                {lang === "vi" ? results.length + " kết quả" : results.length + (results.length === 1 ? " result" : " results")}
              </div>
              <div className="grid gap-1">
                {results.map((r, i) => (
                  <a
                    key={r.id}
                    data-result
                    data-focusable
                    href={r.href}
                    onClick={close}
                    onMouseEnter={() => setActive(i)}
                    className={`block rounded-xl px-3 py-2.5 transition-colors ${
                      i === active ? "bg-primary/10 ring-1 ring-inset ring-primary/40" : "hover:bg-primary/5"
                    }`}
                  >
                    <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3">
                      <span className="text-sm text-foreground">{r.title}</span>
                      <span className="shrink-0 text-[0.58rem] uppercase tracking-[0.2em] text-[color:var(--gold)]/80">
                        {r.category}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">{r.description}</p>
                  </a>
                ))}
              </div>
            </>
          )}

          {query.trim() && entries && results.length === 0 && (
            <div className="px-3 py-6">
              <p className="text-sm text-foreground">{lang === "vi" ? "Không tìm thấy kết quả cho" : "No results found for"} “{query}”</p>
              <p className="mt-2 text-xs text-muted-foreground">{lang === "vi" ? "Bạn có thể xem:" : "Try one of these instead:"}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {FALLBACK_LINKS[lang].map((l) => (
                  <a
                    key={l.href}
                    data-focusable
                    href={l.href}
                    onClick={close}
                    className="rounded-full border border-[color:var(--gold)]/30 px-3 py-1.5 text-xs text-[color:var(--gold)] hover:bg-[color-mix(in_oklab,var(--gold)_10%,transparent)]"
                  >
                    {l.label}
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
    </BodyPortal>
  );
}
