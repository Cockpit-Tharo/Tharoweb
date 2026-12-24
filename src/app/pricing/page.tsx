"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import styles from "./page.module.css";
import RoiCalculator from "@/components/RoiCalculator";
import PlanRecommenderQuiz from "@/components/pricing/PlanRecommenderQuiz";
import {
  CheckCircle2,
  ArrowRight,
  Stethoscope,
  Scissors,
  Calendar,
  Building2,
  Home,
  ChevronDown,
  Check,
  Sparkles,
  Loader2,
  MessageSquare,
  X,
} from "lucide-react";
import { STATIC_VERTICAL_CATALOGS, metaRateCards } from "@/data/pricing";
import {
  VerticalCatalogDefinition,
  VerticalPlanCard,
  fetchSaasPlans,
  submitPublicWebsiteLead,
} from "@/lib/tharoCoreClient";

const verticalDeployments = [
  {
    title: "Salons & Luxury Spas",
    icon: Scissors,
    recommendedPlan: "Basic / Pro / Ultra (Self-Serve Live)",
    description:
      "Includes stylist column schedule, automated WhatsApp reminder pings with deposit links to eliminate no-shows, register billing, and loyalty packages.",
  },
  {
    title: "Events & Hospitality",
    icon: Calendar,
    recommendedPlan: "Talk to Sales (Per-Celebration)",
    description:
      "Dynamic 1-tap WhatsApp RSVPs, luxury digital invitations, cryptographically signed digital QR entry passes, and guest concierge automation.",
  },
  {
    title: "Dental Clinics & Healthcare",
    icon: Stethoscope,
    recommendedPlan: "Talk to Sales (Private Rollout)",
    description:
      "Includes 32-tooth odontogram charting, multi-doctor calendar locking, automated 6-month hygiene recalls, and post-op care PDF delivery.",
  },
  {
    title: "Real Estate Developers",
    icon: Building2,
    recommendedPlan: "Talk to Sales (Enterprise)",
    description:
      "Master project tower inventory ledger, automated site-visit slot booking with executive assignment, and RERA construction milestone demand notices.",
  },
  {
    title: "Real Estate Brokers & CPs",
    icon: Home,
    recommendedPlan: "Talk to Sales (Private Rollout)",
    description:
      "Multi-developer inventory catalog search, 1-tap branded client WhatsApp proposal generation, and co-broking commission split tracking.",
  },
];

const setupDeliverables = [
  {
    day: "Day 01",
    phase: "Meta Infrastructure",
    items: [
      "Meta Business Manager official verification",
      "Green Tick eligibility audit & application",
      "Direct WhatsApp Cloud API provisioning",
    ],
  },
  {
    day: "Day 02",
    phase: "Database Architecture",
    items: [
      "Dedicated central database configuration",
      "Real-time synchronization & conflict guard",
      "Customer phone number privacy guard",
    ],
  },
  {
    day: "Day 03",
    phase: "Sector Workflows",
    items: [
      "Booking calendars & appointment locking",
      "Inventory decrement & dispatch registers",
      "Automated follow-ups & invoice links",
    ],
  },
  {
    day: "Day 04",
    phase: "Pipo AI & Integration",
    items: [
      "Spoken voice command parser training",
      "Bidirectional webhooks (Tally, Zoho, Shopify)",
      "Multi-agent collision lock configuration",
    ],
  },
  {
    day: "Day 05",
    phase: "Staging & Go-Live",
    items: [
      "Full simulated stress test on staging number",
      "15-minute staff voice onboarding session",
      "Production traffic switchboard launch",
    ],
  },
];

const pricingFaqs = [
  {
    q: "How are Meta WhatsApp Cloud charges billed?",
    a: "Meta charges are billed directly to your corporate credit card in your official Meta Business Manager account with zero markup or hidden platform fees from us. We pass through wholesale rates directly.",
  },
  {
    q: "How do Salon plans and other vertical plans work?",
    a: "Salon & Luxury Spa OS offers transparent self-serve monthly tiers: Basic (₹2,499/month, 1 branch), Pro (₹4,999/month, up to 3 branches), and Ultra (₹9,999/month, 4–15 branches). Wedding/Event, Dental Clinic, and Real Estate rollouts are scoped with our sales team via Talk to Sales.",
  },
  {
    q: "Can we upgrade our tier or add extra team seats later?",
    a: "Yes. You can scale from Basic to Pro, Ultra, or Custom Scale instantly without service interruptions or data migrations.",
  },
  {
    q: "Do our team members need technical coding skills to manage workflows?",
    a: "No. Staff interact with Pipo AI using natural voice commands in Hinglish or English, and business managers can configure or update workflows without touching code.",
  },
  {
    q: "Can we connect our existing ERP, CRM, or billing software?",
    a: "Yes. We support direct bidirectional webhooks and API connections into Tally, Zoho, Shopify, Petpooja, Salesforce, and custom business databases.",
  },
];

