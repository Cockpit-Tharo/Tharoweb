"use client";

import { load, type CashfreeInstance } from "@cashfreepayments/cashfree-js";

export type CashfreeEnv = "sandbox" | "production";

const cachedInstances: Partial<Record<CashfreeEnv, Promise<CashfreeInstance | null>>> = {};

export async function getCashfreeInstance(
  mode: CashfreeEnv = "sandbox"
): Promise<CashfreeInstance> {
  if (!cachedInstances[mode]) {
    cachedInstances[mode] = load({ mode });
  }
  const instance = await cachedInstances[mode];
  if (!instance) {
    delete cachedInstances[mode];
    throw new Error("Cashfree Checkout SDK failed to initialize in this browser.");
  }
  return instance;
}

export type CashfreeModalOutcome =
  | { outcome: "completed"; paymentMessage?: string }
  | { outcome: "redirect" }
  | { outcome: "dismissed" }
  | { outcome: "error"; message: string };

export async function openCashfreeCheckout(params: {
  paymentSessionId: string;
  environment?: CashfreeEnv;
  redirectTarget?: "_self" | "_blank" | "_modal";
}): Promise<CashfreeModalOutcome> {
  const cf = await getCashfreeInstance(
    params.environment === "production" ? "production" : "sandbox"
  );
  const result = await cf.checkout({
    paymentSessionId: params.paymentSessionId,
    redirectTarget: params.redirectTarget || "_modal",
  });

  if (result?.error) {
    return {
      outcome: "error",
      message: result.error.message || "Cashfree payment was not completed.",
    };
  }
  if (result?.redirect) {
    return { outcome: "redirect" };
  }
  if (result?.paymentDetails) {
    return {
      outcome: "completed",
      paymentMessage: result.paymentDetails.paymentMessage,
    };
  }
  return { outcome: "dismissed" };
}
