import { ONLINE_CLASS } from "../facts/online-class";
import type { BlogPost } from "./types";

export const SHIFT_GUIDE: BlogPost = {
  slug: "online-yoga-for-shift-workers",
  editorialTeam: true,
  cat: "Workday yoga",
  cluster: "private",
  title: "How to fit online yoga around changing shifts",
  seoTitle: "Online Yoga for Shift Workers and Irregular Hours",
  primaryKeyword: "private online yoga for shift workers",
  excerpt:
    "If your rota changes every week, try two real weeks side by side. Find out when a group class fits, when to ask for a private session and what to send a teacher.",
  metaDescription:
    "Plan online yoga around rotating shifts. Compare two real workweeks, check local group times and see how to request a private session.",
  date: "2026-12-15",
  read: "3 min",
  keyTakeaways: [
    "Start with the week when you have the least control over your hours.",
    "Ask about two specific times, including the date and city, before buying a package.",
  ],
  body: [
    {
      type: "p",
      text: "Your Tuesday shift usually ends at five. This week you’re covering a colleague until seven. Can you still take a live yoga class? A private lesson can work if a teacher is free at the times you suggest. If the same two days stay clear each week, a small group may suit you just as well.",
    },
    { type: "h2", text: "Try the late shift first" },
    {
      type: "p",
      text: "Imagine you live in London and want to join a 19:30 class. You need 35 minutes to get home and 10 minutes to change and set up. The latest you can leave work is 18:45. A shift ending at 19:00 rules that class out, even if your calendar shows the hour as free.",
    },
    {
      type: "table",
      headers: ["London example", "When you’re ready", "What to check"],
      rows: [
        [
          "Week one · finish at 17:00",
          "17:45",
          "A 19:30 start leaves an hour and 45 minutes to spare.",
        ],
        [
          "Week two · finish at 19:00",
          "19:45",
          "You would miss the first 15 minutes. Check a different day or ask for a later individual session.",
        ],
      ],
    },
    {
      type: "p",
      text: "Repeat the check for each teaching day in the next four weeks. If you only get next week’s rota on Friday, tell the teacher that before committing. Ask how far ahead they can hold a time and when you need to confirm it.",
    },
    { type: "h2", text: "Which day is the class in your city?" },
    {
      type: "p",
      text: "Here’s an example from the January 2027 timetable. A class that starts on Friday evening in London takes place on Saturday morning in Sydney. Choose the city where you’ll actually be practising. These are local start times, and a place still needs confirmation.",
    },
    {
      type: "table",
      headers: ["City", "Local start", "Check the timetable"],
      rows: [
        [
          "London",
          "Fri 15 Jan · 19:30",
          "[London evenings](/online-yoga-classes?city=London&batch=D#schedule)",
        ],
        [
          "Sydney",
          "Sat 16 Jan · 06:30",
          "[Sydney mornings](/online-yoga-classes?city=Sydney&batch=D#schedule)",
        ],
        [
          "Melbourne",
          "Sat 16 Jan · 06:30",
          "[Melbourne mornings](/online-yoga-classes?city=Melbourne&batch=D#schedule)",
        ],
        [
          "Brisbane",
          "Sat 16 Jan · 05:30",
          "[Brisbane mornings](/online-yoga-classes?city=Brisbane&batch=D#schedule)",
        ],
      ],
    },
    {
      type: "p",
      text: "Prefer a different hour? Compare the January examples for [Toronto](/online-yoga-classes?city=Toronto&batch=A#schedule), [New York](/online-yoga-classes?city=New%20York&batch=A#schedule) or [Dubai](/online-yoga-classes?city=Dubai&batch=C#schedule). If none fit, choose “Suggest another time” on the timetable and mark the days you can attend.",
    },
    { type: "h2", text: "Can you switch groups every week?" },
    { type: "p", text: ONLINE_CLASS.makeup },
    { type: "p", text: "For one missed session, use this [replacement request and credit example](/blog/missed-live-online-yoga-class)." },
    {
      type: "p",
      text: "If you already know you’ll miss alternate weeks, ask about private availability before choosing a regular group. A single trial on your easiest day can make a whole month look more manageable than it really is.",
    },
    { type: "h2", text: "What should you send the teacher?" },
    {
      type: "p",
      text: "“I’m in London. My shifts change on Fridays. Could we start a 60-minute private demo on Tuesday 12 January at 20:00 or Thursday 14 January at 10:00, London time? How would we plan the following week?”",
    },
    {
      type: "p",
      text: "Share the times you can attend. Keep your workplace, colleagues’ names and full shift roster private. Wait for the team to confirm a specific date and hour before putting the class in your calendar.",
    },
  ],
  related: [
    {
      label: "Compare two or four group classes a week",
      to: "/blog/online-yoga-before-or-after-work",
    },
    {
      label: "What happens during a private lesson?",
      to: "/blog/what-happens-in-a-private-online-yoga-session",
    },
  ],
  cta: {
    title: "Try a time that fits your harder week",
    sub: "Request a free private demo or check the small-group timetable. We’ll confirm availability with you.",
    primary: {
      label: "Request a private demo",
      to: "/private-online-yoga",
      hash: "private-enquiry",
    },
    secondary: { label: "Check group times", to: "/online-yoga-classes", hash: "schedule" },
  },
};
