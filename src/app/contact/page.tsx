"use client";

import { Suspense, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import styles from "./page.module.css";
import { ScrollableTabs } from "@/components/ScrollableTabs";
import {
  MessageSquare,
  Mail,
  Clock,
  CheckCircle2,
  Shield,
  Lock,
  Stethoscope,
  Scissors,
  Calendar,
  Building2,
  Home,
  Zap,
  ArrowRight,
  Loader2,
} from "lucide-react";
import { siteConfig } from "@/data/siteConfig";
import { getAllSectors } from "@/data/sectors";
import {
  getSalesWorkspaceSlug,
  mapSectorSlugToCoreVertical,
  submitWebsiteLead,
} from "@/lib/tharoCoreClient";

const quickSectors = [
  { id: "salons", name: "Salons & Luxury Spas", icon: Scissors },
  { id: "dental", name: "Dental Clinics", icon: Stethoscope },
  { id: "events", name: "Events & RSVPs", icon: Calendar },
  { id: "real-estate-developers", name: "Real Estate Developers", icon: Building2 },
  { id: "real-estate-brokers", name: "Real Estate Brokers", icon: Home },
];

const PLAN_LABELS: Record<string, string> = {
  standard_pro: "Pro (₹2,999/month)",
  pro: "Pro (₹2,999/month)",
  starter: "Pro (₹2,999/month)",
  enterprise: "Ultra (₹9,999/month)",
  ultra: "Ultra (₹9,999/month)",
  growth: "Ultra (₹9,999/month)",
  custom: "Custom Deployment & Add-on Modules",
};

function ContactContent() {
  const sectors = getAllSectors();
  const searchParams = useSearchParams();
  const planParam = searchParams.get("plan") || "";
  const sectorParam = searchParams.get("sector") || searchParams.get("vertical") || "";

  const matchedInitialSector =
    sectors.find(
      (s) =>
        s.id.toLowerCase() === sectorParam.toLowerCase() ||
        s.name.toLowerCase() === sectorParam.toLowerCase()
    )?.name || sectors[0].name;

  const initialGoal =
    planParam && PLAN_LABELS[planParam.toLowerCase()]
      ? `Interested in ${PLAN_LABELS[planParam.toLowerCase()]} setup and onboarding`
      : "";

  const [contactName, setContactName] = useState("");
  const [phone, setPhone] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [selectedSector, setSelectedSector] = useState(matchedInitialSector);
  const [customGoal, setCustomGoal] = useState(initialGoal);

  const [submitting, setSubmitting] = useState(false);
  const [leadSubmitted, setLeadSubmitted] = useState<{
    storedInCore: boolean;
    waUrl: string;
  } | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const plainMessageText = `Hi Tharo Technologies team! I am ${
    contactName.trim() || "interested in your platform"
  }${businessName.trim() ? ` from ${businessName.trim()}` : ""}. We are in the ${selectedSector} industry and want to explore WhatsApp automation for: ${
    customGoal.trim() || "bookings, CRM, and automated billing workflows"
  }.`;

  const directWhatsAppUrl = `https://wa.me/${siteConfig.contact.whatsappNumber}?text=${encodeURIComponent(
    plainMessageText
  )}`;

  const selectedCoreVertical = mapSectorSlugToCoreVertical(
    sectors.find((s) => s.name === selectedSector)?.id || selectedSector
  );
  const selfServeSignupHref = `/signup?vertical=${encodeURIComponent(selectedCoreVertical)}${
    planParam ? `&plan=${encodeURIComponent(planParam)}` : ""
  }`;

  const handleSubmitInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const digits = phone.replace(/\D/g, "");
    if (digits.length < 8 || digits.length > 15) {
      setSubmitError("Enter a valid WhatsApp phone number (8 to 15 digits with country code).");
      return;
    }

    setSubmitError(null);
    setSubmitting(true);

    const salesSlug = getSalesWorkspaceSlug();
    if (!salesSlug) {
      setLeadSubmitted({ storedInCore: false, waUrl: directWhatsAppUrl });
      setSubmitting(false);
      return;
    }

    try {
      const fullLeadNote = `[Website /contact Inquiry] Contact: ${
        contactName.trim() || "Visitor"
      } | Business: ${businessName.trim() || "Not provided"} | Sector: ${selectedSector}${
        planParam ? ` | Plan: ${PLAN_LABELS[planParam.toLowerCase()] || planParam}` : ""
      } | Goal: ${customGoal.trim() || "General Demo"}`;

      const res = await submitWebsiteLead(salesSlug, {
        name: businessName.trim()
          ? `${contactName.trim() || "Lead"} (${businessName.trim()})`
          : contactName.trim() || "Website Visitor",
        phone: digits,
        message: fullLeadNote,
      });

      setLeadSubmitted({
        storedInCore: true,
        waUrl: res.waUrl || directWhatsAppUrl,
      });
    } catch {
      // Fallback cleanly to direct WhatsApp handoff if backend sales slug is offline or pending
      setLeadSubmitted({
        storedInCore: false,
        waUrl: directWhatsAppUrl,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <section className={styles.hero}>
        <div className="container">
          <motion.h1
            className={styles.title}
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          >
            Let&apos;s talk <em className="italic-serif">numbers and flows.</em>
          </motion.h1>

          <motion.p
            className={styles.subtitle}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
          >
            Connect directly with an engineer to audit your customer journey, review system
            requirements, and design your custom WhatsApp automation.
          </motion.p>
        </div>
      </section>

      <section className={`container ${styles.contactMainSection}`}>
        {/* Quick Vertical Selector Pill Bar */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.22, ease: [0.16, 1, 0.3, 1] }}
        >
          <ScrollableTabs
            tone="beige"
            className={styles.quickSectorShell}
            trackClassName={styles.quickSectorBar}
            role="tablist"
            ariaLabel="Business verticals"
          >
            {quickSectors.map((qs) => {
              const Icon = qs.icon;
              const isSelected = selectedSector === qs.name;
              return (
                <button
                  key={qs.name}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedSector(qs.name)}
                  className={`${styles.quickSectorBtn} ${
                    isSelected ? styles.quickSectorBtnActive : ""
                  }`}
                >
                  <Icon size={14} />
                  <span>{qs.name}</span>
                </button>
              );
            })}
          </ScrollableTabs>
        </motion.div>

        <div className={styles.contactGrid}>
          {/* Left Column: Database-Connected Inquiry + WhatsApp Concierge */}
          <motion.div
            className={styles.builderCard}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className={styles.builderHeader}>
              <div className={styles.builderIcon}>
                <Image
                  src="/images/tharo-emblem-light.png"
                  alt="Tharo Technologies Concierge"
                  width={36}
                  height={36}
                  style={{ objectFit: "contain" }}
                />
              </div>
              <div>
                <h3>Request Demo or Architecture Briefing</h3>
                <p>Save your requirements directly to our engineering desk or chat immediately.</p>
              </div>
            </div>

            <form onSubmit={handleSubmitInquiry} style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
              <div className={styles.twoColFields}>
                <div className={styles.formGroup}>
                  <label htmlFor="contactName">Your Name</label>
                  <input
                    id="contactName"
                    type="text"
                    required
                    placeholder="e.g. Riya Patel"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    className={styles.input}
                  />
                </div>

                <div className={styles.formGroup}>
                  <label htmlFor="contactPhone">WhatsApp Phone Number</label>
                  <input
                    id="contactPhone"
                    type="tel"
                    required
                    placeholder="e.g. +91 98200 12345"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className={styles.input}
                  />
                </div>
              </div>

              <div className={styles.formGroup}>
                <label htmlFor="businessName">Your Business Name</label>
                <input
                  id="businessName"
                  type="text"
                  placeholder="e.g. Aura Luxury Salon, Dr. Mehta Dental Studio"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  className={styles.input}
                />
              </div>

              <div className={styles.formGroup}>
                <label htmlFor="sectorSelect">Your Industry Sector</label>
                <select
                  id="sectorSelect"
                  value={selectedSector}
                  onChange={(e) => setSelectedSector(e.target.value)}
                  className={styles.select}
                >
                  {sectors.map((sec) => (
                    <option key={sec.id} value={sec.name}>
                      {sec.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className={styles.formGroup}>
                <label htmlFor="customGoal">Primary Workflow Goal</label>
                <input
                  id="customGoal"
                  type="text"
                  placeholder="e.g. Salon bookings, dental chair scheduling, automated reminders"
                  value={customGoal}
                  onChange={(e) => setCustomGoal(e.target.value)}
                  className={styles.input}
                />
              </div>

              <div className={styles.messagePreview}>
                <span className={styles.previewLabel}>Inquiry summary preview:</span>
                <p className={styles.previewText}>&ldquo;{plainMessageText}&rdquo;</p>
              </div>

              {submitError && <div className={styles.formFeedbackError}>{submitError}</div>}

              {leadSubmitted && (
                <div className={styles.formFeedbackSuccess}>
                  <div>
                    <CheckCircle2
                      size={16}
                      style={{ display: "inline", verticalAlign: "text-bottom", marginRight: "6px" }}
                    />
                    <strong>
                      {leadSubmitted.storedInCore
                        ? "Request saved to Tharo engineering inbox."
                        : "Inquiry prepared for direct WhatsApp dispatch."}
                    </strong>{" "}
                    Our team responds promptly, or you can continue right now in WhatsApp.
                  </div>
                  <div>
                    <a
                      href={leadSubmitted.waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-secondary"
                      style={{ display: "inline-flex" }}
                    >
                      <MessageSquare size={16} /> Continue in WhatsApp
                    </a>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="btn-primary"
                style={{ width: "100%", justifyContent: "center" }}
              >
                {submitting ? (
                  <>
                    <Loader2 size={17} className="animate-spin" /> Submitting Request...
                  </>
                ) : (
                  <>
                    <MessageSquare size={17} /> Request Live Walkthrough
                  </>
                )}
              </button>
            </form>

            <div className={styles.selfServeCallout}>
              <span className={styles.selfServeText}>
                Ready to start on your own and connect WhatsApp now?
              </span>
              <Link href={selfServeSignupHref} className={styles.selfServeLink}>
                <span>Create Workspace</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          </motion.div>

          {/* Right Column: Information & Timeline */}
          <div className={styles.infoCol}>
            {/* Quick Contact Card */}
            <motion.div
              className={styles.infoCard}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.7, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            >
              <h4>Direct Channels</h4>
              <div className={styles.channelList}>
                <a
                  href={siteConfig.contact.whatsappDirectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.channelItem}
                >
                  <div className={styles.channelIcon}>
                    <MessageSquare size={18} />
                  </div>
                  <div>
                    <span className={styles.channelLabel}>WhatsApp Direct</span>
                    <span className={styles.channelVal}>{siteConfig.contact.whatsappFormatted}</span>
                  </div>
                </a>

                <a href={`mailto:${siteConfig.contact.cockpitEmail}`} className={styles.channelItem}>
                  <div className={styles.channelIcon}>
                    <Mail size={18} />
                  </div>
                  <div>
                    <span className={styles.channelLabel}>Cockpit Direct</span>
                    <span className={styles.channelVal}>{siteConfig.contact.cockpitEmail}</span>
                  </div>
                </a>

                <a href={`mailto:${siteConfig.contact.email}`} className={styles.channelItem}>
                  <div className={styles.channelIcon}>
                    <Mail size={18} />
                  </div>
                  <div>
                    <span className={styles.channelLabel}>Engineering Email</span>
                    <span className={styles.channelVal}>{siteConfig.contact.email}</span>
                  </div>
                </a>

                <div className={styles.slaBadge}>
                  <Clock size={16} color="var(--accent-emerald)" />
                  <span>Direct engineering response during business hours</span>
                </div>
              </div>
            </motion.div>

            {/* Onboarding Steps */}
            <motion.div
              className={styles.timelineCard}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.7, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
            >
              <h4>What happens next</h4>
              <div className={styles.timelineSteps}>
                <div className={styles.timelineStep}>
                  <div className={styles.stepBadge}>1</div>
                  <div>
                    <strong>15-Minute Technical Discovery</strong>
                    <p>We analyze your customer touchpoints, existing software, and volume bottlenecks.</p>
                  </div>
                </div>

                <div className={styles.timelineStep}>
                  <div className={styles.stepBadge}>2</div>
                  <div>
                    <strong>Interactive Flow Architecture</strong>
                    <p>We demo a tailor-made sandbox flow simulating your exact business scenario.</p>
                  </div>
                </div>

                <div className={styles.timelineStep}>
                  <div className={styles.stepBadge}>3</div>
                  <div>
                    <strong>Go-Live in 5 Days</strong>
                    <p>Meta API credentials configured, team trained, and live database routing operational.</p>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Guarantees Bar */}
        <div className={styles.guaranteesGrid}>
          <motion.div
            className={styles.guaranteeCard}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.65, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className={styles.guaranteeHead}>
              <Shield size={18} />
              <span>Direct Engineering Access</span>
            </div>
            <p className={styles.guaranteeDesc}>
              You speak directly with the architects who configure your system and software
              integrations, not outsourced sales agents.
            </p>
          </motion.div>

          <motion.div
            className={styles.guaranteeCard}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.65, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className={styles.guaranteeHead}>
              <Lock size={18} />
              <span>Data Sovereignty &amp; NDA</span>
            </div>
            <p className={styles.guaranteeDesc}>
              Your customer phone numbers, transactional catalogs, and internal ledger schemas
              remain isolated in your dedicated workspace instance.
            </p>
          </motion.div>

          <motion.div
            className={styles.guaranteeCard}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.65, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className={styles.guaranteeHead}>
              <Zap size={18} />
              <span>5-Day Delivery Guarantee</span>
            </div>
            <p className={styles.guaranteeDesc}>
              If your core WhatsApp automation workflows and official Meta credentials are not
              operational within 5 business days, we refund your setup fee.
            </p>
          </motion.div>
        </div>
      </section>
    </>
  );
}

export default function ContactPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: "60vh" }} />}>
      <ContactContent />
    </Suspense>
  );
}
