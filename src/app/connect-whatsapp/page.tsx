"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Loader2,
  MessageSquare,
  RefreshCw,
  ShieldAlert,
  X,
} from "lucide-react";
import styles from "@/components/auth/AuthFlow.module.css";
import OnboardingStepper from "@/components/auth/OnboardingStepper";
import {
  CoreChannelSummary,
  CoreChannelsResponse,
  CoreWorkspaceSummary,
  completeEmbeddedSignup,
  getTenantChannels,
  getWorkspaces,
  resolveVerticalDestinationUrl,
  retryCoexHistorySync,
  switchWorkspace,
  tryRefreshSession,
} from "@/lib/tharoCoreClient";
import { launchMetaEmbeddedSignupV5 } from "@/lib/metaEmbeddedSignup";

function defaultLineLabelForVertical(vertical?: string | null): string {
  const v = String(vertical || "").toLowerCase();
  if (v === "salon") return "Main Salon Reception";
  if (v === "dental" || v === "clinic") return "Clinic Front Desk";
  if (v === "wedding") return "Event Concierge Line";
  if (v === "broker_os" || v === "developer_os" || v === "real_estate") {
    return "Property Sales Desk";
  }
  return "Primary Business WhatsApp";
}

function formatModeLabel(mode?: string | null): string {
  const m = String(mode || "").toLowerCase();
  if (m === "coex" || m === "coexistence") return "WhatsApp Business App Coexistence";
  return "Dedicated Cloud API";
}

const PREFLIGHT_STEPS = [
  {
    scope: "All connections",
    text: "Sign in to your Facebook Business admin account in this browser first (keep 2FA handy), and ensure this number is not tied to an old provider.",
  },
  {
    scope: "If keeping your existing WhatsApp Business App (Coexistence)",
    text: "Update WhatsApp Business App on your phone and confirm Settings > Account > Business Platform is empty.",
  },
  {
    scope: "If keeping your existing WhatsApp Business App (Coexistence)",
    text: "Turn off Automatic Events and Automatic Labels before scanning the QR, and choose your chat history import preference carefully (locked after connecting).",
  },
] as const;

