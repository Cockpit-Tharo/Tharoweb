import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, ArrowRight, Mail } from "lucide-react";
import styles from "../privacy/page.module.css";
import { siteConfig } from "@/data/siteConfig";

export const metadata: Metadata = {
  title: "Refunds & Cancellations Policy | Tharo Technologies",
  description:
    "Cancellation rules, digital SaaS refund eligibility, add-on credit terms, and 5–7 business day refund settlement timelines for Tharo Technologies LLP.",
  alternates: {
    canonical: "https://tharo.tech/refunds",
  },
};

export default function RefundsPage() {
  return (
    <article className={styles.legalPage}>
      <div className={styles.ambientLilac} aria-hidden="true" />
      <div className={styles.ambientEmerald} aria-hidden="true" />

      <div className={styles.container}>
        <header className={styles.header}>
          <h1 className={styles.title}>
            Refunds &amp; <br />
            <em className="italic-serif">Cancellations Policy.</em>
          </h1>

          <div className={styles.metaRow}>
            <span>Effective Date: January 1, 2026</span>
            <span>·</span>
            <span>Entity: Tharo Technologies LLP</span>
            <span>·</span>
            <span>Currency: INR (₹)</span>
            <span>·</span>
            <span>Jurisdiction: Mumbai, India</span>
          </div>
        </header>

        <div className={styles.contentBody}>
          <section className={styles.sectionBlock}>
            <h2 className={styles.sectionTitle}>
              <span className={styles.sectionNum}>01</span>
              <span>Scope &amp; Digital SaaS Nature</span>
            </h2>
            <p className={styles.paragraph}>
              This Refunds &amp; Cancellations Policy applies to all software subscriptions,
              workspace activations, add-on credit packs, and onboarding services purchased directly
              from Tharo Technologies LLP (&quot;Tharo&quot;) through{" "}
              <strong>tharo.tech</strong> and its vertical workspace subdomains (including{" "}
              <strong>salon.tharo.tech</strong>). All domestic billing is denominated in Indian
              Rupees (INR) and processed through our authorized payment gateway partner (Cashfree
              Payments). Because Tharo delivers digital cloud software provisioned immediately upon
              payment, no physical shipping or physical goods returns apply.
            </p>
          </section>

          <section className={styles.sectionBlock}>
            <h2 className={styles.sectionTitle}>
              <span className={styles.sectionNum}>02</span>
              <span>Subscription Cancellations</span>
            </h2>
            <p className={styles.paragraph}>
              Workspace Owners may cancel or downgrade a recurring monthly or annual subscription at
              any time prior to the next billing renewal date to stop future charges.
            </p>
            <ul className={styles.bulletList}>
              <li className={styles.bulletItem}>
                <CheckCircle2 size={16} className={styles.bulletIcon} />
                <span>
                  <strong>No Lock-In:</strong> Cancelling stops all subsequent billing cycles
                  immediately with zero cancellation penalties.
                </span>
              </li>
              <li className={styles.bulletItem}>
                <CheckCircle2 size={16} className={styles.bulletIcon} />
                <span>
                  <strong>Access Through Paid Cycle:</strong> Your workspace remains active and
                  accessible until the end of the already-paid billing period.
                </span>
              </li>
              <li className={styles.bulletItem}>
                <CheckCircle2 size={16} className={styles.bulletIcon} />
                <span>
                  <strong>Data Portability:</strong> Consistent with our{" "}
                  <Link href="/terms" style={{ textDecoration: "underline" }}>
                    Terms of Service
                  </Link>
                  , Tharo provides a structured workspace data export within 48 hours of service
                  termination upon request.
                </span>
              </li>
            </ul>
          </section>

          <section className={styles.sectionBlock}>
            <h2 className={styles.sectionTitle}>
              <span className={styles.sectionNum}>03</span>
              <span>Eligible Refund Cases &amp; Exclusions</span>
            </h2>
            <div className={styles.highlightBox}>
              <p className={styles.highlightText}>
                <strong>Standard B2B SaaS Policy:</strong> Because dedicated cloud infrastructure,
                database scoping, and monthly Pipo AI / Meta capacity are allocated immediately upon
                workspace activation, active subscription periods are{" "}
                <strong>non-refundable</strong> for partial or unused days once provisioned.
              </p>
            </div>
            <p className={styles.paragraph}>
              Full or corrective refunds <strong>are approved</strong> in the following cases:
            </p>
            <ul className={styles.bulletList}>
              <li className={styles.bulletItem}>
                <CheckCircle2 size={16} className={styles.bulletIcon} />
                <span>
                  <strong>Duplicate or Erroneous Charges:</strong> Verified double debits or
                  accidental billing errors caused by network retries or gateway timeouts.
                </span>
              </li>
              <li className={styles.bulletItem}>
                <CheckCircle2 size={16} className={styles.bulletIcon} />
                <span>
                  <strong>Failed Provisioning:</strong> Confirmed payment completion where the
                  corresponding workspace is not activated and cannot be resolved by our engineering
                  team.
                </span>
              </li>
              <li className={styles.bulletItem}>
                <CheckCircle2 size={16} className={styles.bulletIcon} />
                <span>
                  <strong>5-Business-Day Turnkey SLA Guarantee:</strong> For scoped turnkey setup
                  engagements, if core WhatsApp automation workflows and official Meta credentials
                  are not made operational within 5 business days of receiving required client Meta
                  Business Manager admin access, the applicable setup fee is refunded in full.
                </span>
              </li>
            </ul>
            <p className={styles.paragraph}>
              <strong>Non-Refundable Items:</strong> Prepaid add-on top-ups (including Pipo AI
              credit packs, telephony/calling credit packs, and activated +91 virtual DID numbers)
              are non-refundable once credited or provisioned, except in the event of a verified
              duplicate debit. Official Meta WhatsApp conversation fees are billed directly by Meta
              inside your Meta Business Manager (0% markup by Tharo) and are governed solely by
              Meta&apos;s billing policies.
            </p>
          </section>

          <section className={styles.sectionBlock}>
            <h2 className={styles.sectionTitle}>
              <span className={styles.sectionNum}>04</span>
              <span>How to Request a Cancellation or Refund</span>
            </h2>
            <p className={styles.paragraph}>
              To cancel a subscription or raise a refund request, please reach our billing desk{" "}
              <strong>within 7 calendar days</strong> of the disputed transaction with:
            </p>
            <ul className={styles.bulletList}>
              <li className={styles.bulletItem}>
                <CheckCircle2 size={16} className={styles.bulletIcon} />
                <span>Your registered account email address and workspace name.</span>
              </li>
              <li className={styles.bulletItem}>
                <CheckCircle2 size={16} className={styles.bulletIcon} />
                <span>The Cashfree Order ID / payment receipt ID and transaction date.</span>
              </li>
              <li className={styles.bulletItem}>
                <CheckCircle2 size={16} className={styles.bulletIcon} />
                <span>A brief note describing the billing issue or cancellation request.</span>
              </li>
            </ul>
            <p className={styles.paragraph}>
              Send requests directly to{" "}
              <a
                href={`mailto:${siteConfig.contact.cockpitEmail}`}
                style={{ textDecoration: "underline", fontWeight: 600 }}
              >
                {siteConfig.contact.cockpitEmail}
              </a>{" "}
              or{" "}
              <a
                href={`mailto:${siteConfig.contact.email}`}
                style={{ textDecoration: "underline", fontWeight: 600 }}
              >
                {siteConfig.contact.email}
              </a>
              , or via our{" "}
              <Link href="/contact" style={{ textDecoration: "underline", fontWeight: 600 }}>
                Contact Us
              </Link>{" "}
              page.
            </p>
          </section>

          <section className={styles.sectionBlock}>
            <h2 className={styles.sectionTitle}>
              <span className={styles.sectionNum}>05</span>
              <span>Review &amp; Refund Processing Timeline</span>
            </h2>
            <p className={styles.paragraph}>
              Our billing team reviews every request within <strong>2 business days</strong> and
              confirms approval or next steps via email. Once approved, refunds are initiated
              immediately and credited back to the{" "}
              <strong>original payment method (UPI, Card, or NetBanking)</strong> within{" "}
              <strong>5–7 business days</strong>, subject to your issuing bank or payment
              network&apos;s standard settlement cycle.
            </p>
          </section>

          <section className={styles.sectionBlock}>
            <h2 className={styles.sectionTitle}>
              <span className={styles.sectionNum}>06</span>
              <span>Governing Law &amp; Merchant Details</span>
            </h2>
            <p className={styles.paragraph}>
              This policy is published and maintained by <strong>Tharo Technologies LLP</strong>,
              Mumbai, India, and is governed by the laws of India. Any billing disputes not resolved
              amicably through our support desk shall be subject to the exclusive jurisdiction of
              the courts in Mumbai, Maharashtra.
            </p>
          </section>

          <div className={styles.contactBox}>
            <div className={styles.contactInfo}>
              <h3>Billing &amp; Refund Desk</h3>
              <p>Need help with an Order ID, cancellation, or duplicate charge? Reach our team.</p>
            </div>
            <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
              <a href={`mailto:${siteConfig.contact.cockpitEmail}`} className="btn-secondary">
                <Mail size={14} />
                <span>{siteConfig.contact.cockpitEmail}</span>
              </a>
              <Link href="/contact" className="btn-secondary">
                <span>Contact Us</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
