export interface EventPainItem {
  number: string;
  title: string;
  body: string;
}

export interface CeremonyShiftScenario {
  id: string;
  label: string;
  headline: string;
  guestView: string;
  hostView: string;
  crewView: string;
}

export interface EventRolePerspective {
  roleLabel: string;
  title: string;
  summary: string;
  points: string[];
}

export interface EventFaqItem {
  question: string;
  answer: string;
}

export const EVENTS_HERO = {
  kicker: "Event Planner and Wedding OS",
  titleMain: "One calm wedding plan.",
  titleItalic: "Zero WhatsApp chaos.",
  lead: "Big celebrations fall apart in small gaps. A delayed flight, a cousin outside the guest list, or a rainy shift to an indoor hall turns into fifty panicked phone calls unless everyone sees the same live answer.",
  note: "Currently onboarding through a guided walkthrough with custom pricing per celebration or planner agency.",
  primaryCta: "Request a walkthrough",
  secondaryCta: "See how a wedding runs",
  imageSrc: "/images/auth-courtyard.jpg",
  imageAlt: "Warm sunlit sandstone courtyard corridor built for destination celebrations",
  imageCaption: "Designed separately for destination weddings, large celebrations, and full planning agencies.",
};

export const EVENTS_PAIN_POINTS: EventPainItem[] = [
  {
    number: "01",
    title: "Guest sheets go stale every hour",
    body: "Spreadsheets passed between the bride's family, the groom's family, and the planner lose plus ones, travel timings, and food notes within a single afternoon.",
  },
  {
    number: "02",
    title: "Forwarded links leak private events",
    body: "When an open link gets forwarded on family groups, intimate ceremonies like an indoor Haldi end up overflowing while hosts still lack clear RSVP counts.",
  },
  {
    number: "03",
    title: "Airport arrivals stall when flights slip",
    body: "Sixty guests landing twenty minutes apart overwhelm hotel lobby coordinators trying to group sedans and Tempo Travellers by hand.",
  },
  {
    number: "04",
    title: "Basement ballrooms kill WiFi check in",
    body: "When the venue signal drops right before Sangeet entry, cloud spreadsheets freeze and gate queues back up onto the porch.",
  },
];

export const CEREMONY_SHIFT_SCENARIOS: CeremonyShiftScenario[] = [
  {
    id: "on_time",
    label: "On schedule",
    headline: "Haldi at Courtyard Lawn, 10:30 AM",
    guestView:
      "Invited families open their cover page and see Courtyard Lawn, 10:30 AM, yellow dress note, and their personal hotel room number once published.",
    hostView:
      "Hosts view live RSVP numbers (142 confirmed, 18 declined with warm blessings) and lock the finalized timetable with a single approval.",
    crewView:
      "Airport runners see 3 grouped arrival vans sorted inside a 35 minute pickup window, ready with driver contacts and guest names.",
  },
  {
    id: "delay_30",
    label: "Shift by 30 minutes",
    headline: "Haldi shifted to 11:00 AM (+30m)",
    guestView:
      "Guests refresh their invite or open the updated WhatsApp ping showing 11:00 AM. Only families invited to Haldi receive the update.",
    hostView:
      "Hosts confirm whether following ceremonies stay untouched or cascade by 30 minutes so nothing collides with evening makeup calls.",
    crewView:
      "Welcome desk and luggage runners immediately see the revised 11:00 AM start without waiting for a group voice note.",
  },
  {
    id: "rain_swap",
    label: "Move indoors for rain",
    headline: "Moved to Amber Ballroom B (Rain Backup)",
    guestView:
      "Invite timetable swaps to Amber Ballroom B with floor directions, keeping uninvited guests out of private family rituals.",
    hostView:
      "Stage leads and pandit coordination see the room swap marked confirmed alongside updated tea counter timing.",
    crewView:
      "Gate scanners switch venue validation to Ballroom B entrance while keeping every previously issued guest pass valid.",
  },
];

