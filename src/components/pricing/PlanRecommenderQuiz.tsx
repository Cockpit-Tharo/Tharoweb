"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Loader2,
  MessageSquare,
} from "lucide-react";
import styles from "./PlanRecommenderQuiz.module.css";
import {
  PlanQuizRecommendation,
  recommendSaasPlan,
  submitPublicWebsiteLead,
} from "@/lib/tharoCoreClient";
import { STATIC_VERTICAL_CATALOGS } from "@/data/pricing";

interface PlanRecommenderQuizProps {
  initialVertical?: string;
  lockedVertical?: string;
  embeddedMode?: boolean;
  onSelectRecommendation?: (vertical: string, planId: string) => void;
}

interface QuizOption {
  id: string;
  label: string;
  hint?: string;
}

interface QuizAnswers {
  vertical: string;
  teamSize: string;
  whatsappNumbers: string;
  branchCount: string;
  priority: string;
  automationLevel: string;
  integrations: string;
}

const BUSINESS_PRODUCTS: QuizOption[] = [
  { id: "salon", label: "Salon & Luxury Spa", hint: "Chairs, stylists, POS, packages & WhatsApp bookings" },
  { id: "wedding", label: "Wedding & Events", hint: "Digital invites, RSVPs, guest desk & QR check-in" },
  { id: "dental", label: "Dental & Specialty Clinic", hint: "Multi-doctor schedule, recalls & treatment billing" },
  { id: "broker_os", label: "Real Estate Brokerage", hint: "Multi-agent WhatsApp inbox, mandates & site visits" },
  { id: "developer_os", label: "Real Estate Developer", hint: "Tower inventory, channel partners & RERA pings" },
  { id: "other", label: "Other Business Automation", hint: "Custom workflows, bookings, CRM or ERP sync" },
];

const TEAM_SIZE_OPTIONS: QuizOption[] = [
  { id: "1-5", label: "1 to 5 dashboard logins", hint: "Owner + front desk (Basic covers up to 5 logins)" },
  { id: "6-15", label: "6 to 15 dashboard logins", hint: "Multiple receptionists or managers (Pro covers 15)" },
  { id: "16-45", label: "16 to 45 dashboard logins", hint: "Large multi-branch operations (Ultra covers 50)" },
  { id: "45+", label: "45+ dashboard logins", hint: "Enterprise or franchise-wide access" },
];

const BROKER_WHATSAPP_OPTIONS: QuizOption[] = [
  { id: "1", label: "1 WhatsApp number", hint: "Single central brokerage line" },
  { id: "2-3", label: "2 to 3 numbers", hint: "Compact 2 to 3 person channel partner desk" },
  { id: "4-8", label: "4 to 8 numbers", hint: "Multi-pod or mandate sales team" },
  { id: "9+", label: "9+ numbers", hint: "Large mandate / multi-city custom deployment" },
];

