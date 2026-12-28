"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import styles from "./AuthFlow.module.css";

interface ShowcaseSlide {
  id: string;
  caption: string;
  image: string;
  imageAlt: string;
}

const SHOWCASE_SLIDES: ShowcaseSlide[] = [
  {
    id: "platform",
    caption: "Automate bookings, inbox, and billing in one place.",
    image: "/images/auth-reception.jpg",
    imageAlt: "Minimalist modern reception desk in walnut and travertine with linen curtains",
  },
  {
    id: "salon",
    caption: "First launch: SalonOS, live for salons and spas.",
    image: "/images/auth-salon.jpg",
    imageAlt: "Sunlit boutique salon station with oak arched mirror and travertine counter",
  },
  {
    id: "billing",
    caption: "Direct Meta rates, zero message markup.",
    image: "/images/auth-courtyard.jpg",
    imageAlt: "Quiet sunlit sandstone courtyard hallway with green tropical palms",
  },
];

export default function OnboardingShowcase() {
  const prefersReducedMotion = useReducedMotion();
  const [stepIndex, setStepIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || prefersReducedMotion) return;
    const timer = window.setInterval(() => {
      setStepIndex((prev) => (prev + 1) % SHOWCASE_SLIDES.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [paused, prefersReducedMotion]);

  const activeSlide = SHOWCASE_SLIDES[stepIndex];

  return (
    <aside className={styles.mediaPanel} aria-label="Workspace preview">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={activeSlide.id}
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 1.02 }}
          animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45, ease: [0.23, 1, 0.32, 1] }}
          className={styles.mediaLayer}
        >
          <Image
            src={activeSlide.image}
            alt={activeSlide.imageAlt}
            fill
            priority={stepIndex === 0}
            sizes="(max-width: 860px) 100vw, 440px"
            className={styles.mediaImg}
          />
        </motion.div>
      </AnimatePresence>

      <div className={styles.mediaScrim} aria-hidden="true" />

      <div className={styles.mediaOverlay}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.p
            key={activeSlide.id}
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
            animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
            className={styles.mediaCaption}
          >
            {activeSlide.caption}
          </motion.p>
        </AnimatePresence>

        <div className={styles.mediaDots} role="tablist" aria-label="Showcase slides">
          {SHOWCASE_SLIDES.map((slide, idx) => {
            const active = idx === stepIndex;
            return (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`Slide ${idx + 1}: ${slide.caption}`}
                onClick={() => {
                  setStepIndex(idx);
                  setPaused(true);
                }}
                className={`${styles.mediaDot} ${active ? styles.mediaDotActive : ""}`}
              />
            );
          })}
        </div>
      </div>
    </aside>
  );
}