export const EVENT_ROLES: EventRolePerspective[] = [
  {
    roleLabel: "For Planner Agencies",
    title: "Command center",
    summary:
      "Run multiple weddings under one agency roof without crossing guest lists or themes between celebrations.",
    points: [
      "Clean CSV and Excel guest import with household grouping",
      "Draft room allocations behind a reveal lock until families finalize",
      "Auto grouped airport and railway pickup batches within 30 to 45 minute slots",
      "Three gate broadcast filters so late arrivals do not receive missed invites",
    ],
  },
  {
    roleLabel: "For Family Hosts",
    title: "Clear visibility",
    summary:
      "Give the host family reassurance without flooding their phones with vendor spreadsheets or late night calls.",
    points: [
      "Live attendance count split by household, declined blessings, and pending replies",
      "Private ceremony gates keeping intimate rituals limited to chosen families",
      "Direct host sign off step before final ceremony timings publish",
      "Reply triage that pulls guest notes into official RSVPs without drowning in audio files",
    ],
  },
  {
    roleLabel: "For Wedding Guests",
    title: "Gracious arrival",
    summary:
      "Relatives open a tailored wedding cover that feels warm on any phone, with clear answers in one place.",
    points: [
      "Regional and classic invitation themes tailored to the wedding mood",
      "Simple family invite codes so unlisted cousins join safely within a set cap",
      "One tap decline option with space to leave a warm blessing note",
      "Shared live photo stream and ceremony schedule that stay light on mobile data",
    ],
  },
];

export const EVENTS_PRIVACY_SECTION = {
  kicker: "Privacy and cleanup",
  title: "Guest documents clean up automatically after the pheras.",
  body: "Weddings require sensitive guest IDs and travel details for hotel check in. Keeping that data forever puts agencies at risk. Tharo splits cleanup so ID documents clear out early while wedding photos stay downloadable.",
  fallbackImageSrc: "/images/hero-craft-desk.jpg",
  generatedImageSrc: "/images/events-ceremony.jpg",
  imageAlt: "Quiet sandstone courtyard table displaying a cream cotton paper wedding ceremony card",
  points: [
    {
      title: "Automatic ID purge on your schedule",
      body: "Set guest ID retention (for example 10 days after check out) with an automatic reminder before files wipe cleanly.",
    },
    {
      title: "Longer gallery window for memories",
      body: "Keep shared wedding photos and full ceremony downloads open for 45 days or more while identity records stay cleared.",
    },
    {
      title: "Offline ready gate passes for crew",
      body: "Time limited PIN passes work inside basement halls and remote resorts even when mobile data drops completely.",
    },
  ],
};

export const EVENTS_FAQS: EventFaqItem[] = [
  {
    question: "How do unlisted cousins or relatives get access without bothering the planner?",
    answer:
      "Each household receives a short family invite code such as VERMA 482 with a maximum seat cap set by the planner. Relatives verify their phone number and enter the code to join that household safely.",
  },
  {
    question: "What happens if the hotel ballroom has weak internet during entry?",
    answer:
      "Gate and crew check in runs on time boxed 72 hour crew passes cached directly on staff phones. Scanners keep validating arrivals offline and sync cleanly the moment signal returns.",
  },
  {
    question: "Can an agency handle multiple weddings at the same time?",
    answer:
      "Yes. Planners manage separate weddings under one agency account, each with its own invitation cover, language pack, ceremony schedule, guest list, and dedicated retention dates.",
  },
  {
    question: "Do guests see private family ceremonies they were not invited to?",
    answer:
      "Never. Ceremonies can be marked private to specific households, so uninvited guests never see those rituals in their timetable or calendar downloads.",
  },
  {
    question: "Why is pricing shared during a walkthrough instead of fixed online?",
    answer:
      "A single 120 guest celebration has very different hospitality needs from an agency running 12 destination weddings a year. During a short walkthrough we match the setup cleanly and give a direct quote.",
  },
];
