import { ONLINE_CLASS } from "../facts/online-class";
import { ONLINE_PLANS } from "../facts/pricing";
import type { BlogPost } from "./types";

const [twice, four] = ONLINE_PLANS;
export const MAKEUP_GUIDE: BlogPost = {
  slug: "missed-live-online-yoga-class",
  editorialTeam: true,
  cluster: "online",
  cat: "Booking guides",
  primaryKeyword: "make-up class for live online yoga",
  title: "Missed your live yoga class? How to ask for another time",
  seoTitle: "Missed an Online Yoga Class? Make-Up Times and Credits",
  excerpt:
    "A late meeting can cost you a class. Here’s how to check another group, ask for a place and find out which credit it uses.",
  metaDescription:
    "Missed a live group yoga class? Check the four-week window, see how one class credit works and use a short message to ask about another time.",
  date: "2026-12-15",
  updated: "2026-12-22",
  read: "2 min",
  keyTakeaways: [
    "Ask about a suitable group within the same four-week block.",
    "Wait for the team to confirm an available place before joining.",
  ],
  faqs: [
      { q: "Can I use the make-up option every week on a rotating shift?", a: "A replacement depends on a suitable opening. Before paying, send the dates of both shifts and ask which classes you can attend in a single four-week block. Count only confirmed times when choosing a plan." },
    ],
    body: [
    { type: "p", text: ONLINE_CLASS.makeup },
    { type: "h2", text: "Can I join another group if I miss Monday’s class?" },
    {
      type: "p",
      text: "Imagine you normally practise in New York on Monday evenings. Your last call runs over and you miss class. Thursday morning might work, but you already have a Thursday evening lesson. Tell the team about both bookings so they can check what fits your plan.",
    },
    {
      type: "ol",
      items: [
        "Find the date of the missed class and the last day of your current block in your confirmation.",
        "Check the [local timetable](/online-yoga-classes#schedule) for two times you can attend before that date. If you’re travelling, use the city you’ll be in.",
        "Reply to your booking confirmation. Ask which date the replacement covers and whether the other lessons stay as booked.",
      ],
    },
    { type: "h2", text: "What should I send?" },
    {
      type: "p",
      text: "“I missed Monday evening in my second week. I’m in New York and could join Thursday morning or Friday evening this week. Would either class suit my level and plan? Please confirm the local date and time and whether my usual Thursday class stays booked.”",
    },
    {
      type: "p",
      text: "You can leave out the reason you missed class. The timing preference form on the public timetable helps plan future groups. It doesn’t move a booking.",
    },
    { type: "h2", text: "Does a replacement use another credit?" },
    {
      type: "table",
      headers: [
        "Your plan",
        "Example after one missed lesson",
        "If a replacement is confirmed and attended",
      ],
      rows: [twice, four].map((p) => [
        p.label + " · " + p.classes + " classes",
        "You attended " + (p.classes - 1) + " scheduled classes.",
        "One replacement brings attendance to " + p.classes + ". It uses the original credit.",
      ]),
    },
    {
      type: "p",
      text:
        "A group can have up to " +
        ONLINE_CLASS.maxGroupSize +
        " students. If another group is full, ask whether a different day is available. Ask the team about your options before the current block ends.",
    },
    { type: "h2", text: "What if the clash happens every week?" },
    {
      type: "p",
      text: "Write down your next four weeks before renewing. If your late meetings are predictable, compare the [two-day and four-day routines](/blog/online-yoga-before-or-after-work). For a changing rota, try this [two-week schedule check](/blog/online-yoga-for-shift-workers). For an existing private booking, ask your teacher directly about its terms.",
    },
  ],
  related: [
    { label: "See what the class price covers", to: "/blog/how-much-do-online-yoga-classes-cost" },
    {
      label: "Compare private and group lessons",
      to: "/blog/private-online-yoga-vs-group-classes",
    },
  ],
  cta: {
    title: "Check another local time",
    sub: "Already booked? Reply to your confirmation with the date you missed and the alternatives you found.",
    primary: { label: "See local times", to: "/online-yoga-classes", hash: "schedule" },
    secondary: { label: "Contact the team", to: "/contact" },
  },
};
