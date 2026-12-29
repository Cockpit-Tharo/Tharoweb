"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, ChevronDown, ChevronUp } from "lucide-react";
import styles from "@/components/solutions/SolutionShared.module.css";
import SolutionLeadForm from "@/components/solutions/SolutionLeadForm";
import {
  CEREMONY_SHIFT_SCENARIOS,
  EVENT_ROLES,
  EVENTS_FAQS,
  EVENTS_HERO,
  EVENTS_PAIN_POINTS,
  EVENTS_PRIVACY_SECTION,
} from "@/data/solutions/eventsPageData";

export default function EventsSolutionPage() {
  const prefersReducedMotion = useReducedMotion();
  const [scenarioId, setScenarioId] = useState<string>(CEREMONY_SHIFT_SCENARIOS[0].id);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const activeScenario =
    CEREMONY_SHIFT_SCENARIOS.find((s) => s.id === scenarioId) ||
    CEREMONY_SHIFT_SCENARIOS[0];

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
              <span className={styles.kicker}>{EVENTS_HERO.kicker}</span>
              <h1 className={styles.heroTitle}>
                {EVENTS_HERO.titleMain} <br />
                <em className="italic-serif">{EVENTS_HERO.titleItalic}</em>
              </h1>
              <p className={styles.heroLead}>{EVENTS_HERO.lead}</p>
              <p className={styles.heroNote}>{EVENTS_HERO.note}</p>

              <div className={styles.heroActions}>
                <a href="#walkthrough" className={styles.primaryActionBtn}>
                  <span>{EVENTS_HERO.primaryCta}</span>
                  <ArrowRight size={16} />
                </a>
                <a href="#event-flow" className={styles.secondaryActionBtn}>
                  <span>{EVENTS_HERO.secondaryCta}</span>
                </a>
              </div>
            </motion.div>

            <div>
              <div className={styles.photoFrame}>
                <Image
                  src={EVENTS_HERO.imageSrc}
                  alt={EVENTS_HERO.imageAlt}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 46vw"
                  className={styles.photoImage}
                />
              </div>
              <p className={styles.photoCaption}>{EVENTS_HERO.imageCaption}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Where Big Weddings Usually Slip */}
      <section className={`${styles.bandSection} ${styles.bandWhite}`}>
        <div className="container">
          <div className={styles.sectionHeader}>
            <span className={styles.kicker}>Why manual coordination breaks</span>
            <h2 className={styles.sectionTitle}>
              Four moments where guest <em className="italic-serif">chaos starts</em>
            </h2>
            <p className={styles.sectionLead}>
              Planners do not lack effort. They lack one shared screen connecting invites, families, airport vans, and gate security.
            </p>
          </div>

          <div className={styles.scenesGrid}>
            {EVENTS_PAIN_POINTS.map((pain) => (
              <div key={pain.number} className={styles.sceneCard}>
                <span className={styles.sceneMeta}>Gap {pain.number}</span>
                <h3 className={styles.sceneTitle}>{pain.title}</h3>
                <p className={styles.sceneBody}>{pain.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Ceremony Delay Preview */}
      <section id="event-flow" className={`${styles.bandSection} ${styles.bandForest}`}>
        <div className="container">
          <div className={styles.sectionHeader}>
            <span className={styles.kickerLight}>Live ceremony control</span>
            <h2 className={styles.sectionTitle}>
              One update reaches guests, hosts, <em className="italic-serif">and crew</em>
            </h2>
            <p className={styles.sectionLeadLight}>
              Tap a scenario below to see what happens when rain moves a morning function or a baraat starts thirty minutes later.
            </p>
          </div>

          <div className={styles.tabStrip} role="tablist" aria-label="Ceremony update simulation">
            {CEREMONY_SHIFT_SCENARIOS.map((sc) => (
              <button
                key={sc.id}
                type="button"
                role="tab"
                aria-selected={scenarioId === sc.id}
                onClick={() => setScenarioId(sc.id)}
                className={`${styles.tabBtn} ${
                  scenarioId === sc.id ? styles.tabBtnActive : ""
                }`}
              >
                {sc.label}
              </button>
            ))}
          </div>

          <div className={styles.workbenchCard} role="tabpanel">
            <div>
              <h3 className={styles.workbenchTitle}>{activeScenario.headline}</h3>
              <p className={styles.workbenchSummary}>
                Instead of forwarding PDF updates across six WhatsApp groups, the planner updates one ceremony state cleanly.
              </p>

              <ul className={styles.detailList}>
                <li className={styles.detailItem}>
                  <Check size={16} strokeWidth={2.4} className={styles.detailCheck} />
                  <span>
                    <strong>Guests:</strong> {activeScenario.guestView}
                  </span>
                </li>
                <li className={styles.detailItem}>
                  <Check size={16} strokeWidth={2.4} className={styles.detailCheck} />
                  <span>
                    <strong>Family Hosts:</strong> {activeScenario.hostView}
                  </span>
                </li>
                <li className={styles.detailItem}>
                  <Check size={16} strokeWidth={2.4} className={styles.detailCheck} />
                  <span>
                    <strong>Crew and Airport Desk:</strong> {activeScenario.crewView}
                  </span>
                </li>
              </ul>
            </div>

            <div className={styles.previewPanel}>
              <div className={styles.previewHeader}>Guest WhatsApp Ping Preview</div>
              <div className={styles.chatBubbleIn}>
                {activeScenario.id === "on_time" &&
                  "Shubh Vivah Update:\nHaldi begins on time at 10:30 AM at Courtyard Lawn.\nYour cover page carries venue directions and room details."}
                {activeScenario.id === "delay_30" &&
                  "Schedule Update for Sharma Family:\nHaldi now starts at 11:00 AM at Courtyard Lawn (shifted by 30 minutes).\nAll afternoon timings remain unchanged."}
                {activeScenario.id === "rain_swap" &&
                  "Venue Update:\nDue to morning showers, Haldi has moved indoors to Amber Ballroom B at 10:30 AM.\nValet drop off remains at Main Porch."}
              </div>
              <p className={styles.previewFootnote}>
                Sent only to households invited to Haldi. Guests invited strictly for the evening reception never receive morning alerts.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Three Perspectives */}
      <section className={styles.bandSection}>
        <div className="container">
          <div className={styles.sectionHeader}>
            <span className={styles.kicker}>Separated cleanly by role</span>
            <h2 className={styles.sectionTitle}>
              Each side sees <em className="italic-serif">only what it needs</em>
            </h2>
            <p className={styles.sectionLead}>
              Planners handle rooms and buses quietly. Families watch confirmations without messy spreadsheets. Guests feel looked after from landing to departure.
            </p>
          </div>

          <div className={styles.rolesGrid}>
            {EVENT_ROLES.map((role) => (
              <div key={role.roleLabel} className={styles.roleCard}>
                <span className={styles.roleLabel}>{role.roleLabel}</span>
                <h3 className={styles.roleTitle}>{role.title}</h3>
                <p className={styles.roleSummary}>{role.summary}</p>
                <ul className={styles.roleBullets}>
                  {role.points.map((pt) => (
                    <li key={pt} className={styles.roleBulletItem}>
                      <Check size={15} strokeWidth={2.5} className={styles.roleBulletIcon} />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Privacy and After the Wedding */}
      <section className={`${styles.bandSection} ${styles.bandWhite}`}>
        <div className="container">
          <div className={styles.splitGrid}>
            <div>
              <div className={styles.photoFrame}>
                <Image
                  src={EVENTS_PRIVACY_SECTION.generatedImageSrc}
                  alt={EVENTS_PRIVACY_SECTION.imageAlt}
                  fill
                  sizes="(max-width: 1024px) 100vw, 44vw"
                  className={styles.photoImage}
                />
              </div>
            </div>

            <div>
              <span className={styles.kicker}>{EVENTS_PRIVACY_SECTION.kicker}</span>
              <h2 className={styles.sectionTitle}>{EVENTS_PRIVACY_SECTION.title}</h2>
              <p className={styles.sectionLead} style={{ marginBottom: "1.75rem" }}>
                {EVENTS_PRIVACY_SECTION.body}
              </p>

              <div className={styles.statementList}>
                {EVENTS_PRIVACY_SECTION.points.map((pt) => (
                  <div key={pt.title} className={styles.statementCard}>
                    <div className={styles.statementQuote}>{pt.title}</div>
                    <p className={styles.statementOutcome}>{pt.body}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Walkthrough Request Form */}
      <section id="walkthrough" className={styles.bandSection}>
        <div className="container">
          <div className={styles.walkthroughGrid}>
            <div>
              <span className={styles.kicker}>Private rollout</span>
              <h2 className={styles.sectionTitle}>
                Walk through a sample wedding with <em className="italic-serif">our team</em>
              </h2>
              <p className={styles.sectionLead} style={{ marginBottom: "1.35rem" }}>
                Tell us whether you are planning a single destination celebration or running an agency calendar. We will walk you through the invitation covers, family codes, room locks, and crew scanner live.
              </p>
              <Link href="/onboarding?vertical=wedding" className={styles.textLink}>
                Take the 6 question Event Plan Finder
              </Link>
            </div>

            <SolutionLeadForm
              vertical="wedding"
              heading="Book a Wedding OS walkthrough"
              subcopy="Pricing is scoped per celebration or agency volume during a brief call."
              businessPlaceholder="Royal Celebration Planners"
              defaultNote="Wedding & Events OS walkthrough request from /solutions/events"
              submitLabel="Request walkthrough"
            />
          </div>
        </div>
      </section>

      {/* FAQs */}
      <section className={`${styles.bandSection} ${styles.bandWhite}`}>
        <div className="container">
          <div className={styles.sectionHeader}>
            <span className={styles.kicker}>Questions planners ask</span>
            <h2 className={styles.sectionTitle}>Plain answers before your next wedding</h2>
          </div>

          <div className={styles.faqList}>
            {EVENTS_FAQS.map((faq, idx) => {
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
