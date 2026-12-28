import type { VerticalCatalogDefinition } from "@/lib/tharoCoreClient";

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

export const STATIC_VERTICAL_CATALOGS: VerticalCatalogDefinition[] = [
  {
    vertical: "salon",
    displayName: "Salon & Luxury Spa OS",
    shortName: "Salon & Spa",
    launchStatus: "live",
    defaultBillingUnit: "month",
    headline: "Self-serve launch with 0% Meta message markup.",
    plans: [
      {
        id: "basic",
        label: "Basic",
        tagline: "Single-location salons & boutique studios.",
        priceInr: 2499,
        annualMonthlyInr: 1999,
        billingUnit: "month",
        ctaLabel: "Start Basic Plan",
        highlights: [
          "1 Salon Branch & 1 Official WhatsApp Number",
          "Up to 5 Dashboard Seats & 12 Stylists/Staff",
          "Chair Calendar, POS Billing & Automated Reminders",
          "1,000 Monthly Pipo AI Credits & 0% Meta Markup",
        ],
        limits: { branches: 1, whatsappNumbers: 1, seats: 5, pipoCredits: 1000 },
      },
      {
        id: "pro",
        label: "Pro",
        tagline: "Growing 2–3 branch chains & high-ticket flagships.",
        priceInr: 4999,
        annualMonthlyInr: 3999,
        billingUnit: "month",
        popular: true,
        ctaLabel: "Start Pro Plan",
        highlights: [
          "Up to 3 Salon Branches & 3 WhatsApp Numbers",
          "15 Dashboard Seats & 45 Stylists/Staff",
          "Packages, Gift Cards, Broadcasts & Pipo Voice AI",
          "2,500 Monthly Pipo AI Credits & Period PDF Reports",
        ],
        limits: { branches: 3, whatsappNumbers: 3, seats: 15, pipoCredits: 2500 },
      },
      {
        id: "ultra",
        label: "Ultra",
        tagline: "Multi-branch salon chains, franchises & central HQ control.",
        priceInr: 9999,
        annualMonthlyInr: 7999,
        billingUnit: "month",
        ctaLabel: "Start Ultra Plan",
        highlights: [
          "4–15 Branches & up to 15 WhatsApp Numbers",
          "50 Dashboard Seats & Unlimited Stylists/Staff",
          "Cross-Branch Package Roaming & Stock Transfers",
          "6,000 Monthly Pipo AI Credits & ERP/CAPI Connectors",
        ],
        limits: { branches: "4–15", whatsappNumbers: 15, seats: 50, pipoCredits: 6000 },
      },
      {
        id: "custom",
        label: "Custom",
        tagline: "National salon & academy groups with custom ERP connectors.",
        priceInr: null,
        annualMonthlyInr: null,
        billingUnit: "custom",
        ctaLabel: "Talk to Sales",
        highlights: [
          "16+ Branches & Dedicated Multi-Region Architecture",
          "Custom ERP, Tally, & Franchise Royalty Sync",
          "Dedicated Implementation & SLA Guarantee",
          "Custom WhatsApp Limits & Pipo Enterprise Quotas",
        ],
        limits: { branches: "16+", whatsappNumbers: "Custom", seats: "Custom", pipoCredits: "Custom" },
      },
    ],
  },
  {
    vertical: "wedding",
    displayName: "Wedding & Events OS",
    shortName: "Wedding & Events",
    launchStatus: "coming_soon",
    defaultBillingUnit: "event",
    headline: "Tailored per-celebration and planner agency rollouts. Talk to sales.",
    plans: [
      {
        id: "single_event",
        label: "Single Celebration",
        tagline: "Luxury digital invite, zero-OTP RSVP & check-in suite for one wedding.",
        priceInr: null,
        billingUnit: "event",
        ctaLabel: "Talk to Sales",
        highlights: [
          "Custom Digital Invite, Ceremony Matrix & Travel Logistics",
          "Official Host WhatsApp Line (Coexistence or Cloud API)",
          "Live Memories Feed, Guest Dock & QR Gate Check-In",
          "Scoped directly per celebration with our engineering team",
        ],
        limits: { branches: "1 Wedding", whatsappNumbers: "Event Line", seats: "Planner + Hosts" },
      },
      {
        id: "agency_pack",
        label: "Planner Agency Pass",
        tagline: "Multi-wedding hospitality desk for established wedding planning agencies.",
        priceInr: null,
        billingUnit: "event",
        popular: true,
        ctaLabel: "Talk to Sales",
        highlights: [
          "Multiple Simultaneous Celebrations & Hospitality Teams",
          "Reusable Ceremony, Etiquette & WhatsApp Flows",
          "Central Broadcasts, Guest Concierge & Live Telemetry",
          "Tailored commercial structure via Sales",
        ],
        limits: { branches: "Multi-Event", whatsappNumbers: "Multi-Line", seats: "Full Team" },
      },
    ],
  },
  {
    vertical: "dental",
    displayName: "Dental & Clinic OS",
    shortName: "Dental & Clinics",
    launchStatus: "coming_soon",
    defaultBillingUnit: "month",
    headline: "Private rollout for dental and specialty clinics. Talk to sales to onboard.",
    plans: [
      {
        id: "clinic_suite",
        label: "Clinic Suite",
        tagline: "Multi-chair dental charting, doctor schedules, hygiene recalls & billing.",
        priceInr: null,
        billingUnit: "month",
        ctaLabel: "Talk to Sales",
        highlights: [
          "Multi-Doctor & Multi-Chair Appointment Matrix",
          "Automated 6-Month Recalls & Post-Op Care Flows",
          "GST Invoicing, Consent Forms & Pipo Voice AI",
          "White-glove clinic onboarding with our team",
        ],
        limits: { branches: "1–10 Clinics", whatsappNumbers: "Custom", seats: "Doctors & Desk" },
      },
    ],
  },
  {
    vertical: "broker_os",
    displayName: "Real Estate Broker OS",
    shortName: "Real Estate Brokers",
    launchStatus: "coming_soon",
    defaultBillingUnit: "month",
    headline: "Private rollout for channel partners and brokerages. Talk to sales to onboard.",
    plans: [
      {
        id: "brokerage_suite",
        label: "Brokerage Suite",
        tagline: "Lead capture, mandate catalogs, site-visit scheduling & CoEx agent lines.",
        priceInr: null,
        billingUnit: "month",
        ctaLabel: "Talk to Sales",
        highlights: [
          "Multi-Agent WhatsApp Inbox with Lead Ownership",
          "Meta Lead Ads Ingestion & Site Visit Automation",
          "Mandate Inventory Sharing & Commission Tracking",
          "Scoped brokerage deployment with our team",
        ],
        limits: { branches: "Offices & Desks", whatsappNumbers: "Agent CoEx Lines", seats: "Custom" },
      },
    ],
  },
  {
    vertical: "developer_os",
    displayName: "Real Estate Developer OS",
    shortName: "Real Estate Developers",
    launchStatus: "coming_soon",
    defaultBillingUnit: "month",
    headline: "Private rollout for builders and township developers. Talk to sales to onboard.",
    plans: [
      {
        id: "developer_suite",
        label: "Developer Suite",
        tagline: "Tower/unit inventory, CP portals, site-visit bookings & RERA milestones.",
        priceInr: null,
        billingUnit: "month",
        ctaLabel: "Talk to Sales",
        highlights: [
          "Project Tower & Unit Inventory Ledger",
          "Channel Partner Attribution & Site Visit Routing",
          "Demand Letters, Milestone Pings & Official WhatsApp",
          "Dedicated enterprise rollout with our engineering team",
        ],
        limits: { branches: "Multi-Project", whatsappNumbers: "Custom", seats: "Sales & CRM" },
      },
    ],
  },
];

export const pricingPlans: PricingPlan[] = STATIC_VERTICAL_CATALOGS[0].plans.map((p) => ({
  id: p.id,
  name: p.label,
  price: p.priceInr !== null ? p.priceInr.toLocaleString("en-IN") : "Talk to Sales",
  currency: p.priceInr !== null ? "₹" : undefined,
  period: p.priceInr !== null ? "/month" : undefined,
  popular: p.popular,
  setupFee:
    p.priceInr !== null
      ? "Instant self-serve activation · 0% Meta message markup"
      : "Scoped deployment & custom ERP onboarding",
  desc: p.tagline,
  features: p.highlights,
  ctaLabel: p.ctaLabel,
  ctaHref:
    p.priceInr !== null
      ? `/signup?vertical=salon&plan=${encodeURIComponent(p.id)}`
      : `/contact?vertical=salon&plan=custom`,
}));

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
