"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Eye,
  EyeOff,
  Loader2,
  LogOut,
  MessageSquare,
  Plus,
  ShieldAlert,
} from "lucide-react";
import styles from "./AuthFlow.module.css";
import OnboardingShowcase from "./OnboardingShowcase";
import GoogleSignInButton from "./GoogleSignInButton";
import {
  CoreApiError,
  CoreAuthResponse,
  CoreOtpChallengeResponse,
  CorePendingInvite,
  CoreUserSummary,
  CoreWorkspaceSummary,
  acceptPendingInvite,
  getWorkspaces,
  googleSignIn,
  loginUser,
  logoutUser,
  requestLoginOtp,
  requestSignupOtp,
  resendAuthOtp,
  resolveVerticalDestinationUrl,
  switchWorkspace,
  tryRefreshSession,
  verifyAuthOtp,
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

function getPasswordStrength(pw: string): { score: 0 | 1 | 2 | 3 | 4; label: string } {
  if (!pw) return { score: 0, label: "" };
  let points = 0;
  if (pw.length >= 8) points += 1;
  if (pw.length >= 12) points += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) points += 1;
  if (/[0-9]/.test(pw) || /[^A-Za-z0-9]/.test(pw)) points += 1;
  if (points <= 2) return { score: points as 1 | 2, label: points <= 1 ? "Weak" : "Fair" };
  if (points === 3) return { score: 3, label: "Good" };
  return { score: 4, label: "Strong" };
}