function getDomainQuestions(vertical: string): {
  q3Title: string;
  q3Options: QuizOption[];
  q4Title: string;
  q4Options: QuizOption[];
  q5Title: string;
  q5Options: QuizOption[];
  q6Title: string;
  q6Options: QuizOption[];
} {
  switch (vertical) {
    case "wedding":
      return {
        q3Title: "How many celebrations do you manage per year?",
        q3Options: [
          { id: "1", label: "1 upcoming wedding", hint: "Single family or private celebration" },
          { id: "2-10", label: "2 to 10 weddings / year", hint: "Boutique wedding studio" },
          { id: "10+", label: "10+ multi-event agency", hint: "Simultaneous luxury hospitality desks" },
          { id: "unsure", label: "Not sure yet", hint: "Exploring event formats" },
        ],
        q4Title: "What matters most for your guests and hosts?",
        q4Options: [
          { id: "rsvp", label: "Digital invites & 1-tap WhatsApp RSVPs", hint: "Zero-OTP guest flows" },
          { id: "checkin", label: "QR gate check-in & live guest concierge", hint: "Ceremony schedule & travel help" },
          { id: "agency_multi", label: "Reusable agency templates & multi-event desk", hint: "Manage multiple weddings together" },
          { id: "custom", label: "Custom travel, flights & VIP logistics", hint: "Bespoke concierge workflows" },
        ],
        q5Title: "How much automated WhatsApp messaging do you expect?",
        q5Options: [
          { id: "light", label: "Invites & key ceremony reminders", hint: "Essential event timeline updates" },
          { id: "regular", label: "Broadcasts, travel updates & live memories", hint: "Full guest engagement" },
          { id: "heavy", label: "Multi-wedding automated host & vendor flows", hint: "Agency-wide automation" },
          { id: "unsure", label: "Not sure yet", hint: "Help me estimate" },
        ],
        q6Title: "Do you need custom branding or external integrations?",
        q6Options: [
          { id: "standard", label: "Standard luxury theme & custom slug", hint: "Fast launch" },
          { id: "reports", label: "Custom domain & guest export reports", hint: "Branded web portal" },
          { id: "erp", label: "Custom RSVP webhooks & vendor coordination", hint: "External system sync" },
          { id: "bespoke", label: "Bespoke design & custom engineering", hint: "Tailored wedding architecture" },
        ],
      };

    case "dental":
      return {
        q3Title: "How many dental chairs or clinic locations do you run?",
        q3Options: [
          { id: "1", label: "1 clinic (1 to 3 chairs)", hint: "Single-location practice" },
          { id: "2-3", label: "4 to 10 chairs / multi-doctor", hint: "Busy specialty clinic" },
          { id: "4-15", label: "Multi-branch clinic group", hint: "2+ locations under one brand" },
          { id: "unsure", label: "Not sure yet", hint: "Expanding soon" },
        ],
        q4Title: "Which clinical workflow is your biggest priority?",
        q4Options: [
          { id: "bookings", label: "Doctor schedules & 6-month hygiene recalls", hint: "Cut no-shows automatically" },
          { id: "pos", label: "Treatment plans, consent forms & GST billing", hint: "Clean billing & patient history" },
          { id: "pipo", label: "WhatsApp post-op care PDFs & Pipo voice notes", hint: "Hands-free clinical updates" },
          { id: "custom", label: "Custom lab tracking or EHR integration", hint: "External clinic systems" },
        ],
        q5Title: "How heavily will your desk use WhatsApp automation?",
        q5Options: [
          { id: "light", label: "Appointment confirmations & reminders", hint: "Core front-desk automation" },
          { id: "regular", label: "Recalls, post-op guides & patient feedback", hint: "Automated retention" },
          { id: "heavy", label: "Multi-clinic reporting & voice AI workflows", hint: "Full operations control" },
          { id: "unsure", label: "Not sure yet", hint: "Need guidance" },
        ],
        q6Title: "Any software integrations or multi-location controls needed?",
        q6Options: [
          { id: "standard", label: "Ready-to-use clinic workspace", hint: "No external sync required" },
          { id: "reports", label: "Period PDF reports & role-based staff access", hint: "Doctor vs reception access" },
          { id: "erp", label: "Tally, Zoho, or diagnostic lab webhooks", hint: "Accounting & lab sync" },
          { id: "bespoke", label: "Custom EHR / hospital architecture", hint: "Bespoke deployment" },
        ],
      };

    case "broker_os":
      return {
        q3Title: "How many offices or sales pods do you manage?",
        q3Options: [
          { id: "1", label: "1 office / solo brokerage", hint: "Compact channel partner desk" },
          { id: "2-3", label: "2 to 3 sales pods", hint: "Multiple micro-markets or projects" },
          { id: "4-15", label: "Multi-city brokerage", hint: "Large CP network" },
          { id: "unsure", label: "Not sure yet", hint: "Scaling team" },
        ],
        q4Title: "What is your biggest sales bottleneck today?",
        q4Options: [
          { id: "bookings", label: "Instant Meta Lead Ads follow-up & site visits", hint: "Zero lead leakage" },
          { id: "pos", label: "1-tap branded mandate sharing on WhatsApp", hint: "Faster client proposals" },
          { id: "pipo", label: "Multi-agent CoEx inbox with lead ownership", hint: "Keep agent numbers connected" },
          { id: "custom", label: "Co-broking splits & custom CRM sync", hint: "Complex pipeline rules" },
        ],
        q5Title: "How much campaign & voice automation do you need?",
        q5Options: [
          { id: "light", label: "Lead capture & site-visit reminders", hint: "Core follow-up loop" },
          { id: "regular", label: "Project launch broadcasts & Pipo voice AI", hint: "Active remarketing" },
          { id: "heavy", label: "Automated lead routing, SLAs & pod analytics", hint: "High-volume sales floor" },
          { id: "unsure", label: "Not sure yet", hint: "Need guidance" },
        ],
        q6Title: "Do you need external CRM or portal integrations?",
        q6Options: [
          { id: "standard", label: "Standard Meta Lead Ads & WhatsApp", hint: "Out-of-the-box setup" },
          { id: "reports", label: "Agent performance reports & privacy masking", hint: "Protect lead phone numbers" },
          { id: "erp", label: "Salesforce, Zoho, or 99acres/Housing webhooks", hint: "Bidirectional CRM sync" },
          { id: "bespoke", label: "Custom mandate & commission architecture", hint: "Tailored brokerage build" },
        ],
      };

    case "developer_os":
      return {
        q3Title: "How many active projects or towers are you selling?",
        q3Options: [
          { id: "1", label: "1 active project", hint: "Single residential or commercial tower" },
          { id: "2-3", label: "2 to 4 projects", hint: "Multi-site developer" },
          { id: "4-15", label: "5+ township / builder group", hint: "Portfolio-wide inventory" },
          { id: "unsure", label: "Not sure yet", hint: "Upcoming launches" },
        ],
        q4Title: "Which developer workflow matters most first?",
        q4Options: [
          { id: "bookings", label: "Site visit scheduling & executive assignment", hint: "Fast buyer conversion" },
          { id: "pos", label: "Master tower & unit inventory ledger", hint: "Real-time unit availability" },
          { id: "pipo", label: "Channel partner attribution & CP portal", hint: "Clean CP tagging & payouts" },
          { id: "custom", label: "RERA milestone demand notices & ERP sync", hint: "Post-sales automation" },
        ],
        q5Title: "What level of WhatsApp & AI automation fits your sales desk?",
        q5Options: [
          { id: "light", label: "Site visit reminders & brochure delivery", hint: "Core sales alerts" },
          { id: "regular", label: "Launch broadcasts & Pipo voice updates", hint: "Multi-project engagement" },
          { id: "heavy", label: "End-to-end pre-sales + post-sales automation", hint: "Full lifecycle control" },
          { id: "unsure", label: "Not sure yet", hint: "Scope with engineering" },
        ],
        q6Title: "Which enterprise integrations are required?",
        q6Options: [
          { id: "standard", label: "Standalone Developer OS workspace", hint: "Fastest rollout" },
          { id: "reports", label: "Executive dashboards & role governance", hint: "Management visibility" },
          { id: "erp", label: "SAP, Salesforce, Tally, or RERA ERP sync", hint: "Enterprise data bridge" },
          { id: "bespoke", label: "Private VPC / custom enterprise SLA", hint: "Dedicated architecture" },
        ],
      };

    case "other":
      return {
        q3Title: "Roughly how many customer conversations do you handle daily?",
        q3Options: [
          { id: "1", label: "Under 50 chats / day", hint: "Boutique business volume" },
          { id: "2-3", label: "50 to 250 chats / day", hint: "Active daily operations" },
          { id: "4-15", label: "250+ chats / day", hint: "High-concurrency support & sales" },
          { id: "unsure", label: "Not sure yet", hint: "Seasonal or growing volume" },
        ],
        q4Title: "What do you want WhatsApp to automate first?",
        q4Options: [
          { id: "bookings", label: "Appointments, bookings & reminders", hint: "Calendar-driven workflow" },
          { id: "pos", label: "Order capture, billing & payment links", hint: "Sales & invoicing" },
          { id: "pipo", label: "Shared team inbox & AI voice replies", hint: "Customer support & CRM" },
          { id: "custom", label: "Custom ERP, inventory or dispatch flows", hint: "Tailored business logic" },
        ],
        q5Title: "How much campaign & workflow automation do you need?",
        q5Options: [
          { id: "light", label: "Essential alerts & reminders", hint: "Keep it simple" },
          { id: "regular", label: "Broadcasts, segments & voice AI", hint: "Growth & retention" },
          { id: "heavy", label: "Complex multi-step workflows & webhooks", hint: "Deep automation" },
          { id: "unsure", label: "Not sure yet", hint: "Help us design it" },
        ],
        q6Title: "Do you need integrations with existing software?",
        q6Options: [
          { id: "standard", label: "No, standalone workspace is fine", hint: "Clean start" },
          { id: "reports", label: "CSV/PDF reports & role controls", hint: "Team governance" },
          { id: "erp", label: "Tally, Zoho, Shopify, or custom APIs", hint: "System integration" },
          { id: "bespoke", label: "Custom build / unsure", hint: "Review with engineering" },
        ],
      };

    case "salon":
    default:
      return {
        q3Title: "How many salon or spa branches do you operate?",
        q3Options: [
          { id: "1", label: "1 studio / single branch", hint: "Independent salon or boutique spa (Basic)" },
          { id: "2-3", label: "2 to 3 branches", hint: "Growing local salon group (Pro)" },
          { id: "4-15", label: "4 to 15 branches", hint: "Multi-branch chain or franchise (Ultra)" },
          { id: "16+", label: "16+ branches", hint: "National chain or academy network (Custom)" },
        ],
        q4Title: "Which salon workflow matters most to you right now?",
        q4Options: [
          { id: "bookings_pos", label: "Chair calendar, POS billing & WhatsApp reminders", hint: "Included in Basic (₹2,499/mo)" },
          { id: "broadcasts_core", label: "WhatsApp broadcasts & basic automated replies", hint: "Included in Basic (up to 4 workflows)" },
          { id: "packages_voice", label: "Membership packages, gift cards & Pipo voice commands", hint: "Included from Pro (₹4,999/mo)" },
          { id: "multi_stock", label: "Cross-branch package roaming & stock transfers", hint: "Included from Ultra (₹9,999/mo)" },
        ],
        q5Title: "How much monthly automation & AI usage do you expect?",
        q5Options: [
          { id: "light", label: "Core: reminders & up to 4 workflows", hint: "1,000 monthly AI credits (Basic)" },
          { id: "regular", label: "Active: voice commands & up to 15 workflows", hint: "2,500 monthly AI credits (Pro)" },
          { id: "heavy", label: "Heavy: chain-wide unlimited workflows", hint: "6,000 monthly AI credits (Ultra)" },
          { id: "unsure", label: "Not sure yet (start small)", hint: "Recommends Basic if scale fits; upgrade anytime" },
        ],
        q6Title: "Do you need advanced reports, transfers, or ERP integrations?",
        q6Options: [
          { id: "standard", label: "No, bookings, POS billing & broadcasts are enough", hint: "Stays on Basic (₹2,499/mo)" },
          { id: "reports", label: "Period PDF reports, photo vault & payroll slabs", hint: "Requires Pro (₹4,999/mo)" },
          { id: "erp_transfers", label: "Inter-branch stock transfers, Tally / ERP / CAPI", hint: "Requires Ultra (₹9,999/mo)" },
          { id: "bespoke", label: "Custom franchise royalty sync or bespoke ERP", hint: "Dedicated engineering scope (Custom)" },
        ],
      };
  }
}

