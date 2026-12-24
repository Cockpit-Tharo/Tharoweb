"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ExternalLink,
  Info,
  Loader2,
  MessageSquare,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import styles from "@/components/auth/AuthFlow.module.css";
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
  if (v === "broker_os" || v === "developer_os" || v === "real_estate") return "Property Sales Desk";
  return "Primary Business WhatsApp";
}

function formatModeLabel(mode?: string | null): string {
  const m = String(mode || "").toLowerCase();
  if (m === "coex" || m === "coexistence") return "WhatsApp Business App Coexistence";
  return "Dedicated Cloud API";
}

function ConnectWhatsAppInner() {
  const searchParams = useSearchParams();
  const requestedTenantId = searchParams.get("tenantId") || "";

  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [workspaces, setWorkspaces] = useState<CoreWorkspaceSummary[]>([]);
  const [selectedWorkspace, setSelectedWorkspace] = useState<CoreWorkspaceSummary | null>(null);

  const [channelsState, setChannelsState] = useState<CoreChannelsResponse | null>(null);
  const [lineLabel, setLineLabel] = useState("Main Salon Reception");
  const [launchingSignup, setLaunchingSignup] = useState(false);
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
      setErrorMsg(
        "Meta Embedded Signup credentials (META_APP_ID, META_APP_SECRET, META_EMBEDDED_SIGNUP_CONFIG_ID) are pending configuration on tharo-core."
      );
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
        <div className={styles.flowShell}>
          <div className={styles.card}>
            <div className={styles.loadingCenter}>
              <Loader2 size={18} className={styles.spin} />
              <span>Loading WhatsApp Embedded Signup...</span>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (!isAuthenticated) {
    return (
      <section className={styles.pageSection}>
        <div className={`${styles.flowShell} ${styles.narrowShell}`}>
          <div className={styles.card}>
            <div>
              <h1 className={styles.pageTitle}>Sign in to connect WhatsApp.</h1>
              <p className={styles.pageSubtitle}>
                Log in to your Tharo account to link your WhatsApp Business number via Meta
                Embedded Signup.
              </p>
            </div>
            <Link href="/login?next=/connect-whatsapp" className={styles.primarySubmit}>
              <span>Sign In</span>
              <ArrowRight size={16} />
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
            <div>
              <h1 className={styles.pageTitle}>Activate a workspace first.</h1>
              <p className={styles.pageSubtitle}>
                Embedded Signup links a WhatsApp Business number to an active workspace. Choose your
                vertical and plan or accept a pending team invitation first.
              </p>
            </div>
            <Link href="/onboarding" className={styles.primarySubmit}>
              <span>Choose Vertical &amp; Plan</span>
              <ArrowRight size={16} />
            </Link>
            <Link href="/login" className={styles.secondaryBtn}>
              <span>Check Pending Team Invites</span>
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
        <div className={styles.stepperRow} aria-label="Onboarding steps">
          <div className={`${styles.stepItem} ${styles.stepItemDone}`}>
            <span className={styles.stepNum}>1</span>
            <span className={styles.stepText}>Account</span>
          </div>
          <span className={styles.stepConnector} />
          <div className={`${styles.stepItem} ${styles.stepItemDone}`}>
            <span className={styles.stepNum}>2</span>
            <span className={styles.stepText}>Plan &amp; Pay</span>
          </div>
          <span className={styles.stepConnector} />
          <div className={`${styles.stepItem} ${styles.stepItemActive}`}>
            <span className={styles.stepNum}>3</span>
            <span className={styles.stepText}>Connect WhatsApp</span>
          </div>
        </div>

        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <div>
              <h1 className={styles.pageTitle}>Connect WhatsApp Business.</h1>
              <p className={styles.pageSubtitle}>
                Official Meta Embedded Signup v5 for{" "}
                <strong>{selectedWorkspace.name}</strong>. Link your existing WhatsApp Business App
                number (Coexistence) or provision a dedicated Cloud API line.
              </p>
            </div>
            <Link href="/signup" className={styles.outlineBtn}>
              <ArrowLeft size={14} />
              <span>Workspaces</span>
            </Link>
          </div>

          {workspaces.length > 1 && (
            <div className={styles.fieldGroup}>
              <label htmlFor="active-ws-select" className={styles.label}>
                Target Workspace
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
              <ShieldAlert size={16} style={{ flexShrink: 0, marginTop: "2px" }} />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div role="status" className={styles.alertSuccess}>
              <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: "2px" }} />
              <span>{successMsg}</span>
            </div>
          )}

          <div className={styles.checklistBox}>
            <div className={styles.checklistTitle}>
              <Info size={16} />
              <span>Pre-Flight Checklist Before Scanning Meta QR / OAuth</span>
            </div>
            <ul className={styles.checklistItems}>
              <li>
                <Check size={14} className={styles.checklistIcon} />
                <span>
                  Update WhatsApp Business App on your phone to the latest version if connecting an
                  existing business number via Coexistence.
                </span>
              </li>
              <li>
                <Check size={14} className={styles.checklistIcon} />
                <span>
                  Confirm Phone Settings &gt; Account &gt; Business Platform has no conflicting
                  linked third-party provider.
                </span>
              </li>
              <li>
                <Check size={14} className={styles.checklistIcon} />
                <span>
                  Keep Meta Business Manager admin access ready to approve{" "}
                  <strong>whatsapp_business_management</strong> and{" "}
                  <strong>whatsapp_business_messaging</strong> permissions.
                </span>
              </li>
            </ul>
          </div>

          {!metaReady && (
            <div className={styles.alertInfo}>
              <strong>Meta Embedded Signup Credentials Pending Configuration</strong>
              <span>
                The connection button activates automatically once{" "}
                <code>META_APP_ID</code>, <code>META_APP_SECRET</code>, and{" "}
                <code>META_EMBEDDED_SIGNUP_CONFIG_ID</code> are set in{" "}
                <code>tharo-core/kernel-os</code> environment variables and{" "}
                <code>tharo.tech</code> is added to Meta App Domains.
              </span>
            </div>
          )}

          {channelsState?.canSelfConnectChannel === false && (
            <div className={styles.alertError}>
              <ShieldAlert size={16} style={{ flexShrink: 0, marginTop: "2px" }} />
              <span>
                Your workspace administrator has restricted new WhatsApp connections or this
                workspace has reached its channel limit.
              </span>
            </div>
          )}

          <div className={styles.fieldGroup}>
            <label htmlFor="line-label" className={styles.label}>
              WhatsApp Line Label
            </label>
            <input
              id="line-label"
              type="text"
              maxLength={80}
              placeholder="e.g. Main Salon Reception"
              value={lineLabel}
              onChange={(e) => setLineLabel(e.target.value)}
              className={`${styles.input} ${styles.inputNoIcon}`}
            />
          </div>

          <button
            type="button"
            disabled={
              launchingSignup || !metaReady || channelsState?.canSelfConnectChannel === false
            }
            onClick={() => void handleLaunchEmbeddedSignup()}
            className={styles.primarySubmit}
          >
            {launchingSignup ? (
              <>
                <Loader2 size={16} className={styles.spin} />
                <span>Completing Meta Embedded Signup...</span>
              </>
            ) : (
              <>
                <MessageSquare size={16} />
                <span>Connect WhatsApp via Meta Embedded Signup</span>
                <ArrowRight size={16} />
              </>
            )}
          </button>

          {connectedChannels.length > 0 && (
            <div className={styles.listStack}>
              <span className={styles.label}>
                Connected WhatsApp Numbers ({connectedChannels.length} /{" "}
                {channelsState?.maxWhatsAppNumbers || 1})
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
                        &middot; Status: {ch.status || "CONNECTED"} &middot; Quality:{" "}
                        {ch.qualityRating || "GREEN"}
                      </div>
                    </div>
                    <div className={styles.rowActions}>
                      {canRetrySync && (
                        <button
                          type="button"
                          disabled={syncingChannelId === ch.channelId}
                          onClick={() => void handleRetryHistorySync(ch)}
                          className={styles.outlineBtn}
                        >
                          {syncingChannelId === ch.channelId ? (
                            <Loader2 size={13} className={styles.spin} />
                          ) : (
                            <RefreshCw size={13} />
                          )}
                          <span>Sync 24h History</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <a href={workspaceLaunchUrl} className={styles.secondaryBtn}>
            <span>Skip for now — Open {selectedWorkspace.name} Dashboard</span>
            <ExternalLink size={15} />
          </a>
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
          <div className={styles.flowShell}>
            <div className={styles.card}>
              <div className={styles.loadingCenter}>
                <Loader2 size={18} className={styles.spin} />
                <span>Loading Embedded Signup portal...</span>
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
