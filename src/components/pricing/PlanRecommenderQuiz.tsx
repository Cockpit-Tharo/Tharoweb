"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  MessageSquare,
  Sparkles,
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
  embeddedMode?: boolean;
  onSelectRecommendation?: (vertical: string, planId: string) => void;
}

const BUSINESS_TYPES = [
  { id: "salon", label: "Salon & Luxury Spa", badge: "Self-Serve Live" },
  { id: "wedding", label: "Wedding & Event Planning", badge: "Talk to Sales" },
  { id: "dental", label: "Dental & Specialty Clinic", badge: "Talk to Sales" },
  { id: "broker_os", label: "Real Estate Brokerage", badge: "Talk to Sales" },
  { id: "developer_os", label: "Real Estate Developer", badge: "Talk to Sales" },
] as const;

const PRIORITIES = [
  { id: "bookings", label: "Bookings, Reminders & No-Show Reduction" },
  { id: "pos_billing", label: "POS Billing, Packages & Automated Invoices" },
  { id: "pipo_broadcasts", label: "WhatsApp Broadcasts & Pipo Voice AI" },
  { id: "multi_branch", label: "Multi-Branch Analytics & ERP Control" },
] as const;

function localFallbackRecommendation(answers: {
  vertical: string;
  branchCount: string;
  teamSize: string;
  priority: string;
}): PlanQuizRecommendation {
  const catalog =
    STATIC_VERTICAL_CATALOGS.find((c) => c.vertical === answers.vertical) ||
    STATIC_VERTICAL_CATALOGS[0];

  let planId = catalog.plans[0].id;
  let reason = "Tailored to your operational setup.";

  if (catalog.vertical === "salon") {
    if (answers.branchCount === "16+") {
      planId = "custom";
      reason =
        "Your 16+ branch footprint is best served by a custom multi-region architecture and ERP sync.";
    } else if (
      answers.branchCount === "4-15" ||
      answers.teamSize === "20+" ||
      answers.priority === "multi_branch"
    ) {
      planId = "ultra";
      reason =
        "Ultra unlocks 4–15 branches, cross-branch package roaming, stock transfers, and 6,000 Pipo AI credits.";
    } else if (
      answers.branchCount === "2-3" ||
      answers.teamSize === "6-20" ||
      answers.priority === "pos_billing" ||
      answers.priority === "pipo_broadcasts"
    ) {
      planId = "pro";
      reason =
        "Pro supports up to 3 branches, gift cards/packages, WhatsApp broadcasts, and Pipo voice automation.";
    } else {
      planId = "basic";
      reason =
        "Basic gives a single-branch salon complete chair bookings, POS billing, and WhatsApp reminders.";
    }
  } else if (catalog.vertical === "wedding") {
    planId = answers.branchCount === "1" ? "single_event" : "agency_pack";
    reason =
      planId === "agency_pack"
        ? "Our sales team will scope a multi-wedding Planner Agency Pass for your hospitality desk."
        : "Our sales team will configure a dedicated Single Celebration suite for your upcoming wedding.";
  } else {
    reason = `${catalog.displayName} is onboarding via our sales and engineering desk: let us configure it for your team.`;
  }

  const card = catalog.plans.find((p) => p.id === planId) || catalog.plans[0];
  return {
    vertical: catalog.vertical,
    launchStatus: catalog.launchStatus,
    recommendedPlanId: card.id,
    reason,
    catalogCard: card,
    verticalCatalog: catalog,
  };
}

