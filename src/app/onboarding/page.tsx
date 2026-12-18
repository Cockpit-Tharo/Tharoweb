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
} from "lucide-react";
import styles from "@/components/auth/AuthFlow.module.css";
import {
  CanonicalVerticalKey,
  CoreCheckoutStatusResponse,
  CoreWorkspaceSummary,
  SaasPlanTier,
  createSaasCheckoutOrder,
  getSaasCheckoutStatus,
  getWorkspaces,
  mapSectorSlugToCoreVertical,
  resolveVerticalDestinationUrl,
  switchWorkspace,
  tryRefreshSession,
} from "@/lib/tharoCoreClient";

interface VerticalOption {
  id: CanonicalVerticalKey;
  label: string;
  tag?: string;
  subtitle: string;
}

const VERTICAL_OPTIONS: VerticalOption[] = [
  {
    id: "salon",
    label: "Salon & Spa OS",
    tag: "Flagship",
    subtitle: "Chair bookings, stylists, billing, packages, and automated WhatsApp reminders.",
  },
  {
    id: "dental",
    label: "Dental Clinic OS",
    subtitle: "Patient records, chair schedules, recalls, and billing reminders.",
  },
  {
    id: "broker_os",
    label: "Real Estate Brokers",
    subtitle: "Multi-rep WhatsApp teams, mandate properties, and site visits.",
  },
  {
    id: "developer_os",
    label: "Real Estate Developers",
    subtitle: "Project inventory, site visits, bookings, and milestone updates.",
  },
  {
    id: "wedding",
    label: "Events & Weddings",
    subtitle: "Guestlists, digital QR entry passes, and host WhatsApp lines.",
  },
  {
    id: "retail",
    label: "Retail & General Operations",
    subtitle: "Shared WhatsApp inbox, orders, payment links, and workflow automation.",
  },
];

interface PlanOption {
  id: SaasPlanTier;
  name: string;
  price: string;
  period: string;
  specs: string;
  tag?: string;
}

const PLAN_OPTIONS: PlanOption[] = [
  {
    id: "standard_pro",
    name: "Pro",
    price: "₹2,999",
    period: "/month",
    specs: "Up to 5 team members, 2 WhatsApp Business numbers, core workflows, 0% Meta markup.",
  },
  {
    id: "enterprise",
    name: "Ultra",
    tag: "Multi-Branch",
    price: "₹9,999",
    period: "/month",
    specs: "Up to 50 team members, 25 WhatsApp Business numbers, multi-branch routing, 0% Meta markup.",
  },
];

function resolveInitialPlan(raw: string | null): SaasPlanTier {
  const p = String(raw || "").trim().toLowerCase();
  if (p === "enterprise" || p === "ultra" || p === "growth" || p === "custom") {
    return "enterprise";
  }
  return "standard_pro";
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

  const [workspaceName, setWorkspaceName] = useState("");
  const [vertical, setVertical] = useState<CanonicalVerticalKey>(
    verticalParam ? mapSectorSlugToCoreVertical(verticalParam) : "salon"
  );
  const [planTier, setPlanTier] = useState<SaasPlanTier>(resolveInitialPlan(planParam));

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [orderStatus, setOrderStatus] = useState<CoreCheckoutStatusResponse | null>(null);
  const [readyWorkspaceUrl, setReadyWorkspaceUrl] = useState<string | null>(null);
  const [readyTenantId, setReadyTenantId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const token = await tryRefreshSession();
        if (!token) {
          if (active) setIsAuthenticated(false);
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

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspaceName.trim() || isSubmitting) return;
    setErrorMsg(null);
    setIsSubmitting(true);

    try {
      const res = await createSaasCheckoutOrder({
        workspaceName: workspaceName.trim(),
        vertical,
        planTier,
      });

      if (res.checkoutUrl) {
        const target = new URL(res.checkoutUrl, window.location.origin);
        if (target.origin !== window.location.origin || target.pathname !== window.location.pathname) {
          window.location.href = res.checkoutUrl;
          return;
        }
        router.push(`${target.pathname}${target.search}`);
      }
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Unable to create payment order right now. Please try again."
      );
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
                  : "Select your vertical system and plan. Optional add-on modules and capacity top-ups can be adjusted later."}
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

          {orderIdParam ? (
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
                    <span>Skip &amp; Open Workspace</span>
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
            <form onSubmit={handleCheckout} className={styles.form}>
              <div className={styles.fieldGroup}>
                <label htmlFor="ws-name" className={styles.label}>
                  Business / Brand Name
                </label>
                <div className={styles.inputWrap}>
                  <Building2 size={16} className={styles.inputIcon} />
                  <input
                    id="ws-name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={100}
                    placeholder="e.g. Aura Luxury Salon, Glow Dental Studio"
                    value={workspaceName}
                    onChange={(e) => setWorkspaceName(e.target.value)}
                    className={styles.input}
                  />
                </div>
              </div>

              <div className={styles.fieldGroup}>
                <span className={styles.label}>Select Product Vertical</span>
                <div className={styles.verticalGrid}>
                  {VERTICAL_OPTIONS.map((v) => {
                    const selected = vertical === v.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setVertical(v.id)}
                        className={`${styles.choiceCard} ${
                          selected ? styles.choiceCardSelected : ""
                        }`}
                      >
                        <div className={styles.choiceTopRow}>
                          <span className={styles.choiceTitle}>{v.label}</span>
                          {v.tag && <span className={styles.choiceTag}>{v.tag}</span>}
                        </div>
                        <span className={styles.choiceDesc}>{v.subtitle}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className={styles.fieldGroup}>
                <span className={styles.label}>Select Standardized Plan</span>
                <div className={styles.planGrid}>
                  {PLAN_OPTIONS.map((p) => {
                    const selected = planTier === p.id;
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
                          <span className={styles.choiceTitle}>{p.name}</span>
                          {p.tag && <span className={styles.choiceTag}>{p.tag}</span>}
                        </div>
                        <div className={styles.planPrice}>
                          {p.price}
                          <span className={styles.planPeriod}>{p.period}</span>
                        </div>
                        <span className={styles.planSpecs}>{p.specs}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className={styles.alertInfo}>
                <span>
                  <strong>Transparent Billing:</strong> You pay only for your Tharo workspace
                  subscription today. Meta charges you directly per message at 0% markup. Optional
                  add-on modules and top-ups can be enabled anytime later.
                </span>
              </div>

              <button
                type="submit"
                disabled={isSubmitting || workspaceName.trim().length < 2}
                className={styles.primarySubmit}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={16} className={styles.spin} />
                    <span>Creating Payment Order...</span>
                  </>
                ) : (
                  <>
                    <CreditCard size={16} />
                    <span>
                      Continue to Payment ({planTier === "enterprise" ? "₹9,999/mo" : "₹2,999/mo"})
                    </span>
                    <ArrowRight size={16} />
                  </>
                )}
              </button>

              <p className={styles.footerNote}>
                Need custom deployment onboarding or bespoke pricing?{" "}
                <Link href="/contact?plan=custom" className={styles.helperLink}>
                  Speak with Engineering
                </Link>
              </p>
            </form>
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