export default function PricingPage() {
  const [catalogs, setCatalogs] = useState<VerticalCatalogDefinition[]>(STATIC_VERTICAL_CATALOGS);
  const [selectedVertical, setSelectedVertical] = useState<string>("salon");
  const [showQuiz, setShowQuiz] = useState<boolean>(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  // Inline Talk to Sales form state for coming_soon verticals or Salon Custom tier
  const [salesModalPlan, setSalesModalPlan] = useState<VerticalPlanCard | null>(null);
  const [salesName, setSalesName] = useState("");
  const [salesPhone, setSalesPhone] = useState("");
  const [salesEmail, setSalesEmail] = useState("");
  const [salesBusiness, setSalesBusiness] = useState("");
  const [salesSubmitting, setSalesSubmitting] = useState(false);
  const [salesSaved, setSalesSaved] = useState(false);
  const [salesError, setSalesError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetchSaasPlans();
        if (!active) return;
        if (Array.isArray(res?.allVerticals) && res.allVerticals.length > 0) {
          setCatalogs(res.allVerticals);
        }
      } catch {
        // Keep clean static fallback catalogs
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const activeCatalog =
    catalogs.find((c) => c.vertical === selectedVertical) || catalogs[0];

  const toggleFaq = (idx: number) => {
    setOpenFaqIndex(openFaqIndex === idx ? null : idx);
  };

  const handleOpenTalkToSales = (plan: VerticalPlanCard) => {
    setSalesModalPlan(plan);
    setSalesSaved(false);
    setSalesError(null);
  };

  const handleSubmitSalesInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!salesModalPlan || salesSubmitting) return;
    if (!salesPhone.trim() && !salesEmail.trim()) {
      setSalesError("Please enter a phone number or email address.");
      return;
    }
    setSalesError(null);
    setSalesSubmitting(true);
    try {
      await submitPublicWebsiteLead({
        source: activeCatalog.launchStatus === "coming_soon" ? "waitlist" : "custom_quote",
        name: salesName.trim() || "Website Visitor",
        phone: salesPhone.trim() || undefined,
        email: salesEmail.trim() || undefined,
        businessName: salesBusiness.trim() || undefined,
        vertical: activeCatalog.vertical,
        recommendedPlanId: salesModalPlan.id,
        message: `Pricing page Talk to Sales inquiry for ${activeCatalog.displayName} — ${salesModalPlan.label}.`,
      });
      setSalesSaved(true);
    } catch (err: unknown) {
      setSalesError(err instanceof Error ? err.message : "Could not submit your inquiry.");
    } finally {
      setSalesSubmitting(false);
    }
  };

  return (
    <>
      {/* ─── HERO ─── */}
      <section className={styles.hero}>
        <div className="container">
          <motion.h1
            className={styles.title}
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
          >
            Transparent plans, <br />
            <em className="italic-serif">zero marked-up credits.</em>
          </motion.h1>

          <motion.p
            className={styles.subtitle}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
          >
            Choose your product vertical below. Salon &amp; Spa OS offers instant self-serve
            activation; upcoming industry systems connect directly through our engineering sales desk.
          </motion.p>

          <div className={styles.verticalControlsWrap}>
            <div className={styles.verticalTabRow} role="tablist" aria-label="Product Verticals">
              {catalogs.map((cat) => {
                const isActive = cat.vertical === activeCatalog.vertical;
                return (
                  <button
                    key={cat.vertical}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => {
                      setSelectedVertical(cat.vertical);
                      setSalesModalPlan(null);
                      setSalesSaved(false);
                    }}
                    className={`${styles.verticalTabBtn} ${
                      isActive ? styles.verticalTabBtnActive : ""
                    }`}
                  >
                    <span>{cat.shortName}</span>
                    <span className={styles.verticalTabTag}>
                      {cat.launchStatus === "live" ? "Live" : "Sales"}
                    </span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setShowQuiz((prev) => !prev)}
              className={styles.quizToggleBanner}
            >
              <Sparkles size={15} />
              <span>
                {showQuiz
                  ? "Hide 30-Second Plan Finder"
                  : "Not sure which plan fits? Take our 30-second quiz →"}
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* ─── INTERACTIVE 4-QUESTION PLAN QUIZ ─── */}
      {showQuiz && (
        <section className="container">
          <div className={styles.quizDrawerWrap}>
            <PlanRecommenderQuiz initialVertical={activeCatalog.vertical} />
          </div>
        </section>
      )}

      {/* ─── PRICING CARDS GRID ─── */}
      <section className={`container ${styles.pricingCardsSection}`}>
        <div className={styles.pricingGrid}>
          {activeCatalog.plans.map((plan, idx) => {
            const hasPublicPrice =
              activeCatalog.launchStatus === "live" && plan.priceInr !== null;
            return (
              <motion.div
                key={`${activeCatalog.vertical}-${plan.id}`}
                className={`${styles.pricingCard} ${plan.popular ? styles.popular : ""}`}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: idx * 0.08, ease: [0.16, 1, 0.3, 1] }}
              >
                {plan.popular && <div className={styles.popularBadge}>Recommended</div>}
                <h3>{plan.label}</h3>
                <div className={styles.price}>
                  {hasPublicPrice ? (
                    <>
                      <span className={styles.currency}>₹</span>
                      <span className={styles.amount}>
                        {Number(plan.priceInr).toLocaleString("en-IN")}
                      </span>
                      <span className={styles.period}>/{plan.billingUnit}</span>
                    </>
                  ) : (
                    <span className={styles.amount} style={{ fontSize: "2.1rem" }}>
                      Talk to Sales
                    </span>
                  )}
                </div>
                <p className={styles.planDesc}>{plan.tagline}</p>

                <div className={styles.setupFeeBadge}>
                  {hasPublicPrice
                    ? "Instant self-serve activation · 0% Meta markup"
                    : "Custom scoped rollout with our engineering team"}
                </div>

                <ul className={styles.featureList}>
                  {plan.highlights.map((feature, i) => (
                    <li key={i}>
                      <CheckCircle2 size={18} className={styles.checkIcon} />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>

                {hasPublicPrice ? (
                  <Link
                    href={`/signup?vertical=${encodeURIComponent(
                      activeCatalog.vertical
                    )}&plan=${encodeURIComponent(plan.id)}`}
                    className={plan.popular ? "btn-primary" : "btn-secondary"}
                    style={{ width: "100%", justifyContent: "center" }}
                  >
                    {plan.ctaLabel || `Start ${plan.label}`}
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleOpenTalkToSales(plan)}
                    className={plan.popular ? "btn-primary" : "btn-secondary"}
                    style={{ width: "100%", justifyContent: "center" }}
                  >
                    <MessageSquare size={16} />
                    <span>Talk to Sales</span>
                  </button>
                )}
              </motion.div>
            );
          })}
        </div>

        {/* Inline Talk to Sales Card for Custom & Coming Soon Verticals */}
        {salesModalPlan && (
          <div className={styles.salesInlineCard}>
            <div className={styles.salesInlineHead}>
              <div>
                <h3 style={{ margin: 0, fontSize: "1.2rem" }}>
                  Talk to Sales — {activeCatalog.displayName} ({salesModalPlan.label})
                </h3>
                <p style={{ margin: "0.25rem 0 0", fontSize: "0.88rem", color: "var(--text-dark-muted)" }}>
                  Share your contact details and our engineering team will set up a walkthrough and
                  tailored rollout for your team.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSalesModalPlan(null)}
                aria-label="Close sales form"
                style={{ background: "transparent", border: "none", cursor: "pointer" }}
              >
                <X size={18} />
              </button>
            </div>

            {salesSaved ? (
              <div
                style={{
                  padding: "0.9rem 1rem",
                  borderRadius: "12px",
                  background: "rgba(13, 59, 46, 0.08)",
                  color: "var(--bg-forest)",
                  fontSize: "0.9rem",
                  fontWeight: 600,
                }}
              >
                <CheckCircle2
                  size={16}
                  style={{ display: "inline", verticalAlign: "text-bottom", marginRight: "6px" }}
                />
                Saved! Our sales team will reach out shortly, or{" "}
                <Link href="/contact" style={{ textDecoration: "underline" }}>
                  message us directly on WhatsApp
                </Link>
                .
              </div>
            ) : (
              <form
                onSubmit={handleSubmitSalesInquiry}
                style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}
              >
                <div className={styles.salesInlineGrid}>
                  <input
                    type="text"
                    required
                    value={salesName}
                    onChange={(e) => setSalesName(e.target.value)}
                    placeholder="Your Name"
                    className={styles.salesInlineInput}
                  />
                  <input
                    type="tel"
                    value={salesPhone}
                    onChange={(e) => setSalesPhone(e.target.value)}
                    placeholder="WhatsApp Phone (+91...)"
                    className={styles.salesInlineInput}
                  />
                  <input
                    type="email"
                    value={salesEmail}
                    onChange={(e) => setSalesEmail(e.target.value)}
                    placeholder="Work Email"
                    className={styles.salesInlineInput}
                  />
                  <input
                    type="text"
                    value={salesBusiness}
                    onChange={(e) => setSalesBusiness(e.target.value)}
                    placeholder="Business / Brand Name"
                    className={styles.salesInlineInput}
                  />
                </div>
                {salesError && (
                  <div style={{ fontSize: "0.84rem", color: "#b45309", fontWeight: 600 }}>
                    {salesError}
                  </div>
                )}
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem", alignItems: "center" }}>
                  <button type="submit" disabled={salesSubmitting} className="btn-primary">
                    {salesSubmitting ? (
                      <>
                        <Loader2 size={15} className="animate-spin" /> Submitting...
                      </>
                    ) : (
                      <>
                        <MessageSquare size={15} /> Submit Request
                      </>
                    )}
                  </button>
                  <Link
                    href={`/contact?vertical=${encodeURIComponent(
                      activeCatalog.vertical
                    )}&plan=${encodeURIComponent(salesModalPlan.id)}`}
                    className="btn-secondary"
                  >
                    Open Full Contact Form <ArrowRight size={14} />
                  </Link>
                </div>
              </form>
            )}
          </div>
        )}
      </section>

      {/* ─── 5-DAY TURNKEY SETUP DELIVERABLES ROADMAP ─── */}
      <section className={styles.roadmapSection}>
        <div className="container">
          <motion.div
            className={styles.sectionHead}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          >
            <h2 className={styles.forestTitle} style={{ color: "var(--text-dark, #161616)" }}>
              5-Day Turnkey <em className="italic-serif">Deployment Deliverables</em>
            </h2>
            <p className={styles.forestSubtitle} style={{ color: "var(--text-dark-muted, #555)" }}>
              What our engineering team builds and delivers during your first five business days.
            </p>
          </motion.div>

          <div className={styles.roadmapGrid}>
            {setupDeliverables.map((d, dIdx) => (
              <motion.div
                key={d.day}
                className={styles.roadmapCard}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.6, delay: dIdx * 0.1, ease: [0.16, 1, 0.3, 1] }}
              >
                <div className={styles.roadmapDay}>{d.day}</div>
                <h3 className={styles.roadmapPhase}>{d.phase}</h3>
                <ul className={styles.roadmapList}>
                  {d.items.map((item, iIdx) => (
                    <li key={iIdx}>
                      <Check size={14} className={styles.roadmapCheck} />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── VERTICAL DEPLOYMENT BREAKDOWN ─── */}
      <section className={styles.verticalMatrixSection}>
        <div className="container">
          <motion.div
            className={styles.sectionHead}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          >
            <h2 className={styles.forestTitle} style={{ color: "var(--text-dark, #161616)" }}>
              Deployment tiers for <em className="italic-serif">your business model.</em>
            </h2>
            <p className={styles.forestSubtitle} style={{ color: "var(--text-dark-muted, #555)" }}>
              Recommended configurations tailored to the operational volume and multi-seat requirements of our primary sectors.
            </p>
          </motion.div>

          <div className={styles.matrixGrid}>
            {verticalDeployments.map((v, i) => {
              const Icon = v.icon;
              return (
                <motion.div
                  key={i}
                  className={styles.matrixCard}
                  initial={{ opacity: 0, y: 22 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.65, delay: i * 0.09, ease: [0.16, 1, 0.3, 1] }}
                >
                  <div className={styles.matrixIconWrap}>
                    <Icon size={22} />
                  </div>
                  <h3 className={styles.matrixCardTitle}>{v.title}</h3>
                  <p className={styles.matrixCardDesc}>{v.description}</p>
                  <div className={styles.matrixTierBadge}>{v.recommendedPlan}</div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ─── OFFICIAL META RATE CARD (DARK FOREST SECTION) ─── */}
      <section className="theme-forest rounded-top section-pad" style={{ marginTop: "-32px" }}>
        <div className="container">
          <motion.div
            className={styles.sectionHead}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          >
            <h2 className={styles.forestTitle}>
              Official Meta <em className="italic-serif">Wholesale Rates</em>
            </h2>
            <p className={styles.forestSubtitle}>
              We never charge artificial markups or lock you into proprietary credit systems.
              You connect your Meta Business Manager, and Meta bills you directly:
            </p>
          </motion.div>

          <div className={styles.rateGrid}>
            {metaRateCards.map((item, i) => (
              <motion.div
                key={i}
                className={`${styles.rateCard} glass-panel glow-card`}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.6, delay: i * 0.1, ease: [0.16, 1, 0.3, 1] }}
              >
                <div className={styles.rateCategory}>{item.category}</div>
                <div className={styles.rateAmount}>{item.rate}</div>
                <div className={styles.rateNotes}>{item.notes}</div>
              </motion.div>
            ))}
          </div>

          <div className={styles.metaNotice}>
            <span>Rates reflect official Meta Cloud API India pricing. International destination tariffs apply when messaging non-Indian phone numbers.</span>
          </div>

          <motion.div
            className={styles.metaExplainerCard}
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          >
            <h3 className={styles.metaExplainerHeading}>
              Why our 0% markup model saves you thousands each month.
            </h3>
            <p className={styles.metaExplainerBody}>
              Traditional aggregators mark up conversation costs by 20% to 50% or trap your money in expiring prepaid wallet credits. With Tharo, you connect your own Meta Business Manager. Meta bills your corporate card directly at published wholesale rates, and we take ₹0 cut on your message volume.
            </p>
            <Link href="/pricing/meta-charges" className={styles.metaExplainerLink}>
              <span>Read the Complete Meta Billing &amp; 0% Markup Guide</span>
              <ArrowRight size={14} />
            </Link>
          </motion.div>
        </div>
      </section>

      {/* ─── INTERACTIVE ROI ESTIMATOR ─── */}
      <RoiCalculator />

      {/* ─── PRICING & ONBOARDING FAQ ACCORDION ─── */}
      <section className={styles.faqSection}>
        <div className="container">
          <motion.div
            className={styles.sectionHead}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          >
            <h2 className={styles.forestTitle} style={{ color: "var(--text-dark, #161616)" }}>
              Frequently Asked <em className="italic-serif">Pricing Questions</em>
            </h2>
            <p className={styles.forestSubtitle} style={{ color: "var(--text-dark-muted, #555)" }}>
              Transparent answers regarding billing cycles, setup timelines, and Meta Cloud API costs.
            </p>
          </motion.div>

          <div className={styles.faqAccordionWrap}>
            {pricingFaqs.map((faq, i) => {
              const isOpen = openFaqIndex === i;
              return (
                <div key={i} className={styles.faqAccordionItem}>
                  <button
                    type="button"
                    onClick={() => toggleFaq(i)}
                    className={styles.faqAccordionTrigger}
                    aria-expanded={isOpen}
                  >
                    <span className={styles.faqAccordionQuestion}>{faq.q}</span>
                    <motion.div
                      animate={{ rotate: isOpen ? 180 : 0 }}
                      transition={{ duration: 0.25, ease: "easeInOut" }}
                    >
                      <ChevronDown size={18} className={styles.faqAccordionChevron} />
                    </motion.div>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                        className={styles.faqAccordionContent}
                      >
                        <p className={styles.faqAccordionAnswer}>{faq.a}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ─── PRICING CTA ─── */}
      <section className={styles.ctaSection}>
        <div className="container">
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          >
            <h2 className={styles.ctaTitle}>
              Need a custom <em className="italic-serif">enterprise rollout?</em>
            </h2>
            <p className={styles.ctaSubtitle}>
              We build custom webhook architectures, private VPC data pipelines, and ERP integrations for high-volume enterprises.
            </p>
            <div className={styles.ctaBtns}>
              <Link href="/contact" className="btn-primary">
                Book Architecture Review <ArrowRight size={15} />
              </Link>
              <Link href="/solutions" className="btn-secondary">
                Browse Sector Playbooks
              </Link>
            </div>
          </motion.div>
        </div>
      </section>
    </>
  );
}
