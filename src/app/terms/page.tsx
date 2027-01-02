import Link from "next/link";
import { CheckCircle2, ArrowRight } from "lucide-react";
import styles from "../privacy/page.module.css";

export default function TermsPage() {
  return (
    <article className={styles.legalPage}>
      <div className={styles.ambientLilac} aria-hidden="true" />
      <div className={styles.ambientEmerald} aria-hidden="true" />

      <div className={styles.container}>
        <header className={styles.header}>
          <h1 className={styles.title}>
            Terms of Service &amp; <br />
            <em className="italic-serif">Platform Commitments.</em>
          </h1>

          <div className={styles.metaRow}>
            <span>Last Updated: January 2, 2027</span>
            <span>·</span>
            <span>Tharo Technologies LLP (LLPIN: ADE-0784)</span>
            <span>·</span>
            <span>Jurisdiction: Mumbai, India</span>
          </div>
        </header>

        <div className={styles.contentBody}>
          <section className={styles.sectionBlock}>
            <h2 className={styles.sectionTitle}>
              <span className={styles.sectionNum}>01</span>
              <span>Entity Details &amp; Scope of Services</span>
            </h2>
            <p className={styles.paragraph}>
              These Terms of Service govern access to and use of the websites, dashboards, and
              software platforms operated by <strong>Tharo Technologies LLP</strong> (LLPIN:{" "}
              <strong>ADE-0784</strong>, incorporated under Section 12(1) of the Limited Liability
              Partnership Act, 2008 on November 13, 2026) (&quot;Tharo&quot;) by your business
              entity (&quot;Client&quot;). Services include official Meta WhatsApp Business API and
              Coexistence onboarding, isolated workspace provisioning, shared team WhatsApp inboxes,
              industry workflows (such as salons, clinics, events, and real estate), and Pipo AI
              assistance.
            </p>
          </section>

          <section className={styles.sectionBlock}>
            <h2 className={styles.sectionTitle}>
              <span className={styles.sectionNum}>02</span>
              <span>Account Eligibility &amp; Workspace Security</span>
            </h2>
            <p className={styles.paragraph}>
              By creating an account or completing checkout, you confirm that you are at least 18
              years old and authorized to bind your business to these Terms. You are responsible for
              all activity under your workspace, including managing staff logins, roles, and access
              credentials, and for notifying us promptly at{" "}
              <a href="mailto:cockpit@tharo.tech" className={styles.inlineLink}>
                cockpit@tharo.tech
              </a>{" "}
              of any suspected unauthorized access.
            </p>
          </section>

          <section className={styles.sectionBlock}>
            <h2 className={styles.sectionTitle}>
              <span className={styles.sectionNum}>03</span>
              <span>5-Day Turnkey Setup Commitment</span>
            </h2>
            <p className={styles.paragraph}>
              For assisted vertical deployments, Tharo targets a 5-business-day go-live cycle
              starting upon completion of Meta Embedded Signup and Business Verification (excluding
              third-party Meta review or approval delays):
            </p>
            <ul className={styles.bulletList}>
              <li className={styles.bulletItem}>
                <CheckCircle2 size={16} className={styles.bulletIcon} />
                <span>
                  <strong>Days 1 to 2:</strong> Meta Embedded Signup connection, phone number
                  setup, and workspace initialization.
                </span>
              </li>
              <li className={styles.bulletItem}>
                <CheckCircle2 size={16} className={styles.bulletIcon} />
                <span>
                  <strong>Days 3 to 4:</strong> Workflow configuration, WhatsApp message template
                  submission, and Pipo AI tuning.
                </span>
              </li>
              <li className={styles.bulletItem}>
                <CheckCircle2 size={16} className={styles.bulletIcon} />
                <span>
                  <strong>Day 5:</strong> Live verification, staff walkthrough, and production
                  activation.
                </span>
              </li>
            </ul>
          </section>

          <section className={styles.sectionBlock}>
            <h2 className={styles.sectionTitle}>
              <span className={styles.sectionNum}>04</span>
              <span>Subscription Billing, Renewals &amp; Zero Markup</span>
            </h2>
            <div className={styles.highlightBox}>
              <p className={styles.highlightText}>
                <strong>Direct Meta Rates:</strong> Tharo charges a predictable subscription fee for
                software access and workspace hosting. Meta WhatsApp conversation fees are billed at
                direct official Meta rates with 0% platform markup.
              </p>
            </div>
            <p className={styles.paragraph}>
              Online checkout is processed in Indian Rupees (INR) via Cashfree Payments. Applicable
              taxes (including GST when registered and applicable) will be displayed on invoices.
              Add-on usage packs (such as Pipo AI credits, calling credits, DID numbers, and
              pass-through messaging wallet balances) are governed by the rates shown inside your
              workspace dashboard.
            </p>
          </section>

          <section className={styles.sectionBlock}>
            <h2 className={styles.sectionTitle}>
              <span className={styles.sectionNum}>05</span>
              <span>Promo Coupons &amp; Introductory Discounts</span>
            </h2>
            <p className={styles.paragraph}>
              Promotional coupon codes apply only to the first eligible payment cycle or order
              unless expressly stated otherwise. Standard renewal pricing applies after the
              discounted period. Coupons are non-transferable, have no cash value, cannot be
              combined, may be restricted to specific plans or client email addresses, and may be
              revoked in the event of misuse or unauthorized sharing.
            </p>
          </section>

          <section className={styles.sectionBlock}>
            <h2 className={styles.sectionTitle}>
              <span className={styles.sectionNum}>06</span>
              <span>Client Data Ownership &amp; Privacy</span>
            </h2>
            <p className={styles.paragraph}>
              All customer records, appointments, messages, and business ledgers created inside
              your workspace remain 100% the exclusive property of the Client. Tharo processes data
              solely to provide and support the service in line with our{" "}
              <Link href="/privacy" className={styles.inlineLink}>
                Privacy Policy
              </Link>
              . You may request account or data deletion anytime via our{" "}
              <Link href="/data-deletion" className={styles.inlineLink}>
                Data Deletion page
              </Link>
              . Upon termination, structured workspace data export is available on request within 30
              days.
            </p>
          </section>

          <section className={styles.sectionBlock}>
            <h2 className={styles.sectionTitle}>
              <span className={styles.sectionNum}>07</span>
              <span>Acceptable Use &amp; WhatsApp Policy Compliance</span>
            </h2>
            <p className={styles.paragraph}>
              Clients must obtain verifiable customer opt-in before sending business-initiated
              WhatsApp messages and must comply with Meta WhatsApp Business Terms, Commerce Policy,
              and applicable Indian laws. Unsolicited bulk spam, deceptive promotions, or prohibited
              content are strictly forbidden. Client agrees to indemnify Tharo against claims,
              penalties, or account restrictions arising from unlawful messaging or spam sent from
              the Client workspace.
            </p>
          </section>

          <section className={styles.sectionBlock}>
            <h2 className={styles.sectionTitle}>
              <span className={styles.sectionNum}>08</span>
              <span>Third-Party Services &amp; Service Availability</span>
            </h2>
            <p className={styles.paragraph}>
              Core Tharo services depend on third-party providers including Meta Platforms
              (WhatsApp Cloud API and Coexistence), Cashfree Payments, and cloud/AI infrastructure.
              While Tharo targets high availability for its platform, we are not responsible for
              outages, policy changes, template rejections, number suspensions, or pricing updates
              imposed by Meta or other third-party providers.
            </p>
          </section>

          <section className={styles.sectionBlock}>
            <h2 className={styles.sectionTitle}>
              <span className={styles.sectionNum}>09</span>
              <span>Cancellations &amp; Refunds</span>
            </h2>
            <p className={styles.paragraph}>
              Workspace Owners may cancel recurring plans anytime before the next renewal date to
              prevent future charges, while retaining access through the end of the paid period.
              Active subscription cycles and consumed credit packs are non-refundable except for
              verified duplicate charges, unresolved provisioning failures, or our setup guarantee.
              Approved refunds are settled to the original payment method within 5 to 7 business
              days. Read our full{" "}
              <Link href="/refunds" className={styles.inlineLink}>
                Refunds &amp; Cancellations Policy
              </Link>
              .
            </p>
          </section>

          <section className={styles.sectionBlock}>
            <h2 className={styles.sectionTitle}>
              <span className={styles.sectionNum}>10</span>
              <span>Limitation of Liability, Governing Law &amp; Updates</span>
            </h2>
            <p className={styles.paragraph}>
              To the maximum extent permitted by law, Tharo Technologies LLP&apos;s aggregate
              liability under these Terms is limited to the total subscription fees paid by the
              Client during the 3 months immediately preceding the claim. Tharo is not liable for
              indirect, incidental, or consequential losses including lost revenue or business
              interruption. These Terms are governed by the laws of India, with exclusive
              jurisdiction in the courts of Mumbai, Maharashtra. Material updates to these Terms
              will be notified via email or dashboard notice at least 14 days before taking effect.
            </p>
          </section>

          <div className={styles.contactBox}>
            <div className={styles.contactInfo}>
              <h3>Legal, Billing &amp; Grievance Desk</h3>
              <p>
                Tharo Technologies LLP (LLPIN: ADE-0784) · Mumbai, Maharashtra, India ·{" "}
                <a href="mailto:cockpit@tharo.tech" className={styles.inlineLink}>
                  cockpit@tharo.tech
                </a>
              </p>
            </div>
            <Link href="/contact" className="btn-secondary">
              <span>Contact Support</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