function OtpCodeInputs({
  digits,
  onChange,
  disabled,
  onComplete,
}: {
  digits: string[];
  onChange: (next: string[]) => void;
  disabled?: boolean;
  onComplete: (code: string) => void;
}) {
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  const handleSetDigit = (index: number, raw: string) => {
    const clean = raw.replace(/\D/g, "");
    if (!clean) {
      const next = [...digits];
      next[index] = "";
      onChange(next);
      return;
    }

    // Handle multi-digit paste cleanly
    if (clean.length > 1) {
      const next = [...digits];
      for (let i = 0; i < 6; i += 1) {
        if (index + i < 6 && i < clean.length) {
          next[index + i] = clean[i];
        }
      }
      onChange(next);
      const focusIdx = Math.min(5, index + clean.length);
      inputRefs.current[focusIdx]?.focus();
      const joined = next.join("");
      if (joined.length === 6) {
        onComplete(joined);
      }
      return;
    }

    const next = [...digits];
    next[index] = clean;
    onChange(next);
    if (index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
    const joined = next.join("");
    if (joined.length === 6) {
      onComplete(joined);
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowLeft" && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  return (
    <div className={styles.otpGrid} role="group" aria-label="6-digit WhatsApp verification code">
      {digits.map((digit, idx) => (
        <input
          key={idx}
          ref={(el) => {
            inputRefs.current[idx] = el;
          }}
          type="text"
          inputMode="numeric"
          autoComplete={idx === 0 ? "one-time-code" : "off"}
          maxLength={6}
          disabled={disabled}
          value={digit}
          onChange={(e) => handleSetDigit(idx, e.target.value)}
          onKeyDown={(e) => handleKeyDown(idx, e)}
          onPaste={(e) => {
            const pasted = e.clipboardData.getData("text");
            if (pasted && /\d/.test(pasted)) {
              e.preventDefault();
              handleSetDigit(idx, pasted);
            }
          }}
          aria-label={`Digit ${idx + 1}`}
          className={styles.otpBox}
        />
      ))}
    </div>
  );
}

function AuthEntryInner({ initialMode }: { initialMode: "signup" | "login" }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const prefersReducedMotion = useReducedMotion();

  const planParam = searchParams.get("plan") || "";
  const verticalParam = searchParams.get("vertical") || searchParams.get("sector") || "";
  const lockedParam = searchParams.get("locked") === "1";
  const manageParam = searchParams.get("manage") === "1";
  const nextParam = sanitizeNextPath(searchParams.get("next"));

  const isSignup = initialMode === "signup";
  const [loginMethod, setLoginMethod] = useState<"password" | "whatsapp_otp">("password");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [requiresTotp, setRequiresTotp] = useState(false);
  const [totpCode, setTotpCode] = useState("");
  const [pendingGoogleCredential, setPendingGoogleCredential] = useState<string | null>(null);

  // WhatsApp OTP challenge state
  const [otpChallenge, setOtpChallenge] = useState<CoreOtpChallengeResponse | null>(null);
  const [otpDigits, setOtpDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resending, setResending] = useState(false);

  const [checkingSession, setCheckingSession] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [acceptingInviteId, setAcceptingInviteId] = useState<string | null>(null);
  const [openingWorkspaceId, setOpeningWorkspaceId] = useState<string | null>(null);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [signedInUser, setSignedInUser] = useState<CoreUserSummary | null>(null);
  const [activeWorkspaces, setActiveWorkspaces] = useState<CoreWorkspaceSummary[]>([]);
  const [pendingInvites, setPendingInvites] = useState<CorePendingInvite[]>([]);

  const passwordStrength = getPasswordStrength(password);

  const buildOnboardingHref = useCallback(() => {
    const qs = new URLSearchParams();
    if (verticalParam) qs.set("vertical", verticalParam);
    if (planParam) qs.set("plan", planParam);
    if (lockedParam) qs.set("locked", "1");
    const query = qs.toString();
    return query ? `/onboarding?${query}` : "/onboarding";
  }, [verticalParam, planParam, lockedParam]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = window.setTimeout(() => setResendCooldown((prev) => Math.max(0, prev - 1)), 1000);
    return () => window.clearTimeout(t);
  }, [resendCooldown]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const token = await tryRefreshSession();
        if (!token || !active) return;
        const ws = await getWorkspaces();
        if (!active) return;
        const workspaces = ws.activeWorkspaces || [];
        const invites = ws.pendingInvites || [];
        if (!isSignup && !manageParam && !nextParam && workspaces.length === 1 && invites.length === 0) {
          const onlyWs = workspaces[0];
          setOpeningWorkspaceId(onlyWs.tenantId);
          try {
            await switchWorkspace(onlyWs.tenantId);
            window.location.href = resolveVerticalDestinationUrl(onlyWs.vertical, onlyWs.hostUrl, "/");
            return;
          } catch {
            if (active) setOpeningWorkspaceId(null);
          }
        }
        setSignedInUser(ws.user);
        setActiveWorkspaces(workspaces);
        setPendingInvites(invites);
      } catch {
        // No active session
      } finally {
        if (active) setCheckingSession(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [isSignup, manageParam, nextParam]);

  const finishAuthenticatedSession = useCallback(
    async (authRes: CoreAuthResponse) => {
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

      // Unified SSO auto-launch: returning user with 1 paid workspace lands directly inside their live OS
      // (identical experience whether they log in via tharo.tech/login or salon.tharo.tech/login)
      if (!isSignup && !manageParam && workspaces.length === 1 && invites.length === 0) {
        const onlyWs = workspaces[0];
        setOpeningWorkspaceId(onlyWs.tenantId);
        try {
          await switchWorkspace(onlyWs.tenantId);
          window.location.href = resolveVerticalDestinationUrl(onlyWs.vertical, onlyWs.hostUrl, "/");
          return;
        } catch {
          setOpeningWorkspaceId(null);
        }
      }

      setSignedInUser(authRes.user);
      setActiveWorkspaces(workspaces);
      setPendingInvites(invites);
    },
    [nextParam, router, buildOnboardingHref, isSignup, manageParam]
  );

  const handleGoogleCredential = useCallback(
    async (credential: string, explicitTotp?: string) => {
      if (!credential || submitting) return;
      setErrorMsg(null);
      setSubmitting(true);
      try {
        const authRes = await googleSignIn({
          credential,
          ...(explicitTotp ? { totpCode: explicitTotp } : {}),
        });
        setPendingGoogleCredential(null);
        setRequiresTotp(false);
        setTotpCode("");
        await finishAuthenticatedSession(authRes);
      } catch (err: unknown) {
        if (err instanceof CoreApiError && (err.requires2FA || err.code === "TOTP_REQUIRED" || err.code === "INVALID_TOTP")) {
          setPendingGoogleCredential(credential);
          setRequiresTotp(true);
          setTotpCode("");
          setErrorMsg(err.code === "INVALID_TOTP" ? "Invalid 6-digit authenticator code." : null);
        } else {
          setPendingGoogleCredential(null);
          setErrorMsg(
            err instanceof Error ? err.message : "Google sign-in failed. Please try again."
          );
        }
      } finally {
        setSubmitting(false);
      }
    },
    [submitting, finishAuthenticatedSession]
  );

  const handleVerifyOtpCode = useCallback(
    async (explicitCode?: string) => {
      if (!otpChallenge || submitting) return;
      const cleanCode = (explicitCode ?? otpDigits.join("")).replace(/\D/g, "");
      if (cleanCode.length !== 6) {
        setErrorMsg("Enter all 6 digits from your WhatsApp message.");
        return;
      }
      const cleanTotp = totpCode.replace(/\D/g, "").slice(0, 6);
      if (requiresTotp && cleanTotp.length !== 6) {
        setErrorMsg("Enter your 6-digit authenticator code.");
        return;
      }

      setErrorMsg(null);
      setSubmitting(true);
      try {
        const authRes = await verifyAuthOtp({
          challengeId: otpChallenge.challengeId,
          code: cleanCode,
          ...(requiresTotp && cleanTotp ? { totpCode: cleanTotp } : {}),
        });
        setOtpChallenge(null);
        setOtpDigits(["", "", "", "", "", ""]);
        finishAuthenticatedSession(authRes);
      } catch (err: unknown) {
        if (err instanceof CoreApiError && (err.requires2FA || err.code === "TOTP_REQUIRED")) {
          setRequiresTotp(true);
          setTotpCode("");
          setErrorMsg(null);
        } else {
          setErrorMsg(
            err instanceof Error ? err.message : "Could not verify that code. Please try again."
          );
        }
      } finally {
        setSubmitting(false);
      }
    },
    [otpChallenge, otpDigits, submitting, requiresTotp, totpCode, finishAuthenticatedSession]
  );

  const handleResendOtp = async () => {
    if (!otpChallenge || resending || resendCooldown > 0) return;
    setErrorMsg(null);
    setResending(true);
    try {
      const next = await resendAuthOtp({ challengeId: otpChallenge.challengeId });
      setOtpChallenge(next);
      setOtpDigits(["", "", "", "", "", ""]);
      setResendCooldown(next.retryAfterSeconds || 60);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Could not resend code right now.");
    } finally {
      setResending(false);
    }
  };

  const handleSubmitSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (name.trim().length < 2) {
      setErrorMsg("Please enter your full name (minimum 2 characters).");
      return;
    }
    if (phone.replace(/\D/g, "").length < 10) {
      setErrorMsg("Enter a valid WhatsApp phone number.");
      return;
    }
    if (password.length < 8) {
      setErrorMsg("Password must be at least 8 characters long.");
      return;
    }

    setErrorMsg(null);
    setSubmitting(true);
    try {
      const challenge = await requestSignupOtp({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
      });
      setOtpChallenge(challenge);
      setOtpDigits(["", "", "", "", "", ""]);
      setResendCooldown(challenge.retryAfterSeconds || 60);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Unable to send WhatsApp verification code right now."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    if (loginMethod === "whatsapp_otp") {
      if (phone.replace(/\D/g, "").length < 10) {
        setErrorMsg("Enter a valid WhatsApp phone number.");
        return;
      }
      setErrorMsg(null);
      setSubmitting(true);
      try {
        const challenge = await requestLoginOtp({ phone: phone.trim() });
        setOtpChallenge(challenge);
        setOtpDigits(["", "", "", "", "", ""]);
        setResendCooldown(challenge.retryAfterSeconds || 60);
      } catch (err: unknown) {
        setErrorMsg(
          err instanceof Error ? err.message : "Unable to send WhatsApp login code right now."
        );
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (password.length < 8) {
      setErrorMsg("Password must be at least 8 characters long.");
      return;
    }
    const cleanTotp = totpCode.replace(/\D/g, "").slice(0, 6);
    if (requiresTotp && cleanTotp.length !== 6) {
      setErrorMsg("Enter the 6-digit code from your authenticator app.");
      return;
    }

    setErrorMsg(null);
    setSubmitting(true);
    try {
      const authRes = await loginUser({
        email: email.trim(),
        password,
        ...(requiresTotp && cleanTotp ? { totpCode: cleanTotp } : {}),
      });
      finishAuthenticatedSession(authRes);
    } catch (err: unknown) {
      if (err instanceof CoreApiError && (err.requires2FA || err.code === "TOTP_REQUIRED")) {
        setRequiresTotp(true);
        setTotpCode("");
        setErrorMsg(null);
      } else {
        setErrorMsg(
          err instanceof Error ? err.message : "Unable to sign in right now. Please try again."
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
    setPendingGoogleCredential(null);
    setOtpChallenge(null);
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

  const resetOtpStep = () => {
    setOtpChallenge(null);
    setOtpDigits(["", "", "", "", "", ""]);
    setRequiresTotp(false);
    setTotpCode("");
    setErrorMsg(null);
  };

  if (checkingSession) {
    return (
      <section className={styles.pageSection}>
        <div className={`${styles.flowShell} ${styles.narrowShell}`}>
          <div className={styles.card}>
            <div className={styles.loadingCenter}>
              <Loader2 size={16} className={styles.spin} />
              <span>Checking your session...</span>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // Signed-in workspace switcher
  if (signedInUser) {
    return (
      <section className={styles.pageSection}>
        <div className={styles.editorialGrid}>
          <aside className={styles.mediaPanel}>
            <Image
              src="/images/auth-courtyard.jpg"
              alt="Sunlit sandstone courtyard hallway"
              fill
              sizes="(max-width: 900px) 100vw, 440px"
              className={styles.mediaImg}
            />
            <div className={styles.mediaScrim} aria-hidden="true" />
            <div className={styles.mediaOverlay}>
              <p className={styles.mediaCaption}>Your workspaces, all under one login.</p>
            </div>
          </aside>

          <div className={styles.formPanel}>
            <div className={styles.cardHeader}>
              <div className={styles.headerBlock}>
                <span className={styles.stepLabel}>{signedInUser.email}</span>
                <h1 className={styles.pageTitle}>
                  Welcome back,{" "}
                  <em className={styles.titleItalic}>{signedInUser.name.split(" ")[0]}.</em>
                </h1>
              </div>
              <button type="button" onClick={handleSignOut} className={styles.outlineBtn}>
                <LogOut size={13} />
                <span>Sign out</span>
              </button>
            </div>

            {errorMsg && (
              <div role="alert" className={styles.alertError}>
                <ShieldAlert size={15} style={{ flexShrink: 0, marginTop: "2px" }} />
                <span>{errorMsg}</span>
              </div>
            )}

            {pendingInvites.length > 0 && (
              <div className={styles.listStack}>
                <span className={styles.label}>Pending invitations</span>
                {pendingInvites.map((inv) => (
                  <div key={inv.id} className={styles.listRowCard}>
                    <div>
                      <div className={styles.rowTitle}>{inv.workspaceName}</div>
                      <div className={styles.rowMeta}>
                        {VERTICAL_LABELS[inv.vertical] || "Workspace"} &middot;{" "}
                        {inv.role.replace(/_/g, " ")}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={acceptingInviteId === inv.id}
                      onClick={() => void handleAcceptInvite(inv)}
                      className={styles.smallPrimaryBtn}
                    >
                      {acceptingInviteId === inv.id ? (
                        <Loader2 size={13} className={styles.spin} />
                      ) : (
                        <ArrowRight size={13} />
                      )}
                      <span>Accept</span>
                    </button>
                  </div>
                ))}
              </div>
            )}

            {activeWorkspaces.length > 0 ? (
              <div className={styles.listStack}>
                <span className={styles.label}>Active workspaces</span>
                {activeWorkspaces.map((ws) => {
                  const busy = openingWorkspaceId === ws.tenantId;
                  return (
                    <div key={ws.tenantId} className={styles.listRowCard}>
                      <div>
                        <div className={styles.rowTitle}>{ws.name}</div>
                        <div className={styles.rowMeta}>
                          {VERTICAL_LABELS[ws.vertical] || "Workspace"} &middot;{" "}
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
                          <MessageSquare size={13} />
                          <span>WhatsApp</span>
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleOpenWorkspace(ws, "app")}
                          className={styles.smallPrimaryBtn}
                        >
                          {busy ? (
                            <Loader2 size={13} className={styles.spin} />
                          ) : (
                            <ArrowRight size={13} />
                          )}
                          <span>Open</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className={styles.alertInfo}>
                <span>
                  No workspace yet. Choose a plan to start, or ask your owner to invite{" "}
                  <strong>{signedInUser.email}</strong>.
                </span>
                <div>
                  <button type="button" onClick={handleCopyEmail} className={styles.outlineBtn}>
                    {copiedEmail ? <Check size={13} /> : <Copy size={13} />}
                    <span>{copiedEmail ? "Copied" : "Copy email"}</span>
                  </button>
                </div>
              </div>
            )}

            <Link href={buildOnboardingHref()} className={styles.primarySubmit}>
              <Plus size={15} />
              <span>
                {activeWorkspaces.length > 0 ? "Create new workspace" : "Choose product & plan"}
              </span>
            </Link>
          </div>
        </div>
      </section>
    );
  }

  // Shared 6-digit WhatsApp OTP Verification View (for both /signup and /login)
  if (otpChallenge) {
    return (
      <section className={styles.pageSection}>
        <div className={styles.editorialGrid}>
          {isSignup ? (
            <OnboardingShowcase />
          ) : (
            <aside className={styles.mediaPanel}>
              <Image
                src="/images/auth-reception.jpg"
                alt="Minimalist boutique reception desk in walnut and travertine"
                fill
                priority
                sizes="(max-width: 900px) 100vw, 440px"
                className={styles.mediaImg}
              />
              <div className={styles.mediaScrim} aria-hidden="true" />
              <div className={styles.mediaOverlay}>
                <p className={styles.mediaCaption}>Pick up right where your team left off.</p>
              </div>
            </aside>
          )}

          <div className={styles.formPanel}>
            <div className={styles.headerBlock}>
              <span className={styles.stepLabel}>WhatsApp Verification</span>
              <h1 className={styles.pageTitle}>
                Enter your <em className={styles.titleItalic}>code.</em>
              </h1>
              <p className={styles.pageSubtitle}>
                We sent a 6-digit code on WhatsApp to{" "}
                <strong>{otpChallenge.maskedPhone}</strong>.
              </p>
            </div>

            {errorMsg && (
              <div role="alert" className={styles.alertError}>
                <ShieldAlert size={15} style={{ flexShrink: 0, marginTop: "2px" }} />
                <span>{errorMsg}</span>
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleVerifyOtpCode();
              }}
              className={styles.form}
            >
              <OtpCodeInputs
                digits={otpDigits}
                onChange={setOtpDigits}
                disabled={submitting}
                onComplete={(code) => {
                  if (!requiresTotp) void handleVerifyOtpCode(code);
                }}
              />

              {requiresTotp && (
                <div className={styles.fieldGroup}>
                  <label htmlFor="otp-totp" className={styles.label}>
                    Authenticator code (6 digits)
                  </label>
                  <input
                    id="otp-totp"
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
              )}

              {otpChallenge.devPreviewCode && (
                <div className={styles.otpDevHint}>
                  Dev mode code: <strong>{otpChallenge.devPreviewCode}</strong>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || otpDigits.join("").length !== 6}
                className={styles.primarySubmit}
              >
                {submitting ? (
                  <>
                    <Loader2 size={15} className={styles.spin} />
                    <span>Verifying...</span>
                  </>
                ) : (
                  <>
                    <span>Verify &amp; continue</span>
                    <ArrowRight size={15} />
                  </>
                )}
              </button>
            </form>

            <div className={styles.otpMetaRow}>
              <button type="button" onClick={resetOtpStep} className={styles.textBtn}>
                <ArrowLeft size={12} style={{ display: "inline", marginRight: "4px" }} />
                Change details
              </button>
              <button
                type="button"
                disabled={resendCooldown > 0 || resending}
                onClick={() => void handleResendOtp()}
                className={styles.textBtn}
              >
                {resending
                  ? "Sending..."
                  : resendCooldown > 0
                  ? `Resend in ${resendCooldown}s`
                  : "Resend code"}
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // Dedicated Google Sign-In TOTP challenge view (works cleanly from both /login and /signup)
  if (pendingGoogleCredential && requiresTotp) {
    return (
      <section className={styles.pageSection}>
        <div className={styles.editorialGrid}>
          {isSignup ? (
            <OnboardingShowcase />
          ) : (
            <aside className={styles.mediaPanel}>
              <Image
                src="/images/auth-reception.jpg"
                alt="Minimalist boutique reception desk in walnut and travertine"
                fill
                priority
                sizes="(max-width: 900px) 100vw, 440px"
                className={styles.mediaImg}
              />
              <div className={styles.mediaScrim} aria-hidden="true" />
              <div className={styles.mediaOverlay}>
                <p className={styles.mediaCaption}>Pick up right where your team left off.</p>
              </div>
            </aside>
          )}

          <div className={styles.formPanel}>
            <div className={styles.headerBlock}>
              <span className={styles.stepLabel}>Two-Factor Verification</span>
              <h1 className={styles.pageTitle}>
                Enter your <em className={styles.titleItalic}>code.</em>
              </h1>
              <p className={styles.pageSubtitle}>
                Enter the 6-digit code from your authenticator app to finish signing in with Google.
              </p>
            </div>

            {errorMsg && (
              <div role="alert" className={styles.alertError}>
                <ShieldAlert size={15} style={{ flexShrink: 0, marginTop: "2px" }} />
                <span>{errorMsg}</span>
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const cleanTotp = totpCode.replace(/\D/g, "").slice(0, 6);
                if (cleanTotp.length !== 6) {
                  setErrorMsg("Enter the 6-digit code from your authenticator app.");
                  return;
                }
                void handleGoogleCredential(pendingGoogleCredential, cleanTotp);
              }}
              className={styles.form}
            >
              <div className={styles.fieldGroup}>
                <label htmlFor="google-totp" className={styles.label}>
                  Authenticator code (6 digits)
                </label>
                <input
                  id="google-totp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  autoFocus
                  required
                  placeholder="000000"
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  className={styles.input}
                />
              </div>

              <button
                type="submit"
                disabled={submitting || totpCode.replace(/\D/g, "").length !== 6}
                className={styles.primarySubmit}
              >
                {submitting ? (
                  <>
                    <Loader2 size={15} className={styles.spin} />
                    <span>Verifying...</span>
                  </>
                ) : (
                  <>
                    <span>Verify &amp; sign in</span>
                    <ArrowRight size={15} />
                  </>
                )}
              </button>
            </form>

            <div className={styles.otpMetaRow}>
              <button
                type="button"
                onClick={() => {
                  setPendingGoogleCredential(null);
                  setRequiresTotp(false);
                  setTotpCode("");
                  setErrorMsg(null);
                }}
                className={styles.textBtn}
              >
                <ArrowLeft size={12} style={{ display: "inline", marginRight: "4px" }} />
                Change account
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // Dedicated Sign In (/login)
  if (!isSignup) {
    return (
      <section className={styles.pageSection}>
        <div className={styles.editorialGrid}>
          <aside className={styles.mediaPanel}>
            <Image
              src="/images/auth-reception.jpg"
              alt="Minimalist boutique reception desk in walnut and travertine"
              fill
              priority
              sizes="(max-width: 900px) 100vw, 440px"
              className={styles.mediaImg}
            />
            <div className={styles.mediaScrim} aria-hidden="true" />
            <div className={styles.mediaOverlay}>
              <p className={styles.mediaCaption}>Pick up right where your team left off.</p>
            </div>
          </aside>

          <div className={styles.formPanel}>
            <div className={styles.headerBlock}>
              <span className={styles.stepLabel}>Tharo Workspace</span>
              <h1 className={styles.pageTitle}>
                Welcome <em className={styles.titleItalic}>back.</em>
              </h1>
              <p className={styles.pageSubtitle}>Sign in to open your workspace.</p>
            </div>

            <div className={styles.modeTabs} role="tablist" aria-label="Sign in method">
              {(["password", "whatsapp_otp"] as const).map((method) => {
                const active = loginMethod === method;
                return (
                  <button
                    key={method}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setLoginMethod(method);
                      setErrorMsg(null);
                      setRequiresTotp(false);
                    }}
                    className={`${styles.modeTab} ${active ? styles.modeTabActive : ""}`}
                  >
                    {active && (
                      <motion.span
                        layoutId="loginMethodIndicator"
                        transition={{ type: "spring", duration: 0.28, bounce: 0 }}
                        className={styles.modeTabIndicator}
                      />
                    )}
                    <span>{method === "password" ? "Email & password" : "WhatsApp OTP"}</span>
                  </button>
                );
              })}
            </div>

            {errorMsg && (
              <div role="alert" className={styles.alertError}>
                <ShieldAlert size={15} style={{ flexShrink: 0, marginTop: "2px" }} />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmitLogin} className={styles.form}>
              <AnimatePresence mode="wait" initial={false}>
                {loginMethod === "whatsapp_otp" ? (
                  <motion.div
                    key="otp-login"
                    initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
                    animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
                    className={styles.fieldGroup}
                  >
                    <label htmlFor="auth-phone" className={styles.label}>
                      WhatsApp number
                    </label>
                    <input
                      id="auth-phone"
                      type="tel"
                      required
                      autoComplete="tel"
                      placeholder="+91 98200 12345"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className={styles.input}
                    />
                  </motion.div>
                ) : (
                  <motion.div
                    key="pw-login"
                    initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
                    animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
                    style={{ display: "flex", flexDirection: "column", gap: "1.05rem" }}
                  >
                    <div className={styles.fieldGroup}>
                      <label htmlFor="auth-email" className={styles.label}>
                        Work email
                      </label>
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

                    <div className={styles.fieldGroup}>
                      <label htmlFor="auth-password" className={styles.label}>
                        Password
                      </label>
                      <div className={styles.inputWrap}>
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
                          {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                        </button>
                      </div>
                    </div>

                    {requiresTotp && (
                      <div className={styles.fieldGroup}>
                        <div className={styles.fieldHeaderRow}>
                          <label htmlFor="auth-totp" className={styles.label}>
                            Authenticator code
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
                        <input
                          id="auth-totp"
                          type="text"
                          inputMode="numeric"
                          autoComplete="one-time-code"
                          maxLength={6}
                          required
                          placeholder="000000"
                          value={totpCode}
                          onChange={(e) =>
                            setTotpCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                          }
                          className={styles.input}
                        />
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>

              <button type="submit" disabled={submitting} className={styles.primarySubmit}>
                {submitting ? (
                  <>
                    <Loader2 size={15} className={styles.spin} />
                    <span>{loginMethod === "whatsapp_otp" ? "Sending code..." : "Signing in..."}</span>
                  </>
                ) : (
                  <>
                    <span>
                      {loginMethod === "whatsapp_otp" ? "Send WhatsApp code" : "Sign in"}
                    </span>
                    <ArrowRight size={15} />
                  </>
                )}
              </button>
            </form>

            {!requiresTotp && (
              <GoogleSignInButton
                onCredential={(cred) => void handleGoogleCredential(cred)}
                onError={(msg) => setErrorMsg(msg)}
                text="signin_with"
              />
            )}

            <div className={styles.authMetaFooter}>
              <div className={styles.switchRow}>
                <span>New to Tharo?</span>
                <Link href="/signup" className={styles.textActionLink}>
                  <span>Create workspace</span>
                  <ArrowRight size={13} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // Dedicated Sign Up (/signup) with WhatsApp OTP verification
  return (
    <section className={styles.pageSection}>
      <div className={styles.editorialGrid}>
        <OnboardingShowcase />

        <div className={styles.formPanel}>
          <div className={styles.headerBlock}>
            <span className={styles.stepLabel}>Step 1 of 3</span>
            <h1 className={styles.pageTitle}>
              Create your <em className={styles.titleItalic}>account.</em>
            </h1>
            <p className={styles.pageSubtitle}>
              {lockedParam && verticalParam.toLowerCase() === "salon"
                ? "Salon & Spa OS is pre-selected. Verify your WhatsApp number to complete your salon setup."
                : "Verify your WhatsApp number, then choose your plan."}
            </p>
          </div>

          {lockedParam && verticalParam.toLowerCase() === "salon" && (
            <div className={styles.alertSuccess}>
              <span>
                Creating a new <strong>Salon &amp; Spa OS</strong> workspace.
              </span>
            </div>
          )}

          {errorMsg && (
            <div role="alert" className={styles.alertError}>
              <ShieldAlert size={15} style={{ flexShrink: 0, marginTop: "2px" }} />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmitSignup} className={styles.form}>
            <div className={styles.fieldGroup}>
              <label htmlFor="auth-name" className={styles.label}>
                Full name
              </label>
              <input
                id="auth-name"
                type="text"
                required
                minLength={2}
                maxLength={100}
                autoComplete="name"
                placeholder="Riya Patel"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={styles.input}
              />
            </div>

            <div className={styles.fieldGroup}>
              <label htmlFor="auth-phone" className={styles.label}>
                WhatsApp number
              </label>
              <input
                id="auth-phone"
                type="tel"
                required
                autoComplete="tel"
                placeholder="+91 98200 12345"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className={styles.input}
              />
            </div>

            <div className={styles.fieldGroup}>
              <label htmlFor="auth-email" className={styles.label}>
                Work email
              </label>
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

            <div className={styles.fieldGroup}>
              <label htmlFor="auth-password" className={styles.label}>
                Password <span className={styles.labelMuted}>(8+ characters)</span>
              </label>
              <div className={styles.inputWrap}>
                <input
                  id="auth-password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  maxLength={128}
                  autoComplete="new-password"
                  placeholder="Create a password"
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
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              {password.length > 0 && (
                <div className={styles.strengthRow} aria-live="polite">
                  <div className={styles.strengthBars}>
                    {[1, 2, 3, 4].map((bar) => (
                      <span
                        key={bar}
                        className={`${styles.strengthBar} ${
                          bar <= passwordStrength.score
                            ? passwordStrength.score <= 2
                              ? styles.strengthBarWeak
                              : styles.strengthBarStrong
                            : ""
                        }`}
                      />
                    ))}
                  </div>
                  <span className={styles.strengthLabel}>{passwordStrength.label}</span>
                </div>
              )}
            </div>

            <button type="submit" disabled={submitting} className={styles.primarySubmit}>
              {submitting ? (
                <>
                  <Loader2 size={15} className={styles.spin} />
                  <span>Sending WhatsApp code...</span>
                </>
              ) : (
                <>
                  <span>Send WhatsApp code</span>
                  <ArrowRight size={15} />
                </>
              )}
            </button>
          </form>

          <GoogleSignInButton
            onCredential={(cred) => void handleGoogleCredential(cred)}
            onError={(msg) => setErrorMsg(msg)}
            text="signup_with"
          />

          <div className={styles.authMetaFooter}>
            <div className={styles.switchRow}>
              <span>
                Already have an account?{" "}
                <Link
                  href={lockedParam || verticalParam ? `/login${verticalParam ? `?vertical=${encodeURIComponent(verticalParam)}${lockedParam ? "&locked=1" : ""}` : ""}` : "/login"}
                  className={styles.textActionLink}
                >
                  Sign in
                </Link>
              </span>
              <Link href="/pricing" className={styles.subtleLink}>
                Compare plans
              </Link>
            </div>
            <p className={styles.legalNote}>
              By continuing, you agree to our{" "}
              <Link href="/terms" className={styles.subtleLink}>
                Terms
              </Link>{" "}
              and{" "}
              <Link href="/privacy" className={styles.subtleLink}>
                Privacy Policy
              </Link>
              .
            </p>
          </div>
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
                <Loader2 size={16} className={styles.spin} />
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
