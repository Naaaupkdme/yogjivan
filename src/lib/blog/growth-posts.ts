import { ONLINE_CLASS } from "@/lib/facts/online-class";
// High-intent articles supporting the local, online, comparison and desk-work clusters.
import { PRIVATE_ONLINE_SINGLE_SUMMARY } from "@/lib/facts/pricing";
import type { BlogPost } from "@/lib/blog/types";

export const GROWTH_POSTS: BlogPost[] = [
  {
    slug: "yoga-classes-hai-duong-beginners-guide",
    cat: "Local",
    cluster: "local",
    primaryKeyword: "yoga classes hai duong",
    title: "Yoga classes in Hai Duong: a beginner's guide to choosing your first class",
    seoTitle: "Yoga Classes in Hai Duong: Beginner's Guide",
    excerpt:
      "How to choose between group and private yoga in the Hai Duong urban area, what to expect in your first class, what to bring and how to enquire.",
    metaDescription:
      "A practical guide to starting yoga in the Hai Duong urban area: group vs private classes, what to bring, what happens in a first class, and how to book.",
    read: "8 min",
    date: "2026-08-06",
    keyTakeaways: [
      "Yog Jivan runs two studios serving the Hai Duong urban area, plus live online classes.",
      "Aerial yoga is available at Studio 1 only.",
      "Group classes suit most beginners; private 60-minute sessions suit specific needs and schedules.",
    ],
    body: [
      {
        type: "p",
        text: "If you are looking for yoga classes in the Hai Duong urban area and you have never practised before, the main decision is simple: a group class or a private session. This guide explains the difference, what a first class is actually like, what to bring, and how to arrange it with Yog Jivan.",
      },
      { type: "h2", text: "Where Yog Jivan teaches" },
      {
        type: "p",
        text: "Yog Jivan runs two studios serving the Hai Duong urban area of Hai Phong. Studio 1 is Yog Jivan Sanctuary on Bùi Thị Xuân in Phường Lê Thanh Nghị, and it is the studio where aerial yoga is available. Studio 2 is Yog Jivan Yoga Studio at Nhà Văn Hóa Lao Động, Ngô Quyền in Phường Thành Đông; aerial yoga is not offered there. Classes at both studios are taught by the Yog Jivan teaching team, founded and led by Master Anil Choudhary, Founder & Lead Yoga Teacher.",
      },
      { type: "h2", text: "Group classes or private sessions?" },
      {
        type: "ul",
        items: [
          "Group classes: a shared, structured session with other students. Good for routine, motivation and cost, and suitable for most beginners.",
          "Private sessions: live 60-minute one-to-one work, in studio or online, with the pace and content built around you. Useful if you have a specific limitation, a difficult schedule, or would prefer not to start in a group.",
          "Aerial yoga: available at Studio 1 only, and best approached after some general practice.",
          "Live online classes: 60 minutes, maximum eight students, taught in English, Vietnamese and Hindi — useful if you travel or work irregular hours.",
        ],
      },
      {
        type: "p",
        text: `Contact the studio for in-person rates and available times. If you prefer to practise from home, the private online class has a published rate. ${PRIVATE_ONLINE_SINGLE_SUMMARY}`,
      },
      { type: "h2", text: "What actually happens in a first class" },
      {
        type: "p",
        text: "You will be asked briefly about any injuries, health conditions or recent surgery before you start. The session then begins with simple warming movement, moves into basic standing and seated postures, and ends with a short breathing practice and rest. You will not be expected to keep up with experienced students, and you will not be asked to do anything that feels unsafe. Master Anil gives verbal corrections during the class, so you are not left copying a shape you cannot see.",
      },
      { type: "h2", text: "What to bring" },
      {
        type: "ul",
        items: [
          "Comfortable clothing you can move and bend in.",
          "A water bottle and a small towel.",
          "A mat if you have one — tell us in advance if you do not.",
          "A note of any medication, injury or condition your teacher should know about.",
          "Arrive around ten minutes early for your first session.",
        ],
      },
      { type: "h2", text: "Realistic expectations" },
      {
        type: "p",
        text: "You do not need to be flexible, fit or young to begin. In an early class you should expect to feel a bit awkward, to be corrected several times, and possibly to notice mild muscle soreness the next day. Progress is uneven and personal — some people notice they move more easily within a few weeks, others take longer. If you have a health condition, please get medical clearance first; yoga supports general wellbeing but does not replace qualified medical care.",
      },
      { type: "h2", text: "How to enquire" },
      {
        type: "p",
        text: "Tell us your experience level, what you are hoping for, and which studio or format suits you. We will suggest a starting point rather than push you into the most expensive option. If you would rather begin from home, our live online classes follow the same teaching approach.",
      },
    ],
    related: [
      { label: "Lớp yoga tại Hải Dương (Tiếng Việt)", to: "/vi/yoga-hai-duong" },
      { label: "Programs & Pricing", to: "/programs" },
      { label: "Yoga for Beginners", to: "/yoga-for-beginners" },
      {
        label: "Why traditional Hatha still matters",
        to: "/blog/why-traditional-hatha-still-matters",
      },
      { label: "About Master Anil", to: "/about" },
    ],
    faqs: [
      {
        q: "Do I need experience to join a class in Hai Duong?",
        a: "No. Beginners are expected and the teacher gives verbal corrections throughout the session.",
      },
      {
        q: "Which studio has aerial yoga?",
        a: "Aerial yoga is available at Studio 1, Yog Jivan Sanctuary. It is not offered at Studio 2.",
      },
      {
        q: "Can I try a class before committing?",
        a: "Please contact us to discuss options for your situation. The free introductory offer applies to the live online group classes.",
      },
    ],
    cta: {
      title: "Start with the right class for you",
      sub: "Tell us your experience level and schedule, and we will suggest a sensible starting point.",
      primary: { label: "See programs & pricing", to: "/programs" },
      secondary: { label: "Contact the studio", to: "/contact", hash: "consultation" },
    },
  },
  {
    slug: "private-online-yoga-vs-group-classes",
    cat: "Comparison",
    cluster: "comparison",
    primaryKeyword: "private online yoga vs group classes",
    title: "Private online yoga vs small-group classes: which format fits you?",
    seoTitle: "Private Online Yoga vs Group Classes",
    excerpt:
      "A straightforward comparison of attention, scheduling, pace, privacy, community and cost so you can choose the format that suits your situation.",
    metaDescription:
      "Compare private 1-on-1 online yoga with live small-group classes at Yog Jivan: attention, scheduling, pace, privacy, community and how pricing works.",
    read: "8 min",
    date: "2026-08-06",
    keyTakeaways: [
      "Live group classes are 60 minutes with a maximum of eight students.",
      PRIVATE_ONLINE_SINGLE_SUMMARY,
      "The two formats can be combined: group for routine, private for specific work.",
    ],
    updated: "2027-01-01",
    body: [
      {
        type: "p",
        text: "Try the [workday calendar test](/blog/online-yoga-before-or-after-work). If you can protect two days each week, check Bronze. Four days opens the Silver sequence. If no pair of days repeats, ask about a private appointment.",
      },
      {
        type: "p",
        text: "Both formats are live and both are 60 minutes. Live small-group classes are led by a Yog Jivan teacher; private 1-on-1 sessions are taught by a matched Yog Jivan teacher, and sessions are generally kept with the same teacher for continuity. The difference is how much of the session is shaped around you, and how much flexibility you need in scheduling. Here is a plain comparison.",
      },
      { type: "h2", text: "Attention" },
      {
        type: "p",
        text: "In a live group class the cap is eight students, which is small enough for the teacher to see everyone and give verbal corrections by name during the session. In a private session, all the attention is on you: every posture can be adjusted, repeated or replaced on the spot.",
      },
      { type: "h2", text: "Scheduling" },
      {
        type: "p",
        text: "Group classes run at fixed times, which is helpful if you want the discipline of a set slot and unhelpful if your work hours move. Private sessions are scheduled by arrangement, which suits shift workers, parents, frequent travellers and people working across time zones.",
      },
      { type: "h2", text: "Pace and content" },
      {
        type: "ul",
        items: [
          "Group: a shared sequence with modifications offered as needed. Predictable structure.",
          "Private: the sequence is chosen for your experience, comfort limits and goals, and can change mid-session.",
          "Group: you progress alongside others, which some people find motivating.",
          "Private: you progress at your own rate without waiting or rushing.",
        ],
      },
      { type: "h2", text: "Privacy" },
      {
        type: "p",
        text: "Group classes ask for camera on, because real-time posture correction is the reason the class is live rather than recorded; we explain how that works before you join. If practising visibly in front of other students is uncomfortable for you — a common and reasonable preference — a private session removes that entirely.",
      },
      { type: "h2", text: "Community" },
      {
        type: "p",
        text: "The group format offers something private work cannot: familiar faces, shared routine, and the quiet accountability of being noticed when you miss a week. For many students that is the deciding factor.",
      },
      { type: "h2", text: "How to compare a membership with a private session" },
      {
        type: "p",
        text: `For a group class, check the number of sessions included and how long you have to use them. ${PRIVATE_ONLINE_SINGLE_SUMMARY} If you want to meet regularly on your own, the private online yoga page also lists packages by session count.`,
      },
      {
        type: "p",
        text: "Count the dates you can attend before you [compare group and private costs](/blog/how-much-do-online-yoga-classes-cost). If two adults can share the same hour, a [private class for two](/online-couples-yoga) gives you a third option.",
      },
      { type: "h2", text: "A simple way to decide" },
      {
        type: "ul",
        items: [
          "Want a regular group slot? Compare the monthly membership with the number of classes you expect to attend.",
          "Have a specific limitation, an irregular schedule, or a strong preference for one-to-one work? Start private.",
          "Not sure? Many students do group classes weekly and book occasional private sessions to work on something specific.",
        ],
      },
      {
        type: "p",
        text: "If you are new to online practice altogether, it is worth reading what happens in a first live online class before deciding.",
      },
    ],
    related: [
      { label: "Private 1-on-1 Online Yoga", to: "/private-online-yoga" },
      { label: "Live Online Yoga Classes", to: "/online-yoga-classes" },
      {
        label: "What happens in your first live online class",
        to: "/blog/first-live-online-yoga-class",
      },
      { label: "About Master Anil", to: "/about" },
    ],
    faqs: [
      {
        q: "How many students are in a live group class?",
        a: "A maximum of eight, so the teacher can still give individual verbal corrections.",
      },
      { q: "How much is one private online session?", a: PRIVATE_ONLINE_SINGLE_SUMMARY },
      {
        q: "Can I switch between formats?",
        a: "Yes. Many students keep a group routine and add private sessions when they want to work on something specific.",
      },
    ],
    cta: {
      title: "Choose the format that fits your week",
      sub: "Live group classes capped at eight, or fully individual 60-minute private sessions.",
      primary: { label: "Private 1-on-1 Online Yoga", to: "/private-online-yoga" },
      secondary: { label: "Live Online Yoga Classes", to: "/online-yoga-classes" },
    },
  },
  {
    slug: "first-live-online-yoga-class",
    cat: "Online",
    cluster: "online",
    primaryKeyword: "first live online yoga class",
    title: "What happens in your first live online yoga class?",
    seoTitle: "Your First Live Online Yoga Class for Beginners",
    excerpt:
      "From the 15-minute onboarding conversation to the 60-minute class itself — exactly what to expect before, during and after your first live online session.",
    metaDescription:
      "A step-by-step walkthrough of your first live online yoga class with Yog Jivan: onboarding, setup, camera, the 60-minute class, languages and catch-up.",
    read: "8 min",
    date: "2026-08-06",
    keyTakeaways: [
      "A short 15-minute onboarding and practice-safety conversation comes first.",
      "Classes are 60 minutes with a maximum of eight students and real-time verbal guidance.",
      ONLINE_CLASS.makeup,
    ],
    updated: "2027-01-01",
    body: [
      { type: "h2", text: "How do online yoga classes work?" },
      {
        type: "p",
        text: "Choose a [group time in your city](/online-yoga-classes#schedule) or arrange a [private session](/private-online-yoga). Once the time is confirmed, join by video from home. Your teacher watches you move, explains each step and can suggest a different option while you practise.",
      },
      {
        type: "p",
        text: "A teacher can give clearer feedback if both ends of your mat are visible. Check the [camera setup guide](/blog/online-yoga-camera-setup), then confirm the date in your city. A UK Friday evening can be Saturday morning in Australia.",
      },
      {
        type: "p",
        text: "Your first live online class with Yog Jivan starts before the class itself. There is a short 15-minute onboarding and practice-safety conversation, then a 60-minute live session with a maximum of eight students. If you are completely new to yoga, tell the team when you enquire. You can start with a scheduled small group or [request a free private demo](/private-online-yoga#private-enquiry) for one-to-one guidance.",
      },
      {
        type: "p",
        text: "For your first class, pick one question to ask at the start. If you are unsure how to follow a cue, here is [what useful feedback sounds like on video](/blog/online-yoga-with-posture-correction).",
      },
      { type: "h2", text: "How to find a class time that fits" },
      {
        type: "p",
        text: "Group classes run at fixed times. Share your city or time zone and which days you can attend when you [ask about class times](/online-yoga-classes#start-live-online-yoga). The team can confirm the next available options in your local time before you commit to a membership.",
      },
      { type: "h2", text: "Step 1 — the 15-minute onboarding conversation" },
      {
        type: "p",
        text: "This is a short conversation, not a sales call. We ask about your practice experience, current activity, any relevant injuries or limitations, and what you want from the class. It also gives us a chance to check your setup and answer questions. If your situation needs medical clearance first, we will say so.",
      },
      { type: "h2", text: "Step 2 — setting up your space" },
      {
        type: "ul",
        items: [
          "Enough clear floor space to lie down and extend your arms in all directions.",
          "A device — phone, tablet or laptop — placed so your whole body is visible.",
          "A mat, plus any household items you might use as props, such as a firm cushion or a belt.",
          "Reasonable lighting in front of you rather than behind you.",
          "A stable internet connection and audio you can hear clearly.",
        ],
      },
      { type: "h2", text: "Step 3 — why the camera matters" },
      {
        type: "p",
        text: "Camera on is expected in live classes. It is the only way a teacher can see your alignment and correct it during the session, which is the entire reason for practising live rather than following a recording. Before your first class, run through the [student camera check](/blog/online-yoga-camera-setup#student-camera-check). We explain framing and privacy during onboarding, and you can position your device so only your practice space is visible.",
      },
      { type: "h2", text: "Step 4 — the class itself" },
      {
        type: "p",
        text: "Classes run 60 minutes. The group is capped at eight students so your teacher can watch each person and give verbal guidance by name as the session moves. Sessions are taught in English. A typical class opens with warming movement, works through standing and seated postures at a level suitable for the group, then finishes with breathing practice and rest.",
      },
      { type: "h2", text: "Step 5 — questions and modifications" },
      {
        type: "p",
        text: "You can ask questions. If a posture does not suit your body on the day, say so and you will be given an alternative. Nothing in a Yog Jivan class requires you to push into pain.",
      },
      { type: "h2", text: "If you miss a class" },
      { type: "p", text: ONLINE_CLASS.makeup },
      { type: "h2", text: "The introductory offer" },
      {
        type: "p",
        text: "New students can start with one free 60-minute live group class in English. No card is required, and there is one introductory offer per new student. The onboarding conversation happens before your first live class.",
      },
    ],
    related: [
      { label: "Live Online Yoga Classes", to: "/online-yoga-classes" },
      { label: "Setting up your camera and space", to: "/blog/online-yoga-camera-setup" },
      {
        label: "Private online yoga vs group classes",
        to: "/blog/private-online-yoga-vs-group-classes",
      },
      { label: "About Master Anil", to: "/about" },
    ],
    faqs: [
      {
        q: "What should I check before I pay for more classes?",
        a: "After the trial, see if you can name one instruction you used, hear the teacher clearly from your mat and find two realistic dates for next week. If timing was the only problem, ask about another group before changing format.",
      },
      {
        q: "Do I have to keep my camera on?",
        a: "Camera on is expected in live classes, because it is what makes real-time posture correction possible. We explain framing and privacy during onboarding.",
      },
      { q: "What if I miss a class?", a: ONLINE_CLASS.makeup },
      { q: "Which languages are classes taught in?", a: "English." },
    ],
    cta: {
      title: "Find a time for your first live class",
      sub: "Share your availability and the team will confirm the options in your time zone.",
      primary: {
        label: "Ask about group class times",
        to: "/online-yoga-classes",
        hash: "start-live-online-yoga",
      },
      secondary: {
        label: "Request a private demo",
        to: "/private-online-yoga",
        hash: "private-enquiry",
      },
    },
  },
  {
    slug: "live-online-yoga-vs-youtube",
    cat: "Comparison",
    cluster: "comparison",
    primaryKeyword: "live online yoga vs youtube",
    title: "Live online yoga vs YouTube videos: what is the difference?",
    seoTitle: "Live Online Yoga vs YouTube Videos",
    excerpt:
      "Free yoga videos are genuinely useful. Here is an honest comparison of feedback, pacing, safety, consistency, convenience and cost.",
    metaDescription:
      "An honest comparison of free YouTube yoga videos and live online classes: feedback, pacing, safety awareness, consistency, convenience and cost.",
    read: "7 min",
    date: "2026-08-06",
    keyTakeaways: [
      "Free videos are a legitimate way to practise, especially for experienced students.",
      "The main thing a video cannot do is see you and correct you.",
      "Live classes suit beginners, people with limitations, and anyone who struggles with consistency alone.",
    ],
    updated: "2027-01-01",
    body: [
      {
        type: "p",
        text: "Recorded yoga is useful when your last call ends at an unpredictable hour. If you want a teacher to see your practice, [check a live class in your time zone](/online-yoga-classes#schedule). For example, a Toronto evening group can be a next-day morning class in India.",
      },
      {
        type: "p",
        text: "Free yoga videos have introduced more people to practice than any studio ever could, and we are not going to pretend otherwise. The useful question is not which is better in general, but which suits your situation right now. Here is a fair comparison.",
      },
      { type: "h2", text: "Feedback" },
      {
        type: "p",
        text: "This is the real difference. A video cannot see your knee collapsing inward or your shoulders lifting toward your ears. A live teacher can, and can say so during the posture rather than after. In Yog Jivan's live classes the group is capped at eight students specifically so that verbal correction remains possible.",
      },
      { type: "h2", text: "Pacing" },
      {
        type: "ul",
        items: [
          "Video: fixed pace, but you can pause and rewind freely.",
          "Live: the teacher adjusts to the people in the room, which usually means fewer rushed transitions.",
          "Video: you choose the level, which can mean overreaching without knowing it.",
          "Live: the level is set with your reported experience in mind.",
        ],
      },
      { type: "h2", text: "Safety awareness" },
      {
        type: "p",
        text: "A recorded class cannot know about your shoulder surgery, your pregnancy or your recent flare-up. A live teacher asks before you begin and offers alternatives during the session. If you have a health condition, get medical clearance first regardless of which format you choose.",
      },
      { type: "h2", text: "Consistency" },
      {
        type: "p",
        text: "Videos require self-motivation every single day. A scheduled live class with a small group creates a commitment that many people find easier to keep. Neither approach works if the schedule is unrealistic in the first place.",
      },
      { type: "h2", text: "Convenience and cost" },
      {
        type: "p",
        text: "Videos win on both: free, unlimited, available at 5am or midnight. Live classes cost money and happen at set times. That is a genuine trade-off, and for some students — experienced, self-aware, with a flexible body and a busy schedule — free videos are simply the right answer.",
      },
      {
        type: "p",
        text: "Try pricing a week you could actually keep. The [online yoga cost guide](/blog/how-much-do-online-yoga-classes-cost) shows how a missed class changes what you pay per visit.",
      },
      { type: "h2", text: "When a live class is worth it" },
      {
        type: "ul",
        items: [
          "You are a complete beginner and unsure whether you are doing postures correctly.",
          "You have an injury, health condition or limitation that needs modification.",
          "You have tried following videos and stopped after a few weeks.",
          "You want to ask questions and get answers about your own body.",
        ],
      },
      {
        type: "p",
        text: "A reasonable middle path is to use free videos on your own days and attend a live class weekly so someone can check what you are actually doing.",
      },
    ],
    related: [
      { label: "Live Online Yoga Classes", to: "/online-yoga-classes" },
      {
        label: "What happens in your first live online class",
        to: "/blog/first-live-online-yoga-class",
      },
      {
        label: "Building a home practice you will keep",
        to: "/blog/building-a-home-practice-you-will-keep",
      },
      { label: "About Master Anil", to: "/about" },
    ],
    faqs: [
      {
        q: "Are free yoga videos bad?",
        a: "No. They are a legitimate way to practise, particularly for experienced students. They simply cannot give you feedback.",
      },
      {
        q: "Can a teacher really correct me over video?",
        a: "Yes, with the camera positioned so your whole body is visible. The class is capped at eight students so corrections can be given individually.",
      },
    ],
    cta: {
      title: "Try a live class and see the difference",
      sub: "Live 60-minute classes with a maximum of eight students and real-time verbal guidance.",
      primary: { label: "Live Online Yoga Classes", to: "/online-yoga-classes" },
      secondary: { label: "Yoga for Beginners", to: "/yoga-for-beginners" },
    },
  },
  {
    slug: "desk-worker-yoga-back-neck-shoulders",
    cat: "Mobility",
    cluster: "deskwork",
    primaryKeyword: "yoga for desk workers",
    title: "A practical yoga and mobility routine for desk workers",
    seoTitle: "Yoga for Desk Workers: Back, Neck, Shoulders",
    excerpt:
      "Simple movement breaks and a short daily routine for people who sit all day — with clear stop signs and no cure claims.",
    metaDescription:
      "A gentle yoga and mobility routine for desk workers covering back, neck and shoulders, plus workstation movement breaks and clear safety guidance.",
    read: "8 min",
    date: "2026-08-06",
    keyTakeaways: [
      "Frequent short movement breaks matter more than one long stretch session.",
      "Work within a comfortable range — this is general mobility, not treatment.",
      "Numbness, weakness or worsening pain means see a clinician, not a mat.",
    ],
    updated: "2026-12-16",
    body: [
      { type: "h2", text: "Yoga for office workers before or after a shift" },
      {
        type: "p",
        text: "Start with your calendar. If meetings often run late, [check morning groups in your city](/online-yoga-classes#schedule). If your rota changes weekly, [compare options for shift workers](/blog/online-yoga-for-shift-workers) before committing to fixed days.",
      },
      {
        type: "p",
        text: "In a shared home office, test the chair position with your laptop open. Can you reach both arms out without touching a shelf? If the meeting that follows leaves no time to change, [compare morning and evening times](/blog/online-yoga-before-or-after-work).",
      },
      {
        type: "p",
        text: "If you sit for most of the working day and your back, neck or shoulders feel stiff by the afternoon, the most useful change is usually frequency rather than intensity: short movement breaks through the day, plus a brief routine in the evening. What follows is general wellness guidance, not medical advice.",
      },
      { type: "h2", text: "Movement breaks during the working day" },
      {
        type: "ul",
        items: [
          "Stand up briefly every 30 to 45 minutes, even for thirty seconds.",
          "Roll the shoulders backwards a few times and let the arms hang heavy.",
          "Turn the head slowly left and right within a comfortable range; do not force it.",
          "Stand and reach the arms overhead, then gently side bend each way.",
          "Take three slow breaths with a slightly longer exhale before returning to the screen.",
        ],
      },
      { type: "h2", text: "A short evening routine" },
      {
        type: "ul",
        items: [
          "Supported forward fold, knees soft — around 90 seconds.",
          "Gentle chest opening over a rolled towel or cushion — around 2 minutes.",
          "Slow seated twist, each side — around 60 seconds.",
          "Hip flexor lunge with the back knee down, each side — around 60 seconds.",
          "Legs resting up against a wall or on a chair — 3 to 5 minutes.",
          "Quiet breathing to finish — 2 minutes.",
        ],
      },
      { type: "h2", text: "Workstation basics" },
      {
        type: "p",
        text: "Screen roughly at eye level, feet supported, elbows near your sides, and the chair adjusted so you are not perching forward. No setup removes the need to move; it simply makes sitting less demanding between breaks.",
      },
      { type: "h2", text: "Stop signs" },
      {
        type: "p",
        text: "Stop and speak to a doctor or physiotherapist if you experience numbness or tingling down an arm or leg, weakness, pain following an accident, pain that is getting steadily worse, night pain that wakes you, or any loss of bladder or bowel control. A mobility routine is not the right response to those symptoms.",
      },
      { type: "h2", text: "Where a teacher helps" },
      {
        type: "p",
        text: "Generic routines assume a generic body. If something in the list above consistently aggravates you, a live class lets a teacher watch what you are doing and change it. Our back-focused guidance explains how we adapt practice for people with existing discomfort, and private 60-minute sessions — in studio or online — build the routine entirely around you.",
      },
      { type: "h2", text: "Fitting it into a working week" },
      {
        type: "ul",
        items: [
          "Movement breaks daily — they cost almost nothing.",
          "The evening routine three or four times a week.",
          "One or two live classes weekly for correction and structure.",
          "Adjust rather than abandon when the week gets busy.",
        ],
      },
    ],
    related: [
      { label: "Yoga for Back Pain", to: "/yoga-for-back-pain" },
      { label: "Private 1-on-1 Yoga", to: "/private-online-yoga" },
      { label: "Live Online Yoga Classes", to: "/online-yoga-classes" },
      {
        label: "Daily 12-minute spine mobility routine",
        to: "/blog/yoga-for-spine-longevity-12-minutes",
      },
    ],
    faqs: [
      {
        q: "How often should desk workers move?",
        a: "A brief break every 30 to 45 minutes is a practical target. Frequency matters more than the length of each break.",
      },
      {
        q: "Will this fix my back pain?",
        a: "We cannot promise that. Gentle movement suits many people for general stiffness, but persistent or severe pain needs assessment by a clinician.",
      },
    ],
    cta: {
      title: "Get the routine adjusted to your body",
      sub: "Live classes and private 60-minute sessions, in studio in the Hai Duong urban area or online.",
      primary: { label: "Yoga for Back Pain", to: "/yoga-for-back-pain" },
      secondary: { label: "Private 1-on-1 Yoga", to: "/private-online-yoga" },
    },
  },
  {
    slug: "online-yoga-camera-setup",
    cat: "Online",
    cluster: "online",
    primaryKeyword: "how to set up a camera for online yoga",
    title: "How to set up your camera for online yoga",
    seoTitle: "How to Set Up Your Camera for a Live Online Yoga Class",
    excerpt:
      "Place your camera on a stable surface in landscape, aim diagonally toward your mat, and check both standing and floor views before class starts.",
    metaDescription:
      "Joining a yoga class on Zoom? Position your phone or laptop so your teacher can see your feet, hands and mat. Try this 30-second check before your first class.",
    read: "6 min",
    date: "2026-08-06",
    keyTakeaways: [
      "Place the camera on a stable surface in landscape, angled front-diagonally toward your mat.",
      "Check that the preview shows your head and feet while standing, and your whole mat while lying down.",
      "Keep lighting in front of you rather than behind to avoid becoming a dark silhouette.",
      "Use recommended distances as starting points: 2–2.5 m for solo, ~3 m for two adults, and 3.5–4.5 m for family.",
    ],
    updated: "2027-01-02",
    body: [
      {
        type: "h2",
        id: "zoom-equipment",
        text: "What equipment do I need for Zoom yoga sessions?",
      },
      {
        type: "p",
        text: "Start with a phone or laptop with a camera, a microphone and speakers, a stable internet connection and a clear space for your mat. A steady shelf can hold the phone. Try the two views below before buying a tripod or a wider lens.",
      },
      {
        type: "p",
        text: "Check your invitation for Zoom or Google Meet. Open the preview, check that you can hear the teacher when you join and keep other people and personal screens out of shot.",
      },
      {
        type: "h2",
        id: "frame-check",
        text: "Can your teacher see you? Try this 30-second phone check",
      },
      {
        type: "ol",
        items: [
          "Turn your phone sideways, prop it securely and open the video preview. Keep the doorway and private screens outside the frame.",
          "Stand at the far end of the mat and lift your hands. If your fingertips disappear, move the phone back a little.",
          "Sit down, then lie on the mat. Check both ends of the mat stay visible without moving the phone.",
        ],
      },
      {
        type: "p",
        text: "If space is tight, try the opposite corner of the room. Ask your teacher to check your position before you start.",
      },
      { type: "h2", text: "My feet disappear when I sit down. What should I move?" },
      {
        type: "p",
        text: "Leave your phone where it is for a moment. If the near end of your mat is cut off, tilt the camera down slightly. If that cuts off your head when you stand, move the phone farther back and test both positions again. Try a corner before you buy a wider lens.",
      },
      {
        type: "p",
        text: "Practising alone? Use the preview to check both positions before your [first live class](/blog/first-live-online-yoga-class). For two people, check the [two-mat camera layout](/blog/online-yoga-for-two-camera-setup) before the call.",
      },
      {
        type: "p",
        text: "Sharing one screen? [Two adults](/online-couples-yoga) can stand on separate mats. For [family yoga at home](/online-family-yoga), check that everyone fits in the frame before you choose a class.",
      },
      {
        type: "p",
        text: "Once you fit in the frame, try one slow movement. If a teacher still cannot see the detail you are asking about, [check what can be assessed on camera](/blog/can-an-online-yoga-teacher-correct-your-posture) before moving the device again.",
      },
      {
        type: "p",
        text: "Ready to practise? [See live group times in your city](/online-yoga-classes#schedule). If your working hours change each week, [ask about a one-to-one demo](/private-online-yoga#private-enquiry).",
      },
      { type: "h2", text: "Find the right camera angle" },
      {
        type: "p",
        text: "For a solo class, start with the lens between knee and hip height. Place the device about 2 to 2.5 metres from your mat if you have the room. Try a front-diagonal view so the teacher can see more than one side of your body. A steady table or a secure phone stand can work.",
      },
      {
        type: "p",
        text: "Face a window or lamp where possible. If the light is behind you, check the screen. If your outline is hard to see, turn the mat or move the lamp.",
      },
      { type: "h2", text: "Student Camera Check", id: "student-camera-check" },
      {
        type: "p",
        text: "Before you join a live class, make sure your teacher can see where you’ll move. Use the preview on the device you already have. Every room and angle is different, so treat these as checks rather than fixed measurements.",
      },
      {
        type: "ul",
        items: [
          "One mat: keep the device stable. Standing, check that your head and feet are in view and your hands stay visible in a comfortable overhead reach. Then lie down and check the view at floor level. If anything is cut off, move the device back or change the angle.",
          "Two mats: both people should be in the same frame, each with clear space to move. Do a standing and a floor check together, without squeezing into a cramped area. See the [camera setup guide for two people](/blog/online-yoga-for-two-camera-setup).",
          "Small room: use the longest clear sightline, keep light in front of you, and ask your teacher to confirm the view and sound before practice begins.",
        ],
      },
      {
        type: "p",
        text: "If you want the teacher to check your view at the start, [see how a private session works](/blog/what-happens-in-a-private-online-yoga-session) or read our guide on [what to expect at your first live class](/blog/first-live-online-yoga-class).",
      },
      { type: "h2", text: "What a live camera check sounds like" },
      {
        type: "p",
        text: "For example, a teacher may say: ‘I can see your shoulders, but your front foot is out of frame. Can you move the camera back a little?’ They may ask you to show the starting position again before offering a cue. At the start of class, check that you can hear the teacher clearly and speak up if you need a cue repeated.",
      },
      { type: "h2", text: "Set up for one, two or family" },
      {
        type: "table",
        headers: ["Who is practising", "What to try", "Where to go next"],
        rows: [
          [
            "Solo",
            "One mat, a diagonal view and enough room for standing and floor work.",
            "[See private online yoga](/private-online-yoga#private-enquiry) · [Choosing a teacher](/blog/how-to-choose-a-private-online-yoga-teacher)",
          ],
          [
            "Two adults",
            "Two parallel mats, with space between them. Try the camera about 3 metres back, then adjust until both people fit.",
            "[See yoga for two](/online-couples-yoga#book-session) · [Setup guide](/blog/online-yoga-for-two-camera-setup)",
          ],
          [
            "Three or four",
            "Stagger the mats so one person does not block another. Try a slightly higher camera and start 3.5 to 4.5 metres back if there is room.",
            "[See family yoga](/online-family-yoga#plan-session) · [Family class checklist](/blog/first-family-yoga-class-checklist)",
          ],
        ],
      },
      {
        type: "p",
        text: "Sharing a screen with a child? Count everyone who will practise, including the adult. [Compare parent and child sessions with family bookings for three or four](/blog/choose-family-yoga-booking).",
      },
      { type: "h2", text: "Check the space and sound" },
      {
        type: "p",
        text: "Move chairs and bags away from the mat before joining. Leave enough space to lie down and reach without hitting furniture. In a small room, try filming diagonally from a corner. Before the lesson starts, ask the teacher whether they can see and hear you from the mat.",
      },
      {
        type: "p",
        text: "Sit near your router or use a wired connection if you can. Test your speakers before class — you need to hear a correction called out while you are facing away from the screen. Headphones can help in a noisy home, but choose ones that stay put when you move.",
      },
      { type: "h2", text: "Mat and household props" },
      {
        type: "ul",
        items: [
          "A non-slip mat is the one item worth having.",
          "A firm cushion or folded blanket instead of a bolster.",
          "A belt, scarf or towel instead of a yoga strap.",
          "Two thick books instead of blocks.",
          "A sturdy chair for supported or seated variations.",
        ],
      },
      { type: "h2", text: "Privacy in your home" },
      {
        type: "p",
        text: "Camera on is expected in live classes, because real-time correction is what makes live classes effective. You control the frame: position the device so only your practice area is visible, use a plain wall as a background, and close the door if you would rather not have the household in shot. If practising on camera in a group is not for you, private 1-on-1 online sessions offer complete privacy.",
      },
      {
        type: "p",
        text: "Start with a stable camera, then check your whole mat from standing and floor positions. A good online yoga camera setup lets you spend the class practising instead of moving your device. [Ask about a live private class](/private-online-yoga#private-enquiry) if you want a teacher to guide your first session, or [join a live small-group class](/online-yoga-classes) if you prefer practising with others. Practising with a partner? Read the [one-camera setup for two students](/blog/online-yoga-for-two-camera-setup).",
      },
    ],
    related: [
      { label: "Private 1-on-1 Online Yoga", to: "/private-online-yoga", hash: "private-enquiry" },
      {
        label: "Online Couples Yoga (with partner)",
        to: "/online-couples-yoga",
        hash: "book-session",
      },
      {
        label: "Online Family Yoga (3 to 4 people)",
        to: "/online-family-yoga",
        hash: "plan-session",
      },
      {
        label: "What happens in your first live online class",
        to: "/blog/first-live-online-yoga-class",
      },
      {
        label: "What happens in a private online yoga session",
        to: "/blog/what-happens-in-a-private-online-yoga-session",
      },
      { label: "One-camera setup for two students", to: "/blog/online-yoga-for-two-camera-setup" },
    ],
    faqs: [
      {
        q: "Do I need a separate webcam?",
        a: "A phone, tablet or laptop can work. Put the device on a stable support and test the whole mat in the preview. Decide if you need another camera after you try your current device. Good framing will usually matter more for the class than buying a new camera.",
      },
      {
        q: "Should I turn my phone sideways?",
        a: "Start with the phone sideways in landscape. The wider view gives you more room to show the mat and is especially useful with two people. Check your class app's preview before you begin. If its display cuts off your feet or hands, move back and test again.",
      },
      {
        q: "How do I keep the rest of my room private?",
        a: "Turn the mat and camera toward a plain wall if you can. Move personal items out of the picture. Ask anyone sharing the room to stay clear of the camera view. Before you join, check the preview from your standing spot and from the mat.",
      },
      {
        q: "What if there is not enough space for the recommended distance?",
        a: "Use the distance as a starting point. Try a camera position in a corner and adjust the angle. Check that you can move without contacting furniture. If your teacher cannot see a useful view, tell them at the start so you can discuss your setup.",
      },
      {
        q: "Can two adults share one device?",
        a: "Yes, when both adults are practising in the same room and remain visible. Put the mats beside one another rather than directly in front of each other. Try standing and sitting in the preview together. Ask the studio about the available arrangement if you will join from different homes.",
      },
    ],
    cta: {
      title: "Ask about a live private class",
      sub: "Tell us your time zone and when you can practise so we can match you with a teacher.",
      primary: {
        label: "Enquire about a private session",
        to: "/private-online-yoga",
        hash: "private-enquiry",
      },
      secondary: { label: "Compare yoga programmes", to: "/programs" },
    },
  },
  {
    slug: "checklist-to-chuc-buoi-yoga-tai-van-phong",
    cat: "Corporate Yoga",
    cluster: "deskwork",
    primaryKeyword: "checklist to chuc buoi yoga tai van phong",
    title: "Cần chuẩn bị gì cho buổi yoga trên ghế tại văn phòng?",
    seoTitle: "Cần chuẩn bị gì cho buổi yoga trên ghế tại văn phòng? | Yog Jivan",
    excerpt:
      "Hướng dẫn tổ chức buổi yoga trên ghế 30 phút tại văn phòng: chọn thời gian và không gian, cơ cấu 5 bước buổi tập và thu thập ý kiến sau buổi trải nghiệm.",
    metaDescription:
      "Checklist thực tế tổ chức buổi yoga trên ghế tại văn phòng: thời gian, sắp xếp phòng họp, ghế chắc chắn, cơ cấu 30 phút và hỏi ý kiến sau buổi tập.",
    read: "5 min",
    date: "2026-11-14",
    updated: "2026-11-14",
    keyTakeaways: [
      "Buổi trải nghiệm kéo dài 30 phút, phù hợp với giờ nghỉ trưa hoặc giữa các ca làm việc.",
      "Chuẩn bị ghế chắc chắn và chừa lối đi; nhân viên tham gia tự nguyện và có thể dừng bất cứ lúc nào.",
      "Thu thập phản hồi nhanh sau buổi tập để lựa chọn lộ trình và hình thức phù hợp.",
    ],
    body: [
      { type: "h2", text: "Chọn thời gian và không gian" },
      {
        type: "p",
        text: "Buổi trải nghiệm kéo dài 30 phút. Bộ phận nhân sự có thể chọn giờ nghỉ trưa hoặc một khoảng thời gian phù hợp giữa các ca. Hãy chuẩn bị ghế chắc chắn và chừa lối đi. Nếu muốn tập trên thảm, hãy kiểm tra diện tích phòng và báo trước cho Yog Jivan.",
      },
      { type: "h2", text: "Cho nhân viên biết điều gì sẽ diễn ra" },
      {
        type: "p",
        text: "Buổi mẫu gồm 4 phút làm quen, 6 phút khởi động, 14 phút vận động có hướng dẫn, 4 phút thở chậm và thư giãn, 2 phút phản hồi. Nhân viên tham gia tự nguyện và có thể nghỉ bất cứ lúc nào.",
      },
      { type: "h2", text: "Hỏi ý kiến sau buổi tập" },
      {
        type: "p",
        text: "Động tác nào dễ tập lại tại bàn? Khung giờ này có thuận tiện không? Bạn có muốn tham gia buổi tiếp theo không? Dùng phản hồi để chọn hình thức phù hợp cho đội ngũ. Để đăng ký buổi trải nghiệm, hãy gửi địa điểm, số người dự kiến và hai khung giờ phù hợp.",
      },
      {
        type: "p",
        text: "Xem thêm chi tiết chương trình và tải bản đề xuất song ngữ tại trang Yoga doanh nghiệp (/vi/yoga-doanh-nghiep).",
      },
    ],
    related: [
      { label: "Yoga Doanh Nghiệp (Tiếng Việt)", to: "/vi/yoga-doanh-nghiep" },
      { label: "Corporate Yoga Programs (English)", to: "/corporate" },
      {
        label: "Chuẩn bị buổi yoga học đường đầu tiên",
        to: "/blog/chuan-bi-buoi-yoga-hoc-duong-dau-tien",
      },
      {
        label: "Desk worker yoga: back, neck & shoulders (tiếng Anh)",
        to: "/blog/desk-worker-yoga-back-neck-shoulders",
      },
    ],
    faqs: [
      {
        q: "Nhân viên có cần thay đồ thể thao chuyên dụng không?",
        a: "Không bắt buộc. Các bài tập yoga ghế văn phòng được thiết kế phù hợp với trang phục công sở co giãn hoặc quần áo lịch sự thông thường.",
      },
      {
        q: "Doanh nghiệp có phải trả phí cho buổi demo đầu tiên không?",
        a: "Yog Jivan cung cấp buổi trải nghiệm 30 phút miễn phí đầu tiên tại văn phòng của bạn.",
      },
      {
        q: "Yog Jivan có tổ chức ngoài khu vực Hải Dương không?",
        a: "Có. Chúng tôi hỗ trợ tại Hải Dương, Hải Phòng và các khu công nghiệp lân cận tại miền Bắc theo thỏa thuận.",
      },
    ],
    cta: {
      title: "Đăng ký buổi trải nghiệm yoga cho doanh nghiệp",
      sub: "Gửi địa điểm công ty, số lượng người tham dự dự kiến và 2 khung giờ phù hợp. Giáo viên Yog Jivan sẽ liên hệ xác nhận.",
      primary: { label: "Đăng ký Yoga Doanh Nghiệp", to: "/vi/yoga-doanh-nghiep" },
      secondary: { label: "Corporate Yoga Details", to: "/corporate" },
    },
  },
  {
    slug: "chuan-bi-buoi-yoga-hoc-duong-dau-tien",
    cat: "School Yoga",
    cluster: "local",
    primaryKeyword: "chuan bi buoi yoga hoc duong dau tien",
    title: "Trường cần chuẩn bị gì cho buổi yoga học đường đầu tiên?",
    seoTitle: "Trường cần chuẩn bị gì cho buổi yoga học đường đầu tiên? | Yog Jivan",
    excerpt:
      "Hướng dẫn chi tiết cho ban giám hiệu và giáo viên: chuẩn bị phòng tập, người giám sát, cơ cấu 38 phút lớp mẫu và lưu ý sau buổi trải nghiệm yoga học đường.",
    metaDescription:
      "Trường học cần chuẩn bị gì cho buổi yoga học đường đầu tiên: phòng tập, người giám sát, lịch mẫu 38 phút và phản hồi sau buổi trải nghiệm.",
    read: "5 min",
    date: "2026-11-14",
    keyTakeaways: [
      "Chọn phòng có sàn bằng phẳng, thoáng mát và luôn có nhân viên nhà trường giám sát.",
      "Lịch mẫu 38 phút kết hợp câu chuyện, trò chơi thăng bằng và nhịp thở chậm.",
      "Yog Jivan tuân thủ bảo vệ quyền riêng tư học sinh: không thu thập tên, hình ảnh hay thông tin cá nhân của trẻ.",
    ],
    body: [
      { type: "h2", text: "Phòng tập và người giám sát" },
      {
        type: "p",
        text: "Chọn phòng có mặt sàn bằng phẳng và đủ chỗ để các em di chuyển. Bố trí nhân viên nhà trường có mặt trong suốt buổi. Người phụ trách gửi nhóm tuổi, số học sinh dự kiến và thời gian phù hợp để giáo viên chuẩn bị hoạt động.",
      },
      { type: "h2", text: "Một buổi mẫu diễn ra như thế nào?" },
      {
        type: "p",
        text: "Lịch mẫu 38 phút gồm 4 phút làm quen, 7 phút khởi động qua trò chơi, 15 phút vận động theo câu chuyện, 7 phút thăng bằng hoặc phối hợp và 5 phút thư giãn. Buổi đầu tiên miễn phí được lên lịch trong khoảng 35–40 phút. Giáo viên điều chỉnh hoạt động theo lứa tuổi và không gian.",
      },
      { type: "h2", text: "Sau buổi trải nghiệm" },
      {
        type: "p",
        text: "Hãy hỏi nhân viên nhà trường hoạt động nào phù hợp với lớp, phần nào cần điều chỉnh và khung giờ nào thuận tiện. Khi đăng ký, chỉ gửi thông tin liên hệ của người phụ trách và thông tin chung về lớp.",
      },
      {
        type: "p",
        text: "Xem thêm chi tiết chương trình và gửi yêu cầu tại trang Yoga học đường (/vi/yoga-hoc-duong). Nếu muốn tập yoga gia đình tại nhà, xem thêm Yoga gia đình (/online-family-yoga#parent-child).",
      },
    ],
    related: [
      { label: "Yoga Học Đường tại Việt Nam", to: "/vi/yoga-hoc-duong" },
      { label: "Kids Yoga for Schools (English)", to: "/school-yoga" },
      { label: "Yoga gia đình & cha mẹ cùng con", to: "/online-family-yoga", hash: "parent-child" },
      {
        label: "Cần chuẩn bị gì cho yoga văn phòng?",
        to: "/blog/checklist-to-chuc-buoi-yoga-tai-van-phong",
      },
    ],
    faqs: [
      {
        q: "Nhà trường có cần thu thập tên hay thông tin cá nhân của học sinh không?",
        a: "Không. Yog Jivan thực hiện chính sách bảo mật nghiêm ngặt và không thu thập tên, ngày sinh, hình ảnh hay hồ sơ sức khỏe của học sinh.",
      },
      {
        q: "Buổi trải nghiệm cho trường học kéo dài bao lâu?",
        a: "Buổi đầu tiên miễn phí được lên lịch trong khoảng 35–40 phút với sự giám sát liên tục của nhân viên nhà trường.",
      },
      {
        q: "Giáo viên hướng dẫn có chứng chỉ chuyên môn không?",
        a: "Mỗi buổi học đều do giáo viên yoga có chứng chỉ và giàu kinh nghiệm thuộc đội ngũ Yog Jivan hướng dẫn.",
      },
    ],
    cta: {
      title: "Đăng ký buổi trải nghiệm yoga học đường",
      sub: "Gửi thông tin trường, lứa tuổi học sinh và 2 khung giờ phù hợp. Giáo viên Yog Jivan sẽ liên hệ trao đổi chi tiết.",
      primary: { label: "Đăng ký Yoga Học Đường", to: "/vi/yoga-hoc-duong" },
      secondary: { label: "School Yoga Details", to: "/school-yoga" },
    },
  },
  {
    slug: "online-yoga-for-two-camera-setup",
    cat: "Couples & Friends",
    cluster: "online",
    primaryKeyword: "online yoga for two camera setup",
    title: "How to Set Up an Online Yoga Class for Two at Home",
    seoTitle: "How to Set Up an Online Yoga Class for Two at Home | Yog Jivan",
    excerpt:
      "Place two parallel mats with room between them, start your camera roughly 3 metres back in landscape, and use preview to check standing and floor framing for both adults.",
    metaDescription:
      "Practical one-camera setup for two adults practising online yoga together: mat spacing, standing and floor fit checks, room clearance, and shared booking.",
    read: "5 min",
    date: "2026-11-14",
    updated: "2027-01-01",
    keyTakeaways: [
      "Place two mats parallel with 0.5 to 1 metre between them so both adults can stretch without colliding.",
      "Start with the device about 3 metres away at knee-to-hip height in landscape mode — distance is a starting point, adjust using your camera preview.",
      "Perform a two-step fit check: verify both people are visible standing with arms raised, and lying down on the mats.",
      "Partners, friends, and household pairs can share one screen; one teacher provides individual cues for different flexibility levels.",
    ],
    body: [
      {
        type: "p",
        text: "Sharing a live online yoga class with a partner or friend means you only need one camera, one screen and one room. Before your teacher joins, run a quick fit check in your camera preview. Here is how to arrange two mats, position your device and make sure both adults stay clearly in view throughout the session.",
      },
      { type: "h2", text: "The two-person camera fit check" },
      {
        type: "ol",
        items: [
          "Set your device on a stable table or stand in landscape orientation. Aim it from the front and slightly to one side so the teacher can observe alignment from more than one angle.",
          "Start with the camera roughly 3 metres back from the mats at knee-to-hip height. Treat this distance as a practical starting point: your lens field of view, screen size and room width will determine the exact spot. Always verify the frame in your live camera preview.",
          "Standing check: Stand side by side on your mats. Check that both people's heads, raised hands and feet stay inside the preview edge without anyone stepping out.",
          "Floor check: Sit and lie down on your mats. Make sure the bottom and sides of the frame still show both bodies and mats completely without cutting off limbs.",
          "No-blocking check: Stagger the mats slightly if one person blocks the other during side reaches or lunges. Both practitioners should remain clearly visible from the camera position.",
        ],
      },
      {
        type: "p",
        text: "For general advice on device angles, lighting and solo setups, see our [master online yoga camera setup guide](/blog/online-yoga-camera-setup).",
      },
      { type: "h2", text: "Mat spacing and room clearance" },
      {
        type: "p",
        text: "Place two mats parallel to each other with about 0.5 to 1 metre of space between them. This gap gives you room to extend your arms sideways and transition between postures without bumping hands or mats. Clear away chairs, low coffee tables and bags before class so you have clear floor space around both mats.",
      },
      { type: "h2", text: "Audio and sound check for two" },
      {
        type: "p",
        text: "Because you are moving together across a wider area, test your device speakers at a comfortable volume. You need to hear the teacher's verbal guidance clearly when facing away from the screen or lying down. Call out once before the class starts to check that your microphone picks up voices from both mats without echo.",
      },
      { type: "h2", text: "Practising with different levels" },
      {
        type: "p",
        text: "You do not need equal flexibility or identical yoga experience to share a private session. In a private couples class, one certified Yog Jivan teacher watches both students live on video and gives individual variations for each posture. A beginner can work on foundational alignment while their partner explores a deeper variation.",
      },
      {
        type: "p",
        text: "Try [a mirror exercise on separate mats](/blog/partner-yoga-poses-for-two-beginners) to see whether each person can move without blocking the other. If a child joins you, [choose the booking that fits your household](/blog/choose-family-yoga-booking).",
      },
      { type: "h2", text: "Friends, couples and household pairs" },
      {
        type: "p",
        text: "This two-adult format is open to any two people: spouses, partners, friends, or family relatives living together. If you want to practise together but join from two separate homes, ask the studio when enquiring so we can confirm available arrangements.",
      },
      {
        type: "p",
        text: "Ready to schedule? [Enquire about private online couples yoga](/online-couples-yoga#book-session) or [compare couples session plans and pricing](/online-couples-yoga#couples-plans). If three or four household members want to join, see our [online family yoga options](/online-family-yoga#plan-session).",
      },
    ],
    related: [
      {
        label: "Online Couples Yoga (Private for Two)",
        to: "/online-couples-yoga",
        hash: "book-session",
      },
      {
        label: "Compare Couples Yoga Plans & Pricing",
        to: "/online-couples-yoga",
        hash: "couples-plans",
      },
      { label: "Online Yoga Camera & Space Setup Checklist", to: "/blog/online-yoga-camera-setup" },
      {
        label: "How to plan your first month of online yoga together",
        to: "/blog/planning-online-yoga-together",
      },
      {
        label: "Private Online Family Yoga (3–4 people)",
        to: "/online-family-yoga",
        hash: "plan-session",
      },
    ],
    faqs: [
      {
        q: "How can we tell if one camera will work for both of us?",
        a: "Use the self-view with both mats in place. Have one person stand at the far edge while the other sits near the camera, then swap. If either person disappears behind the other, move the mats side by side and test again.",
      },
      {
        q: "Do we need two separate webcams or devices?",
        a: "No. The standard and most comfortable setup is two adults sharing one room, one camera and one screen.",
      },
      {
        q: "Can friends book this format instead of couples?",
        a: "Yes. Any two adults can book this format together — partners, friends, coworkers or household relatives.",
      },
      {
        q: "What if our room is not 3 metres wide?",
        a: "Three metres is only a starting guideline. If your space is narrower, try placing the camera diagonally in a corner or angling the mats in a slight V-shape. Check your preview to confirm both people fit comfortably.",
      },
      {
        q: "How much does a private live session for two cost?",
        a: "A single 60-minute session is US$36 total for two adults (US$18 each). 6-, 12- and 24-session packages are also available; the couples yoga page shows the current totals.",
      },
    ],
    cta: {
      title: "Plan your online yoga session for two",
      sub: "Tell us who is joining and your preferred times. One teacher guides both adults live on video.",
      primary: {
        label: "Enquire for two adults",
        to: "/online-couples-yoga",
        hash: "book-session",
      },
      secondary: {
        label: "Compare couples plans",
        to: "/online-couples-yoga",
        hash: "couples-plans",
      },
    },
  },
];
