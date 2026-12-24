"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  CreditCard,
  Loader2,
  MessageSquare,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import styles from "@/components/auth/AuthFlow.module.css";
import PlanRecommenderQuiz from "@/components/pricing/PlanRecommenderQuiz";
import { STATIC_VERTICAL_CATALOGS } from "@/data/pricing";
import {
  CanonicalVerticalKey,
  CoreCheckoutStatusResponse,
  CoreWorkspaceSummary,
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
} from "@/lib/tharoCoreClient";
import { openCashfreeCheckout } from "@/lib/cashfreeClient";

function resolveInitialPlan(raw: string | null): string {
  const p = String(raw || "").trim().toLowerCase();
  if (p === "basic" || p === "starter") return "basic";
  if (p === "ultra" || p === "enterprise") return "ultra";
  if (p === "custom") return "custom";
  if (p === "single_event" || p === "agency_pack") return p;
  return "pro";
}

function OnboardingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const orderIdParam = searchParams.get("orderId") || "";
  const verticalParam = searchParams.get("vertical") || searchParams.get("sector") || "";
  const planParam = searchParams.get("plan") || "";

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

  // Poll order status when returning from Cashfree checkout to tharo.tech/onboarding?orderId=...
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
  const isComingSoon = activeCatalog.launchStatus === "coming_soon" || activeCatalog.vertical !== "salon";
  const selectedPlan =
    activeCatalog.plans.find((p) => p.id === planTier) || activeCatalog.plans[0];
  const isSalesOnly = isComingSoon || selectedPlan?.priceInr === null;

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
        message: `Onboarding request (${source}) for ${workspaceName.trim() || "New Business"} — ${activeCatalog.displayName} (${selectedPlan.label}).`,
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

    setErrorMsg(null);
    setIsSubmitting(true);

    try {
      const res = await createSaasCheckoutOrder({
        workspaceName: workspaceName.trim(),
        vertical: activeCatalog.vertical as CanonicalVerticalKey,
        planTier: selectedPlan.id as SaasPlanTier,
        returnUrl: `${window.location.origin}/onboarding`,
      });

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
          setErrorMsg("Payment was not completed. Click Pay & Create Workspace to try again.");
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
        <div className={styles.flowShell}>
          <div className={styles.card}>
            <div className={styles.loadingCenter}>
              <Loader2 size={18} className={styles.spin} />
              <span>Loading workspace setup...</span>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (!isAuthenticated) {
    const qs = new URLSearchParams();
    qs.set("next", "/onboarding");
    if (verticalParam) qs.set("vertical", verticalParam);
    if (planParam) qs.set("plan", planParam);

    return (
      <section className={styles.pageSection}>
        <div className={`${styles.flowShell} ${styles.narrowShell}`}>
          <div className={styles.card}>
            <div>
              <h1 className={styles.pageTitle}>Create your account first.</h1>
              <p className={styles.pageSubtitle}>
                Step 1 requires signing in or creating your Tharo Technologies account before
                selecting a product plan and connecting WhatsApp.
              </p>
            </div>
            <Link href={`/signup?${qs.toString()}`} className={styles.primarySubmit}>
              <span>Create Account or Sign In</span>
              <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className={styles.pageSection}>
      <div className={styles.flowShell}>
        <div className={styles.stepperRow} aria-label="Onboarding steps">
          <div className={`${styles.stepItem} ${styles.stepItemDone}`}>
            <span className={styles.stepNum}>1</span>
            <span className={styles.stepText}>Account</span>
          </div>
          <span className={styles.stepConnector} />
          <div
            className={`${styles.stepItem} ${
              readyTenantId ? styles.stepItemDone : styles.stepItemActive
            }`}
          >
            <span className={styles.stepNum}>2</span>
            <span className={styles.stepText}>Plan &amp; Pay</span>
          </div>
          <span className={styles.stepConnector} />
          <div className={`${styles.stepItem} ${readyTenantId ? styles.stepItemActive : ""}`}>
            <span className={styles.stepNum}>3</span>
            <span className={styles.stepText}>Connect WhatsApp</span>
          </div>
        </div>

        {existingWorkspaces.length > 0 && !orderIdParam && (
          <div className={styles.alertInfo}>
            <div className={styles.cardHeader}>
              <div>
                <strong>You already have {existingWorkspaces.length} active workspace(s).</strong>
                <div className={styles.rowMeta}>
                  Want to link a WhatsApp number right away instead of creating a new workspace?
                </div>
              </div>
              <Link href="/connect-whatsapp" className={styles.smallPrimaryBtn}>
                <MessageSquare size={14} />
                <span>Go to Embedded Signup</span>
              </Link>
            </div>
          </div>
        )}

        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <div>
              <h1 className={styles.pageTitle}>
                {readyTenantId
                  ? "Workspace provisioned."
                  : orderIdParam
                  ? "Confirming your payment."
                  : "Choose your product & plan."}
              </h1>
              <p className={styles.pageSubtitle}>
                {readyTenantId
                  ? "Next step: link your official WhatsApp Business number via Meta Embedded Signup."
                  : orderIdParam
                  ? "Your workspace activates automatically as soon as payment verification finishes."
                  : "Select your vertical system directly or answer 4 quick questions for a recommendation."}
              </p>
            </div>
            <Link href="/signup" className={styles.outlineBtn}>
              <ArrowLeft size={14} />
              <span>Account</span>
            </Link>
          </div>

          {errorMsg && (
            <div role="alert" className={styles.alertError}>
              <ShieldAlert size={16} style={{ flexShrink: 0, marginTop: "2px" }} />
              <span>{errorMsg}</span>
            </div>
          )}

          {leadSubmitted ? (
            <div className={styles.listStack}>
              <div className={styles.alertSuccess}>
                <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: "2px" }} />
                <div>
                  <strong>Request saved to our engineering &amp; onboarding desk.</strong>
                  <div>
                    We received your setup request for <strong>{workspaceName}</strong> (
                    {activeCatalog.displayName} &middot; {selectedPlan.label}). Our team will reach out
                    to activate your workspace shortly.
                  </div>
                </div>
              </div>
              <Link href="/contact" className={styles.secondaryBtn}>
                <span>Message Us Directly on WhatsApp</span>
                <ArrowRight size={15} />
              </Link>
            </div>
          ) : orderIdParam ? (
            readyTenantId ? (
              <div className={styles.listStack}>
                <div className={styles.alertSuccess}>
                  <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: "2px" }} />
                  <div>
                    <strong>{orderStatus?.workspace?.name || "Your workspace"} is active.</strong>
                    <div>
                      Proceed to connect your WhatsApp Business number via Meta Embedded Signup, or
                      open your workspace dashboard.
                    </div>
                  </div>
                </div>
                <Link
                  href={`/connect-whatsapp?tenantId=${encodeURIComponent(readyTenantId)}`}
                  className={styles.primarySubmit}
                >
                  <MessageSquare size={16} />
                  <span>Proceed to Embedded Signup</span>
                  <ArrowRight size={16} />
                </Link>
                {readyWorkspaceUrl && (
                  <a href={readyWorkspaceUrl} className={styles.secondaryBtn}>
                    <span>Skip for now — Open My Dashboard</span>
                    <ArrowRight size={15} />
                  </a>
                )}
              </div>
            ) : (
              <div className={styles.loadingCenter}>
                <Loader2 size={18} className={styles.spin} />
                <span>
                  Verifying order <strong>{orderIdParam}</strong> (
                  {orderStatus?.status || "pending"})...
                </span>
              </div>
            )
          ) : (
            <>
              <div className={styles.modeTabs} role="tablist" aria-label="Selection method">
                <button
                  type="button"
                  role="tab"
                  aria-selected={selectionMode === "direct"}
                  onClick={() => setSelectionMode("direct")}
                  className={`${styles.modeTab} ${
                    selectionMode === "direct" ? styles.modeTabActive : ""
                  }`}
                >
                  Choose Directly
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={selectionMode === "quiz"}
                  onClick={() => setSelectionMode("quiz")}
                  className={`${styles.modeTab} ${
                    selectionMode === "quiz" ? styles.modeTabActive : ""
                  }`}
                >
                  <Sparkles
                    size={14}
                    style={{ display: "inline", verticalAlign: "text-bottom", marginRight: "5px" }}
                  />
                  Not sure? Take 4-Question Quiz
                </button>
              </div>

              {selectionMode === "quiz" ? (
                <PlanRecommenderQuiz
                  initialVertical={vertical}
                  embeddedMode
                  onSelectRecommendation={(recVertical, recPlanId) => {
                    setVertical(recVertical);
                    setPlanTier(recPlanId);
                    setSelectionMode("direct");
                    setLeadSubmitted(false);
                    setErrorMsg(null);
                  }}
                />
              ) : (
                <form onSubmit={handleCheckout} className={styles.form}>
                  <div className={styles.fieldGroup}>
                    <label htmlFor="ws-name" className={styles.label}>
                      Business / Brand Name
                    </label>
                    <div className="relative" style={{ position: "relative" }}>
                      <Building2 size={16} className={styles.inputIcon} />
                      <input
                        id="ws-name"
                        type="text"
                        required
                        minLength={2}
                        maxLength={100}
                        placeholder="e.g. Aura Luxury Salon"
                        value={workspaceName}
                        onChange={(e) => setWorkspaceName(e.target.value)}
                        className={styles.input}
                      />
                    </div>
                  </div>

                  <div className={styles.fieldGroup}>
                    <span className={styles.label}>Select Product Vertical</span>
                    <div className={styles.verticalGrid}>
                      {catalogs.map((v) => {
                        const selected = activeCatalog.vertical === v.vertical;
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
                              <span className={styles.choiceTitle}>{v.displayName}</span>
                              <span className={styles.choiceTag}>
                                {v.launchStatus === "live" ? "Live" : "Talk to Sales"}
                              </span>
                            </div>
                            <span className={styles.choiceDesc}>{v.headline}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {!isComingSoon ? (
                    <div className={styles.fieldGroup}>
                      <span className={styles.label}>Select {activeCatalog.shortName} Plan</span>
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
                                {p.popular && <span className={styles.choiceTag}>Popular</span>}
                              </div>
                              <div className={styles.planPrice}>
                                {p.priceInr !== null ? (
                                  <>
                                    ₹{Number(p.priceInr).toLocaleString("en-IN")}
                                    <span className={styles.planPeriod}>/{p.billingUnit}</span>
                                  </>
                                ) : (
                                  <span>Talk to Sales</span>
                                )}
                              </div>
                              <span className={styles.planSpecs}>{p.tagline}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className={styles.alertInfo}>
                      <strong>{activeCatalog.displayName} — Private Onboarding</strong>
                      <span>
                        Leave your phone number below and click Talk to Sales so our team can scope
                        and configure your setup directly.
                      </span>
                      <input
                        type="tel"
                        placeholder="WhatsApp / phone number (optional)"
                        value={contactPhone}
                        onChange={(e) => setContactPhone(e.target.value)}
                        className={`${styles.input} ${styles.inputNoIcon}`}
                      />
                    </div>
                  )}

                  {!isSalesOnly && !cashfreeConfigured ? (
                    <div className={styles.listStack}>
                      <div className={styles.alertInfo}>
                        <strong>Priority Activation Mode</strong>
                        <span>
                          Online card/UPI checkout is finalizing setup. Request Priority Activation
                          to reserve your <strong>{selectedPlan.label}</strong> workspace right now.
                        </span>
                        <input
                          type="tel"
                          placeholder="WhatsApp phone for activation link (optional)"
                          value={contactPhone}
                          onChange={(e) => setContactPhone(e.target.value)}
                          className={`${styles.input} ${styles.inputNoIcon}`}
                        />
                      </div>
                      <button
                        type="button"
                        disabled={isSubmitting || workspaceName.trim().length < 2}
                        onClick={() => void handleSaveActivationOrSalesLead("billing_fallback")}
                        className={styles.primarySubmit}
                      >
                        {isSubmitting ? (
                          <>
                            <Loader2 size={16} className={styles.spin} />
                            <span>Saving Request...</span>
                          </>
                        ) : (
                          <>
                            <MessageSquare size={16} />
                            <span>Request Priority Activation</span>
                            <ArrowRight size={16} />
                          </>
                        )}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="submit"
                      disabled={isSubmitting || workspaceName.trim().length < 2}
                      className={styles.primarySubmit}
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 size={16} className={styles.spin} />
                          <span>{isSalesOnly ? "Submitting Request..." : "Opening Cashfree..."}</span>
                        </>
                      ) : isSalesOnly ? (
                        <>
                          <MessageSquare size={16} />
                          <span>Talk to Sales</span>
                          <ArrowRight size={16} />
                        </>
                      ) : (
                        <>
                          <CreditCard size={16} />
                          <span>
                            Pay ₹{Number(selectedPlan.priceInr).toLocaleString("en-IN")} &amp; Create Workspace
                          </span>
                          <ArrowRight size={16} />
                        </>
                      )}
                    </button>
                  )}

                  <p className={styles.footerNote}>
                    Need custom deployment onboarding or bespoke workflows?{" "}
                    <Link href="/contact?plan=custom" className={styles.helperLink}>
                      Talk to Engineering
                    </Link>
                  </p>
                </form>
              )}
            </>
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
          <div className={styles.flowShell}>
            <div className={styles.card}>
              <div className={styles.loadingCenter}>
                <Loader2 size={18} className={styles.spin} />
                <span>Loading workspace onboarding...</span>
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
