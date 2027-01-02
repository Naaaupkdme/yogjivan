import type { BlogPost } from "./types";

export const INDIA_TIMETABLE: BlogPost = {
  slug: "live-online-yoga-class-times-india",
  editorialTeam: true,
  cat: "Workday yoga",
  cluster: "online",
  title: "Online yoga classes in India: does the timetable fit your working day?",
  seoTitle: "Live Online Yoga Classes in India | January Times in IST",
  primaryKeyword: "live online yoga classes in India",
  excerpt:
    "Compare 5:30 am and 5 pm in India, see which days you meet, and work out what to ask for if you finish at six.",
  metaDescription:
    "Check January 2027 group yoga times in IST, plan around your commute and compare an English group trial with a private class in Hindi.",
  date: "2026-12-17",
  updated: "2027-01-02",
  read: "3 min",
  keyTakeaways: [
    "Delhi, Bengaluru and Mumbai use the same clock. Your commute makes the difference.",
    "Check every weekday in your plan. A Monday evening abroad can be Tuesday morning in India.",
  ],
  body: [
    { type: "h2", text: "Which online yoga classes can I take before work?" },
    {
      type: "p",
      text: "For the January 2027 intake, the early class in India runs from 5:30 to 6:30 am. If you leave home at 7:15, that gives you 45 minutes to get ready. Try that calculation on the day you have to leave earliest.",
    },
    {
      type: "table",
      headers: ["India time", "First class", "Four days a week"],
      rows: [
        [
          "[5:30 am in Delhi](/online-yoga-classes?city=Delhi&batch=A#schedule)",
          "Tue 5 Jan",
          "Tue, Wed, Fri, Sat",
        ],
        [
          "[12:30 pm in Mumbai](/online-yoga-classes?city=Mumbai&batch=B#schedule)",
          "Thu 7 Jan",
          "Mon, Tue, Thu, Fri",
        ],
        [
          "[5 pm in Bengaluru](/online-yoga-classes?city=Bengaluru&batch=C#schedule)",
          "Mon 11 Jan",
          "Mon, Tue, Thu, Fri",
        ],
      ],
    },
    {
      type: "p",
      text: "All three examples use Indian Standard Time. Select your own city before requesting a seat. Each class lasts one hour. These are the opening weeks of the January groups. Check availability with the team for a later start.",
    },
    { type: "h2", text: "What if I can only practise twice a week?" },
    {
      type: "p",
      text: "At [5:30 am in Pune](/online-yoga-classes?city=Pune&batch=A&plan=essential8#schedule), the eight-class plan meets on Tuesday and Friday. At [5 pm in Hyderabad](/online-yoga-classes?city=Hyderabad&batch=C&plan=essential8#schedule), it meets on Monday and Thursday. The dates change with the class you choose, even though the total is still eight classes over four weeks.",
    },
    {
      type: "p",
      text: "If your office days are Tuesday and Friday, the early class may be the hardest one to keep. Compare [Monday and Thursday in Gurugram](/online-yoga-classes?city=Gurugram&batch=C&plan=essential8#schedule) with [Tuesday and Friday in Noida](/online-yoga-classes?city=Noida&batch=A&plan=essential8#schedule). Both schedules use IST. Pick the days you can keep even on a busy week.",
    },
    { type: "h2", text: "My office closes at six. Can I ask for a later class?" },
    {
      type: "p",
      text: "If you finish at 6 pm, travel for 45 minutes and need 15 minutes at home, 7 pm is the earliest you could start. Try asking for 7:30 pm to leave room for delays. [Send a time preference](/online-yoga-classes?city=Mumbai&batch=custom#schedule) with your city and days. A preference helps us plan future groups. It does not reserve a class.",
    },
    { type: "h2", text: "Can I learn online yoga in Hindi?" },
    {
      type: "p",
      text: "The live groups meet in English with up to eight people. If you would prefer a teacher who explains movements in Hindi, [request a private demo](/private-online-yoga#private-enquiry). When the team replies, name the language and two times that work for you. A teacher and time need to be confirmed.",
    },
    {
      type: "p",
      text: "For a class at home with someone else, [two adults can share one teacher](/online-couples-yoga). For an adult joining a child, or three or four household members, [compare family formats](/online-family-yoga).",
    },
  ],
  related: [
    { label: "Check your camera before the trial", to: "/blog/online-yoga-camera-setup" },
    { label: "Plan around a changing shift", to: "/blog/online-yoga-for-shift-workers" },
  ],
  cta: {
    title: "Which hour can you keep free?",
    sub: "Try one live group class free. We confirm your seat and time on WhatsApp.",
    primary: { label: "Choose your city and time", to: "/online-yoga-classes", hash: "schedule" },
    secondary: {
      label: "Ask about one-to-one lessons",
      to: "/private-online-yoga",
      hash: "private-enquiry",
    },
  },
};
