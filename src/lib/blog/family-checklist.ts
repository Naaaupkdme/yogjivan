import type { BlogPost } from "./types";

export const FAMILY_CHECKLIST: BlogPost = {
  slug: "first-family-yoga-class-checklist",
  editorialTeam: true,
  cluster: "beginner",
  cat: "Family yoga",
  primaryKeyword: "first online family yoga class",
  title: "Your first online family yoga class: five checks before you book",
  seoTitle: "First Online Family Yoga Class Checklist | Yog Jivan",
  excerpt:
    "Can everyone hear the teacher from the back mat? Does the class end before bedtime? Try this five-minute rehearsal together, using the room and device you plan to use.",
  metaDescription:
    "Use five simple checks for your first live family yoga class at home. Test one screen, plan a break and choose an hour that works for adults and children.",
  date: "2027-01-02",
  read: "3 min",
  body: [
    { type: "h2", id: "family-check", text: "Is the room ready for everyone?" },
    { type: "h2", text: "What if the smallest person disappears behind someone else?" },
    {
      type: "p",
      text: "Open the camera preview without recording. One adult sits at the front and another person stands where the back mat will go. Swap places. If the person at the back disappears, move their mat sideways until both faces are visible. Try the view again with everyone seated.",
    },
    {
      type: "p",
      text: "If there is only room for two people in view, ask about a [parent and child session](/online-family-yoga#parent-child) before reserving a class for four. Tell the teacher about the space you have. There is no need to send a photograph of your child or home.",
    },
    { type: "h2", text: "Which hour will still work next week?" },
    {
      type: "p",
      text: "A family in Singapore has a quiet hour at 6 pm on Monday, but dinner starts at 7. A 60-minute session uses the whole gap. Moving dinner later may work once. Before committing to a regular class, check a second week and allow a few minutes afterwards.",
    },
    {
      type: "table",
      headers: ["Try this at home", "Listen for", "Decide together"],
      rows: [
        [
          "Seattle · after school",
          "Is the last person home before the call starts?",
          "Allow time to put bags away and set up the room.",
        ],
        [
          "Toronto · Saturday morning",
          "Who else uses this room at weekends?",
          "Try the camera while everyone is home.",
        ],
        [
          "Melbourne · before dinner",
          "Does someone need to leave early?",
          "Ask about a different start before committing.",
        ],
      ],
    },
    {
      type: "p",
      text: "These are planning examples. Give the teacher your city and two possible times so you can confirm an opening in local time.",
    },
    { type: "h2", text: "What if a child wants to stop halfway through?" },
    {
      type: "p",
      text: "Agree on a word or raised hand for a pause. Let the teacher know what it means. An adult stays with the child throughout. If your child would rather watch or finish early, pause together. Ask about a shorter parent and child session if an hour sounds too long.",
    },
    { type: "h2", text: "What should we tell the teacher?" },
    {
      type: "p",
      text: "“Two adults and one school-age child will join from one room in Singapore. Monday at 6 pm or Saturday at 10 am works for us. Could you check both times and explain how you would include a break?”",
    },
    {
      type: "p",
      text: "Use an adult’s contact details. A general age range is enough to start. If someone will only join occasionally, [check which family booking fits](/blog/choose-family-yoga-booking) before selecting a package.",
    },
    { type: "h2", text: "After the first class, ask everyone one question" },
    {
      type: "p",
      text: "“What would you like to do again?” If the answer is the game at the start, tell the teacher. If someone struggled to hear, move the speaker before changing the schedule. Try one change at the next class so you can tell whether it helped.",
    },
  ],
  related: [
    { label: "How to angle a phone or laptop", to: "/blog/online-yoga-camera-setup" },
    { label: "Choose the right family booking", to: "/blog/choose-family-yoga-booking" },
  ],
  cta: {
    title: "Have two possible times in mind?",
    sub: "Share your city and the number of people joining. We’ll check availability with a teacher.",
    primary: { label: "Ask about a family class", to: "/online-family-yoga", hash: "plan-session" },
  },
};