export default function PlanRecommenderQuiz({
  initialVertical = "salon",
  embeddedMode = false,
  onSelectRecommendation,
}: PlanRecommenderQuizProps) {
  const [step, setStep] = useState<number>(1);
  const [vertical, setVertical] = useState<string>(initialVertical || "salon");
  const [branchCount, setBranchCount] = useState<string>("1");
  const [teamSize, setTeamSize] = useState<string>("1-5");
  const [priority, setPriority] = useState<string>("bookings");

  const [computing, setComputing] = useState(false);
  const [result, setResult] = useState<PlanQuizRecommendation | null>(null);

  // Inline Talk to Sales state when result is coming_soon or custom
  const [leadName, setLeadName] = useState("");
  const [leadPhone, setLeadPhone] = useState("");
  const [leadEmail, setLeadEmail] = useState("");
  const [leadBusiness, setLeadBusiness] = useState("");
  const [submittingLead, setSubmittingLead] = useState(false);
  const [leadSaved, setLeadSaved] = useState(false);
  const [leadError, setLeadError] = useState<string | null>(null);

  const scaleOptions =
    vertical === "wedding"
      ? [
          { id: "1", label: "1 Celebration / Wedding" },
          { id: "2-10", label: "2–10 Events per Year" },
          { id: "10+", label: "10+ Multi-Event Agency" },
        ]
      : [
          { id: "1", label: "1 Branch / Location" },
          { id: "2-3", label: "2–3 Branches" },
          { id: "4-15", label: "4–15 Branches" },
          { id: "16+", label: "16+ Branches / Group" },
        ];

  const handleFinishQuiz = async (chosenPriority: string) => {
    setPriority(chosenPriority);
    setComputing(true);
    setLeadSaved(false);
    setLeadError(null);
    const payload = { vertical, branchCount, teamSize, priority: chosenPriority };
    try {
      const apiRes = await recommendSaasPlan(payload);
      setResult(apiRes);
    } catch {
      setResult(localFallbackRecommendation(payload));
    } finally {
      setComputing(false);
      setStep(5);
    }
  };

  const handleSaveQuizLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!result || submittingLead) return;
    if (!leadPhone.trim() && !leadEmail.trim()) {
      setLeadError("Please enter a phone number or email address.");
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
        branchCount,
        teamSize,
        recommendedPlanId: result.recommendedPlanId,
        quizAnswers: { vertical, branchCount, teamSize, priority },
        message: `Plan Quiz Recommendation: ${result.verticalCatalog.displayName} (${result.catalogCard.label})`,
      });
      setLeadSaved(true);
    } catch (err: unknown) {
      setLeadError(err instanceof Error ? err.message : "Could not submit your request.");
    } finally {
      setSubmittingLead(false);
    }
  };

  const resetQuiz = () => {
    setStep(1);
    setResult(null);
    setLeadSaved(false);
    setLeadError(null);
  };

  return (
    <div className={styles.quizShell}>
      <div className={styles.quizHeader}>
        <div className={styles.quizEyebrow}>
          <Sparkles size={14} />
          <span>30-Second Plan Finder</span>
        </div>
        <div className={styles.quizProgress}>
          {step <= 4 ? `Question ${step} of 4` : "Your Recommended Setup"}
        </div>
      </div>

      {computing ? (
        <div className={styles.loadingRow}>
          <Loader2 size={18} className={styles.spin} />
          <span>Matching the ideal workspace setup...</span>
        </div>
      ) : step === 1 ? (
        <div className={styles.stepBody}>
          <h3 className={styles.questionTitle}>1. What type of business do you run?</h3>
          <div className={styles.optionGrid}>
            {BUSINESS_TYPES.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setVertical(item.id);
                  setBranchCount(item.id === "wedding" ? "1" : "1");
                  setStep(2);
                }}
                className={`${styles.optionBtn} ${
                  vertical === item.id ? styles.optionBtnActive : ""
                }`}
              >
                <span className={styles.optionLabel}>{item.label}</span>
                <span className={styles.optionMeta}>{item.badge}</span>
              </button>
            ))}
          </div>
        </div>
      ) : step === 2 ? (
        <div className={styles.stepBody}>
          <h3 className={styles.questionTitle}>
            {vertical === "wedding"
              ? "2. How many celebrations do you manage?"
              : "2. How many branches or locations do you operate?"}
          </h3>
          <div className={styles.optionGrid}>
            {scaleOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setBranchCount(opt.id);
                  setStep(3);
                }}
                className={`${styles.optionBtn} ${
                  branchCount === opt.id ? styles.optionBtnActive : ""
                }`}
              >
                <span className={styles.optionLabel}>{opt.label}</span>
              </button>
            ))}
          </div>
          <div className={styles.navRow}>
            <button type="button" onClick={() => setStep(1)} className={styles.backBtn}>
              <ArrowLeft size={14} />
              <span>Back</span>
            </button>
          </div>
        </div>
      ) : step === 3 ? (
        <div className={styles.stepBody}>
          <h3 className={styles.questionTitle}>
            3. How many team members need WhatsApp &amp; Dashboard access?
          </h3>
          <div className={styles.optionGrid}>
            {[
              { id: "1-5", label: "1–5 Team Members" },
              { id: "6-20", label: "6–20 Team Members" },
              { id: "20+", label: "20+ Team Members" },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setTeamSize(opt.id);
                  setStep(4);
                }}
                className={`${styles.optionBtn} ${
                  teamSize === opt.id ? styles.optionBtnActive : ""
                }`}
              >
                <span className={styles.optionLabel}>{opt.label}</span>
              </button>
            ))}
          </div>
          <div className={styles.navRow}>
            <button type="button" onClick={() => setStep(2)} className={styles.backBtn}>
              <ArrowLeft size={14} />
              <span>Back</span>
            </button>
          </div>
        </div>
      ) : step === 4 ? (
        <div className={styles.stepBody}>
          <h3 className={styles.questionTitle}>4. What is your top priority right now?</h3>
          <div className={styles.optionGrid}>
            {PRIORITIES.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => void handleFinishQuiz(opt.id)}
                className={`${styles.optionBtn} ${
                  priority === opt.id ? styles.optionBtnActive : ""
                }`}
              >
                <span className={styles.optionLabel}>{opt.label}</span>
              </button>
            ))}
          </div>
          <div className={styles.navRow}>
            <button type="button" onClick={() => setStep(3)} className={styles.backBtn}>
              <ArrowLeft size={14} />
              <span>Back</span>
            </button>
          </div>
        </div>
      ) : (
        result && (
          <div className={styles.resultCard}>
            <div className={styles.resultTop}>
              <div>
                <div className={styles.resultVertical}>{result.verticalCatalog.displayName}</div>
                <h3 className={styles.resultTitle}>
                  Recommended: {result.catalogCard.label}
                  {result.launchStatus === "live" && result.catalogCard.priceInr !== null
                    ? ` · ₹${result.catalogCard.priceInr.toLocaleString("en-IN")}/mo`
                    : ""}
                </h3>
                <p className={styles.resultReason}>{result.reason}</p>
              </div>
              <button type="button" onClick={resetQuiz} className={styles.backBtn}>
                Retake
              </button>
            </div>

            {result.launchStatus === "live" && result.catalogCard.priceInr !== null ? (
              <div className={styles.resultActions}>
                {onSelectRecommendation ? (
                  <button
                    type="button"
                    onClick={() =>
                      onSelectRecommendation(result.vertical, result.recommendedPlanId)
                    }
                    className="btn-primary"
                  >
                    <span>Select {result.catalogCard.label} Plan</span>
                    <ArrowRight size={15} />
                  </button>
                ) : (
                  <Link
                    href={`/signup?vertical=${encodeURIComponent(
                      result.vertical
                    )}&plan=${encodeURIComponent(result.recommendedPlanId)}`}
                    className="btn-primary"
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
                  Thanks! Our sales &amp; onboarding team received your requirements and will reach
                  out shortly.
                </span>
              </div>
            ) : (
              <form onSubmit={handleSaveQuizLead} className={styles.salesForm}>
                <div className={styles.salesHint}>
                  Leave your details and our team will share a custom walkthrough and commercial
                  plan for your business.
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
                      placeholder="Business / Brand Name"
                      className={styles.salesInput}
                    />
                  )}
                </div>
                {leadError && <div className={styles.errorText}>{leadError}</div>}
                <button type="submit" disabled={submittingLead} className="btn-primary">
                  {submittingLead ? (
                    <>
                      <Loader2 size={15} className={styles.spin} />
                      <span>Submitting...</span>
                    </>
                  ) : (
                    <>
                      <MessageSquare size={15} />
                      <span>Talk to Sales</span>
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