function localFallbackRecommendation(answers: QuizAnswers): PlanQuizRecommendation {
  const isOther = answers.vertical === "other";
  const catalog =
    STATIC_VERTICAL_CATALOGS.find((c) => c.vertical === (isOther ? "salon" : answers.vertical)) ||
    STATIC_VERTICAL_CATALOGS[0];

  const wantsBespoke = answers.integrations === "bespoke";

  let planId = catalog.plans[0].id;
  let needsSalesConsultation = catalog.launchStatus !== "live";
  let reason = "Matched to your operational answers.";
  const matchedSignals: string[] = [];

  if (isOther) {
    planId = "custom";
    needsSalesConsultation = true;
    reason =
      "Your business workflow goes beyond our preset tiers. Share your details so our engineering team can scope the exact automation setup.";
    matchedSignals.push("Custom industry workflow");
  } else if (catalog.vertical === "salon") {
    if (
      answers.branchCount === "16+" ||
      answers.whatsappNumbers === "15+" ||
      answers.teamSize === "45+" ||
      wantsBespoke
    ) {
      planId = "custom";
      needsSalesConsultation = true;
      reason =
        "Your scale or custom ERP requirements go beyond standard self-serve plans. Our engineering team will configure a dedicated setup.";
      matchedSignals.push("16+ locations, 15+ lines, 45+ logins, or bespoke ERP");
    } else if (
      answers.branchCount === "4-15" ||
      answers.whatsappNumbers === "4-15" ||
      answers.teamSize === "16-45" ||
      answers.priority === "multi_stock" ||
      answers.automationLevel === "heavy" ||
      answers.integrations === "erp_transfers"
    ) {
      planId = "ultra";
      needsSalesConsultation = false;
      reason =
        "Ultra matches your needs with 4 to 15 branches, up to 15 WhatsApp numbers, 50 dashboard seats, cross-branch package roaming, stock transfers, and 6,000 monthly Pipo AI credits.";
      matchedSignals.push("Multi-branch or larger dashboard team scale");
      matchedSignals.push("Chain controls, transfers, or ERP readiness");
    } else if (
      answers.branchCount === "2-3" ||
      answers.whatsappNumbers === "2-3" ||
      answers.teamSize === "6-15" ||
      answers.priority === "packages_voice" ||
      answers.automationLevel === "regular" ||
      answers.integrations === "reports"
    ) {
      planId = "pro";
      needsSalesConsultation = false;
      reason =
        "Pro fits your requirements with up to 3 branches, 3 WhatsApp numbers, 15 logins, packages, gift cards, Pipo voice commands, PDF reports, and 2,500 monthly credits.";
      matchedSignals.push("Multi-branch, extra logins/lines, or Pro-only tools");
    } else {
      planId = "basic";
      needsSalesConsultation = false;
      reason =
        answers.automationLevel === "unsure"
          ? "Start on Basic (₹2,499/mo) so you do not overpay. It covers 1 branch, 1 WhatsApp number, 5 logins, POS billing, reminders, broadcasts, and 1,000 monthly AI credits."
          : "You qualify for Basic (₹2,499/mo): 1 branch, 1 WhatsApp number, 5 dashboard logins, chair bookings, POS billing, WhatsApp broadcasts, up to 4 workflows, and 1,000 monthly AI credits.";
      matchedSignals.push("1 branch & 1 official WhatsApp number");
      matchedSignals.push("Bookings, POS billing, reminders & broadcasts included");
    }
  } else if (catalog.vertical === "wedding") {
    planId =
      answers.branchCount === "1" &&
      answers.teamSize === "1-5" &&
      answers.whatsappNumbers === "1" &&
      answers.priority !== "agency_multi"
        ? "single_event"
        : "agency_pack";
    needsSalesConsultation = true;
    reason =
      planId === "agency_pack"
        ? "Based on your team and event volume, Planner Agency Pass matches best with reusable ceremony templates and multi-wedding hospitality desks."
        : "Single Celebration matches best with luxury digital invites, zero-OTP WhatsApp RSVPs, and QR gate check-in.";
    matchedSignals.push(
      planId === "agency_pack" ? "Multi-celebration agency desk" : "Single celebration suite"
    );
  } else if (catalog.vertical === "dental") {
    needsSalesConsultation = true;
    if (
      answers.branchCount === "16+" ||
      answers.whatsappNumbers === "15+" ||
      answers.teamSize === "45+" ||
      wantsBespoke
    ) {
      planId = "custom";
      reason = "Your clinic network or custom EHR requirements need a tailored architecture.";
      matchedSignals.push("10+ clinics, 15+ lines, or custom EHR/lab sync");
    } else if (
      answers.branchCount === "4-15" ||
      answers.whatsappNumbers === "4-15" ||
      answers.teamSize === "16-45" ||
      answers.automationLevel === "heavy" ||
      answers.integrations === "erp"
    ) {
      planId = "ultra";
      reason = "For a multi-branch clinic group, Ultra (₹9,999/mo) fits best. Onboarding via our team.";
      matchedSignals.push("Multi-branch clinic group");
    } else if (
      answers.branchCount === "2-3" ||
      answers.whatsappNumbers === "2-3" ||
      answers.teamSize === "6-15" ||
      answers.priority === "pos" ||
      answers.priority === "pipo" ||
      answers.automationLevel === "regular" ||
      answers.integrations === "reports"
    ) {
      planId = "pro";
      reason = "For a multi-doctor or specialty clinic, Pro (₹4,999/mo) fits best. Onboarding via our team.";
      matchedSignals.push("Multi-doctor / treatment plans & recalls");
    } else {
      planId = "basic";
      reason = "Your small clinic qualifies for Basic (₹2,499/mo). Onboarding via our team.";
      matchedSignals.push("1 clinic (1 to 3 chairs) & 1 WhatsApp number");
    }
  } else if (catalog.vertical === "broker_os") {
    needsSalesConsultation = true;
    if (
      answers.whatsappNumbers === "9+" ||
      answers.whatsappNumbers === "15+" ||
      answers.branchCount === "4-15" ||
      answers.teamSize === "16-45" ||
      answers.teamSize === "45+" ||
      answers.priority === "custom" ||
      wantsBespoke
    ) {
      planId = "custom";
      reason =
        "9+ WhatsApp lines or custom mandate workflows require a tailored deployment. Talk to sales.";
      matchedSignals.push("9+ WhatsApp lines or custom brokerage scope");
    } else if (
      answers.whatsappNumbers === "4-8" ||
      answers.branchCount === "2-3" ||
      answers.teamSize === "6-15" ||
      answers.automationLevel === "regular" ||
      answers.automationLevel === "heavy" ||
      answers.integrations === "erp" ||
      answers.integrations === "reports"
    ) {
      planId = "brokerage_scale";
      reason =
        "Multi-pod brokerages and mandate desks typically start around ₹9,999/month (₹1.2L/year band). Talk to sales to activate.";
      matchedSignals.push("Multi-pod / mandate desk (~₹9,999/mo band)");
    } else {
      planId = "brokerage_suite";
      reason =
        "Small 2 to 3 person channel partner desks start around ₹4,999/month. Talk to sales to activate.";
      matchedSignals.push("Lean 2 to 3 person CP desk (~₹4,999/mo baseline)");
    }
  } else {
    needsSalesConsultation = true;
    if (
      answers.branchCount === "2-3" ||
      answers.branchCount === "4-15" ||
      answers.whatsappNumbers === "4-8" ||
      answers.whatsappNumbers === "4-15" ||
      answers.teamSize === "16-45" ||
      answers.teamSize === "45+" ||
      answers.priority === "custom" ||
      answers.automationLevel === "heavy" ||
      answers.integrations === "erp" ||
      wantsBespoke
    ) {
      planId = "custom";
      reason =
        "Multi-project developer deployments and ERP integrations are custom-scoped with our engineering team.";
      matchedSignals.push("Multi-project / enterprise ERP scope");
    } else {
      planId = "developer_suite";
      reason =
        "Single active project desks typically start around ₹9,999/month (₹1.2L/year band). Talk to sales to scope.";
      matchedSignals.push("Single active project (~₹9,999/mo starting band)");
    }
  }

  const card = catalog.plans.find((p) => p.id === planId) || catalog.plans[0];
  return {
    vertical: catalog.vertical,
    launchStatus: catalog.launchStatus,
    recommendedPlanId: card.id,
    needsSalesConsultation,
    confidence: needsSalesConsultation && card.id === "custom" ? "custom_required" : "high",
    reason,
    matchedSignals,
    catalogCard: card,
    verticalCatalog: catalog,
  };
}

