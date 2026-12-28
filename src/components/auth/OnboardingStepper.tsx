"use client";

import React from "react";
import { Check } from "lucide-react";
import styles from "./AuthFlow.module.css";

interface OnboardingStepperProps {
  currentStep: 1 | 2 | 3;
}

const STEPS = [
  { num: 1, title: "Account" },
  { num: 2, title: "Plan & Pay" },
  { num: 3, title: "WhatsApp" },
] as const;

export default function OnboardingStepper({ currentStep }: OnboardingStepperProps) {
  return (
    <nav className={styles.stepperRail} aria-label="Workspace onboarding steps">
      {STEPS.map((step, idx) => {
        const isDone = step.num < currentStep;
        const isActive = step.num === currentStep;
        return (
          <React.Fragment key={step.num}>
            <div
              className={`${styles.stepperItem} ${
                isActive ? styles.stepperItemActive : isDone ? styles.stepperItemDone : ""
              }`}
              aria-current={isActive ? "step" : undefined}
            >
              <span className={styles.stepperIndex}>
                {isDone ? <Check size={12} strokeWidth={2.5} /> : `0${step.num}`}
              </span>
              <span className={styles.stepperTitle}>{step.title}</span>
            </div>
            {idx < STEPS.length - 1 && (
              <span
                className={`${styles.stepperLine} ${
                  step.num < currentStep ? styles.stepperLineDone : ""
                }`}
                aria-hidden="true"
              />
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
}
