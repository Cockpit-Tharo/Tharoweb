"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  CreditCard,
  Home,
  Loader2,
  MessageSquare,
  Scissors,
  ShieldAlert,
  Stethoscope,
  Tag,
} from "lucide-react";
import styles from "@/components/auth/AuthFlow.module.css";
import OnboardingStepper from "@/components/auth/OnboardingStepper";
import PlanRecommenderQuiz from "@/components/pricing/PlanRecommenderQuiz";
import { STATIC_VERTICAL_CATALOGS } from "@/data/pricing";
import {
  CanonicalVerticalKey,
  CoreCheckoutStatusResponse,
  CoreWorkspaceSummary,
  SaasCouponPreview,
  SaasPlanTier,
  VerticalCatalogDefinition,
  completeDevSaasOrder,
  createSaasCheckoutOrder,
  fetchSaasPlans,
  getSaasCheckoutStatus,
  getWorkspaces,
  mapSectorSlugToCoreVertical,
  resolveVerticalDestinationUrl,
  submitPublicWebsiteLead,
  switchWorkspace,
  tryRefreshSession,
  validateSaasCoupon,
} from "@/lib/tharoCoreClient";
import { openCashfreeCheckout } from "@/lib/cashfreeClient";

const PENDING_COUPON_STORAGE_KEY = "tharo_pending_coupon";

function resolveInitialPlan(raw: string | null): string {
  const p = String(raw || "").trim().toLowerCase();
  if (p === "basic" || p === "starter") return "basic";
  if (p === "ultra" || p === "enterprise") return "ultra";
  if (p === "custom") return "custom";
  if (p === "single_event" || p === "agency_pack") return p;
  return "pro";
}

function getVerticalIcon(vertical: string) {
  switch (vertical) {
    case "salon":
      return Scissors;
    case "wedding":
      return Calendar;
    case "dental":
      return Stethoscope;
    case "broker_os":
      return Home;
    case "developer_os":
    default:
      return Building2;
  }
}

function sanitizeCopy(text?: string | null): string {
  if (!text) return "";
  return text.replace(/\s*[\u2014\u2013]\s*/g, ": ");
}

function OnboardingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const prefersReducedMotion = useReducedMotion();

  const orderIdParam = searchParams.get("orderId") || "";
  const verticalParam = searchParams.get("vertical") || searchParams.get("sector") || "";
  const planParam = searchParams.get("plan") || "";
  const couponParam = (searchParams.get("coupon") || "").trim().toUpperCase();
  const lockedParam = searchParams.get("locked") === "1";

  const [industryUnlocked, setIndustryUnlocked] = useState(false);
  const isVerticalLocked = Boolean(lockedParam && verticalParam && !industryUnlocked);

  const [checkingAuth, setCheckingAuth] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [existingWorkspaces, setExistingWorkspaces] = useState<CoreWorkspaceSummary[]>([]);

  const [catalogs, setCatalogs] = useState<VerticalCatalogDefinition[]>(STATIC_VERTICAL_CATALOGS);
  const [cashfreeConfigured, setCashfreeConfigured] = useState<boolean>(true);
  const [selectionMode, setSelectionMode] = useState<"direct" | "quiz">("direct");

  const [workspaceName, setWorkspaceName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [vertical, setVertical] = useState<string>(
    verticalParam ? mapSectorSlugToCoreVertical(verticalParam) : "salon"
  );
  const [planTier, setPlanTier] = useState<string>(resolveInitialPlan(planParam));

  const [pendingCouponCode, setPendingCouponCode] = useState<string>("");
  const [couponOpen, setCouponOpen] = useState(false);
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<SaasCouponPreview | null>(null);
  const [couponValidating, setCouponValidating] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [leadSubmitted, setLeadSubmitted] = useState(false);
  const [orderStatus, setOrderStatus] = useState<CoreCheckoutStatusResponse | null>(null);
  const [readyWorkspaceUrl, setReadyWorkspaceUrl] = useState<string | null>(null);
  const [readyTenantId, setReadyTenantId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [token, plansRes] = await Promise.all([
          tryRefreshSession(),
          fetchSaasPlans().catch(() => null),
        ]);
        if (!active) return;
        if (plansRes?.allVerticals && plansRes.allVerticals.length > 0) {
          setCatalogs(plansRes.allVerticals);
        }
        if (typeof plansRes?.cashfreeConfigured === "boolean") {
          setCashfreeConfigured(plansRes.cashfreeConfigured);
        }
        if (!token) {
          setIsAuthenticated(false);
          return;
        }
        const ws = await getWorkspaces();
        if (!active) return;
        setIsAuthenticated(true);
        setExistingWorkspaces(ws.activeWorkspaces || []);
      } catch {
        if (active) setIsAuthenticated(false);
      } finally {
        if (active) setCheckingAuth(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!orderIdParam || !isAuthenticated) return;
    let active = true;

    const poll = async () => {
      try {
        const statusRes = await getSaasCheckoutStatus(orderIdParam);
        if (!active) return;
        setOrderStatus(statusRes);

        if (statusRes.status === "paid" && statusRes.workspace?.tenantId) {
          await switchWorkspace(statusRes.workspace.tenantId);
          if (!active) return;
          setReadyTenantId(statusRes.workspace.tenantId);
          setReadyWorkspaceUrl(
            resolveVerticalDestinationUrl(
              statusRes.workspace.vertical,
              statusRes.workspace.hostUrl,
              "/"
            )
          );
        } else if (statusRes.status === "failed") {
          setErrorMsg("Payment was not completed. Please retry checkout below.");
        }
      } catch (err: unknown) {
        if (active) {
          setErrorMsg(err instanceof Error ? err.message : "Unable to check checkout status.");
        }
      }
    };

    void poll();
    const timer = setInterval(() => {
      void poll();
    }, 3500);

    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [orderIdParam, isAuthenticated]);

  const activeCatalog =
    catalogs.find((c) => c.vertical === vertical) || catalogs[0];
  const isComingSoon =
    activeCatalog.launchStatus === "coming_soon" || activeCatalog.vertical !== "salon";
  const selectedPlan =
    activeCatalog.plans.find((p) => p.id === planTier) || activeCatalog.plans[0];
  const isSalesOnly = isComingSoon || selectedPlan?.priceInr === null;

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (couponParam) {
      window.sessionStorage.setItem(PENDING_COUPON_STORAGE_KEY, couponParam);
      setPendingCouponCode(couponParam);
      setCouponInput(couponParam);
      setCouponOpen(true);
      return;
    }
    const stored = (window.sessionStorage.getItem(PENDING_COUPON_STORAGE_KEY) || "")
      .trim()
      .toUpperCase();
    if (stored) {
      setPendingCouponCode(stored);
      setCouponInput(stored);
      setCouponOpen(true);
    }
  }, [couponParam]);

  const validateCouponCode = async (rawCode: string, targetVertical: string, targetPlan: string) => {
    const clean = rawCode.trim().replace(/\s+/g, "").toUpperCase();
    if (!clean) {
      setAppliedCoupon(null);
      setCouponError(null);
      return;
    }
    setCouponValidating(true);
    setCouponError(null);
    try {
      const res = await validateSaasCoupon({
        code: clean,
        orderType: "new_workspace",
        vertical: targetVertical,
        planTier: targetPlan,
      });
      setAppliedCoupon(res.coupon);
      setCouponInput(res.coupon.code);
      setPendingCouponCode(res.coupon.code);
      if (typeof window !== "undefined") {
        window.sessionStorage.setItem(PENDING_COUPON_STORAGE_KEY, res.coupon.code);
      }
    } catch (err: unknown) {
      setAppliedCoupon(null);
      setCouponError(err instanceof Error ? err.message : "Coupon code could not be applied.");
    } finally {
      setCouponValidating(false);
    }
  };

  useEffect(() => {
    if (!isAuthenticated || isSalesOnly || !pendingCouponCode) return;
    void validateCouponCode(pendingCouponCode, activeCatalog.vertical, selectedPlan.id);
    // Re-validate automatically after sign-in or whenever plan/vertical changes
  }, [isAuthenticated, isSalesOnly, pendingCouponCode, activeCatalog.vertical, selectedPlan.id]);

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponInput("");
    setPendingCouponCode("");
    setCouponError(null);
    if (typeof window !== "undefined") {
      window.sessionStorage.removeItem(PENDING_COUPON_STORAGE_KEY);
    }
  };

  const handleSaveActivationOrSalesLead = async (
    source: "waitlist" | "custom_quote" | "billing_fallback"
  ) => {
    setErrorMsg(null);
    setIsSubmitting(true);
    try {
      await submitPublicWebsiteLead({
        source,
        businessName: workspaceName.trim() || undefined,
        phone: contactPhone.trim() || undefined,
        vertical: activeCatalog.vertical,
        recommendedPlanId: selectedPlan.id,
        message: `Onboarding request (${source}) for ${workspaceName.trim() || "New Business"}: ${activeCatalog.displayName} (${selectedPlan.label}).`,
      });
      setLeadSubmitted(true);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Unable to submit request right now.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspaceName.trim() || isSubmitting) return;

    if (isSalesOnly) {
      await handleSaveActivationOrSalesLead(isComingSoon ? "waitlist" : "custom_quote");
      return;
    }

    if (!isSalesOnly && !acceptedTerms) {
      setErrorMsg("Please accept the Terms of Service, Privacy Policy, and Refunds Policy to continue.");
      return;
    }

    setErrorMsg(null);
    setIsSubmitting(true);

    try {
      const res = await createSaasCheckoutOrder({
        workspaceName: workspaceName.trim(),
        vertical: activeCatalog.vertical as CanonicalVerticalKey,
        planTier: selectedPlan.id as SaasPlanTier,
        ...(appliedCoupon ? { couponCode: appliedCoupon.code } : {}),
        termsAccepted: true,
        termsVersion: "2027-01-02",
        returnUrl: `${window.location.origin}/onboarding`,
      });

      if (res.freeActivation) {
        if (typeof window !== "undefined") {
          window.sessionStorage.removeItem(PENDING_COUPON_STORAGE_KEY);
        }
        router.replace(`/onboarding?orderId=${encodeURIComponent(res.orderId)}`);
        return;
      }

      if (res.simulated) {
        await completeDevSaasOrder(res.orderId);
        router.replace(`/onboarding?orderId=${encodeURIComponent(res.orderId)}`);
        return;
      }

      if (res.paymentSessionId) {
        const outcome = await openCashfreeCheckout({
          paymentSessionId: res.paymentSessionId,
          environment: res.environment || "sandbox",
          redirectTarget: "_modal",
        });

        if (outcome.outcome === "error") {
          setErrorMsg(outcome.message || "Payment was not completed.");
          return;
        }
        if (outcome.outcome === "dismissed") {
          setErrorMsg("Payment was not completed. Click Pay & Launch to try again.");
          return;
        }
        if (outcome.outcome === "completed") {
          router.replace(`/onboarding?orderId=${encodeURIComponent(res.orderId)}`);
          return;
        }
        return;
      }

      if (res.checkoutUrl) {
        const target = new URL(res.checkoutUrl, window.location.origin);
        if (target.origin !== window.location.origin || target.pathname !== window.location.pathname) {
          window.location.href = res.checkoutUrl;
          return;
        }
        router.push(`${target.pathname}${target.search}`);
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Unable to create payment order right now. Please try again.";
      if (msg.toLowerCase().includes("not configured") || msg.toLowerCase().includes("unconfigured")) {
        setCashfreeConfigured(false);
      }
      setErrorMsg(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (checkingAuth) {
    return (
      <section className={styles.pageSection}>
        <div className={`${styles.flowShell} ${styles.narrowShell}`}>
          <div className={styles.card}>
            <div className={styles.loadingCenter}>
              <Loader2 size={16} className={styles.spin} />
              <span>Loading setup...</span>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (!isAuthenticated) {
    const qs = new URLSearchParams();
    const nextPath = pendingCouponCode
      ? `/onboarding?coupon=${encodeURIComponent(pendingCouponCode)}`
      : "/onboarding";
    qs.set("next", nextPath);
    if (verticalParam) qs.set("vertical", verticalParam);
    if (planParam) qs.set("plan", planParam);
    if (lockedParam) qs.set("locked", "1");
    if (pendingCouponCode) qs.set("coupon", pendingCouponCode);

    return (
      <section className={styles.pageSection}>
        <div className={styles.editorialGrid}>
          <aside className={styles.mediaPanel}>
            <Image
              src="/images/auth-reception.jpg"
              alt="Minimalist modern reception desk"
              fill
              priority
              sizes="(max-width: 900px) 100vw, 440px"
              className={styles.mediaImg}
            />
            <div className={styles.mediaScrim} aria-hidden="true" />
            <div className={styles.mediaOverlay}>
              <p className={styles.mediaCaption}>Save your setup under one login.</p>
            </div>
          </aside>

          <div className={styles.formPanel}>
            <div className={styles.headerBlock}>
              <span className={styles.stepLabel}>Step 1 of 3</span>
              <h1 className={styles.pageTitle}>
                Create your <em className={styles.titleItalic}>account first.</em>
              </h1>
              <p className={styles.pageSubtitle}>
                Sign in or register before choosing your plan and connecting WhatsApp.
              </p>
              {pendingCouponCode && (
                <p className={styles.rowMeta} style={{ marginTop: "0.45rem" }}>
                  Code <strong>{pendingCouponCode}</strong> will apply after sign-in.
                </p>
              )}
            </div>
            <Link href={`/signup?${qs.toString()}`} className={styles.primarySubmit}>
              <span>Create account</span>
              <ArrowRight size={15} />
            </Link>
            <Link href={`/login?${qs.toString()}`} className={styles.secondaryBtn}>
              <span>Sign in</span>
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const showSummaryColumn = !leadSubmitted && !orderIdParam && selectionMode === "direct";

  return (
    <section className={styles.pageSection}>
      <div className={styles.flowShell}>
        <OnboardingStepper currentStep={readyTenantId ? 3 : 2} />

        {existingWorkspaces.length > 0 && !orderIdParam && (
          <div className={styles.alertInfo}>
            <div className={styles.cardHeader}>
              <div>
                <strong>{existingWorkspaces.length} active workspace(s)</strong>
                <div className={styles.rowMeta}>
                  Skip ahead to connect a WhatsApp number to an existing workspace.
                </div>
              </div>
              <Link href="/connect-whatsapp" className={styles.smallPrimaryBtn}>
                <MessageSquare size={13} />
                <span>Connect WhatsApp</span>
              </Link>
            </div>
          </div>
        )}

        <div className={showSummaryColumn ? styles.studioSplit : ""}>
          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <div className={styles.headerBlock}>
                <span className={styles.stepLabel}>
                  {readyTenantId
                    ? "Provisioned"
                    : orderIdParam
                    ? "Verifying"
                    : "Step 2 of 3"}
                </span>
                <h1 className={styles.pageTitle}>
                  {readyTenantId ? (
                    <>
                      Workspace <em className={styles.titleItalic}>ready.</em>
                    </>
                  ) : orderIdParam ? (
                    <>
                      Confirming <em className={styles.titleItalic}>payment.</em>
                    </>
                  ) : (
                    <>
                      Choose your <em className={styles.titleItalic}>plan.</em>
                    </>
                  )}
                </h1>
              </div>
              <Link href="/signup" className={styles.outlineBtn}>
                <ArrowLeft size={13} />
                <span>Back</span>
              </Link>
            </div>

            {errorMsg && (
              <div role="alert" className={styles.alertError}>
                <ShieldAlert size={15} style={{ flexShrink: 0, marginTop: "2px" }} />
                <span>{errorMsg}</span>
              </div>
            )}

            {leadSubmitted ? (
              <div className={styles.listStack}>
                <div className={styles.alertSuccess}>
                  <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: "2px" }} />
                  <div>
                    <strong>Request received.</strong> We saved your setup for{" "}
                    <strong>{workspaceName}</strong> ({activeCatalog.displayName} &middot;{" "}
                    {selectedPlan.label}).
                  </div>
                </div>
                <Link href="/contact" className={styles.secondaryBtn}>
                  <span>Message us on WhatsApp</span>
                  <ArrowRight size={14} />
                </Link>
              </div>
            ) : orderIdParam ? (
              readyTenantId ? (
                <div className={styles.listStack}>
                  <div className={styles.alertSuccess}>
                    <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: "2px" }} />
                    <span>
                      <strong>{orderStatus?.workspace?.name || "Your workspace"}</strong> is active.
                    </span>
                  </div>
                  <Link
                    href={`/connect-whatsapp?tenantId=${encodeURIComponent(readyTenantId)}`}
                    className={styles.primarySubmit}
                  >
                    <span>Connect WhatsApp</span>
                    <ArrowRight size={15} />
                  </Link>
                  {readyWorkspaceUrl && (
                    <a href={readyWorkspaceUrl} className={styles.secondaryBtn}>
                      <span>Skip for now: Open dashboard</span>
                    </a>
                  )}
                </div>
              ) : (
                <div className={styles.loadingCenter}>
                  <Loader2 size={16} className={styles.spin} />
                  <span>
                    Verifying order <strong>{orderIdParam}</strong> (
                    {orderStatus?.status || "pending"})...
                  </span>
                </div>
              )
            ) : (
              <>
                <div className={styles.modeTabs} role="tablist" aria-label="Selection method">
                  {(["direct", "quiz"] as const).map((mode) => {
                    const active = selectionMode === mode;
                    return (
                      <button
                        key={mode}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setSelectionMode(mode)}
                        className={`${styles.modeTab} ${active ? styles.modeTabActive : ""}`}
                      >
                        {active && (
                          <motion.span
                            layoutId="onboardingModeIndicator"
                            transition={{ type: "spring", duration: 0.28, bounce: 0 }}
                            className={styles.modeTabIndicator}
                          />
                        )}
                        <span>{mode === "direct" ? "Choose directly" : "Help me choose"}</span>
                      </button>
                    );
                  })}
                </div>

                <AnimatePresence mode="wait" initial={false}>
                  {selectionMode === "quiz" ? (
                    <motion.div
                      key="quiz"
                      initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
                      animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                    >
                      <PlanRecommenderQuiz
                        initialVertical={vertical}
                        lockedVertical={isVerticalLocked ? activeCatalog.vertical : undefined}
                        embeddedMode
                        onSelectRecommendation={(recVertical, recPlanId) => {
                          setVertical(recVertical);
                          setPlanTier(recPlanId);
                          setSelectionMode("direct");
                          setLeadSubmitted(false);
                          setErrorMsg(null);
                        }}
                      />
                    </motion.div>
                  ) : (
                    <motion.form
                      key="direct"
                      id="onboarding-checkout-form"
                      onSubmit={handleCheckout}
                      initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
                      animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                      className={styles.form}
                    >
                      <div className={styles.fieldGroup}>
                        <label htmlFor="ws-name" className={styles.label}>
                          Business name
                        </label>
                        <input
                          id="ws-name"
                          type="text"
                          required
                          minLength={2}
                          maxLength={100}
                          placeholder="Aura Luxury Salon"
                          value={workspaceName}
                          onChange={(e) => setWorkspaceName(e.target.value)}
                          className={styles.input}
                        />
                      </div>

                      <div className={styles.fieldGroup}>
                        <span className={styles.label}>Industry</span>
                        {isVerticalLocked ? (
                          <div className={`${styles.choiceCard} ${styles.choiceCardSelected}`}>
                            <div className={styles.choiceTopRow}>
                              <span className={styles.choiceIconTitle}>
                                {(() => {
                                  const LockedIcon = getVerticalIcon(activeCatalog.vertical);
                                  return <LockedIcon size={14} className={styles.choiceIcon} />;
                                })()}
                                <span className={styles.choiceTitle}>{activeCatalog.displayName}</span>
                              </span>
                              <button
                                type="button"
                                onClick={() => setIndustryUnlocked(true)}
                                className={styles.choiceTag}
                                style={{ cursor: "pointer" }}
                              >
                                Switch
                              </button>
                            </div>
                            <span className={styles.choiceDesc}>
                              Pre-selected for your workspace. Complete your {activeCatalog.shortName} plan below.
                            </span>
                          </div>
                        ) : (
                          <div className={styles.verticalGrid}>
                            {catalogs.map((v) => {
                              const selected = activeCatalog.vertical === v.vertical;
                              const Icon = getVerticalIcon(v.vertical);
                              return (
                                <button
                                  key={v.vertical}
                                  type="button"
                                  onClick={() => {
                                    setVertical(v.vertical);
                                    const defaultPlan =
                                      v.plans.find((p) => p.popular)?.id || v.plans[0]?.id || "pro";
                                    setPlanTier(defaultPlan);
                                    setLeadSubmitted(false);
                                    setErrorMsg(null);
                                  }}
                                  className={`${styles.choiceCard} ${
                                    selected ? styles.choiceCardSelected : ""
                                  }`}
                                >
                                  <div className={styles.choiceTopRow}>
                                    <span className={styles.choiceIconTitle}>
                                      <Icon size={14} className={styles.choiceIcon} />
                                      <span className={styles.choiceTitle}>{v.shortName}</span>
                                    </span>
                                    <span className={styles.choiceTag}>
                                      {v.launchStatus === "live" ? "Live" : "Sales"}
                                    </span>
                                  </div>
                                  <span className={styles.choiceDesc}>{sanitizeCopy(v.headline)}</span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {!isComingSoon ? (
                        <div className={styles.fieldGroup}>
                          <span className={styles.label}>Plan</span>
                          <div className={styles.planGrid}>
                            {activeCatalog.plans.map((p) => {
                              const selected = selectedPlan.id === p.id;
                              return (
                                <button
                                  key={p.id}
                                  type="button"
                                  onClick={() => setPlanTier(p.id)}
                                  className={`${styles.planCard} ${
                                    selected ? styles.planCardSelected : ""
                                  }`}
                                >
                                  <div className={styles.choiceTopRow}>
                                    <span className={styles.choiceTitle}>{p.label}</span>
                                    {p.popular && (
                                      <span className={styles.choiceTag}>Popular</span>
                                    )}
                                  </div>
                                  <div className={styles.planPrice}>
                                    {p.priceInr !== null ? (
                                      <>
                                        ₹{Number(p.priceInr).toLocaleString("en-IN")}
                                        <span className={styles.planPeriod}>/{p.billingUnit}</span>
                                      </>
                                    ) : (
                                      <span>Custom</span>
                                    )}
                                  </div>
                                  <span className={styles.planSpecs}>{p.tagline}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ) : (
                        <div className={styles.fieldGroup}>
                          <label htmlFor="sales-phone" className={styles.label}>
                            Phone for onboarding callback{" "}
                            <span className={styles.labelMuted}>(optional)</span>
                          </label>
                          <input
                            id="sales-phone"
                            type="tel"
                            placeholder="+91 98200 12345"
                            value={contactPhone}
                            onChange={(e) => setContactPhone(e.target.value)}
                            className={styles.input}
                          />
                        </div>
                      )}

                      {!isSalesOnly && !cashfreeConfigured && (
                        <div className={styles.alertInfo}>
                          <span>
                            Online checkout is finalizing setup. Leave your number to request
                            priority activation for <strong>{selectedPlan.label}</strong>.
                          </span>
                          <input
                            type="tel"
                            placeholder="WhatsApp number (optional)"
                            value={contactPhone}
                            onChange={(e) => setContactPhone(e.target.value)}
                            className={styles.input}
                          />
                        </div>
                      )}
                    </motion.form>
                  )}
                </AnimatePresence>
              </>
            )}
          </div>

          {showSummaryColumn && (
            <aside className={styles.summaryPanel} aria-label="Order summary">
              <div>
                <div className={styles.summaryKicker}>{activeCatalog.displayName}</div>
                <div className={styles.summaryWorkspaceName}>
                  {workspaceName.trim() || "New Workspace"}
                </div>
              </div>

              <div className={styles.summaryPlanRow}>
                <span className={styles.summaryPlanLabel}>{selectedPlan.label}</span>
                <span className={styles.summaryPlanPrice}>
                  {!isSalesOnly && selectedPlan.priceInr !== null ? (
                    <>
                      ₹{Number(selectedPlan.priceInr).toLocaleString("en-IN")}
                      <span className={styles.summaryUnit}>/{selectedPlan.billingUnit}</span>
                    </>
                  ) : (
                    <span className={styles.summaryUnit}>Talk to sales</span>
                  )}
                </span>
              </div>

              {!isSalesOnly && selectedPlan.priceInr !== null && (
                <div className={styles.couponBox}>
                  {!couponOpen && !appliedCoupon ? (
                    <button
                      type="button"
                      onClick={() => setCouponOpen(true)}
                      className={styles.couponToggleBtn}
                    >
                      Have a coupon code?
                    </button>
                  ) : (
                    <>
                      {appliedCoupon ? (
                        <>
                          <div className={styles.couponAppliedRow}>
                            <span className={styles.couponCodeBadge}>
                              <Tag size={12} style={{ display: "inline", marginRight: "4px" }} />
                              {appliedCoupon.code}
                            </span>
                            <button
                              type="button"
                              onClick={handleRemoveCoupon}
                              className={styles.textBtn}
                            >
                              Remove
                            </button>
                          </div>
                          <div className={styles.couponBreakdown}>
                            <div className={styles.couponLine}>
                              <span>Subtotal</span>
                              <span>₹{appliedCoupon.originalAmountInr.toLocaleString("en-IN")}</span>
                            </div>
                            <div className={styles.couponLine}>
                              <span>Discount ({appliedCoupon.code})</span>
                              <span>-₹{appliedCoupon.discountInr.toLocaleString("en-IN")}</span>
                            </div>
                            <div className={styles.couponTotalLine}>
                              <span>Total due today</span>
                              <span>₹{appliedCoupon.finalAmountInr.toLocaleString("en-IN")}</span>
                            </div>
                            <span className={styles.couponRenewalNote}>
                              Standard monthly renewal (₹
                              {Number(selectedPlan.priceInr).toLocaleString("en-IN")}/
                              {selectedPlan.billingUnit}) applies after this payment.
                            </span>
                          </div>
                        </>
                      ) : (
                        <>
                          <div className={styles.couponRow}>
                            <input
                              type="text"
                              placeholder="COUPON CODE"
                              value={couponInput}
                              onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                              className={styles.couponInput}
                            />
                            <button
                              type="button"
                              disabled={couponValidating || couponInput.trim().length < 2}
                              onClick={() =>
                                void validateCouponCode(
                                  couponInput,
                                  activeCatalog.vertical,
                                  selectedPlan.id
                                )
                              }
                              className={styles.smallPrimaryBtn}
                            >
                              {couponValidating ? "Checking..." : "Apply"}
                            </button>
                          </div>
                          {couponError && (
                            <span className={styles.couponErrorText}>{couponError}</span>
                          )}
                        </>
                      )}
                    </>
                  )}
                </div>
              )}

              {selectedPlan.highlights?.length > 0 && (
                <ul className={styles.summaryHighlights}>
                  {selectedPlan.highlights.slice(0, 4).map((item, i) => (
                    <li key={i}>
                      <Check size={13} strokeWidth={2.5} className={styles.summaryCheck} />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              )}

              {!isSalesOnly && (
                <label className={styles.termsConsentLabel}>
                  <input
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(e) => setAcceptedTerms(e.target.checked)}
                    className={styles.termsConsentCheckbox}
                  />
                  <span>
                    I agree to the{" "}
                    <Link href="/terms" target="_blank" rel="noopener noreferrer" className={styles.termsConsentLink}>
                      Terms of Service
                    </Link>
                    ,{" "}
                    <Link href="/privacy" target="_blank" rel="noopener noreferrer" className={styles.termsConsentLink}>
                      Privacy Policy
                    </Link>
                    , and{" "}
                    <Link href="/refunds" target="_blank" rel="noopener noreferrer" className={styles.termsConsentLink}>
                      Refunds &amp; Cancellation Policy
                    </Link>
                    .
                  </span>
                </label>
              )}

              {!isSalesOnly && !cashfreeConfigured ? (
                <button
                  type="button"
                  disabled={isSubmitting || workspaceName.trim().length < 2 || !acceptedTerms}
                  onClick={() => void handleSaveActivationOrSalesLead("billing_fallback")}
                  className={styles.primarySubmit}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 size={15} className={styles.spin} />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      <span>Request activation</span>
                      <ArrowRight size={15} />
                    </>
                  )}
                </button>
              ) : (
                <button
                  type="submit"
                  form="onboarding-checkout-form"
                  disabled={
                    isSubmitting ||
                    workspaceName.trim().length < 2 ||
                    (!isSalesOnly && !acceptedTerms)
                  }
                  className={styles.primarySubmit}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 size={15} className={styles.spin} />
                      <span>{isSalesOnly ? "Submitting..." : "Opening checkout..."}</span>
                    </>
                  ) : isSalesOnly ? (
                    <>
                      <span>Talk to sales</span>
                      <ArrowRight size={15} />
                    </>
                  ) : appliedCoupon?.isFreeCouponActivation ? (
                    <>
                      <CheckCircle2 size={15} />
                      <span>Activate Workspace (₹0)</span>
                    </>
                  ) : (
                    <>
                      <CreditCard size={15} />
                      <span>
                        Pay ₹
                        {Number(
                          appliedCoupon ? appliedCoupon.finalAmountInr : selectedPlan.priceInr
                        ).toLocaleString("en-IN")}
                      </span>
                    </>
                  )}
                </button>
              )}

              <p className={styles.summaryFootnote}>
                0% Meta message markup. Cancel renewal anytime.
              </p>
            </aside>
          )}
        </div>
      </div>
    </section>
  );
}

export default function OnboardingPage() {
  return (
    <Suspense
      fallback={
        <section className={styles.pageSection}>
          <div className={`${styles.flowShell} ${styles.narrowShell}`}>
            <div className={styles.card}>
              <div className={styles.loadingCenter}>
                <Loader2 size={16} className={styles.spin} />
                <span>Loading...</span>
              </div>
            </div>
          </div>
        </section>
      }
    >
      <OnboardingContent />
    </Suspense>
  );
}
