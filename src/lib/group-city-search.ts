import { cities, countries } from "./facts/group-schedule";

// Search hints only. The selected city and its IANA zone still drive the server validation.
const regions: Record<string, string> = {
  Toronto: "Ontario",
  Ottawa: "Ontario",
  Montréal: "Quebec",
  Winnipeg: "Manitoba",
  Vancouver: "British Columbia",
  Calgary: "Alberta",
  Edmonton: "Alberta",
  "New York": "New York",
  Buffalo: "New York",
  Philadelphia: "Pennsylvania",
  Boston: "Massachusetts",
  Chicago: "Illinois",
  Minneapolis: "Minnesota",
  Dallas: "Texas",
  Houston: "Texas",
  Denver: "Colorado",
  "Los Angeles": "California",
  "San Francisco": "California",
  Sydney: "New South Wales",
  Brisbane: "Queensland",
  Melbourne: "Victoria",
  Perth: "Western Australia",
  Mumbai: "Maharashtra",
  Bengaluru: "Karnataka",
  Delhi: "Delhi",
  Hyderabad: "Telangana",
  Chennai: "Tamil Nadu",
  Kolkata: "West Bengal",
  Pune: "Maharashtra",
};
const aliases: Record<string, string> = {
  "United States": "usa us america",
  "United Kingdom": "uk britain england",
  "United Arab Emirates": "uae",
  Vietnam: "viet nam",
  "New York": "nyc",
  "Los Angeles": "la",
  "San Francisco": "sf",
  Bengaluru: "bangalore",
  Delhi: "new delhi ncr",
  Mumbai: "bombay",
  Kolkata: "calcutta",
  Sydney: "nsw",
  Brisbane: "qld",
  Melbourne: "vic",
  Vancouver: "bc",
  Montréal: "qc",
  Dallas: "tx",
  Houston: "tx",
};
const words = (v: string) =>
  v
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);

export function cityLocation(city: string) {
  return [regions[city], countries[cities[city]]].filter(Boolean).join(" · ");
}

const index = Object.keys(cities)
  .sort()
  .map((city) => {
    const nation = countries[cities[city]];
    const labels = words([city, cityLocation(city)].join(" "));
    const hints = words([aliases[city], aliases[nation]].join(" "));
    return { city, labels, hints };
  });

export function matchingCities(search: string) {
  const tokens = words(search);
  return index
    .filter(({ labels, hints }) =>
      tokens.every((word) => hints.includes(word) || labels.some((t) => t.startsWith(word))),
    )
    .map(({ city }) => city);
}
