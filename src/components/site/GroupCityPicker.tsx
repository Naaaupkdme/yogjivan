import { useRef, useState } from "react";
import { ChevronDown, Search, Check, X } from "lucide-react";
import { cities, countries } from "@/lib/facts/group-schedule";

import { cityLocation, matchingCities } from "@/lib/group-city-search";

export function GroupCityPicker({
  city,
  onChange,
}: {
  city: string;
  onChange: (c: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const list = matchingCities(q);
  const select = (value: string) => {
    onChange(value);
    dialog.current?.close();
  };
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={
          "Change city or country, " +
          (city ? city + " · " + countries[cities[city]] : "Other city")
        }
        onClick={() => {
          setQ("");
          dialog.current?.showModal();
          search.current?.focus();
          dialog.current?.querySelector("[data-results]")?.scrollTo(0, 0);
        }}
        className="flex min-h-14 w-full items-center justify-between gap-3 rounded-xl border border-[#87745a] bg-card p-3 text-left text-foreground"
      >
        <span>
          {city || "Other city"}
          {city && <span className="text-muted-foreground"> · {countries[cities[city]]}</span>}
        </span>
        <ChevronDown size={18} aria-hidden />
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="city-title"
        className="fixed inset-0 m-auto max-h-[85dvh] w-[min(92vw,28rem)] overflow-hidden rounded-2xl border border-[#786448] bg-card p-0 text-foreground shadow-2xl backdrop:bg-black/75"
      >
        <div className="flex max-h-[84dvh] flex-col">
          <div className="flex items-center justify-between px-4 pt-2">
            <h3 id="city-title" className="font-display text-2xl">
              Find your city
            </h3>
            <button
              type="button"
              className="p-3"
              aria-label="Close city search"
              onClick={() => dialog.current?.close()}
            >
              <X size={20} aria-hidden />
            </button>
          </div>
          <div className="mx-4 my-2 flex items-center gap-2 rounded-xl border border-[#9a835f] bg-card px-3 focus-within:ring-2 focus-within:ring-[#e7c387]">
            <Search size={18} aria-hidden />
            <input
              autoComplete="off"
              type="search"
              className="min-h-12 w-full min-w-0 bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground"
              ref={search}
              aria-label="Search city, state, province or country"
              placeholder="Try Ontario, Texas or Bengaluru"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                dialog.current?.querySelector("[data-results]")?.scrollTo(0, 0);
              }}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  e.preventDefault();
                  dialog.current?.close();
                  return;
                }
                if (e.key === "Enter" && list.length === 1) {
                  e.preventDefault();
                  select(list[0]);
                }
              }}
            />
          </div>
          <p className="px-5 pb-2 text-sm text-muted-foreground" role="status">
            {list.length === 0
              ? "No match. Choose Other city below."
              : list.length + " " + (list.length === 1 ? "city" : "cities")}
          </p>
          <div data-results className="min-h-0 overflow-y-auto overscroll-contain px-2">
            {list.map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={c === city}
                onClick={() => select(c)}
                className="flex min-h-14 w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-foreground hover:bg-surface-3 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#edcf94] aria-pressed:bg-surface-3"
              >
                <span>
                  {c}
                  <span className="block text-sm text-muted-foreground">
                    {cityLocation(c)}
                  </span>
                </span>
                {c === city && <Check size={19} aria-hidden />}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="min-h-14 border-t border-[#705c40] px-5 text-left text-gold"
            onClick={() => select("")}
          >
            Other city · choose time zone
          </button>
        </div>
      </dialog>
    </>
  );
}
