"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Loader2, Mail, Search } from "lucide-react";
import styles from "../privacy/page.module.css";
import localStyles from "./page.module.css";
import { siteConfig } from "@/data/siteConfig";

interface DeletionStatusRecord {
  found: boolean;
  confirmationCode: string;
  status: "pending" | "completed" | "failed";
  requestedAt: string;
  completedAt?: string;
  customerRecordsRedacted: number;
}

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "https://api.tharo.tech"
).replace(/\/+$/, "");

async function fetchDeletionStatus(cleanCode: string): Promise<{
  record: DeletionStatusRecord | null;
  error: string;
}> {
  try {
    const res = await fetch(
      `${API_BASE_URL}/api/meta/data-deletion/status?code=${encodeURIComponent(
        cleanCode
      )}`
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.found) {
      return {
        record: null,
        error:
          typeof data?.error === "string" && data.error.trim()
            ? data.error
            : "No data deletion request was found for that confirmation code.",
      };
    }
    return { record: data as DeletionStatusRecord, error: "" };
  } catch {
    return {
      record: null,
      error: "Unable to verify deletion status right now. Please try again.",
    };
  }
}

function DataDeletionLookupContent() {
  const searchParams = useSearchParams();
  const initialCode = searchParams.get("code")?.trim() || "";

  const [codeInput, setCodeInput] = useState(initialCode);
  const [loading, setLoading] = useState(Boolean(initialCode));
  const [error, setError] = useState("");
  const [record, setRecord] = useState<DeletionStatusRecord | null>(null);

  const lookupStatus = useCallback(async (rawCode: string) => {
    const clean = rawCode.trim();
    if (!clean) {
      setError("Enter your Meta confirmation code to check deletion status.");
      setRecord(null);
      return;
    }

    setLoading(true);
    setError("");
    const result = await fetchDeletionStatus(clean);
    setRecord(result.record);
    setError(result.error);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!initialCode) return;
    let active = true;
    fetchDeletionStatus(initialCode).then((result) => {
      if (!active) return;
      setCodeInput(initialCode);
      setRecord(result.record);
      setError(result.error);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [initialCode]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void lookupStatus(codeInput);
  };

  return (
    <article className={styles.legalPage}>
      <div className={styles.ambientLilac} aria-hidden="true" />
      <div className={styles.ambientEmerald} aria-hidden="true" />

      <div className={styles.container}>
        <header className={styles.header}>
          <h1 className={styles.title}>
            User Data Deletion &amp; <br />
            <em className="italic-serif">Meta Callback Portal.</em>
          </h1>

          <div className={styles.metaRow}>
            <span>Effective Date: January 1, 2026</span>
            <span>·</span>
            <span>Entity: Tharo Technologies LLP</span>
            <span>·</span>
            <span>Meta Tech Provider Compliance</span>
          </div>
        </header>

        <div className={styles.contentBody}>
          <section className={styles.sectionBlock}>
            <h2 className={styles.sectionTitle}>
              <span className={styles.sectionNum}>01</span>
              <span>Check Automated Deletion Status</span>
            </h2>
            <p className={styles.paragraph}>
              If you removed Tharo from your Facebook or Meta account and received a
              confirmation code, enter it below to check real-time deletion status from
              our compliance endpoint.
            </p>

            <form onSubmit={handleSubmit} className={localStyles.lookupForm}>
              <div className={localStyles.inputWrap}>
                <Search size={16} className={localStyles.inputIcon} />
                <input
                  type="text"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value)}
                  placeholder="Confirmation code (e.g. tharo_del_...)"
                  aria-label="Deletion confirmation code"
                  className={localStyles.codeInput}
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className={localStyles.submitBtn}
              >
                {loading && <Loader2 size={15} className="animate-spin" />}
                <span>Check Status</span>
              </button>
            </form>

            {error && (
              <div role="alert" className={localStyles.errorAlert}>
                {error}
              </div>
            )}

            {record && (
              <div className={localStyles.statusCard}>
                <div className={localStyles.statusHeader}>
                  <CheckCircle2 size={17} />
                  <span>Deletion Status: {record.status.toUpperCase()}</span>
                </div>
                <div className={localStyles.statusGrid}>
                  <div>
                    <span className={localStyles.statusLabel}>Confirmation Code: </span>
                    <code>{record.confirmationCode}</code>
                  </div>
                  <div>
                    <span className={localStyles.statusLabel}>Records Redacted: </span>
                    <strong>{record.customerRecordsRedacted}</strong>
                  </div>
                  <div>
                    <span className={localStyles.statusLabel}>Requested: </span>
                    <span>{new Date(record.requestedAt).toLocaleString()}</span>
                  </div>
                  {record.completedAt && (
                    <div>
                      <span className={localStyles.statusLabel}>Completed: </span>
                      <span>{new Date(record.completedAt).toLocaleString()}</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>

          <section className={styles.sectionBlock}>
            <h2 className={styles.sectionTitle}>
              <span className={styles.sectionNum}>02</span>
              <span>How to Request Deletion via Facebook / Meta</span>
            </h2>
            <ul className={styles.bulletList}>
              <li className={styles.bulletItem}>
                <CheckCircle2 size={16} className={styles.bulletIcon} />
                <span>
                  Open your Facebook Account <strong>Settings &amp; Privacy &gt; Settings</strong>.
                </span>
              </li>
              <li className={styles.bulletItem}>
                <CheckCircle2 size={16} className={styles.bulletIcon} />
                <span>
                  Go to <strong>Apps and Websites</strong>, select <strong>Tharo</strong>, and
                  click <strong>Remove</strong>.
                </span>
              </li>
              <li className={styles.bulletItem}>
                <CheckCircle2 size={16} className={styles.bulletIcon} />
                <span>
                  Open <strong>View Removed Apps and Websites</strong> and trigger{" "}
                  <strong>Send Request</strong> to invoke our signed Meta deletion callback and
                  receive your tracking link on this page.
                </span>
              </li>
            </ul>
          </section>

          <section className={styles.sectionBlock}>
            <h2 className={styles.sectionTitle}>
              <span className={styles.sectionNum}>03</span>
              <span>Disconnect a WhatsApp Business Number or Workspace</span>
            </h2>
            <p className={styles.paragraph}>
              For WhatsApp Business App Coexistence connections, open WhatsApp Business on your
              device and select{" "}
              <strong>Settings &gt; Account &gt; Business Platform &gt; Disconnect Account</strong>.
              For full workspace data removal under DPDP Act 2023 or GDPR, review our{" "}
              <Link href="/privacy" className={localStyles.inlineLink}>
                Privacy Policy
              </Link>{" "}
              or contact our compliance desk below.
            </p>
          </section>

          <div className={styles.contactBox}>
            <div className={styles.contactInfo}>
              <h3>Data Protection Officer &amp; Compliance Desk</h3>
              <p>Need manual verification or a full workspace export/purge?</p>
            </div>
            <a href={`mailto:${siteConfig.contact.cockpitEmail}`} className="btn-secondary">
              <Mail size={15} />
              <span>cockpit@tharo.tech</span>
            </a>
          </div>
        </div>
      </div>
    </article>
  );
}

export default function DataDeletionPage() {
  return (
    <Suspense
      fallback={
        <article className={styles.legalPage}>
          <div className={styles.container}>
            <p className={styles.paragraph}>Loading data deletion portal…</p>
          </div>
        </article>
      }
    >
      <DataDeletionLookupContent />
    </Suspense>
  );
}
