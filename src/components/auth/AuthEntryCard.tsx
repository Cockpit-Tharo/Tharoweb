"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Check,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  Mail,
  MessageSquare,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  User,
} from "lucide-react";
import styles from "./AuthFlow.module.css";
import {
  CoreApiError,
  CorePendingInvite,
  CoreUserSummary,
  CoreWorkspaceSummary,
  acceptPendingInvite,
  getWorkspaces,
  loginUser,
  logoutUser,
  registerUser,
  resolveVerticalDestinationUrl,
  switchWorkspace,
  tryRefreshSession,
} from "@/lib/tharoCoreClient";

const VERTICAL_LABELS: Record<string, string> = {
  salon: "Salon & Spa OS",
  dental: "Dental Clinic OS",
  clinic: "Clinic OS",
  broker_os: "Real Estate Broker OS",
  developer_os: "Real Estate Developer OS",
  real_estate: "Real Estate OS",
  wedding: "Events & Wedding OS",
  retail: "Retail & General OS",
  general: "Business Workspace",
};

const QUICK_VERTICAL_CHIPS = [
  { id: "salon", label: "Salon & Spa" },
  { id: "wedding", label: "Wedding & Events" },
  { id: "dental", label: "Dental Clinics" },
  { id: "broker_os", label: "Real Estate" },
] as const;

const PLAN_LABELS: Record<string, string> = {
  basic: "Basic · ₹2,499/mo",
  pro: "Pro · ₹4,999/mo",
  standard_pro: "Pro · ₹4,999/mo",
  ultra: "Ultra · ₹9,999/mo",
  enterprise: "Ultra · ₹9,999/mo",
  custom: "Custom Scale · Sales",
};

function sanitizeNextPath(raw: string | null): string | null {
  if (!raw) return null;
  return /^\/(?![/\\])/.test(raw) ? raw : null;
}

