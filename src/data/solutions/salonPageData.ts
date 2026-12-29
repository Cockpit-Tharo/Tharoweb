export interface SalonSceneItem {
  timeLabel: string;
  title: string;
  body: string;
}

export interface SalonFloorTab {
  id: string;
  label: string;
  title: string;
  summary: string;
  points: string[];
  sideTitle: string;
  sideFootnote: string;
}

export interface SalonBotCommandSample {
  command: string;
  label: string;
  reply: string;
}

export interface SalonVoiceExample {
  spoken: string;
  outcome: string;
}

export interface SalonFaqItem {
  question: string;
  answer: string;
}

export const SALON_HERO = {
  kicker: "Salon and Spa OS",
  titleMain: "Quiet front desk.",
  titleItalic: "Full chairs.",
  lead: "A client messages your WhatsApp at 9 PM asking if Pooja has an hour on Saturday. Before your team unlocks the shutter in the morning, the slot is confirmed and the deposit link is sitting in chat.",
  note: "Salon OS is live today from ₹2,499 a month. Keep your existing WhatsApp Business number and pay Meta directly with zero markup.",
  primaryCta: "Start Salon OS",
  secondaryCta: "Compare salon plans",
  imageSrc: "/images/auth-salon.jpg",
  imageAlt: "Minimal warm sandstone salon studio interior with mirror and styling chair",
  imageCaption: "Built for independent studios and growing branches running daily chairs and retail.",
};

export const SALON_SCENES: SalonSceneItem[] = [
  {
    timeLabel: "09:30 AM Opening",
    title: "No frantic WhatsApp forwarding",
    body: "Senior stylists message the salon number directly on WhatsApp with the word today or next. They see their exact chair roster and timing without asking reception or needing a system login.",
  },
  {
    timeLabel: "02:15 PM Peak Floor",
    title: "Buffers keep chemical work safe",
    body: "Long treatments like keratin or hair color carry automatic cleanup buffers between bookings. Walk in guests go straight into the chair waitlist and receive a WhatsApp ping when their chair clears.",
  },
  {
    timeLabel: "05:40 PM Checkout",
    title: "Commission math happens at billing",
    body: "Services, retail bottles, GST tax, split payments, and loyalty points settle on one screen. Each stylist earns the exact percentage you set, and the digital bill arrives in the client chat.",
  },
  {
    timeLabel: "09:00 PM Closing",
    title: "Managers get the day summary on chat",
    body: "Branches close with a quick end of day summary message showing service totals, retail sales, and pending dues. Owners see every branch side by side without chasing screenshots.",
  },
];

export const SALON_FLOOR_TABS: SalonFloorTab[] = [
  {
    id: "calendar",
    label: "Chair Calendar",
    title: "Every stylist column on one calm grid",
    summary:
      "Bookings from WhatsApp and front desk calls land in the same calendar. Each treatment reserves the chair plus cleanup time so weekends stay predictable.",
    points: [
      "Twenty four hour and two hour WhatsApp reminders with confirm or reschedule buttons",
      "Optional UPI advance deposit links for bridal, balayage, and long spa bookings",
      "Live walk in queue tracking wait times across chairs",
      "Automatic follow up invites when regular clients cross 45 days without a visit",
    ],
    sideTitle: "What arrives in client chat",
    sideFootnote: "Clients tap one button inside WhatsApp. No extra apps or passwords required.",
  },
  {
    id: "billing",
    label: "Billing and Packages",
    title: "Fast register, commissions, and packages",
    summary:
      "Check out haircuts, packages, and retail shelf bottles together. Stylist commission rules run automatically behind every line item.",
    points: [
      "Split payment support across cash, card, UPI, and loyalty points",
      "Separate tracking for retail shelf stock and backbar salon consumables",
      "Membership packages, gift cards, and custom coupons available from Pro onward",
      "Branded GST bill sent straight to customer WhatsApp on completion",
    ],
    sideTitle: "Cleaner payroll closing",
    sideFootnote: "Different percentages for hair services, skin treatments, and retail sales.",
  },
  {
    id: "staff_bot",
    label: "Staff WhatsApp Bot",
    title: "Zero login self service for stylists on WhatsApp",
    summary:
      "Roster staff text short keywords to your salon WhatsApp number to check their day, earnings, or shifts. Client phone numbers stay hidden, and staff messages do not trigger customer bots.",
    points: [
      "Works inside WhatsApp with zero extra logins and zero AI credit cost per check",
      "Strict branch isolation so staff only see schedules for their assigned outlet",
      "Client names appear for preparation while full mobile numbers stay masked",
      "Managers have dedicated commands for end of day totals and pending dues",
    ],
    sideTitle: "Try a staff keyword below",
    sideFootnote: "Every query is logged for the owner in Salon Settings so you keep full oversight.",
  },
  {
    id: "branches",
    label: "Multiple Branches",
    title: "Grow from one studio to a chain smoothly",
    summary:
      "Start with a single outlet on Basic, add up to three branches on Pro, or manage up to fifteen locations with central rules on Ultra.",
    points: [
      "Each branch can connect its own local WhatsApp number alongside one shared owner desk",
      "Branch managers get isolated access while owners switch outlets in one click",
      "Cross branch package roaming and stock transfers included on Ultra",
      "Consolidated branch revenue, payroll slabs, and period PDF reports",
    ],
    sideTitle: "Why owners keep control",
    sideFootnote: "Customer phone numbers remain hidden from junior staff by default.",
  },
];