function ConnectWhatsAppInner() {
  const searchParams = useSearchParams();
  const requestedTenantId = searchParams.get("tenantId") || "";

  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [workspaces, setWorkspaces] = useState<CoreWorkspaceSummary[]>([]);
  const [selectedWorkspace, setSelectedWorkspace] = useState<CoreWorkspaceSummary | null>(null);

  const [channelsState, setChannelsState] = useState<CoreChannelsResponse | null>(null);
  const [lineLabel, setLineLabel] = useState("Primary Business WhatsApp");
  const [launchingSignup, setLaunchingSignup] = useState(false);
  const [preflightModalOpen, setPreflightModalOpen] = useState(false);
  const [syncingChannelId, setSyncingChannelId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadChannelsForWorkspace = useCallback(async (ws: CoreWorkspaceSummary) => {
    await switchWorkspace(ws.tenantId);
    const chData = await getTenantChannels();
    setChannelsState(chData);
    setLineLabel((prev) => prev || defaultLineLabelForVertical(ws.vertical));
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const token = await tryRefreshSession();
        if (!token) {
          if (active) setIsAuthenticated(false);
          return;
        }
        const wsRes = await getWorkspaces();
        if (!active) return;
        setIsAuthenticated(true);
        const list = wsRes.activeWorkspaces || [];
        setWorkspaces(list);

        if (list.length > 0) {
          const chosen =
            (requestedTenantId ? list.find((w) => w.tenantId === requestedTenantId) : undefined) ||
            (wsRes.activeTenantId
              ? list.find((w) => w.tenantId === wsRes.activeTenantId)
              : undefined) ||
            list[0];
          setSelectedWorkspace(chosen);
          setLineLabel(defaultLineLabelForVertical(chosen.vertical));
          await loadChannelsForWorkspace(chosen);
        }
      } catch (err: unknown) {
        if (active) {
          setErrorMsg(
            err instanceof Error ? err.message : "Unable to load workspace WhatsApp settings."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [requestedTenantId, loadChannelsForWorkspace]);

  const handleWorkspaceChange = async (tenantId: string) => {
    const nextWs = workspaces.find((w) => w.tenantId === tenantId);
    if (!nextWs) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setSelectedWorkspace(nextWs);
    setLineLabel(defaultLineLabelForVertical(nextWs.vertical));
    setLoading(true);
    try {
      await loadChannelsForWorkspace(nextWs);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Unable to switch workspace.");
    } finally {
      setLoading(false);
    }
  };

  const handleLaunchEmbeddedSignup = async () => {
    if (!selectedWorkspace || launchingSignup) return;
    const cleanLabel = lineLabel.trim();
    if (!cleanLabel) {
      setErrorMsg("Enter a descriptive label for your WhatsApp line first.");
      return;
    }
    if (!channelsState?.metaAppId || !channelsState?.metaConfigId) {
      setErrorMsg("Meta Embedded Signup credentials are pending setup on the backend.");
      return;
    }

    setErrorMsg(null);
    setSuccessMsg(null);
    setLaunchingSignup(true);

    try {
      const { code, sessionMeta } = await launchMetaEmbeddedSignupV5({
        metaAppId: channelsState.metaAppId,
        metaConfigId: channelsState.metaConfigId,
      });

      const result = await completeEmbeddedSignup({
        code,
        label: cleanLabel,
        isDefault: (channelsState.channels || []).length === 0,
        sessionMeta,
      });

      await loadChannelsForWorkspace(selectedWorkspace);
      const isCoex = result.detectedMode === "coex";
      setSuccessMsg(
        isCoex
          ? `Connected "${result.channel.label}" (${result.channel.displayPhoneNumber || "WhatsApp"}) in WhatsApp Business App Coexistence mode.`
          : `Connected "${result.channel.label}" (${result.channel.displayPhoneNumber || "WhatsApp"}) on WhatsApp Cloud API.`
      );
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Meta Embedded Signup did not complete. Please retry."
      );
    } finally {
      setLaunchingSignup(false);
    }
  };

  const handleRetryHistorySync = async (channel: CoreChannelSummary) => {
    if (!selectedWorkspace || syncingChannelId) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setSyncingChannelId(channel.channelId);
    try {
      const res = await retryCoexHistorySync(channel.channelId);
      await loadChannelsForWorkspace(selectedWorkspace);
      setSuccessMsg(
        res.message ||
          (res.historySyncStatus === "completed"
            ? "Contacts and chat history sync is already complete."
            : "Requested WhatsApp Business App contacts and chat history sync.")
      );
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Unable to trigger history sync.");
    } finally {
      setSyncingChannelId(null);
    }
  };

  if (loading) {
    return (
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
    );
  }

  if (!isAuthenticated) {
    return (
      <section className={styles.pageSection}>
        <div className={styles.editorialGrid}>
          <aside className={styles.mediaPanel}>
            <Image
              src="/images/auth-courtyard.jpg"
              alt="Sunlit sandstone courtyard hallway"
              fill
              priority
              sizes="(max-width: 900px) 100vw, 440px"
              className={styles.mediaImg}
            />
            <div className={styles.mediaScrim} aria-hidden="true" />
            <div className={styles.mediaOverlay}>
              <p className={styles.mediaCaption}>Keep your existing business number.</p>
            </div>
          </aside>

          <div className={styles.formPanel}>
            <div className={styles.headerBlock}>
              <span className={styles.stepLabel}>Step 3 of 3</span>
              <h1 className={styles.pageTitle}>
                Sign in to connect <em className={styles.titleItalic}>WhatsApp.</em>
              </h1>
              <p className={styles.pageSubtitle}>
                Log in to link your number through Meta Embedded Signup.
              </p>
            </div>
            <Link href="/login?next=/connect-whatsapp" className={styles.primarySubmit}>
              <span>Sign in</span>
              <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </section>
    );
  }

  if (!selectedWorkspace) {
    return (
      <section className={styles.pageSection}>
        <div className={`${styles.flowShell} ${styles.narrowShell}`}>
          <div className={styles.card}>
            <div className={styles.headerBlock}>
              <span className={styles.stepLabel}>Workspace required</span>
              <h1 className={styles.pageTitle}>
                Activate a <em className={styles.titleItalic}>workspace first.</em>
              </h1>
              <p className={styles.pageSubtitle}>
                Choose a plan or accept a team invitation before connecting WhatsApp.
              </p>
            </div>
            <Link href="/onboarding" className={styles.primarySubmit}>
              <span>Choose plan</span>
              <ArrowRight size={15} />
            </Link>
            <Link href="/login" className={styles.secondaryBtn}>
              <span>Check pending invites</span>
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const workspaceLaunchUrl = resolveVerticalDestinationUrl(
    selectedWorkspace.vertical,
    selectedWorkspace.hostUrl,
    "/"
  );
  const metaReady = Boolean(
    channelsState?.metaAppIdConfigured && channelsState?.metaAppId && channelsState?.metaConfigId
  );
  const connectedChannels = channelsState?.channels || [];

  return (
    <section className={styles.pageSection}>
      <div className={styles.flowShell}>
        <OnboardingStepper currentStep={3} />

        <div className={styles.editorialGrid}>
          <aside className={styles.mediaPanel}>
            <Image
              src="/images/auth-courtyard.jpg"
              alt="Sunlit sandstone courtyard hallway"
              fill
              priority
              sizes="(max-width: 900px) 100vw, 440px"
              className={styles.mediaImg}
            />
            <div className={styles.mediaScrim} aria-hidden="true" />
            <div className={styles.mediaOverlay}>
              <p className={styles.mediaCaption}>
                Link your number in under two minutes.
              </p>
            </div>
          </aside>

          <div className={styles.formPanel}>
            <div className={styles.cardHeader}>
              <div className={styles.headerBlock}>
                <span className={styles.stepLabel}>Step 3 of 3</span>
                <h1 className={styles.pageTitle}>
                  Connect <em className={styles.titleItalic}>WhatsApp.</em>
                </h1>
                <p className={styles.pageSubtitle}>
                  Meta Embedded Signup for <strong>{selectedWorkspace.name}</strong>.
                </p>
              </div>
              <Link href="/signup" className={styles.outlineBtn}>
                <ArrowLeft size={13} />
                <span>Workspaces</span>
              </Link>
            </div>

            {workspaces.length > 1 && (
              <div className={styles.fieldGroup}>
                <label htmlFor="active-ws-select" className={styles.label}>
                  Workspace
                </label>
                <select
                  id="active-ws-select"
                  value={selectedWorkspace.tenantId}
                  onChange={(e) => void handleWorkspaceChange(e.target.value)}
                  className={styles.selectField}
                >
                  {workspaces.map((ws) => (
                    <option key={ws.tenantId} value={ws.tenantId}>
                      {ws.name} ({ws.vertical})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {errorMsg && (
              <div role="alert" className={styles.alertError}>
                <ShieldAlert size={15} style={{ flexShrink: 0, marginTop: "2px" }} />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div role="status" className={styles.alertSuccess}>
                <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: "2px" }} />
                <span>{successMsg}</span>
              </div>
            )}

            <ol className={styles.guideList}>
              {PREFLIGHT_STEPS.map((step, idx) => (
                <li key={idx} className={styles.guideItem}>
                  <span className={styles.guideNum}>0{idx + 1}</span>
                  <span>
                    <strong>{step.scope}:</strong> {step.text}
                  </span>
                </li>
              ))}
            </ol>

            <div className={styles.mobileDesktopTip}>
              <strong>Tip:</strong> Connecting works smoothest on a laptop or desktop browser. On a
              single phone, browser to WhatsApp switching can interrupt setup (or keep WhatsApp
              Business open on a second phone).
            </div>

            {!metaReady && (
              <div className={styles.alertInfo}>
                <span>
                  Meta app credentials are pending backend setup. You can open your dashboard below
                  and connect WhatsApp later.
                </span>
              </div>
            )}

            {channelsState?.canSelfConnectChannel === false && (
              <div className={styles.alertError}>
                <ShieldAlert size={15} style={{ flexShrink: 0, marginTop: "2px" }} />
                <span>
                  New WhatsApp connections are restricted by your workspace admin or channel limit.
                </span>
              </div>
            )}

            <div className={styles.fieldGroup}>
              <label htmlFor="line-label" className={styles.label}>
                Line label
              </label>
              <input
                id="line-label"
                type="text"
                maxLength={80}
                placeholder="Primary Business WhatsApp"
                value={lineLabel}
                onChange={(e) => setLineLabel(e.target.value)}
                className={styles.input}
              />
            </div>

            <button
              type="button"
              disabled={
                launchingSignup || !metaReady || channelsState?.canSelfConnectChannel === false
              }
              onClick={() => {
                if (!lineLabel.trim()) {
                  setErrorMsg("Enter a descriptive label for your WhatsApp line first.");
                  return;
                }
                setErrorMsg(null);
                setPreflightModalOpen(true);
              }}
              className={styles.primarySubmit}
            >
              {launchingSignup ? (
                <>
                  <Loader2 size={15} className={styles.spin} />
                  <span>Connecting...</span>
                </>
              ) : (
                <>
                  <MessageSquare size={15} />
                  <span>Connect WhatsApp via Meta</span>
                </>
              )}
            </button>

            {preflightModalOpen && (
              <div
                className={styles.preflightModalOverlay}
                onClick={() => setPreflightModalOpen(false)}
              >
                <div
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="uncomplic8-preflight-title"
                  className={styles.preflightModalCard}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className={styles.cardHeader}>
                    <div>
                      <h2 id="uncomplic8-preflight-title" className={styles.rowTitle}>
                        Pre-Flight Check Before Meta Signup
                      </h2>
                      <p className={styles.rowMeta}>
                        Confirm these items so your WhatsApp connection completes smoothly.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPreflightModalOpen(false)}
                      aria-label="Close Pre-Flight Check"
                      className={styles.outlineBtn}
                    >
                      <X size={14} />
                    </button>
                  </div>

                  <div className={styles.mobileDesktopTip}>
                    <strong>Tip:</strong> Connecting works smoothest on a laptop or desktop browser.
                    On a single phone, switching between browser and WhatsApp can interrupt setup
                    (or keep WhatsApp Business open on a second phone).
                  </div>

                  <div>
                    <div className={styles.preflightGroupTitle}>For All Connections</div>
                    <ul className={styles.summaryHighlights}>
                      <li>
                        <span>
                          Log into your Facebook Business admin account in this browser (keep 2FA
                          handy).
                        </span>
                      </li>
                      <li>
                        <span>
                          Ensure this phone number is not tied to another WhatsApp provider or
                          inactive Business Account.
                        </span>
                      </li>
                    </ul>
                  </div>

                  <div>
                    <div className={styles.preflightGroupTitle}>
                      If Keeping Your Existing WhatsApp Business App (Coexistence)
                    </div>
                    <ul className={styles.summaryHighlights}>
                      <li>
                        <span>Update WhatsApp Business App to the latest version.</span>
                      </li>
                      <li>
                        <span>
                          Confirm phone Settings &gt; Account &gt; Business Platform is empty.
                        </span>
                      </li>
                      <li>
                        <span>
                          Turn off Automatic Events and Automatic Labels before scanning the QR
                          code, and review your chat history import choice (locked after setup).
                        </span>
                      </li>
                    </ul>
                  </div>

                  <div className={styles.rowActions}>
                    <button
                      type="button"
                      onClick={() => setPreflightModalOpen(false)}
                      className={styles.outlineBtn}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={launchingSignup}
                      onClick={() => {
                        setPreflightModalOpen(false);
                        void handleLaunchEmbeddedSignup();
                      }}
                      className={styles.smallPrimaryBtn}
                    >
                      <span>Continue to Meta Signup</span>
                      <ArrowRight size={14} />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {connectedChannels.length > 0 && (
              <div className={styles.listStack}>
                <span className={styles.label}>
                  Connected ({connectedChannels.length} / {channelsState?.maxWhatsAppNumbers || 1})
                </span>
                {connectedChannels.map((ch) => {
                  const isCoex =
                    ch.connectionMode === "coex" || ch.connectionMode === "coexistence";
                  const canRetrySync =
                    isCoex &&
                    ch.historySyncStatus !== "completed" &&
                    ch.historySyncStatus !== "declined";
                  return (
                    <div key={ch.channelId} className={styles.listRowCard}>
                      <div>
                        <div className={styles.rowTitle}>
                          {ch.label} ({ch.displayPhoneNumber || ch.phoneNumberId})
                        </div>
                        <div className={styles.rowMeta}>
                          <span className={styles.modeTagRect}>
                            {formatModeLabel(ch.connectionMode)}
                          </span>{" "}
                          &middot; {ch.status || "CONNECTED"}
                        </div>
                      </div>
                      {canRetrySync && (
                        <button
                          type="button"
                          disabled={syncingChannelId === ch.channelId}
                          onClick={() => void handleRetryHistorySync(ch)}
                          className={styles.outlineBtn}
                        >
                          {syncingChannelId === ch.channelId ? (
                            <Loader2 size={12} className={styles.spin} />
                          ) : (
                            <RefreshCw size={12} />
                          )}
                          <span>Sync history</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <a href={workspaceLaunchUrl} className={styles.secondaryBtn}>
              <span>Skip for now: Open dashboard</span>
              <ExternalLink size={14} />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function ConnectWhatsAppPage() {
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
      <ConnectWhatsAppInner />
    </Suspense>
  );
}
