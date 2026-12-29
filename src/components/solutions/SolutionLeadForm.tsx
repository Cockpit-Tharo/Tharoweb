"use client";

import React, { useState } from "react";
import { ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import styles from "./SolutionShared.module.css";
import { submitPublicWebsiteLead } from "@/lib/tharoCoreClient";

interface SolutionLeadFormProps {
  vertical: string;
  heading: string;
  subcopy: string;
  businessPlaceholder: string;
  defaultNote: string;
  submitLabel: string;
}

export default function SolutionLeadForm({
  vertical,
  heading,
  subcopy,
  businessPlaceholder,
  defaultNote,
  submitLabel,
}: SolutionLeadFormProps) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    if (!name.trim()) {
      setErrorMsg("Enter your name so we know who to address.");
      return;
    }
    if (!phone.trim() && !email.trim()) {
      setErrorMsg("Enter either a WhatsApp number or work email.");
      return;
    }

    setErrorMsg(null);
    setSubmitting(true);
    try {
      await submitPublicWebsiteLead({
        source: "contact_form",
        name: name.trim(),
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
        businessName: businessName.trim() || undefined,
        vertical,
        message: note.trim() || defaultNote,
      });
      setSaved(true);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Could not save your request right now. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.formCard}>
      <h3 className={styles.formTitle}>{heading}</h3>
      <p className={styles.formSubcopy}>{subcopy}</p>

      {saved ? (
        <div className={styles.formSuccess}>
          <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: "2px", color: "#0D3B2E" }} />
          <div>
            Your request is saved. Someone from our product team will reach out on WhatsApp or email with walkthrough times.
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className={styles.formFields}>
          {errorMsg && <div className={styles.formError}>{errorMsg}</div>}

          <div className={styles.formRowTwo}>
            <div>
              <label htmlFor={`lead-name-${vertical}`} className={styles.fieldLabel}>
                Your name
              </label>
              <input
                id={`lead-name-${vertical}`}
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Riya Patel"
                className={styles.fieldInput}
              />
            </div>
            <div>
              <label htmlFor={`lead-business-${vertical}`} className={styles.fieldLabel}>
                Agency or business name
              </label>
              <input
                id={`lead-business-${vertical}`}
                type="text"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder={businessPlaceholder}
                className={styles.fieldInput}
              />
            </div>
          </div>

          <div className={styles.formRowTwo}>
            <div>
              <label htmlFor={`lead-phone-${vertical}`} className={styles.fieldLabel}>
                WhatsApp number
              </label>
              <input
                id={`lead-phone-${vertical}`}
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98200 12345"
                className={styles.fieldInput}
              />
            </div>
            <div>
              <label htmlFor={`lead-email-${vertical}`} className={styles.fieldLabel}>
                Work email
              </label>
              <input
                id={`lead-email-${vertical}`}
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className={styles.fieldInput}
              />
            </div>
          </div>

          <div>
            <label htmlFor={`lead-note-${vertical}`} className={styles.fieldLabel}>
              What are you setting up?
            </label>
            <textarea
              id={`lead-note-${vertical}`}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Share guest count, upcoming event dates, or branch requirements."
              className={styles.fieldTextarea}
            />
          </div>

          <button type="submit" disabled={submitting} className={styles.submitBtn}>
            {submitting ? (
              <>
                <Loader2 size={16} />
                <span>Sending request</span>
              </>
            ) : (
              <>
                <span>{submitLabel}</span>
                <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>
      )}
    </div>
  );
}
