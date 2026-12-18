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

  const [mode, setMode] = useState<"signup" | "login">(initialMode);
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

  const buildOnboardingHref = () => {
    const qs = new URLSearchParams();
    if (verticalParam) qs.set("vertical", verticalParam);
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
    if (mode === "signup" && name.trim().length < 2) {
      setErrorMsg("Please enter your full name (minimum 2 characters).");
      return;
    }
    if (password.length < 8) {
      setErrorMsg("Password must be at least 8 characters long.");
      return;
    }
    const cleanTotp = totpCode.replace(/\D/g, "").slice(0, 6);
    if (mode === "login" && requiresTotp && cleanTotp.length !== 6) {
      setErrorMsg("Enter the 6-digit code from your authenticator app.");
      return;
    }

    setErrorMsg(null);
    setSubmitting(true);

    try {
      const authRes =
        mode === "signup"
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

      // Brand-new SaaS buyers with no existing workspace or invites go straight to vertical + plan selection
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
        setMode("login");
        setErrorMsg("An account with this email already exists. Please sign in.");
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

  if (signedInUser) {
    return (
      <section className={styles.pageSection}>
        <div className={styles.flowShell}>
          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <div>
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
                <strong>No workspace created for this account yet.</strong>
                <span>
                  Choose your vertical (such as Salon &amp; Spa OS) and subscription plan to
                  activate your workspace, or ask your workspace admin to invite{" "}
                  <strong>{signedInUser.email}</strong>.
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
                {activeWorkspaces.length > 0
                  ? "Create New Workspace"
                  : "Choose Product & Plan"}
              </span>
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className={styles.pageSection}>
      <div className={`${styles.flowShell} ${styles.narrowShell}`}>
        <div className={styles.stepperRow} aria-label="Onboarding steps">
          <div className={`${styles.stepItem} ${styles.stepItemActive}`}>
            <span className={styles.stepNum}>1</span>
            <span className={styles.stepText}>Account</span>
          </div>
          <span className={styles.stepConnector} />
          <div className={styles.stepItem}>
            <span className={styles.stepNum}>2</span>
            <span className={styles.stepText}>Plan &amp; Pay</span>
          </div>
          <span className={styles.stepConnector} />
          <div className={styles.stepItem}>
            <span className={styles.stepNum}>3</span>
            <span className={styles.stepText}>Connect WhatsApp</span>
          </div>
        </div>

        <div className={styles.card}>
          <div>
            <div className={styles.brandMarkRow}>
              <Image
                src="/images/tharo-emblem-dark.png"
                alt="Tharo Technologies"
                width={32}
                height={32}
                style={{ objectFit: "contain" }}
              />
              <span className={styles.label}>Tharo Technologies Platform</span>
            </div>
            <h1 className={styles.pageTitle}>
              {mode === "signup" ? "Create your workspace account." : "Sign in to Tharo OS."}
            </h1>
            <p className={styles.pageSubtitle}>
              {mode === "signup"
                ? "Step 1 of 3: Set up your login first, then pick your business system and connect WhatsApp."
                : "Sign in once to access your workspaces, finish checkout, or connect your WhatsApp number."}
            </p>
          </div>

          <div className={styles.modeTabs} role="tablist" aria-label="Account mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "signup"}
              onClick={() => {
                setMode("signup");
                setRequiresTotp(false);
                setErrorMsg(null);
              }}
              className={`${styles.modeTab} ${mode === "signup" ? styles.modeTabActive : ""}`}
            >
              Create Account
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "login"}
              onClick={() => {
                setMode("login");
                setErrorMsg(null);
              }}
              className={`${styles.modeTab} ${mode === "login" ? styles.modeTabActive : ""}`}
            >
              Sign In
            </button>
          </div>

          {errorMsg && (
            <div role="alert" className={styles.alertError}>
              <ShieldAlert size={16} style={{ flexShrink: 0, marginTop: "2px" }} />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className={styles.form}>
            {mode === "signup" && (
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
            )}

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
                  readOnly={mode === "login" && requiresTotp}
                  placeholder="name@business.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={styles.input}
                />
              </div>
            </div>

            <div className={styles.fieldGroup}>
              <label htmlFor="auth-password" className={styles.label}>
                Password (minimum 8 characters)
              </label>
              <div className={styles.inputWrap}>
                <Lock size={16} className={styles.inputIcon} />
                <input
                  id="auth-password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  maxLength={128}
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  readOnly={mode === "login" && requiresTotp}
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

            {mode === "login" && requiresTotp && (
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
                  <span>{mode === "signup" ? "Creating Account..." : "Signing In..."}</span>
                </>
              ) : (
                <>
                  <span>
                    {mode === "signup" ? "Continue to Plan Selection" : "Sign In & Continue"}
                  </span>
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          <p className={styles.footerNote}>
            By continuing, you agree to our{" "}
            <Link href="/terms" className={styles.helperLink}>
              Terms of Service
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className={styles.helperLink}>
              Privacy Policy
            </Link>
            . Need custom setup assistance?{" "}
            <Link href="/contact" className={styles.helperLink}>
              Talk to an engineer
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
                <span>Loading authentication...</span>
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
