import type { BlogPost } from "./types";
import { ONLINE_PLANS } from "../facts/pricing";

export const WORKDAY_POSTS: BlogPost[] = [
  {
    editorialTeam: true,
    slug: "online-yoga-before-or-after-work",
    cluster: "online",
    cat: "Workday yoga",
    primaryKeyword: "online yoga classes for office workers",
    title: "Online yoga before or after work? Try the commute test",
    seoTitle: "Online Yoga Before or After Work? Local Class Times",
    updated: "2027-01-02",
    excerpt:
      "Use your real departure time, the last meeting of the day and a four-week calendar to choose a live yoga class you can keep.",
    metaDescription:
      "Compare morning and evening online yoga for office workers. See a commute example, choose two or four days and check local class times.",
    date: "2026-12-14",
    read: "3 min",
    keyTakeaways: [
      "Allow an hour on the mat plus time to get ready.",
      "Test the plan against a busy office day and a work-from-home day.",
      "Check local weekdays as well as the clock.",
    ],
    faqs: [
      { q: "Which time should I try if my meetings often run late?", a: "Look at the last two weeks in your calendar. Count the evenings when you were home and ready by class time. Compare that with mornings when you could finish before your first call or commute. Try the slot that survived more real workdays." },
    ],
    body: [
      {
        type: "p",
        text: "Open your calendar on the busiest day you expect next week. If a class fits only on the day your manager is away, try the other end of the day first.",
      },
      { type: "h2", text: "What time should a morning class finish?" },
      {
        type: "p",
        text: "Start with your first commitment. For a 09:00 office start, take away 35 minutes of travel and 30 minutes to shower and eat. You need to finish by 07:55. A 06:30–07:30 session leaves 25 minutes to spare. A 07:00 start works better when the commute disappears.",
      },
      { type:"h2", text:"Which class fits a 9-to-5 desk job?" },
      { type:"p", text:"In January 2027, a 06:30 online yoga class in Toronto or New York finishes at 07:30. In London, the 07:00 class finishes at 08:00. If your commute takes an hour, consider the 19:30 London group instead. In Sydney and Melbourne, the 18:00 group suits days you work from home. [Compare local morning and evening times](/online-yoga-classes#local-guide)." },
      { type: "h2", text: "Which January 2027 class fits my city?" },
      {
        type: "table",
        headers: ["Local time", "Before work", "After work"],
        rows: [
          ["Toronto", "[06:30 from 11 Jan](/online-yoga-classes?city=Toronto&batch=C#schedule)", "[19:00 from 4 Jan](/online-yoga-classes?city=Toronto&batch=A#schedule)"],
          ["New York", "[06:30 from 11 Jan](/online-yoga-classes?city=New%20York&batch=C#schedule)", "[19:00 from 4 Jan](/online-yoga-classes?city=New%20York&batch=A#schedule)"],
          ["London", "[07:00 from 7 Jan](/online-yoga-classes?city=London&batch=B#schedule)", "[19:30 from 15 Jan](/online-yoga-classes?city=London&batch=D#schedule)"],
          ["Chicago", "[05:30 from 11 Jan](/online-yoga-classes?city=Chicago&batch=C#schedule)", "[18:00 from 4 Jan](/online-yoga-classes?city=Chicago&batch=A#schedule)"],
          ["Manchester", "[07:00 from 7 Jan](/online-yoga-classes?city=Manchester&batch=B#schedule)", "[19:30 from 15 Jan](/online-yoga-classes?city=Manchester&batch=D#schedule)"],
          ["Brisbane", "[05:30 from Sat 16 Jan](/online-yoga-classes?city=Brisbane&batch=D#schedule)", "[17:00 from 7 Jan](/online-yoga-classes?city=Brisbane&batch=B#schedule)"],
          ["Sydney", "[06:30 from Sat 16 Jan](/online-yoga-classes?city=Sydney&batch=D#schedule)", "[18:00 from 7 Jan](/online-yoga-classes?city=Sydney&batch=B#schedule)"],
          ["Melbourne", "[06:30 from Sat 16 Jan](/online-yoga-classes?city=Melbourne&batch=D#schedule)", "[18:00 from 7 Jan](/online-yoga-classes?city=Melbourne&batch=B#schedule)"],
        ],
      },
      { type: "p", text: "Each class lasts 60 minutes. Select a start time to check your local weekdays. The team confirms seats on WhatsApp. If a 05:30 start in Chicago or Brisbane is too early, check the evening time against your commute. A 17:00 class only works if you can already be on the mat by then." },
      { type: "h2", text: "Which two days would I actually attend?" },
      {
        type: "p",
        text: "On the eight-class plan you need two clear hours each week for four weeks. In January 2027, the same Monday class starts at 7 pm in New York and 4 pm in Seattle. If you work until five on the West Coast, check a different time before buying a plan.",
      },
      {
        type: "table",
        headers: ["City", "Two days each week", "Local start and dates"],
        rows: [
          ["New York", "Monday and Thursday", "[19:00 from 4 Jan](/online-yoga-classes?city=New+York&batch=A&plan=essential8#schedule)"],
          ["Austin", "Monday and Thursday", "[18:00 from 4 Jan](/online-yoga-classes?city=Austin&batch=A&plan=essential8#schedule)"],
          ["Toronto", "Monday and Thursday", "[06:30 from 11 Jan](/online-yoga-classes?city=Toronto&batch=C&plan=essential8#schedule)"],
          ["London", "Friday and Tuesday", "[19:30 from 15 Jan](/online-yoga-classes?city=London&batch=D&plan=essential8#schedule)"],
          ["Sydney", "Saturday and Wednesday", "[06:30 from 16 Jan](/online-yoga-classes?city=Sydney&batch=D&plan=essential8#schedule)"],
          ["Singapore", "Monday and Thursday", "[19:30 from 11 Jan](/online-yoga-classes?city=Singapore&batch=C&plan=essential8#schedule)"],
        ],
      },
      {
        type: "p",
        text: "These are examples from the January timetable. Check the start date and remaining classes with the team. If your city has no suitable time, [suggest a different hour in Seattle](/online-yoga-classes?city=Seattle&batch=custom&plan=essential8#schedule) or change the city first. For an individual schedule, [ask a teacher about a private demo](/private-online-yoga#private-enquiry).",
      },
      { type: "h2", text: "What if I finish work at 6 pm in Dubai, Delhi or Hanoi?" },
      { type: "p", text: "The same January class starts at [3:30 pm in Dubai](/online-yoga-classes?city=Dubai&batch=C#schedule), [5 pm in Delhi](/online-yoga-classes?city=Delhi&batch=C#schedule) and [6:30 pm in Hanoi](/online-yoga-classes?city=Hanoi&batch=C#schedule). That leaves half an hour in Hanoi to get home and set up. In Dubai and Delhi the class would already be over by the time you finish work." },
      { type: "p", text: "In India, compare the [January timetable in IST](/blog/live-online-yoga-class-times-india). In Texas, check [Dallas](/online-yoga-classes?city=Dallas&batch=A#schedule) or [Houston](/online-yoga-classes?city=Houston&batch=A#schedule) for a 6 pm start. On the US West Coast, that class starts at 4 pm. If you work until five, [suggest a later time in California](/online-yoga-classes?city=Los%20Angeles&batch=custom#schedule)." },
      { type: "h2", text: "What if the timetable misses my working hours?" },
      { type: "p", text: "If you work 09:00–18:00 in the Gulf, the January groups may fall during your shift or too late at night. Send a local time and the days that work for you in [Dubai](/online-yoga-classes?city=Dubai&batch=custom#schedule), [Abu Dhabi](/online-yoga-classes?city=Abu%20Dhabi&batch=custom#schedule), [Doha](/online-yoga-classes?city=Doha&batch=custom#schedule) or [Riyadh](/online-yoga-classes?city=Riyadh&batch=custom#schedule). This records a preference. We’ll need to confirm a class separately." },
      { type: "h2", text: "Can an evening class survive a late meeting?" },
      {
        type: "p",
        text: "Imagine finishing at 18:00, spending 45 minutes getting home and needing another 30 to settle in. At 19:15 you are ready. A 19:30 group gives you 15 minutes for an overrun. If you also do school pickup, run the calculation with that stop included.",
      },
      { type: "h2", text: "How can busy professionals fit two or four days into a 9-to-5 week?" },
      {
        type: "p",
        text: "Mark your next four weeks. Cross out travel, shift changes and days you share a room during calls. Count the days when you can put the camera far enough back for your teacher to see you standing and on the mat.",
      },
      {
        type: "ul",
        items: [
          "Two days. Bronze includes eight sessions on mobility, balance and guided attention for US$" +
            ONLINE_PLANS[0].priceUSD +
            ".",
          "Four days. Silver adds strength, longer flows and guided rest for US$" +
            ONLINE_PLANS[1].priceUSD +
            " total. You need eight more clear hours in that calendar.",
        ],
      },
      { type: "h2", text: "Which date goes on my calendar?" },
      {
        type: "p",
        text: "Use the [city timetable](/online-yoga-classes#schedule). In January a Friday 19:30 class in London is Saturday at 06:30 in Melbourne. Travel or a clock change can move your practice to another day. Check the next set of dates before renewing.",
      },
      { type: "h2", text: "What if my shifts keep changing?" },
      { type: "p", text: "Try the [two-week rota example](/blog/online-yoga-for-shift-workers) to see how a late finish affects your choice." },
      {
        type: "p",
        text: "Suggest a time in your city and choose all the days you could attend. A request helps us plan future groups. For individual scheduling, share two windows when you [request a private demo](/private-online-yoga#private-enquiry).",
      },
    ],
    related: [
      { label: "Desk practice", to: "/blog/desk-worker-yoga-back-neck-shoulders" },
      { label: "Camera setup", to: "/blog/online-yoga-camera-setup" },
      { label: "Compare group and private", to: "/blog/private-online-yoga-vs-group-classes" },
    ],
    cta: {
      title: "Try your own calendar",
      sub: "Select your city and check the dates before requesting a place.",
      primary: { label: "Compare local times", to: "/online-yoga-classes", hash: "schedule" },
    },
  },
  {
    editorialTeam: true,
    slug: "virtual-chair-yoga-for-remote-teams",
    cat: "Workday yoga",
    cluster: "online",
    primaryKeyword: "virtual corporate yoga for remote teams",
    title: "How to plan a virtual yoga session across offices",
    excerpt:
      "A practical brief for HR teams choosing between a chair session and a mat class, with a two-city example and a checklist for collecting a quote.",
    date: "2026-12-14",
    read: "3 min",
    body: [
      {
        type: "p",
        text: "Ask colleagues where they will join. If half the team sits in meeting rooms in work clothes, an online chair yoga session is usually easier to organise. If everyone has a clear floor and time to change, ask for a mat class.",
      },
      { type: "h2", text: "Can two offices use one link?" },
      {
        type: "p",
        text: "In January, 14:00 in London is 09:00 in Toronto. Check whether both locations can start at that hour and still leave time to set up. Add Sydney and that same call lands at 01:00 the next day. Request a second session for the Australian team. Recheck dates when clocks change.",
      },
      { type: "h2", text: "What could a short chair session include?" },
      {
        type: "ol",
        items: [
          "Allow five minutes to check sound, clear desks and choose a comfortable seated position.",
          "Ask for ten minutes of guided shoulder and upper-body movement with seated alternatives.",
          "Leave five minutes for quiet breathing, questions and a return to the next meeting.",
        ],
      },
      {
        type: "p",
        text: "This is a sample 20-minute brief. Confirm duration, teacher, camera expectations and participation options with the organiser. For a shared room, assign someone to test the microphone from the furthest chair.",
      },
      { type: "h2", text: "What does HR need to send for a quote?" },
      {
        type: "ul",
        items: [
          "Cities, time zones, preferred dates and a backup window.",
          "Expected headcount per office, individual connections and teaching language.",
          "Chairs or mats, optional participation, accessibility needs and video platform.",
          "One event or a series, session length and the decision date.",
        ],
      },
      {
        type: "p",
        text: "Keep individual health details out of a team spreadsheet. Ask for a private route for anyone who needs an adaptation. Agree in advance whether recording is permitted.",
      },
      { type: "h2", text: "How will we decide whether to repeat it?" },
      {
        type: "p",
        text: "Count attendance by office, then ask which local start time people would choose again. If a team wants individual practice outside work, share the [public small-group schedule](/online-yoga-classes#schedule). A dedicated workplace event has a separate quote.",
      },
    ],
    related: [
      { label: "Individual workday schedules", to: "/blog/online-yoga-before-or-after-work" },
      { label: "Corporate yoga", to: "/corporate" },
    ],
    cta: {
      title: "Plan a team session",
      sub: "Bring your locations, headcount and two preferred times.",
      primary: { label: "Request a corporate quote", to: "/corporate" },
    },
  },
  {
    editorialTeam: true,
    slug: "live-online-yoga-canadian-winter",
    cat: "Workday yoga",
    cluster: "online",
    primaryKeyword: "live online yoga classes Canada winter",
    title: "A Canadian winter yoga routine for days you work from home",
    seoTitle: "Live Online Yoga in Canada for Winter Workdays",
    updated: "2026-12-15",
    excerpt:
      "Compare local evening times from Montréal to Edmonton, set up a small space and keep a backup plan for days when your commute changes.",
    date: "2026-12-14",
    read: "2 min",
    body: [
      {
        type: "p",
        text: "On a day when snow slows the trip home, the hardest part of an evening class can be making its start time. Try an ordinary office day and a delayed one on your calendar before committing to four classes each week.",
      },
      { type: "h2", text: "What time is the same live class across Canada?" },
      {
        type: "p",
        text: "In January 2027, the same live online yoga class starts at 19:00 in Toronto, Ottawa, Montréal and Winnipeg, 18:00 in Calgary and Edmonton, and 17:00 in Vancouver. The same hour can feel very different across offices. These are examples for winter. Check the [current timetable](/online-yoga-classes#schedule) for availability in English.",
      },
      { type: "p", text: "Check the next dates in [Montréal](/online-yoga-classes?city=Montr%C3%A9al&batch=A#schedule), [Winnipeg](/online-yoga-classes?city=Winnipeg&batch=A#schedule), [Edmonton](/online-yoga-classes?city=Edmonton&batch=A#schedule) or [Vancouver](/online-yoga-classes?city=Vancouver&batch=A#schedule)." },
      { type: "h2", text: "How much room is there after work?" },
      {
        type: "p",
        text: "Imagine leaving the office at 16:00, spending 45 minutes on the way home and taking 15 minutes to get ready. In Vancouver that leaves no margin for a late bus. Edmonton gives you one hour and Winnipeg gives you two. If your office days are unpredictable, suggest a later start and include the days you work remotely.",
      },
      { type: "h2", text: "How do I set up a shared room on a dark evening?" },
      {
        type: "ul",
        items: [
          "Clear a space away from the entrance and wet winter gear.",
          "Put a lamp in front of you. Check the camera view standing and seated before joining.",
          "Keep a chair nearby if you would like a supported option. Ask the teacher to check your position on screen.",
        ],
      },
      { type: "h2", text: "What if I can only protect two days?" },
      {
        type: "p",
        text: "Start with the two-day timetable and mark all eight dates. If one week already conflicts with travel, ask what is possible before paying. For an irregular rota, [request a private online demo](/private-online-yoga#private-enquiry) with two windows in your local time.",
      },
    ],
    related: [
      { label: "Camera basics", to: "/blog/online-yoga-camera-setup" },
      { label: "Compare workday times", to: "/blog/online-yoga-before-or-after-work" },
    ],
    cta: {
      title: "Choose your city",
      sub: "See which local times work with your commute.",
      primary: { label: "Check classes", to: "/online-yoga-classes", hash: "schedule" },
    },
  },
];
