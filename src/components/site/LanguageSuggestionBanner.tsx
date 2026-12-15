import { useEffect, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { LANG_STORAGE_KEY, languageSwitchTarget, viCounterpart } from "@/lib/locale-routes";
import { X } from "lucide-react";

function getCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(new RegExp("(?:^|; )" + name + "=([^;]*)"));
  return match ? decodeURIComponent(match[1]) : null;
}

export function LanguageSuggestionBanner() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [suggestionTarget, setSuggestionTarget] = useState<string | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    setSuggestionTarget(null);

    try {
      // 1. Saved manual choice always wins
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      if (saved) return;

      // 2. If dismissed in this session, do not prompt again
      if (sessionStorage.getItem("yj_lang_suggest_dismissed")) return;

      // 3. Check if current route has a valid Vietnamese counterpart
      const counterpart = viCounterpart(pathname);
      if (!counterpart) return;

      // 4. Read country hint from verified platform edge signal (via yj_edge_country cookie)
      const edgeCountry = getCookie("yj_edge_country");

      // 5. Check if visitor's device languages include Vietnamese
      const userLangs = navigator.languages || [navigator.language || ""];
      const prefersVi = userLangs.some((l) => l.toLowerCase().startsWith("vi"));

      // Suggest Vietnamese if visitor has vi browser language OR edge indicates Vietnam ("VN").
      // Other visitors (including India "IN") default to English when no Vietnamese preference exists.
      if (prefersVi || edgeCountry === "VN") {
        setSuggestionTarget(counterpart);
      }
    } catch {
      // Storage is optional. The page and language controls stay usable without it.
    }
  }, [pathname]);

  if (!suggestionTarget || suggestionTarget !== viCounterpart(pathname) || dismissed) return null;

  const handleSwitchToVi = () => {
    try {
      localStorage.setItem(LANG_STORAGE_KEY, "VI");
    } catch {
      // Storage is optional. The page and language controls stay usable without it.
    }
    setDismissed(true);
    const target = languageSwitchTarget(pathname, window.location.search, window.location.hash);
    window.location.href = target.vi;
  };

  const handleKeepEn = () => {
    try {
      localStorage.setItem(LANG_STORAGE_KEY, "EN");
    } catch {
      // Storage is optional. The page and language controls stay usable without it.
    }
    setDismissed(true);
  };

  const handleClose = () => {
    try {
      sessionStorage.setItem("yj_lang_suggest_dismissed", "1");
    } catch {
      // Storage is optional. The page and language controls stay usable without it.
    }
    setDismissed(true);
  };

  // The root mounts this after the footer. Allocate a real row below the fixed
  // header, so the suggestion scrolls away with the page, even on deep links.
  return (
    <aside
      lang="vi"
      aria-label="Ngôn ngữ"
      data-language-choice=""
      className="absolute inset-x-0 top-[var(--hdr-h,70px)] flex h-11 items-center justify-center gap-2 border-b border-border bg-card px-2 text-sm text-foreground"
    >
      <style>{`main:has(~ [data-language-choice]) { padding-top: 44px; }`}</style>
      <button
        type="button"
        onClick={handleSwitchToVi}
        className="h-full px-2 font-semibold underline underline-offset-4"
      >
        Xem tiếng Việt
      </button>
      <button type="button" onClick={handleKeepEn} className="h-full px-2">
        Giữ tiếng Anh
      </button>
      <button
        type="button"
        onClick={handleClose}
        aria-label="Đóng gợi ý ngôn ngữ"
        className="grid h-full w-11 place-items-center"
      >
        <X className="h-4 w-4" />
      </button>
    </aside>
  );
}
