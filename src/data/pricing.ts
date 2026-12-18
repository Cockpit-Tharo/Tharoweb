export interface PricingPlan {
  id: string;
  name: string;
  price: string;
  period?: string;
  currency?: string;
  popular?: boolean;
  setupFee: string;
  desc: string;
  features: string[];
  ctaLabel: string;
  ctaHref: string;
}

export interface MetaCostItem {
  category: string;
  rate: string;
  notes: string;
}

export const pricingPlans: PricingPlan[] = [
  {
    id: "pro",
    name: "Pro",
    price: "2,999",
    currency: "₹",
    period: "/month",
    setupFee: "Self-serve activation (modular add-ons optional later)",
    desc: "Complete vertical workspace for salons, clinics, and service teams launching official WhatsApp automation.",
    features: [
      "Up to 5 team members",
      "Up to 2 WhatsApp Business numbers (Coexistence or Cloud API)",
      "Core booking, billing, and shared WhatsApp inbox",
      "Official Meta Embedded Signup with 0% message markup",
      "Add-on modules and extra seat top-ups available anytime",
    ],
    ctaLabel: "Start Pro Plan",
    ctaHref: "/signup?plan=standard_pro",
  },
  {
    id: "ultra",
    name: "Ultra",
    price: "9,999",
    currency: "₹",
    period: "/month",
    popular: true,
    setupFee: "Instant multi-branch activation (all core modules included)",
    desc: "For multi-branch salons, clinics, and high-volume teams running automated operations across branches.",
    features: [
      "Up to 50 team members",
      "Up to 25 WhatsApp Business numbers",
      "Multi-branch routing, role controls, and Pipo AI workflows",
      "Automated payment links and follow-up sequences",
      "Priority WhatsApp onboarding and 0% Meta message markup",
    ],
    ctaLabel: "Start Ultra Plan",
    ctaHref: "/signup?plan=enterprise",
  },
  {
    id: "custom",
    name: "Custom Scale",
    price: "Custom",
    setupFee: "Scoped onboarding and bespoke ERP integrations",
    desc: "For multi-city groups, hospitals, developers, and custom ERP sync deployments.",
    features: [
      "50+ team seats and custom number limits",
      "Bidirectional ERP, billing, and ledger integrations",
      "Dedicated onboarding engineer",
      "Custom WhatsApp interactive booking forms",
      "Tailored module & add-on packaging",
    ],
    ctaLabel: "Contact Engineering",
    ctaHref: "/contact?plan=custom",
  },
];

export const metaRateCards: MetaCostItem[] = [
  {
    category: "Utility Messages",
    rate: "~₹0.115 / message",
    notes: "Order alerts, slot reminders, and payment receipts.",
  },
  {
    category: "Marketing Messages",
    rate: "~₹0.86 / message",
    notes: "Promotions, seasonal offers, and updates.",
  },
  {
    category: "Service Chats",
    rate: "Free (until Sept 2026)",
    notes: "Replies inside the 24-hour customer chat window.",
  },
  {
    category: "Click-to-WhatsApp Ads",
    rate: "72 Hours Free",
    notes: "Free replies for 72 hours on new Facebook or Instagram ad leads.",
  },
];
