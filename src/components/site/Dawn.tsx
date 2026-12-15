// The whole scene is drawn in the initial document. No image requests,
// animation library, random values or client render loop.
const rings = [128, 157, 191, 228];
const birds = [
  [605, 123, 1],
  [655, 108, 0.76],
  [579, 94, 0.6],
];
const shores = [
  [
    "#caba87",
    "#ffefbf",
    "M0 270 161 158 236 204 300 185 421 280 504 260 561 242 610 254 720 163 775 201 853 135 960 155",
  ],
  [
    "#779c84",
    "#e9e8bd",
    "M0 179 114 218 208 265 270 248 332 294 494 351 584 300 653 281 728 247 810 207 960 94",
  ],
  [
    "#3c8577",
    "#afd0ab",
    "M0 191 126 262 224 278 315 328 370 347 526 385 641 331 715 310 805 258 918 215 960 194",
  ],
  [
    "#10594d",
    "#78ac94",
    "M0 241 102 286 223 332 298 372 430 394 556 392 690 359 776 300 856 288 960 254",
  ],
];
export function Dawn() {
  return (
    <svg
      className="yj-dawn"
      viewBox="0 0 960 600"
      preserveAspectRatio="xMidYMid slice"
      focusable="false"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="yjSky" cx="52%" cy="42%" r="67%">
          <stop stopColor="#ffedac" />
          <stop offset=".6" stopColor="#fff1cc" />
          <stop offset="1" stopColor="#ffe8bc" />
        </radialGradient>
        <linearGradient id="yjSun" x2="0%" y2="100%">
          <stop stopColor="#ec9746" />
          <stop offset="1" stopColor="#ffe797" />
        </linearGradient>
        <linearGradient id="yjLake">
          <stop stopColor="#4d968a" />
          <stop offset=".51" stopColor="#ffedaf" />
          <stop offset="1" stopColor="#579884" />
        </linearGradient>
        {shores.map(([a, b], i) => (
          <linearGradient key={a} id={"yjPeak" + i} x2="0%" y2="100%">
            <stop stopColor={a} />
            <stop offset="1" stopColor={b} />
          </linearGradient>
        ))}
        <g id="yjReed" fill="#0a483c" stroke="#e2ba72" strokeWidth="1.2">
          <path d="M0 0 Q-142 -134 -135 -365" strokeWidth="4" fill="none" />
          {Array.from({ length: 9 }, (_, i) => {
            const t = i / 10 + 0.13,
              x = Math.round(-284 * t * (1 - t) - 135 * t * t),
              y = Math.round(-268 * t * (1 - t) - 365 * t * t);
            return (
              <g key={i} transform={"translate(" + x + " " + y + ")"}>
                {[-1, 1].map((z) => (
                  <path
                    key={z}
                    transform={"rotate(" + (z * 48 - 46 + i * 4) + ")"}
                    d="M0 0Q-24 -44 2 -86Q15 -47 0 0M0 -3L2 -72"
                  />
                ))}
              </g>
            );
          })}
        </g>
      </defs>
      <path fill="url(#yjSky)" d="M0 0H960V600H0Z" />
      <g className="yj-halo" stroke="#c28337" strokeOpacity=".54" fill="none">
        {rings.map((r, i) => (
          <circle key={r} cx="494" cy="251" r={r} strokeDasharray={i % 2 ? "2 8" : undefined} />
        ))}
      </g>
      <circle className="yj-sun" cx="494" cy="242" r="101" fill="url(#yjSun)" />
      <g className="yj-flight" fill="#685132">
        {birds.map(([x, y, k]) => (
          <path
            key={x}
            transform={"translate(" + x + " " + y + ") scale(" + k + ")"}
            d="M-22 -6Q-8 -8 0 0Q5 -10 20 -13Q5 -7 1 5Q-7 -4 -22 -6"
          />
        ))}
      </g>
      <path
        d="M303 221h136m-106 6h61M540 204h154m-135 5h48"
        fill="none"
        stroke="#fff9da"
        strokeWidth="3"
      />
      {shores.map(([a, , d], i) => (
        <path key={a} fill={"url(#yjPeak" + i + ")"} d={d + " V428H0Z"} />
      ))}
      <path fill="url(#yjLake)" d="M0 395H960V530H0Z" />
      <g className="yj-shimmer" fill="none" stroke="#fff6ce" strokeWidth="3" strokeLinecap="round">
        {Array.from({ length: 11 }, (_, i) => (
          <path
            key={i}
            d={"M" + (305 + ((i * 73) % 209)) + " " + (400 + i * 7) + "h" + (32 + ((i * 97) % 128))}
          />
        ))}
      </g>
      <path fill="#1c695b" d="M0 320Q160 420 377 481H563Q720 461 960 305V600H0Z" />
      <path fill="#073e37" d="M0 379Q280 530 416 477L565 477Q719 510 960 393V600H0Z" />
      <g
        fill="#073f38"
        stroke="#073f38"
        strokeLinejoin="round"
        strokeLinecap="round"
        transform="translate(492 487) scale(1.12)"
      >
        <circle cy="-166" r="10" />
        <path d="M0 -160C-22 -160 -17 -136 -11 -129L-8 -118C-8 -110 -28 -114 -33 -102C-38 -90 -23 -76 -22 -57Q-17 -48 -25 -32L-27 -12H27L25 -32Q17 -48 22 -57C23 -76 38 -90 33 -102C28 -114 8 -110 8 -118L11 -129C17 -136 22 -160 0 -160Z" />
        <path fill="none" d="M-28 -99L-46 -54 -78 -25M28 -99L46 -54 78 -25" strokeWidth="12" />
        <path d="M-72 -29L-86 -32M72 -29L86 -32" strokeWidth="5" />
        <path d="M-21 -28Q-48 -30 -76 -26C-106 -24 -89 -7 -62 -2L-24 2H24L62 -2C89 -7 106 -24 76 -26Q48 -30 21 -28Z" />
        <path
          d="M-27 -105Q0 -80 27 -105M0 -94V-64M-21 -45Q0 -40 21 -45"
          fill="none"
          stroke="#eac98d"
          opacity=".7"
        />
      </g>
      <g stroke="#d9af6a" fill="none">
        {Array.from({ length: 9 }, (_, i) => (
          <path
            key={i}
            opacity={1 - i * 0.09}
            d={
              "M-20 " +
              (395 + i * 7) +
              " Q194 " +
              (529 + i * 7) +
              " 401 " +
              (523 + i * 10) +
              "T1000 " +
              (422 + i * 12)
            }
          />
        ))}
      </g>
      <g className="yj-reeds">
        <use href="#yjReed" transform="translate(944 543) rotate(3)" />
        <use href="#yjReed" transform="translate(938 553) rotate(-22) scale(.73)" />
      </g>
    </svg>
  );
}
