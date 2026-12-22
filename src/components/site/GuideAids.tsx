const choices = [
  ["mirror", "Standing", "Mirror each other"],
  ["seated", "Seated", "Bend to the side"],
  ["supported", "With support", "Try tree pose"],
] as const;

export function PracticeChoice() {
  return (
    <nav aria-label="Choose a partner pose" className="mt-5 grid gap-2 sm:grid-cols-3">
      {choices.map(([id, label, action]) => (
        <a
          key={id}
          href={`#${id}`}
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-900/25 bg-emerald-50 px-4 py-3 text-emerald-950 hover:bg-emerald-100 focus-visible:outline-2 sm:block"
        >
          <span className="block font-semibold">{label}</span>
          <span className="text-sm underline underline-offset-4">{action} ↓</span>
        </a>
      ))}
    </nav>
  );
}

export function CameraViews() {
  return (
    <figure aria-label="Two camera checks" className="mt-5 grid gap-3 sm:grid-cols-2">
      {[true, false].map((standing) => (
        <div key={String(standing)} className="rounded-2xl border border-emerald-900/20 bg-emerald-50 p-4 text-emerald-950">
          <svg aria-hidden="true" className="mx-auto w-full max-w-64" viewBox="0 0 240 130" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10 28V10H30 M210 10H230V28 M10 102V120H30 M210 120H230V102" opacity=".55" />
            <path d="M48 95H192L205 110H35Z" fill="#d4ebdf" strokeWidth="1.5" />
            <g strokeWidth="5">
              {standing ? (
                <>
                  <circle cx="120" cy="40" r="8" fill="#f5d39c" strokeWidth="2.5" />
                  <path d="M120 50V73 M103 102L120 73L137 102 M120 55L102 45L92 20 M120 55L138 45L148 20" />
                </>
              ) : (
                <>
                  <circle cx="61" cy="90" r="9" fill="#f5d39c" strokeWidth="2.5" />
                  <path d="M72 94H181L184 84 M81 95L100 101H120" />
                </>
              )}
            </g>
          </svg>
          <strong className="block">{standing ? "1 · Standing" : "2 · On the mat"}</strong>
          <p className="mt-1 text-sm">{standing ? "Keep your fingertips and feet inside the frame." : "Check that your head, feet and both ends of the mat fit."}</p>
        </div>
      ))}
    </figure>
  );
}
