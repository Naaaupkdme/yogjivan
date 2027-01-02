import { useEffect, useMemo, useRef, useState } from "react";
import { usePhoneInput, defaultCountries, parseCountry } from "react-international-phone";
import type { CountryIso2 } from "react-international-phone";
import { ChevronDown, Search } from "lucide-react";
import { phoneAfterCountryChange } from "@/lib/phone-input";


type Props = {
  value: string;
  onChange: (value: string) => void;
  defaultCountry?: CountryIso2;
  placeholder?: string;
  name?: string;
  ariaLabel?: string;
  errorId?: string;
  required?: boolean;
  lang?: "EN" | "VI";
  localFlags?: boolean;
};

export function SearchablePhoneInput({
  value,
  onChange,
  defaultCountry = "vn",
  placeholder = "912 345 678",
  name = "whatsapp",
  ariaLabel = "WhatsApp number",
  errorId,
  required,
  lang = "EN",
}: Props) {
  const vi = lang === "VI";
  const { inputValue, country, setCountry, handlePhoneValueChange, inputRef } = usePhoneInput({
    defaultCountry,
    value,
    disableDialCodeAndPrefix: true,
    allowMaskOverflow: true,
    onChange: (data) => onChange(data.phone),
  });

  const digits = inputValue.replace(/\D/g, "");
  const showTrunkHint = ["gb", "au", "in", "vn"].includes(country.iso2) && /^0[1-9]/.test(digits);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);

  const countryPicked = useRef(false);

  // The caller may resolve the visitor's market after mount (URL ?market= or
  // browser locale). Adopt it as long as nothing has been typed yet — never
  // overwrite a number the visitor (or their browser autofill) already entered.
  useEffect(() => {
    if (!defaultCountry) return;
    // The phone library emits a dial code even when the visitor entered no digits.
    if (countryPicked.current || inputValue || inputRef.current?.value) return;
    if (value && value !== "+" + country.dialCode) return;
    if (country.iso2 === defaultCountry) return;
    setCountry(defaultCountry, { focusOnInput: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defaultCountry]);

  /**
   * Change the country WITHOUT losing the digits already typed.
   *
   * react-international-phone v4 resets `inputValue` to "" inside setCountry
   * when `disableDialCodeAndPrefix` is on, and emits a phone of just
   * "+<dialCode>". That silently wipes the visitor's number. We keep the
   * national digits and re-emit them under the new dial code; the hook's
   * value-sync effect then reformats the input for the new country.
   */
  function selectCountry(iso2: CountryIso2, dialCode: string) {
    countryPicked.current = true;
    const next = phoneAfterCountryChange(inputValue, dialCode);
    setCountry(iso2, { focusOnInput: true });
    onChange(next);
  }

  const parsed = useMemo(() => defaultCountries.map(parseCountry), []);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return parsed;
    return parsed.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.iso2.toLowerCase().includes(q) ||
        c.dialCode.includes(q.replace(/^\+/, "")),
    );
  }, [parsed, query]);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    const timer = window.setTimeout(() => searchRef.current?.focus(), 20);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className="relative">
      <div className="flex items-stretch rounded-[1rem] border border-foreground/60 bg-background transition-colors focus-within:ring-2 focus-within:ring-primary">
        <button
          type="button"
          ref={triggerRef}
          onClick={() => setOpen((v) => !v)}
          aria-label={`${country.iso2.toUpperCase()} +${country.dialCode}, ${vi ? "chọn quốc gia" : "select country"}`}
          aria-haspopup="listbox"
          aria-expanded={open}
          className="flex items-center gap-2 rounded-l-[1rem] border-r border-white/10 px-3 py-3 text-sm hover:bg-white/[0.03]"
        >
          <span aria-hidden="true" className="text-xs uppercase">{country.iso2}</span>
          <span className="text-foreground/90">+{country.dialCode}</span>
          <ChevronDown className="h-3.5 w-3.5 opacity-60" />
        </button>
        <input
          ref={inputRef}
          id={name}
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          name={name}
          aria-label={ariaLabel}
          aria-required={required}
          aria-invalid={errorId ? true : undefined}
          aria-describedby={[errorId, showTrunkHint && name + "-trunk-hint"].filter(Boolean).join(" ") || undefined}
          placeholder={placeholder}
          value={inputValue}
          onChange={handlePhoneValueChange}
          className="min-w-0 flex-1 bg-transparent px-3 py-3 text-base outline-none"
        />

      </div>

      {showTrunkHint && (
        <div id={name + "-trunk-hint"} className="mt-2 text-sm text-foreground">
          <span role="status">
            {vi
              ? `Với mã +${country.dialCode}, hãy bỏ số 0 đầu tiên và kiểm tra lại số WhatsApp.`
              : `With +${country.dialCode} selected, leave off the first 0. Please check your WhatsApp number.`}
          </span>{" "}
          <button
            type="button"
            className="py-2 font-semibold underline underline-offset-4"
            onClick={() => onChange("+" + country.dialCode + digits.slice(1))}
          >
            {vi ? "Bỏ số 0 đầu tiên" : "Remove the first 0"}
          </button>
        </div>
      )}

      {open && (
        <div className="absolute z-50 mt-2 max-h-72 w-full min-w-0 overflow-hidden rounded-xl border border-white/10 bg-[color:var(--onyx)] shadow-[0_24px_60px_-24px_rgba(0,0,0,0.7)]">
          <div className="flex items-center gap-2 border-b border-white/10 px-3 py-2">
            <Search className="h-3.5 w-3.5 opacity-60" />
            <input
              ref={searchRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(event) => {
                // Never submit a booking form from the country search field.
                if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
                event.preventDefault();
                const match = filtered[0];
                if (filtered.length === 1 && match) {
                  selectCountry(match.iso2 as CountryIso2, match.dialCode);
                  setOpen(false);
                  setQuery("");
                } else {
                  wrapRef.current?.querySelector<HTMLButtonElement>('button[role="option"]')?.focus();
                }
              }}
              aria-label={vi ? "Tìm quốc gia hoặc mã vùng" : "Search country or code"}
              placeholder={vi ? "Tìm quốc gia hoặc mã vùng…" : "Search country or code…"}
              className="min-w-0 flex-1 bg-transparent py-1 text-sm outline-none placeholder:text-muted-foreground"
            />
          </div>
          <ul role="listbox" aria-label={vi ? "Quốc gia" : "Countries"} className="max-h-56 overflow-y-auto py-1">
            {filtered.length === 0 && (
              <li className="px-3 py-3 text-xs text-muted-foreground">{vi ? "Không tìm thấy" : "No matches"}</li>
            )}
            {filtered.map((c) => {
              const active = c.iso2 === country.iso2;
              return (
                <li key={c.iso2}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => {
                      selectCountry(c.iso2 as CountryIso2, c.dialCode);
                      setOpen(false);
                      setQuery("");
                    }}

                    className={`flex w-full items-center gap-3 px-3 py-2 text-left text-sm hover:bg-white/[0.05] ${
                      active ? "bg-white/[0.04] text-[color:var(--gold)]" : "text-foreground/90"
                    }`}
                  >
                    <span aria-hidden="true" className="text-xs uppercase">{c.iso2}</span>
                    <span className="flex-1 truncate">{c.name}</span>
                    <span className="text-xs text-muted-foreground">+{c.dialCode}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
