import { useState } from "react";

const items = [
  ["Room", "Everyone has a clear spot away from furniture and cables."],
  ["Camera", "We can see each person standing and seated in the preview."],
  ["Sound", "The person furthest from the screen can hear a test call."],
  ["Breaks", "We have a pause signal and an adult will stay with each child."],
  ["Time", "We have two possible start times and time to finish without rushing."],
] as const;

export function FamilyChecklist() {
  const [checked, setChecked] = useState<number[]>([]);
  return (
    <fieldset className="min-w-0 rounded-2xl border border-emerald-900/20 bg-emerald-50 p-4 text-emerald-950 sm:p-6">
      <legend className="sr-only">Family class preparation</legend>
      <div className="flex items-center justify-between gap-3">
        <span role="status" className="font-semibold">
          {checked.length} of {items.length} checked
        </span>
        <button
          type="button"
          className="min-h-11 underline underline-offset-4 disabled:opacity-60"
          disabled={!checked.length}
          onClick={() => setChecked([])}
        >
          Start again
        </button>
      </div>
      <div className="flex gap-1.5" aria-hidden="true">
        {items.map(([name], i) => (
          <span
            key={name}
            className={
              "h-1.5 grow rounded-full " +
              (checked.includes(i) ? "bg-emerald-800" : "bg-emerald-900/15")
            }
          />
        ))}
      </div>
      {items.map(([name, hint], i) => (
        <label
          key={name}
          className="flex cursor-pointer items-start gap-3 border-b border-emerald-900/15 py-4"
        >
          <input
            type="checkbox"
            className="mt-1 size-5 shrink-0 accent-emerald-800"
            checked={checked.includes(i)}
            onChange={() =>
              setChecked((prev) => (prev.includes(i) ? prev.filter((n) => n !== i) : [...prev, i]))
            }
          />
          <span>
            <strong className="block">{name}</strong>
            {hint}
          </span>
        </label>
      ))}
      <p className="mt-3 text-sm">These ticks stay on this page. Refreshing clears them.</p>
    </fieldset>
  );
}
