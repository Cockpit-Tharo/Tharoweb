"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, ChevronDown, ChevronUp } from "lucide-react";
import styles from "@/components/solutions/SolutionShared.module.css";
import SolutionLeadForm from "@/components/solutions/SolutionLeadForm";
import { STATIC_VERTICAL_CATALOGS } from "@/data/pricing";
import {
  SALON_BOT_COMMANDS,
  SALON_FAQS,
  SALON_FLOOR_TABS,
  SALON_HERO,
  SALON_SCENES,
  SALON_VOICE_SECTION,
} from "@/data/solutions/salonPageData";

export default function SalonsSolutionPage() {
  const prefersReducedMotion = useReducedMotion();
  const [activeTabId, setActiveTabId] = useState<string>(SALON_FLOOR_TABS[0].id);
  const [activeBotCmd, setActiveBotCmd] = useState<string>(SALON_BOT_COMMANDS[0].command);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const activeTab =
    SALON_FLOOR_TABS.find((t) => t.id === activeTabId) || SALON_FLOOR_TABS[0];
  const activeSample =
    SALON_BOT_COMMANDS.find((c) => c.command === activeBotCmd) || SALON_BOT_COMMANDS[0];

  const salonCatalog = STATIC_VERTICAL_CATALOGS.find((v) => v.vertical === "salon");
  const salonPlans = salonCatalog?.plans || [];

  return (
    <div className={styles.pageRoot}>
      {/* Hero */}
      <section className={styles.heroSection}>
        <div className="container">
          <Link href="/solutions" className={styles.backLink}>
            <ArrowLeft size={16} />
            <span>Back to solutions</span>
          </Link>

          <div className={styles.heroGrid}>
            <motion.div
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.23, 1, 0.32, 1] }}
            >
              <span className={styles.kicker}>{SALON_HERO.kicker}</span>
              <h1 className={styles.heroTitle}>
                {SALON_HERO.titleMain} <br />
                <em className="italic-serif">{SALON_HERO.titleItalic}</em>
              </h1>
              <p className={styles.heroLead}>{SALON_HERO.lead}</p>
              <p className={styles.heroNote}>{SALON_HERO.note}</p>

              <div className={styles.heroActions}>
                <Link
                  href="/signup?vertical=salon&locked=1"
                  className={styles.primaryActionBtn}
                >
                  <span>{SALON_HERO.primaryCta}</span>
                  <ArrowRight size={16} />
                </Link>
                <a href="#salon-plans" className={styles.secondaryActionBtn}>
                  <span>{SALON_HERO.secondaryCta}</span>
                </a>
              </div>
            </motion.div>

            <div>
              <div className={styles.photoFrame}>
                <Image
                  src={SALON_HERO.imageSrc}
                  alt={SALON_HERO.imageAlt}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 46vw"
                  className={styles.photoImage}
                />
              </div>
              <p className={styles.photoCaption}>{SALON_HERO.imageCaption}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Four Real Scenes */}
      <section className={`${styles.bandSection} ${styles.bandWhite}`}>
        <div className="container">
          <div className={styles.sectionHeader}>
            <span className={styles.kicker}>A normal Saturday on the floor</span>
            <h2 className={styles.sectionTitle}>
              Built around how salons <em className="italic-serif">actually run</em>
            </h2>
            <p className={styles.sectionLead}>
              Less shouting across stations. Stylists, reception, and owners see what matters without switching tools every twenty minutes.
            </p>
          </div>

          <div className={styles.scenesGrid}>
            {SALON_SCENES.map((scene) => (
              <div key={scene.timeLabel} className={styles.sceneCard}>
                <span className={styles.sceneMeta}>{scene.timeLabel}</span>
                <h3 className={styles.sceneTitle}>{scene.title}</h3>
                <p className={styles.sceneBody}>{scene.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Workbench */}
      <section className={`${styles.bandSection} ${styles.bandForest}`}>
        <div className="container">
          <div className={styles.sectionHeader}>
            <span className={styles.kickerLight}>Inside Salon OS</span>
            <h2 className={styles.sectionTitle}>
              Pick a part of the floor <em className="italic-serif">to inspect</em>
            </h2>
            <p className={styles.sectionLeadLight}>
              Click between booking calendars, GST checkout, stylist WhatsApp commands, and branch controls.
            </p>
          </div>

          <div className={styles.tabStrip} role="tablist" aria-label="Salon capabilities">
            {SALON_FLOOR_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab.id === tab.id}
                onClick={() => setActiveTabId(tab.id)}
                className={`${styles.tabBtn} ${
                  activeTab.id === tab.id ? styles.tabBtnActive : ""
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className={styles.workbenchCard} role="tabpanel">
            <div>
              <h3 className={styles.workbenchTitle}>{activeTab.title}</h3>
              <p className={styles.workbenchSummary}>{activeTab.summary}</p>
              <ul className={styles.detailList}>
                {activeTab.points.map((pt) => (
                  <li key={pt} className={styles.detailItem}>
                    <Check size={16} strokeWidth={2.4} className={styles.detailCheck} />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className={styles.previewPanel}>
              <div className={styles.previewHeader}>
                {activeTab.id === "staff_bot"
                  ? "Interactive Staff WhatsApp Bot sample"
                  : activeTab.sideTitle}
              </div>

              {activeTab.id === "staff_bot" ? (
                <>
                  <div className={styles.commandRow}>
                    {SALON_BOT_COMMANDS.map((cmd) => (
                      <button
                        key={cmd.command}
                        type="button"
                        onClick={() => setActiveBotCmd(cmd.command)}
                        className={`${styles.commandBtn} ${
                          activeBotCmd === cmd.command ? styles.commandBtnActive : ""
                        }`}
                      >
                        {cmd.label}
                      </button>
                    ))}
                  </div>
                  <div className={styles.chatBubbleOut}>{activeSample.command}</div>
                  <div className={styles.chatBubbleIn}>{activeSample.reply}</div>
                </>
              ) : activeTab.id === "calendar" ? (
                <>
                  <div className={styles.chatBubbleOut}>
                    Pooja free Saturday 2 PM for hair color?
                  </div>
                  <div className={styles.chatBubbleIn}>
                    Hi Riya, Pooja has a 2:15 PM opening this Saturday at Maitri Garden. Root touch up and wash takes 90 minutes.{"\n\n"}
                    Tap below to lock your chair or pick another time.
                  </div>
                </>
              ) : activeTab.id === "billing" ? (
                <>
                  <div className={styles.chatBubbleIn}>
                    Bill #CST 418 settled for ₹3,450 (UPI + 200 Loyalty Points).{"\n"}
                    Stylist credit logged: Pooja (20% Service), Kabir (10% Serum).{"\n"}
                    GST receipt sent to customer WhatsApp.
                  </div>
                </>
              ) : (
                <>
                  <div className={styles.chatBubbleIn}>
                    Owner Daily Rollup across 3 branches:{"\n"}
                    Maitri Garden: ₹46,850 (29 bills){"\n"}
                    Hiranandani: ₹38,200 (22 bills){"\n"}
                    Vartak Nagar: ₹24,900 (17 bills)
                  </div>
                </>
              )}

              <p className={styles.previewFootnote}>{activeTab.sideFootnote}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Pipo Voice Band */}
      <section className={styles.bandSection}>
        <div className="container">
          <div className={styles.splitGrid}>
            <div>
              <div className={styles.photoFrame}>
                <Image
                  src={SALON_VOICE_SECTION.imageSrc}
                  alt={SALON_VOICE_SECTION.imageAlt}
                  fill
                  sizes="(max-width: 1024px) 100vw, 44vw"
                  className={styles.photoImage}
                />
              </div>
            </div>

            <div>
              <span className={styles.kicker}>{SALON_VOICE_SECTION.kicker}</span>
              <h2 className={styles.sectionTitle}>{SALON_VOICE_SECTION.title}</h2>
              <p className={styles.sectionLead} style={{ marginBottom: "1.75rem" }}>
                {SALON_VOICE_SECTION.body}
              </p>

              <div className={styles.statementList}>
                {SALON_VOICE_SECTION.examples.map((ex) => (
                  <div key={ex.spoken} className={styles.statementCard}>
                    <div className={styles.statementQuote}>{ex.spoken}</div>
                    <p className={styles.statementOutcome}>{ex.outcome}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Salon Pricing Preview */}
      <section id="salon-plans" className={`${styles.bandSection} ${styles.bandWhite}`}>
        <div className="container">
          <div className={styles.sectionHeader}>
            <span className={styles.kicker}>Clear monthly pricing</span>
            <h2 className={styles.sectionTitle}>
              Start at <em className="italic-serif">₹2,499</em> for a single studio
            </h2>
            <p className={styles.sectionLead}>
              Pay quarterly, monthly, or save twenty percent annually. Upgrade only when your branch count or team grows.
            </p>
          </div>

          <div className={styles.pricingGrid}>
            {salonPlans.map((plan) => {
              const isPopular = Boolean(plan.popular);
              const href =
                plan.priceInr !== null
                  ? `/signup?vertical=salon&locked=1&plan=${encodeURIComponent(plan.id)}`
                  : "/contact?vertical=salon&plan=custom";

              return (
                <div
                  key={plan.id}
                  className={`${styles.priceCard} ${
                    isPopular ? styles.priceCardFeatured : ""
                  }`}
                >
                  <div>
                    <h3 className={styles.priceName}>{plan.label}</h3>
                    <div className={styles.priceAmount}>
                      {plan.priceInr !== null ? (
                        <>
                          ₹{Number(plan.priceInr).toLocaleString("en-IN")}
                          <span className={styles.priceUnit}> / month</span>
                        </>
                      ) : (
                        <>Custom</>
                      )}
                    </div>
                    <p className={styles.priceTagline}>{plan.tagline}</p>

                    <ul className={styles.priceList}>
                      {plan.highlights.map((item) => (
                        <li key={item} className={styles.priceListItem}>
                          <Check size={14} strokeWidth={2.5} className={styles.roleBulletIcon} />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link
                    href={href}
                    className={`${styles.priceCta} ${
                      isPopular ? styles.priceCtaFeatured : ""
                    }`}
                  >
                    <span>{plan.ctaLabel}</span>
                    <ArrowRight size={14} />
                  </Link>
                </div>
              );
            })}
          </div>

          <div className={styles.pricingFootnote}>
            <span>
              Not sure which plan matches your floor? Take our six question recommender.
            </span>
            <div style={{ display: "flex", gap: "1.25rem", flexWrap: "wrap" }}>
              <Link href="/onboarding?vertical=salon&locked=1" className={styles.textLink}>
                Open Plan Finder
              </Link>
              <Link href="/pricing/meta-charges" className={styles.textLink}>
                View Meta WhatsApp rates
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Large Chain Walkthrough Form */}
      <section className={styles.bandSection}>
        <div className="container">
          <div className={styles.walkthroughGrid}>
            <div>
              <span className={styles.kicker}>Custom rollouts</span>
              <h2 className={styles.sectionTitle}>
                Running a chain of four or more salons?
              </h2>
              <p className={styles.sectionLead}>
                Share your branch count and billing software. We will set up a guided walkthrough for your HQ team and branch managers together.
              </p>
            </div>

            <SolutionLeadForm
              vertical="salon"
              heading="Ask our team about multi branch rollout"
              subcopy="Helpful for franchise chains, academy groups, or custom accounting connections."
              businessPlaceholder="Aura Luxury Salon Group"
              defaultNote="Salon OS walkthrough inquiry from /solutions/salons"
              submitLabel="Request callback"
            />
          </div>
        </div>
      </section>

      {/* Direct Answers */}
      <section className={`${styles.bandSection} ${styles.bandWhite}`}>
        <div className="container">
          <div className={styles.sectionHeader}>
            <span className={styles.kicker}>Questions owners ask</span>
            <h2 className={styles.sectionTitle}>Plain answers before you start</h2>
          </div>

          <div className={styles.faqList}>
            {SALON_FAQS.map((faq, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div key={faq.question} className={styles.faqItem}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    className={styles.faqButton}
                  >
                    <span>{faq.question}</span>
                    {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                  </button>
                  {isOpen && <p className={styles.faqAnswer}>{faq.answer}</p>}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