export default function PlanRecommenderQuiz({
  initialVertical = "salon",
  lockedVertical,
  embeddedMode = false,
  onSelectRecommendation,
}: PlanRecommenderQuizProps) {
  const skipProductStep = Boolean(lockedVertical);
  const [step, setStep] = useState<number>(skipProductStep ? 1 : 0);
  const [answers, setAnswers] = useState<QuizAnswers>({
    vertical: lockedVertical || initialVertical || "salon",
    teamSize: "",
    whatsappNumbers: "",
    branchCount: "",
    priority: "",
    automationLevel: "",
    integrations: "",
  });

  const [computing, setComputing] = useState(false);
  const [result, setResult] = useState<PlanQuizRecommendation | null>(null);

  const [leadName, setLeadName] = useState("");
  const [leadPhone, setLeadPhone] = useState("");
  const [leadEmail, setLeadEmail] = useState("");
  const [leadBusiness, setLeadBusiness] = useState("");
  const [submittingLead, setSubmittingLead] = useState(false);
  const [leadSaved, setLeadSaved] = useState(false);
  const [leadError, setLeadError] = useState<string | null>(null);

  const domainQuestions = useMemo(
    () => getDomainQuestions(answers.vertical),
    [answers.vertical]
  );

  const totalQuestions = skipProductStep ? 6 : 7;
  const currentQuestionDisplay = skipProductStep ? step : step + 1;
  const progressPct =
    step > 6 ? 100 : Math.round((currentQuestionDisplay / totalQuestions) * 100);

  const finishQuiz = async (finalAnswers: QuizAnswers) => {
    setComputing(true);
    setLeadSaved(false);
    setLeadError(null);
    try {
      const apiRes = await recommendSaasPlan(finalAnswers);
      setResult(apiRes);
    } catch {
      setResult(localFallbackRecommendation(finalAnswers));
    } finally {
      setComputing(false);
      setStep(7);
    }
  };

  const selectAnswer = (field: keyof QuizAnswers, value: string, nextStep: number) => {
    const updated = { ...answers, [field]: value };
    setAnswers(updated);
    if (nextStep === 7) {
      void finishQuiz(updated);
    } else {
      setStep(nextStep);
    }
  };

  const handleSaveQuizLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!result || submittingLead) return;
    if (!leadPhone.trim() && !leadEmail.trim()) {
      setLeadError("Enter a phone number or email address so our team can reach you.");
      return;
    }
    setLeadError(null);
    setSubmittingLead(true);
    try {
      await submitPublicWebsiteLead({
        source: "plan_quiz",
        name: leadName.trim() || "Website Visitor",
        phone: leadPhone.trim() || undefined,
        email: leadEmail.trim() || undefined,
        businessName: leadBusiness.trim() || undefined,
        vertical: result.vertical,
        branchCount: answers.branchCount,
        teamSize: answers.teamSize,
        recommendedPlanId: result.recommendedPlanId,
        quizAnswers: { ...answers },
        message: `Plan Finder Result: ${result.verticalCatalog.displayName} (${result.catalogCard.label})`,
      });
      setLeadSaved(true);
    } catch (err: unknown) {
      setLeadError(err instanceof Error ? err.message : "Could not submit your inquiry.");
    } finally {
      setSubmittingLead(false);
    }
  };

  const resetQuiz = () => {
    setStep(skipProductStep ? 1 : 0);
    setResult(null);
    setLeadSaved(false);
    setLeadError(null);
  };

  const canSelfServe = Boolean(
    result &&
      !result.needsSalesConsultation &&
      result.launchStatus === "live" &&
      result.catalogCard.priceInr !== null
  );

  const selectedProductLabel =
    BUSINESS_PRODUCTS.find((p) => p.id === answers.vertical)?.label || "Your Business";

  return (
    <div className={styles.quizShell}>
      <div className={styles.quizHeader}>
        <div className={styles.quizEyebrow}>
          <span>Plan Finder</span>
          {step >= 1 && step <= 6 && (
            <span className={styles.quizProductTag}>{selectedProductLabel}</span>
          )}
        </div>
        <div className={styles.quizProgress}>
          {step <= 6 ? `Question ${currentQuestionDisplay} of ${totalQuestions}` : "Recommended Setup"}
        </div>
      </div>

      <div className={styles.progressTrack} aria-hidden="true">
        <div className={styles.progressFill} style={{ width: `${progressPct}%` }} />
      </div>

      {computing ? (
        <div className={styles.loadingRow}>
          <Loader2 size={17} className={styles.spin} />
          <span>Analyzing your workflow and scale...</span>
        </div>
      ) : step === 0 ? (
        <div className={styles.stepBody}>
          <h3 className={styles.questionTitle}>Which business product are you setting up?</h3>
          <div className={styles.optionGrid}>
            {BUSINESS_PRODUCTS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => selectAnswer("vertical", item.id, 1)}
                className={`${styles.optionBtn} ${
                  answers.vertical === item.id ? styles.optionBtnActive : ""
                }`}
              >
                <span className={styles.optionLabel}>{item.label}</span>
                {item.hint && <span className={styles.optionHint}>{item.hint}</span>}
              </button>
            ))}
          </div>
        </div>
      ) : step === 1 ? (
        <div className={styles.stepBody}>
          <h3 className={styles.questionTitle}>
            How many people need dashboard login access?
          </h3>
          <div className={styles.optionGrid}>
            {TEAM_SIZE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => selectAnswer("teamSize", opt.id, 2)}
                className={`${styles.optionBtn} ${
                  answers.teamSize === opt.id ? styles.optionBtnActive : ""
                }`}
              >
                <span className={styles.optionLabel}>{opt.label}</span>
                {opt.hint && <span className={styles.optionHint}>{opt.hint}</span>}
              </button>
            ))}
          </div>
          {!skipProductStep && (
            <div className={styles.navRow}>
              <button type="button" onClick={() => setStep(0)} className={styles.backBtn}>
                <ArrowLeft size={13} />
                <span>Back</span>
              </button>
            </div>
          )}
        </div>
      ) : step === 2 ? (
        <div className={styles.stepBody}>
          <h3 className={styles.questionTitle}>
            How many official WhatsApp numbers do you want connected?
          </h3>
          <div className={styles.optionGrid}>
            {(answers.vertical === "broker_os"
              ? BROKER_WHATSAPP_OPTIONS
              : [
                  { id: "1", label: "1 WhatsApp number", hint: "Single central business line (included in Basic)" },
                  { id: "2-3", label: "2 to 3 numbers", hint: "Branch lines or separate sales & desk lines" },
                  { id: "4-15", label: "4 to 15 numbers", hint: "Dedicated number per branch or agent pod" },
                  { id: "15+", label: "15+ numbers", hint: "High-volume multi-line enterprise setup" },
                ]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => selectAnswer("whatsappNumbers", opt.id, 3)}
                className={`${styles.optionBtn} ${
                  answers.whatsappNumbers === opt.id ? styles.optionBtnActive : ""
                }`}
              >
                <span className={styles.optionLabel}>{opt.label}</span>
                {opt.hint && <span className={styles.optionHint}>{opt.hint}</span>}
              </button>
            ))}
          </div>
          <div className={styles.navRow}>
            <button type="button" onClick={() => setStep(1)} className={styles.backBtn}>
              <ArrowLeft size={13} />
              <span>Back</span>
            </button>
          </div>
        </div>
      ) : step === 3 ? (
        <div className={styles.stepBody}>
          <h3 className={styles.questionTitle}>{domainQuestions.q3Title}</h3>
          <div className={styles.optionGrid}>
            {domainQuestions.q3Options.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => selectAnswer("branchCount", opt.id, 4)}
                className={`${styles.optionBtn} ${
                  answers.branchCount === opt.id ? styles.optionBtnActive : ""
                }`}
              >
                <span className={styles.optionLabel}>{opt.label}</span>
                {opt.hint && <span className={styles.optionHint}>{opt.hint}</span>}
              </button>
            ))}
          </div>
          <div className={styles.navRow}>
            <button type="button" onClick={() => setStep(2)} className={styles.backBtn}>
              <ArrowLeft size={13} />
              <span>Back</span>
            </button>
          </div>
        </div>
      ) : step === 4 ? (
        <div className={styles.stepBody}>
          <h3 className={styles.questionTitle}>{domainQuestions.q4Title}</h3>
          <div className={styles.optionGrid}>
            {domainQuestions.q4Options.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => selectAnswer("priority", opt.id, 5)}
                className={`${styles.optionBtn} ${
                  answers.priority === opt.id ? styles.optionBtnActive : ""
                }`}
              >
                <span className={styles.optionLabel}>{opt.label}</span>
                {opt.hint && <span className={styles.optionHint}>{opt.hint}</span>}
              </button>
            ))}
          </div>
          <div className={styles.navRow}>
            <button type="button" onClick={() => setStep(3)} className={styles.backBtn}>
              <ArrowLeft size={13} />
              <span>Back</span>
            </button>
          </div>
        </div>
      ) : step === 5 ? (
        <div className={styles.stepBody}>
          <h3 className={styles.questionTitle}>{domainQuestions.q5Title}</h3>
          <div className={styles.optionGrid}>
            {domainQuestions.q5Options.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => selectAnswer("automationLevel", opt.id, 6)}
                className={`${styles.optionBtn} ${
                  answers.automationLevel === opt.id ? styles.optionBtnActive : ""
                }`}
              >
                <span className={styles.optionLabel}>{opt.label}</span>
                {opt.hint && <span className={styles.optionHint}>{opt.hint}</span>}
              </button>
            ))}
          </div>
          <div className={styles.navRow}>
            <button type="button" onClick={() => setStep(4)} className={styles.backBtn}>
              <ArrowLeft size={13} />
              <span>Back</span>
            </button>
          </div>
        </div>
      ) : step === 6 ? (
        <div className={styles.stepBody}>
          <h3 className={styles.questionTitle}>{domainQuestions.q6Title}</h3>
          <div className={styles.optionGrid}>
            {domainQuestions.q6Options.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => selectAnswer("integrations", opt.id, 7)}
                className={`${styles.optionBtn} ${
                  answers.integrations === opt.id ? styles.optionBtnActive : ""
                }`}
              >
                <span className={styles.optionLabel}>{opt.label}</span>
                {opt.hint && <span className={styles.optionHint}>{opt.hint}</span>}
              </button>
            ))}
          </div>
          <div className={styles.navRow}>
            <button type="button" onClick={() => setStep(5)} className={styles.backBtn}>
              <ArrowLeft size={13} />
              <span>Back</span>
            </button>
          </div>
        </div>
      ) : (
        result && (
          <div className={styles.resultCard}>
            <div className={styles.resultTop}>
              <div>
                <div className={styles.resultVertical}>
                  {answers.vertical === "other"
                    ? "Custom Business Automation"
                    : result.verticalCatalog.displayName}
                </div>
                <h3 className={styles.resultTitle}>
                  {canSelfServe ? (
                    <>
                      Best fit: {result.catalogCard.label} (₹
                      {Number(result.catalogCard.priceInr).toLocaleString("en-IN")}/
                      {result.catalogCard.billingUnit})
                    </>
                  ) : result.confidence === "custom_required" ? (
                    "Custom setup recommended"
                  ) : result.catalogCard.priceInr !== null ? (
                    <>
                      Suggested plan: {result.catalogCard.label} (₹
                      {Number(result.catalogCard.priceInr).toLocaleString("en-IN")}/
                      {result.catalogCard.billingUnit})
                    </>
                  ) : (
                    <>Suggested setup: {result.catalogCard.label}</>
                  )}
                </h3>
                <p className={styles.resultReason}>{result.reason}</p>
              </div>
              <button type="button" onClick={resetQuiz} className={styles.backBtn}>
                Retake
              </button>
            </div>

            {result.matchedSignals && result.matchedSignals.length > 0 && (
              <ul className={styles.signalList}>
                {result.matchedSignals.map((sig, i) => (
                  <li key={i}>
                    <Check size={13} strokeWidth={2.5} className={styles.signalIcon} />
                    <span>{sig}</span>
                  </li>
                ))}
              </ul>
            )}

            {canSelfServe ? (
              <div className={styles.resultActions}>
                {onSelectRecommendation ? (
                  <button
                    type="button"
                    onClick={() =>
                      onSelectRecommendation(result.vertical, result.recommendedPlanId)
                    }
                    className={styles.primaryQuizBtn}
                  >
                    <span>Select {result.catalogCard.label} Plan</span>
                    <ArrowRight size={15} />
                  </button>
                ) : (
                  <Link
                    href={`/signup?vertical=${encodeURIComponent(
                      result.vertical
                    )}&plan=${encodeURIComponent(result.recommendedPlanId)}`}
                    className={styles.primaryQuizBtn}
                  >
                    <span>Continue with {result.catalogCard.label}</span>
                    <ArrowRight size={15} />
                  </Link>
                )}
              </div>
            ) : leadSaved ? (
              <div className={styles.savedNotice}>
                <CheckCircle2 size={16} />
                <span>
                  Your answers and configuration summary have been sent to our engineering desk. We
                  will reach out shortly.
                </span>
              </div>
            ) : (
              <form onSubmit={handleSaveQuizLead} className={styles.salesForm}>
                <div className={styles.salesHint}>
                  {result.confidence === "custom_required"
                    ? "Because your requirements need tailored scoping, leave your contact details and our engineering team will prepare the right plan."
                    : "This product is onboarding directly with our team. Leave your details to activate this exact configuration."}
                </div>
                <div className={styles.salesGrid}>
                  <input
                    type="text"
                    required
                    value={leadName}
                    onChange={(e) => setLeadName(e.target.value)}
                    placeholder="Your Name"
                    className={styles.salesInput}
                  />
                  <input
                    type="tel"
                    value={leadPhone}
                    onChange={(e) => setLeadPhone(e.target.value)}
                    placeholder="WhatsApp Number (+91...)"
                    className={styles.salesInput}
                  />
                  <input
                    type="email"
                    value={leadEmail}
                    onChange={(e) => setLeadEmail(e.target.value)}
                    placeholder="Work Email"
                    className={styles.salesInput}
                  />
                  {!embeddedMode && (
                    <input
                      type="text"
                      value={leadBusiness}
                      onChange={(e) => setLeadBusiness(e.target.value)}
                      placeholder="Business Name"
                      className={styles.salesInput}
                    />
                  )}
                </div>
                {leadError && <div className={styles.errorText}>{leadError}</div>}
                <button type="submit" disabled={submittingLead} className={styles.primaryQuizBtn}>
                  {submittingLead ? (
                    <>
                      <Loader2 size={15} className={styles.spin} />
                      <span>Submitting...</span>
                    </>
                  ) : (
                    <>
                      <MessageSquare size={15} />
                      <span>Talk to Sales with My Answers</span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        )
      )}
    </div>
  );
}
