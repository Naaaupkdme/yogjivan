// Buyer-intent articles: written for people actively comparing and ready to
// enquire. Facts only — pricing comes from the confirmed membership tiers,
// published private online pricing is sourced from the shared pricing facts.
import {
  formatUSD,
  ONLINE_PLANS,
  groupDescription,
  PRIVATE_ONLINE_SINGLE_SUMMARY,
} from "@/lib/facts/pricing";
import { ONLINE_CLASS } from "@/lib/facts/online-class";
import type { BlogPost } from "@/lib/blog/types";

const [twiceWeekly, fourWeekly] = ONLINE_PLANS;
const groupEntryPrice = `US${formatUSD(twiceWeekly.priceUSD)} for ${groupDescription(twiceWeekly)}`;

export const BUYER_POSTS: BlogPost[] = [
  {
    slug: "how-much-do-online-yoga-classes-cost",
    cat: "Pricing",
    cluster: "online",
    primaryKeyword: "online yoga classes cost",
    title: "How much do live online yoga classes cost? A clear price breakdown",
    seoTitle: "Online Yoga Class Prices | Group, Private, Couples & Family",
    excerpt: `Compare group package prices with the cost of 1-on-1 yoga. ${PRIVATE_ONLINE_SINGLE_SUMMARY}`,
    metaDescription: `Compare live group class prices and 12-session private yoga packages for one to four people. See the total, cost per person and how to try a class.`,
    read: "6 min",
    date: "2026-09-26",
    keyTakeaways: [
      `Yog Jivan live online group membership starts at ${groupEntryPrice}.`,
      "Every membership includes live 60-minute classes with a maximum of eight students and real-time correction.",
      PRIVATE_ONLINE_SINGLE_SUMMARY,
    ],
    updated: "2027-01-01",
    body: [
      {
        type: "p",
        text: "Check the [weekly timetable](/online-yoga-classes#schedule) against your actual office days. Divide the full price by the dates you can attend live. A lower listed cost per class can be more expensive for your calendar.",
      },
      {
        type: "p",
        text: "Most people comparing online yoga are really comparing two different products: a video library you watch alone, and a live class where a teacher can see you and correct you. The prices below are for live classes with a real teacher on screen, which is the only format Yog Jivan teaches online.",
      },
      { type: "h2", text: "How much do online yoga classes cost at Yog Jivan?" },
      {
        type: "ul",
        items: ONLINE_PLANS.map(
          (plan) => groupDescription(plan) + " · US" + formatUSD(plan.priceUSD) + " per person",
        ),
      },
      {
        type: "p",
        text: "All figures are in US dollars. Compare the full amount due and the number of classes you can attend. See the [live group membership details](/online-yoga-classes#pricing) before choosing.",
      },
      { type: "h2", text: "What the price includes" },
      {
        type: "ul",
        items: [
          `Live ${ONLINE_CLASS.durationMinutes}-minute classes on ${ONLINE_CLASS.platform}.`,
          "A maximum of eight students per class, so the teacher can see and correct each person.",
          "Live group teaching in English.",
          ONLINE_CLASS.makeup,
          "A short 15-minute onboarding and practice-safety conversation before your first class.",
        ],
      },
      { type: "h2", text: "What does a private online session cost?" },
      {
        type: "p",
        text: "Yog Jivan prices private online yoga in USD per package. Choose 12, 20 or 24 live 60-minute one-to-one sessions, or ask for a custom plan. The [private yoga plans](/private-online-yoga#private-plans) show current totals and any offer deadline. You can [request a free 60-minute private demo](/private-online-yoga#private-enquiry), and the team confirms the time with you.",
      },
      {
        type: "h2",
        id: "session-totals",
        text: "How much do 12 private yoga sessions cost for one to four people?",
      },
      {
        type: "p",
        text: "If you and your partner want the same hour with one teacher, compare a shared booking with two separate plans. If one of you works shifts and needs different dates, ask about individual lessons first.",
      },
      {
        type: "p",
        text: "For two different experience levels, [tell the teacher what each of you needs](/online-couples-yoga#book-session). For a child joining an adult, [ask about parent and child yoga](/online-family-yoga#parent-child) before choosing a package.",
      },
      {
        type: "p",
        text: "Before choosing a pack, [compare two calendars](/blog/planning-online-yoga-together) and count the hours you can share. If three or four people will join, [check how a family booking works](/blog/choose-family-yoga-booking) before multiplying a single price by the number of people.",
      },
      { type: "h2", text: "How do I choose an online yoga teacher?" },
      {
        type: "p",
        text: "Ask for one change you can try during the demo. For example, if you cannot comfortably reach the floor, see whether the teacher spots it, suggests a chair or blocks, then watches you try again. Can you follow the cue without turning towards the screen? Ask who will teach the next session and what happens if you miss one.",
      },
      { type: "h2", text: "Is live online yoga worth it compared with free videos?" },
      {
        type: "p",
        text: "Free videos are excellent for following along when you already know the postures. What they cannot do is tell you that your knee is tracking inward, that your lower back is compensating, or that a posture should be modified for you today. A live class is the paid part of that difference. If you practise mainly for relaxation and already move well, free video may be enough; if you want your alignment watched and adjusted, a live class is the reason to pay.",
      },
      { type: "h2", text: "How to work out your real cost" },
      {
        type: "p",
        text: `Suppose you have two free mornings a week. Over ${twiceWeekly.weeks} weeks you can attend ${twiceWeekly.classes} classes. On ${twiceWeekly.label}, that works out to US${formatUSD(twiceWeekly.priceUSD / twiceWeekly.classes)} per visit. Buying ${fourWeekly.label} and attending only those same ${twiceWeekly.classes} dates would cost US${formatUSD(fourWeekly.priceUSD / twiceWeekly.classes)} per visit. If you can attend all ${fourWeekly.classes} classes, ${fourWeekly.label} comes to US${formatUSD(fourWeekly.priceUSD / fourWeekly.classes)} each.`,
      },
    ],
    related: [
      { label: "Live Online Yoga Classes", to: "/online-yoga-classes" },
      {
        label: "See current private yoga package prices",
        to: "/private-online-yoga",
        hash: "private-plans",
      },
      { label: "Programs & Pricing", to: "/programs" },
      { label: "Live online yoga vs YouTube", to: "/blog/live-online-yoga-vs-youtube" },
    ],
    faqs: [
      {
        q: "Is the bigger group plan cheaper if I only attend twice a week?",
        a: "Compare the total with the classes you can actually attend. Divide both four-week prices by eight if you can only make eight dates. The smaller plan costs less for that schedule. Choose the larger one when the extra dates fit your week.",
      },
      {
        q: "Is the couples yoga price per person?",
        a: "The couples package covers both adults practising together with one teacher. The family package covers the listed three or four participants. Group memberships are priced individually.",
      },
      {
        q: "How much does a live online yoga class cost?",
        a: `Live online group membership starts at ${groupEntryPrice}. Classes last ${ONLINE_CLASS.durationMinutes} minutes and are capped at ${ONLINE_CLASS.maxGroupSize} students.`,
      },
      {
        q: "Do you charge for a trial class?",
        a: "New students can request one free live group class without a card. Choose your city and a suitable time, then wait for the team to confirm a place.",
      },
      { q: "How much is a private 1-on-1 online yoga session?", a: PRIVATE_ONLINE_SINGLE_SUMMARY },
      {
        q: "Are there refunds?",
        a: "Memberships are generally non-refundable once activated or after the first class is used, with exceptions for duplicate payment, cancellation by Yog Jivan, service failure and your rights under applicable consumer law.",
      },
    ],
    cta: {
      title: "Not sure which plan fits?",
      sub: "Tell us how often you can realistically practise and we will suggest the sensible option — not the most expensive one.",
      primary: { label: "See live online classes", to: "/online-yoga-classes" },
      secondary: {
        label: "See private yoga packages",
        to: "/private-online-yoga",
        hash: "private-plans",
      },
    },
  },
  {
    slug: "online-yoga-with-posture-correction",
    cat: "Comparison",
    cluster: "comparison",
    primaryKeyword: "online yoga with posture correction",
    title:
      "Online yoga with real posture correction: what it is and how to check you are getting it",
    seoTitle: "Online Yoga With Real Posture Correction — How to Check",
    excerpt:
      "How a teacher actually corrects your alignment over video, what the camera setup needs to be, and the questions to ask before paying for any online class.",
    metaDescription:
      "How live online yoga teachers correct posture over video, what camera angle and group size make it possible, and the questions to ask before paying.",
    read: "7 min",
    date: "2026-09-26",
    updated: "2027-01-01",
    keyTakeaways: [
      "Correction over video is only possible when the class is live, the group is small and your whole body is visible.",
      "Ask for the maximum group size before paying — large live classes cannot deliver individual correction.",
      "Yog Jivan caps live online groups at eight students and requires camera on for exactly this reason.",
    ],
    body: [
      {
        type: "p",
        text: "In a trial class, listen for a cue that fits what you are doing. If the teacher suggests a change, do they give you time to try it and ask how it feels?",
      },
      { type: "h2", text: "What correction over video actually requires" },
      {
        type: "ul",
        items: [
          "A live class. A recording cannot see you at all.",
          "A group small enough for the teacher to follow up with you.",
          "Camera on, with your whole mat in frame from the side.",
          "A teacher who uses your name and gives specific cues, not general ones.",
        ],
      },
      {
        type: "p",
        text: "When those four things are in place, a teacher can look for visible details: the line of your spine, whether your weight sits evenly, whether a knee collapses inward, whether your shoulders climb in a posture. What a teacher cannot do over video is place a hand on you, so the correction arrives as a precise verbal cue and a demonstrated modification instead.",
      },
      {
        type: "p",
        text: "Try asking, “What would you change about my setup?” A useful answer might be to turn the camera a little so both feet are visible. For more examples, see [how feedback works in a private session](/blog/what-happens-in-a-private-online-yoga-session).",
      },
      { type: "h2", text: "How to set your camera so you can be corrected" },
      {
        type: "ul",
        items: [
          "Place the device at the side of your mat, not in front of your head.",
          "Raise it to roughly hip or knee height so the whole mat fits.",
          "Stand back until your fingertips and feet stay in frame in a standing posture.",
          "Light your front, not your back — a bright window behind you turns you into a silhouette.",
        ],
      },
      { type: "h2", text: "Questions worth asking before you pay" },
      {
        type: "ul",
        items: [
          "What is the maximum number of students in a live class?",
          "Is the class live, or a recording played at a set time?",
          "Is my camera required to be on?",
          "Will the same teacher take my classes each week?",
          "Can the teacher modify a posture for me during the class?",
        ],
      },
      {
        type: "p",
        text: "For reference: Yog Jivan live online group classes run 60 minutes on Zoom, are capped at eight students, require camera on, and are taught in English. Private 1-on-1 online sessions go further — the full hour is yours, and the pace and posture selection are built around you.",
      },
      { type: "h2", text: "Group correction or private correction?" },
      {
        type: "p",
        text: "In a capped group you are seen and corrected several times in a class, inside a sequence designed for the group. In a private session every cue in the hour is yours, and the sequence itself is chosen for your body and schedule. If you have a specific limitation or a difficult schedule, private is the more efficient route. If you want routine and company at a lower cost, a small live group is usually enough.",
      },
    ],
    related: [
      { label: "Live Online Yoga Classes", to: "/online-yoga-classes" },
      { label: "Private 1-on-1 Online Yoga", to: "/private-online-yoga" },
      { label: "Camera setup for online yoga", to: "/blog/online-yoga-camera-setup" },
      {
        label: "Can an online teacher correct your posture?",
        to: "/blog/can-an-online-yoga-teacher-correct-your-posture",
      },
    ],
    faqs: [
      {
        q: "Can a teacher really correct posture over video?",
        a: "Yes, when the class is live, the group is small and your whole body is in frame. The teacher sees your alignment and gives a specific verbal cue or a modification. Hands-on adjustment is the one thing video cannot provide.",
      },
      {
        q: "How many students should a live online class have?",
        a: "Small enough that the teacher can watch each person. Yog Jivan caps live online groups at eight students.",
      },
      {
        q: "Do I have to keep my camera on?",
        a: "Yes, in Yog Jivan live online classes. Without it the teacher cannot see your alignment and correction is not possible.",
      },
    ],
    cta: {
      title: "See whether you are being corrected",
      sub: "Join a live class with your camera on and judge the difference for yourself.",
      primary: { label: "See live online classes", to: "/online-yoga-classes" },
      secondary: { label: "Enquire about private 1-on-1", to: "/private-online-yoga" },
    },
  },
  {
    slug: "online-yoga-for-desk-stiffness-and-back-tension",
    cat: "Online",
    cluster: "deskwork",
    primaryKeyword: "online yoga for back and neck stiffness",
    title:
      "Online yoga for desk stiffness: choosing a class when your back and neck ache from sitting",
    seoTitle: "Online Yoga for Desk Stiffness, Back and Neck Tension",
    excerpt:
      "What to look for in an online class when long hours at a desk leave your back, neck and shoulders stiff — and when a private session is the better choice.",
    metaDescription:
      "How to choose an online yoga class for desk-related back, neck and shoulder stiffness: class format, correction, timing, and when private 1-on-1 suits better.",
    read: "7 min",
    date: "2026-09-26",
    keyTakeaways: [
      "Desk stiffness responds to short, frequent, well-guided practice more than to occasional long sessions.",
      "Correction matters here: unsupervised stretching often reinforces the same posture that caused the stiffness.",
      "Yoga supports general wellbeing and complements, but never replaces, medical care for pain.",
    ],
    updated: "2026-12-14",
    body: [
      {
        type: "p",
        text: "For a small office, check whether you can step back far enough to show your feet and hands together. Compare the [group timetable](/online-yoga-classes#schedule) with a [private demo](/private-online-yoga#private-enquiry) if you need a session planned around your space.",
      },
      {
        type: "p",
        text: "If you sit for most of the working day, the stiffness you feel in the evening is usually the accumulated result of one position held for hours. A yoga class can help you move well again — but only if it is guided, regular and matched to what your body currently does. This article is about choosing that class, not about treating a diagnosis.",
      },
      { type: "h2", text: "Why unsupervised stretching often disappoints" },
      {
        type: "p",
        text: "Most people who stretch alone repeat the shapes they can already do and avoid the ones they cannot. Over time this reinforces the imbalance instead of easing it. In a live class, the teacher notices the compensation — the shoulder that lifts, the lower back that takes over, the breath that stops — and gives a cue you cannot see for yourself.",
      },
      { type: "h2", text: "What to look for in a class for desk stiffness" },
      {
        type: "ul",
        items: [
          "A live teacher who can see you, not a recording.",
          "A small group, so corrections actually reach you.",
          "A class time you can keep on a working day — early morning or evening.",
          "Breathwork included, because desk tension and shallow breathing travel together.",
          "A teacher who asks about your limitations before the first class.",
        ],
      },
      { type: "h2", text: "Group class or private session?" },
      {
        type: "p",
        text: "A small live group works well if your stiffness is general and your schedule is stable. A private 1-on-1 session is the better fit when you have a specific limitation, a past injury you need worked around, or working hours that never repeat. In a private hour the sequence itself is chosen around your body and can be changed week to week as things ease.",
      },
      { type: "h2", text: "A realistic picture of progress" },
      {
        type: "p",
        text: "Change is gradual and personal. Some people notice easier movement within a few weeks of regular practice; others take longer, and progress is rarely a straight line. What consistently matters more than intensity is frequency and correct guidance. Practise moderately and often rather than hard and rarely.",
      },
      { type: "h2", text: "An important limit" },
      {
        type: "p",
        text: "Yoga is not medical treatment. If you have persistent or severe pain, numbness, tingling, or pain following an injury or surgery, see a qualified medical professional first and practise with their clearance. Yoga supports general wellbeing and complements medical care; it does not replace it, and we do not promise specific medical outcomes.",
      },
      { type: "h2", text: "How to start" },
      {
        type: "p",
        text: "Tell us your working hours, how long you sit, and anything a teacher should know before you move. We will suggest either a live group class or a private session — whichever genuinely fits, not whichever costs more.",
      },
    ],
    related: [
      { label: "Live Online Yoga Classes", to: "/online-yoga-classes" },
      { label: "Private 1-on-1 Online Yoga", to: "/private-online-yoga" },
      { label: "Yoga for Back Pain", to: "/yoga-for-back-pain" },
      {
        label: "Desk worker yoga for back, neck and shoulders",
        to: "/blog/desk-worker-yoga-back-neck-shoulders",
      },
    ],
    faqs: [
      {
        q: "Can online yoga help with stiffness from sitting all day?",
        a: "Regular, well-guided yoga can support easier movement and general wellbeing for people who sit for long hours. It is not medical treatment, and persistent or severe pain should be assessed by a medical professional first.",
      },
      {
        q: "How often should I practise?",
        a: "Frequency matters more than intensity. Two or three guided sessions a week, kept up consistently, generally serves desk-related stiffness better than one long session.",
      },
      {
        q: "Should I choose a group class or a private session?",
        a: "A small live group suits general stiffness and a stable schedule. A private 1-on-1 session suits specific limitations, past injuries or irregular working hours, because the sequence is built around you.",
      },
    ],
    cta: {
      title: "Tell us how your week actually looks",
      sub: "We will suggest a class time and format that fits your working hours, not an idealised schedule.",
      primary: { label: "See live online classes", to: "/online-yoga-classes" },
      secondary: { label: "Enquire about private 1-on-1", to: "/private-online-yoga" },
    },
  },
];