function AuthEntryInner({ initialMode }: { initialMode: "signup" | "login" }) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const planParam = searchParams.get("plan") || "";
  const verticalParam = searchParams.get("vertical") || searchParams.get("sector") || "";
  const nextParam = sanitizeNextPath(searchParams.get("next"));

  const [selectedVertical, setSelectedVertical] = useState<string>(verticalParam || "salon");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [requiresTotp, setRequiresTotp] = useState(false);
  const [totpCode, setTotpCode] = useState("");

  const [checkingSession, setCheckingSession] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [acceptingInviteId, setAcceptingInviteId] = useState<string | null>(null);
  const [openingWorkspaceId, setOpeningWorkspaceId] = useState<string | null>(null);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [signedInUser, setSignedInUser] = useState<CoreUserSummary | null>(null);
  const [activeWorkspaces, setActiveWorkspaces] = useState<CoreWorkspaceSummary[]>([]);
  const [pendingInvites, setPendingInvites] = useState<CorePendingInvite[]>([]);

  const isSignup = initialMode === "signup";

  const buildOnboardingHref = (verticalOverride?: string) => {
    const qs = new URLSearchParams();
    const v = verticalOverride ?? (verticalParam || selectedVertical);
    if (v) qs.set("vertical", v);
    if (planParam) qs.set("plan", planParam);
    const query = qs.toString();
    return query ? `/onboarding?${query}` : "/onboarding";
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const token = await tryRefreshSession();
        if (!token || !active) return;
        const ws = await getWorkspaces();
        if (!active) return;
        setSignedInUser(ws.user);
        setActiveWorkspaces(ws.activeWorkspaces || []);
        setPendingInvites(ws.pendingInvites || []);
      } catch {
        // User has no active session
      } finally {
        if (active) setCheckingSession(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (isSignup && name.trim().length < 2) {
      setErrorMsg("Please enter your full name (minimum 2 characters).");
      return;
    }
    if (password.length < 8) {
      setErrorMsg("Password must be at least 8 characters long.");
      return;
    }
    const cleanTotp = totpCode.replace(/\D/g, "").slice(0, 6);
    if (!isSignup && requiresTotp && cleanTotp.length !== 6) {
      setErrorMsg("Enter the 6-digit code from your authenticator app.");
      return;
    }

    setErrorMsg(null);
    setSubmitting(true);

    try {
      const authRes = isSignup
        ? await registerUser({
            name: name.trim(),
            email: email.trim(),
            password,
          })
        : await loginUser({
            email: email.trim(),
            password,
            ...(requiresTotp && cleanTotp ? { totpCode: cleanTotp } : {}),
          });

      const workspaces = authRes.activeWorkspaces || [];
      const invites = authRes.pendingInvites || [];

      if (nextParam) {
        router.push(nextParam);
        return;
      }

      if (workspaces.length === 0 && invites.length === 0) {
        router.push(buildOnboardingHref());
        return;
      }

      setSignedInUser(authRes.user);
      setActiveWorkspaces(workspaces);
      setPendingInvites(invites);
    } catch (err: unknown) {
      if (err instanceof CoreApiError && (err.requires2FA || err.code === "TOTP_REQUIRED")) {
        setRequiresTotp(true);
        setTotpCode("");
        setErrorMsg(null);
      } else if (err instanceof CoreApiError && err.code === "EMAIL_ALREADY_REGISTERED") {
        setErrorMsg("An account with this email already exists. Click Sign In below to log in.");
      } else {
        setErrorMsg(
          err instanceof Error ? err.message : "Unable to authenticate right now. Please try again."
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleAcceptInvite = async (invite: CorePendingInvite) => {
    setErrorMsg(null);
    setAcceptingInviteId(invite.id);
    try {
      await acceptPendingInvite(invite.id);
      router.push(`/connect-whatsapp?tenantId=${encodeURIComponent(invite.tenantId)}`);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Unable to accept team invitation.");
    } finally {
      setAcceptingInviteId(null);
    }
  };

  const handleOpenWorkspace = async (ws: CoreWorkspaceSummary, dest: "app" | "connect") => {
    setErrorMsg(null);
    setOpeningWorkspaceId(ws.tenantId);
    try {
      await switchWorkspace(ws.tenantId);
      if (dest === "connect") {
        router.push(`/connect-whatsapp?tenantId=${encodeURIComponent(ws.tenantId)}`);
        return;
      }
      const targetUrl = resolveVerticalDestinationUrl(ws.vertical, ws.hostUrl, "/");
      window.location.assign(targetUrl);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Unable to switch workspace.");
    } finally {
      setOpeningWorkspaceId(null);
    }
  };

  const handleSignOut = async () => {
    await logoutUser();
    setSignedInUser(null);
    setActiveWorkspaces([]);
    setPendingInvites([]);
    setRequiresTotp(false);
    setTotpCode("");
  };

  const handleCopyEmail = async () => {
    if (!signedInUser?.email || typeof navigator === "undefined") return;
    try {
      await navigator.clipboard.writeText(signedInUser.email);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  if (checkingSession) {
    return (
      <section className={styles.pageSection}>
        <div className={`${styles.flowShell} ${styles.narrowShell}`}>
          <div className={styles.card}>
            <div className={styles.loadingCenter}>
              <Loader2 size={18} className={styles.spin} />
              <span>Checking your Tharo session...</span>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // Signed-in workspace switchboard
  if (signedInUser) {
    return (
      <section className={styles.pageSection}>
        <div className={styles.flowShell}>
          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <div>
                <div className={styles.eyebrowLabel}>Signed In Account</div>
                <h1 className={styles.pageTitle}>
                  Welcome back, {signedInUser.name.split(" ")[0]}.
                </h1>
                <p className={styles.pageSubtitle}>
                  Signed in as <strong>{signedInUser.email}</strong>. Select a workspace to connect
                  WhatsApp or launch your dashboard.
                </p>
              </div>
              <button type="button" onClick={handleSignOut} className={styles.outlineBtn}>
                <LogOut size={14} />
                <span>Sign out</span>
              </button>
            </div>

            {errorMsg && (
              <div role="alert" className={styles.alertError}>
                <ShieldAlert size={16} style={{ flexShrink: 0, marginTop: "2px" }} />
                <span>{errorMsg}</span>
              </div>
            )}

            {pendingInvites.length > 0 && (
              <div className={styles.listStack}>
                <span className={styles.label}>Pending Team Invitations</span>
                {pendingInvites.map((inv) => (
                  <div key={inv.id} className={styles.listRowCard}>
                    <div>
                      <div className={styles.rowTitle}>{inv.workspaceName}</div>
                      <div className={styles.rowMeta}>
                        {VERTICAL_LABELS[inv.vertical] || "Workspace"} &middot; Role:{" "}
                        {inv.role.replace(/_/g, " ")}
                      </div>
                    </div>
                    <div className={styles.rowActions}>
                      <button
                        type="button"
                        disabled={acceptingInviteId === inv.id}
                        onClick={() => void handleAcceptInvite(inv)}
                        className={styles.smallPrimaryBtn}
                      >
                        {acceptingInviteId === inv.id ? (
                          <Loader2 size={14} className={styles.spin} />
                        ) : (
                          <ArrowRight size={14} />
                        )}
                        <span>Accept &amp; Connect WhatsApp</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeWorkspaces.length > 0 ? (
              <div className={styles.listStack}>
                <span className={styles.label}>Your Active Workspaces</span>
                {activeWorkspaces.map((ws) => {
                  const busy = openingWorkspaceId === ws.tenantId;
                  return (
                    <div key={ws.tenantId} className={styles.listRowCard}>
                      <div>
                        <div className={styles.rowTitle}>{ws.name}</div>
                        <div className={styles.rowMeta}>
                          {VERTICAL_LABELS[ws.vertical] || "Workspace"} &middot; Role:{" "}
                          {ws.role.replace(/_/g, " ")}
                        </div>
                      </div>
                      <div className={styles.rowActions}>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleOpenWorkspace(ws, "connect")}
                          className={styles.outlineBtn}
                        >
                          <MessageSquare size={14} />
                          <span>Connect WhatsApp</span>
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleOpenWorkspace(ws, "app")}
                          className={styles.smallPrimaryBtn}
                        >
                          {busy ? (
                            <Loader2 size={14} className={styles.spin} />
                          ) : (
                            <ArrowRight size={14} />
                          )}
                          <span>Open App</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className={styles.alertInfo}>
                <strong>No workspace activated for this account yet.</strong>
                <span>
                  Choose your vertical and plan to launch your workspace, or ask your team owner to
                  invite <strong>{signedInUser.email}</strong>.
                </span>
                <div>
                  <button type="button" onClick={handleCopyEmail} className={styles.outlineBtn}>
                    {copiedEmail ? <Check size={14} /> : <Copy size={14} />}
                    <span>{copiedEmail ? "Email copied" : `Copy ${signedInUser.email}`}</span>
                  </button>
                </div>
              </div>
            )}

            <Link href={buildOnboardingHref()} className={styles.primarySubmit}>
              <Plus size={16} />
              <span>
                {activeWorkspaces.length > 0 ? "Create New Workspace" : "Choose Product & Plan"}
              </span>
            </Link>
          </div>
        </div>
      </section>
    );
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // 1. DEDICATED SIGN IN VIEW (/login) — Clean returning-user portal
  // ═══════════════════════════════════════════════════════════════════════════
  if (!isSignup) {
    return (
      <section className={styles.pageSection}>
        <div className={styles.loginShell}>
          <div className={styles.loginCard}>
            <div className={styles.loginHeader}>
              <div className={styles.loginBrandSeal}>
                <Image
                  src="/images/tharo-emblem-dark.png"
                  alt="Tharo Technologies"
                  width={36}
                  height={36}
                  style={{ objectFit: "contain" }}
                />
              </div>
              <div className={styles.eyebrowLabel}>Workspace Sign In</div>
              <h1 className={styles.loginTitle}>
                Welcome <em className={styles.titleItalic}>back.</em>
              </h1>
              <p className={styles.loginSubtitle}>
                Sign in with your Tharo account to open your live workspace or manage your WhatsApp
                numbers.
              </p>
            </div>

            {errorMsg && (
              <div role="alert" className={styles.alertError}>
                <ShieldAlert size={16} style={{ flexShrink: 0, marginTop: "2px" }} />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className={styles.form}>
              <div className={styles.fieldGroup}>
                <label htmlFor="auth-email" className={styles.label}>
                  Work Email
                </label>
                <div className={styles.inputWrap}>
                  <Mail size={16} className={styles.inputIcon} />
                  <input
                    id="auth-email"
                    type="email"
                    required
                    autoComplete="email"
                    readOnly={requiresTotp}
                    placeholder="name@business.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={styles.input}
                  />
                </div>
              </div>

              <div className={styles.fieldGroup}>
                <label htmlFor="auth-password" className={styles.label}>
                  Password
                </label>
                <div className={styles.inputWrap}>
                  <Lock size={16} className={styles.inputIcon} />
                  <input
                    id="auth-password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={8}
                    maxLength={128}
                    autoComplete="current-password"
                    readOnly={requiresTotp}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={`${styles.input} ${styles.inputPassword}`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className={styles.eyeBtn}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {requiresTotp && (
                <div className={styles.fieldGroup}>
                  <div className={styles.fieldHeaderRow}>
                    <label htmlFor="auth-totp" className={styles.label}>
                      Authenticator Code (6 digits)
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setRequiresTotp(false);
                        setTotpCode("");
                        setErrorMsg(null);
                      }}
                      className={styles.helperLink}
                    >
                      Change account
                    </button>
                  </div>
                  <div className={styles.inputWrap}>
                    <KeyRound size={16} className={styles.inputIcon} />
                    <input
                      id="auth-totp"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      required
                      placeholder="000000"
                      value={totpCode}
                      onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      className={styles.input}
                    />
                  </div>
                </div>
              )}

              <button type="submit" disabled={submitting} className={styles.primarySubmit}>
                {submitting ? (
                  <>
                    <Loader2 size={16} className={styles.spin} />
                    <span>Signing In...</span>
                  </>
                ) : (
                  <>
                    <span>Sign In to Workspace</span>
                    <ArrowRight size={16} className={styles.submitArrow} />
                  </>
                )}
              </button>
            </form>

            <div className={styles.switchBar}>
              <span>New to Tharo Technologies?</span>
              <Link href="/signup" className={styles.switchActionLink}>
                <span>Start Now — Create Workspace</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // 2. NEW WORKSPACE LAUNCH STUDIO (/signup from "Start Now")
  // ═══════════════════════════════════════════════════════════════════════════
  const selectedVerticalLabel =
    VERTICAL_LABELS[selectedVertical.toLowerCase()] || selectedVertical;
  const selectedPlanLabel = planParam
    ? PLAN_LABELS[planParam.toLowerCase()] || planParam
    : null;

  return (
    <section className={styles.pageSection}>
      <div className={styles.editorialGrid}>
        {/* Left: Deep Forest Editorial Atelier Panel */}
        <aside className={styles.editorialAside}>
          <div className={styles.asideBackdrop}>
            <Image
              src="/images/hero-craft-desk.jpg"
              alt="Tharo Studio Craft"
              fill
              priority
              sizes="(max-width: 920px) 100vw, 480px"
              className={styles.asideImage}
            />
            <div className={styles.asideScrim} />
          </div>

          <div className={styles.asideInner}>
            <div className={styles.asideBrand}>
              <Image
                src="/images/tharo-emblem-pure-white.png"
                alt="Tharo Technologies"
                width={32}
                height={32}
                style={{ objectFit: "contain" }}
              />
              <span>LAUNCH STUDIO</span>
            </div>

            <div className={styles.asideCopyBlock}>
              <h2 className={styles.asideHeadline}>
                Launch your OS,{" "}
                <em className={styles.asideHeadlineItalic}>built around WhatsApp.</em>
              </h2>
              <p className={styles.asideDesc}>
                Pick your industry below, create your owner login, and activate your dedicated
                workspace with 0% Meta message markup.
              </p>

              <div className={styles.verticalChipGroup}>
                <span className={styles.selectionKicker}>What are you setting up?</span>
                <div className={styles.verticalChipRow}>
                  {QUICK_VERTICAL_CHIPS.map((chip) => {
                    const active = selectedVertical === chip.id;
                    return (
                      <button
                        key={chip.id}
                        type="button"
                        onClick={() => setSelectedVertical(chip.id)}
                        className={`${styles.verticalChip} ${
                          active ? styles.verticalChipActive : ""
                        }`}
                      >
                        {chip.label}
                      </button>
                    );
                  })}
                </div>
                <div className={styles.selectionValue}>
                  Selected: {[selectedVerticalLabel, selectedPlanLabel].filter(Boolean).join(" · ")}
                </div>
              </div>
            </div>

            <div className={styles.asideFooter}>
              <ul className={styles.proofList}>
                <li>
                  <ShieldCheck size={15} className={styles.proofIcon} />
                  <span>4-question Plan Finder available right after account creation</span>
                </li>
                <li>
                  <ShieldCheck size={15} className={styles.proofIcon} />
                  <span>Keep your existing WhatsApp Business App number (CoEx)</span>
                </li>
                <li>
                  <ShieldCheck size={15} className={styles.proofIcon} />
                  <span>Single sign-in across tharo.tech &amp; live OS dashboards</span>
                </li>
              </ul>

              <div className={styles.asideSteps}>
                <div className={`${styles.asideStep} ${styles.asideStepActive}`}>
                  <span className={styles.asideStepNum}>01</span>
                  <span>Create Login</span>
                </div>
                <span className={styles.asideStepLine} />
                <div className={styles.asideStep}>
                  <span className={styles.asideStepNum}>02</span>
                  <span>Plan &amp; Quiz</span>
                </div>
                <span className={styles.asideStepLine} />
                <div className={styles.asideStep}>
                  <span className={styles.asideStepNum}>03</span>
                  <span>WhatsApp</span>
                </div>
              </div>
            </div>
          </div>
        </aside>

        {/* Right: Create Account Form */}
        <div className={styles.editorialFormCard}>
          <div className={styles.formTopHeader}>
            <div className={styles.eyebrowLabel}>Step 01 · New Workspace Account</div>
            <h1 className={styles.pageTitle}>
              Start your <em className={styles.titleItalic}>workspace.</em>
            </h1>
            <p className={styles.pageSubtitle}>
              Create your founder credentials first — next you&apos;ll choose your plan or take our
              30-second quiz.
            </p>
          </div>

          {errorMsg && (
            <div role="alert" className={styles.alertError}>
              <ShieldAlert size={16} style={{ flexShrink: 0, marginTop: "2px" }} />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className={styles.form}>
            <div className={styles.fieldGroup}>
              <label htmlFor="auth-name" className={styles.label}>
                Full Name
              </label>
              <div className={styles.inputWrap}>
                <User size={16} className={styles.inputIcon} />
                <input
                  id="auth-name"
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  autoComplete="name"
                  placeholder="e.g. Riya Patel"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={styles.input}
                />
              </div>
            </div>

            <div className={styles.fieldGroup}>
              <label htmlFor="auth-email" className={styles.label}>
                Work Email
              </label>
              <div className={styles.inputWrap}>
                <Mail size={16} className={styles.inputIcon} />
                <input
                  id="auth-email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="name@business.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={styles.input}
                />
              </div>
            </div>

            <div className={styles.fieldGroup}>
              <label htmlFor="auth-password" className={styles.label}>
                Create Password <span className={styles.labelMuted}>(minimum 8 characters)</span>
              </label>
              <div className={styles.inputWrap}>
                <Lock size={16} className={styles.inputIcon} />
                <input
                  id="auth-password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  maxLength={128}
                  autoComplete="new-password"
                  placeholder="Minimum 8 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`${styles.input} ${styles.inputPassword}`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className={styles.eyeBtn}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={submitting} className={styles.primarySubmit}>
              {submitting ? (
                <>
                  <Loader2 size={16} className={styles.spin} />
                  <span>Creating Account...</span>
                </>
              ) : (
                <>
                  <span>Continue to Product &amp; Pricing</span>
                  <ArrowRight size={16} className={styles.submitArrow} />
                </>
              )}
            </button>
          </form>

          <div className={styles.signupAltActions}>
            <Link href="/pricing" className={styles.quizNudgeLink}>
              <Sparkles size={14} />
              <span>Want to compare plans &amp; take the 30-sec quiz first?</span>
            </Link>

            <div className={styles.switchBar}>
              <span>Already have an account?</span>
              <Link href="/login" className={styles.switchActionLink}>
                <span>Sign In</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>

          <p className={styles.footerNote}>
            By continuing, you agree to our{" "}
            <Link href="/terms" className={styles.helperLink}>
              Terms
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className={styles.helperLink}>
              Privacy Policy
            </Link>
            .
          </p>
        </div>
      </div>
    </section>
  );
}

export default function AuthEntryCard({ initialMode }: { initialMode: "signup" | "login" }) {
  return (
    <Suspense
      fallback={
        <section className={styles.pageSection}>
          <div className={`${styles.flowShell} ${styles.narrowShell}`}>
            <div className={styles.card}>
              <div className={styles.loadingCenter}>
                <Loader2 size={18} className={styles.spin} />
                <span>Loading...</span>
              </div>
            </div>
          </div>
        </section>
      }
    >
      <AuthEntryInner initialMode={initialMode} />
    </Suspense>
  );
}