export const SALON_BOT_COMMANDS: SalonBotCommandSample[] = [
  {
    command: "today",
    label: "today",
    reply:
      "Maitri Garden Schedule for today:\n1. 11:00 AM | Ananya S. (Confirmed) | Balayage + Toner (150m)\n2. 02:30 PM | Ritu K. (Walk in) | Hair Spa + Cut (75m)\n3. 05:15 PM | Meera D. (Confirmed) | Root Touch Up (60m)\nClient numbers stay masked for privacy.",
  },
  {
    command: "commission",
    label: "commission mar",
    reply:
      "Commission ledger for March:\nServices completed: ₹68,400 (Rate: 22% = ₹15,048)\nRetail upsells: ₹11,200 (Rate: 10% = ₹1,120)\nTotal accrued: ₹16,168 across 41 bills.",
  },
  {
    command: "leave",
    label: "leave",
    reply:
      "Approved leave dates on record: Sunday 04 April. No upcoming conflicts with confirmed bookings.",
  },
  {
    command: "eod",
    label: "eod (Managers)",
    reply:
      "Maitri Garden Closing Summary:\nCompleted bills: 29\nService total: ₹46,850 | Retail total: ₹6,400\nPending dues: ₹1,200 (2 clients).",
  },
];

export const SALON_VOICE_SECTION = {
  kicker: "Pipo voice at reception",
  title: "Speak the booking when your hands are full.",
  body: "Reception desks get loud around noon. On Pro and Ultra, staff can speak short instructions to Pipo instead of clicking through three screens while handling a walking payment.",
  imageSrc: "/images/auth-reception.jpg",
  imageAlt: "Quiet sunlit architectural reception desk inside a modern studio",
  examples: [
    {
      spoken: "\"Book balayage and blow dry for Riya with Pooja on Saturday at 2 PM.\"",
      outcome: "Reserves Pooja's column with service buffer time and drafts the WhatsApp confirmation.",
    },
    {
      spoken: "\"Apply VIP points for Mrs. Kapoor on the current checkout.\"",
      outcome: "Checks her points balance, updates the bill total, and prepares the GST receipt.",
    },
    {
      spoken: "\"Which regulars missed their color visit over the last 45 days?\"",
      outcome: "Lists clients due for a touch up so you can review and send one gentle reminder batch.",
    },
  ] as SalonVoiceExample[],
};

export const SALON_FAQS: SalonFaqItem[] = [
  {
    question: "Will I lose my existing salon WhatsApp chats or number?",
    answer:
      "No. You can keep using your current WhatsApp Business app on your phone alongside Tharo using Meta Coexistence. Both your old chats and new bookings stay safe under your own Meta Business account.",
  },
  {
    question: "Do all my stylists need paid dashboard logins?",
    answer:
      "No. Stylists use the Staff WhatsApp Bot directly on their own WhatsApp to check schedules, free slots, commissions, and attendance. Paid logins stay reserved for receptionists, branch managers, and owners.",
  },
  {
    question: "How are stylist commissions calculated?",
    answer:
      "Set separate commission rates for hair services, skin treatments, and retail bottles per person. Whenever a bill closes at reception, the system updates each stylist's accrual automatically.",
  },
  {
    question: "Can I start with one branch on Basic and add branches later?",
    answer:
      "Yes. Solo studios start on Basic at ₹2,499 per month with 1 branch, 1 WhatsApp number, and 5 logins. When you open a second or third location, switch to Pro inside your workspace without migrating data.",
  },
  {
    question: "Are WhatsApp message costs marked up?",
    answer:
      "Never. Tharo charges 0% markup on Meta utility and marketing templates. Standard client replies inside the 24 hour window remain free, and you pay Meta directly from your Business Manager.",
  },
];
