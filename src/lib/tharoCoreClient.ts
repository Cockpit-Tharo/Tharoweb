"use client";

import type { MetaEmbeddedSignupSessionMeta } from "./metaEmbeddedSignup";

export type CanonicalVerticalKey =
  | "salon"
  | "dental"
  | "clinic"
  | "broker_os"
  | "developer_os"
  | "real_estate"
  | "wedding"
  | "retail"
  | "general";

export type SaasPlanTier =
  | "basic"
  | "pro"
  | "ultra"
  | "custom"
  | "single_event"
  | "agency_pack"
  | "clinic_suite"
  | "brokerage_suite"
  | "brokerage_scale"
  | "developer_suite"
  | "standard_pro"
  | "enterprise";

export type BillingUnit = "month" | "event" | "seat" | "custom";
export type VerticalLaunchStatus = "live" | "coming_soon";

export interface VerticalPlanCard {
  id: string;
  label: string;
  tagline: string;
  priceInr: number | null;
  annualMonthlyInr?: number | null;
  billingUnit: BillingUnit;
  popular?: boolean;
  ctaLabel: string;
  highlights: string[];
  limits: {
    branches?: number | string;
    whatsappNumbers?: number | string;
    seats?: number | string;
    pipoCredits?: number | string;
  };
}

export interface VerticalCatalogDefinition {
  vertical: string;
  displayName: string;
  shortName: string;
  launchStatus: VerticalLaunchStatus;
  defaultBillingUnit: BillingUnit;
  headline: string;
  plans: VerticalPlanCard[];
}

export interface SaasPlansResponse {
  verticalCatalog: VerticalCatalogDefinition;
  allVerticals: VerticalCatalogDefinition[];
  cashfreeConfigured: boolean;
  cashfreeEnvironment: "sandbox" | "production";
}

export interface PlanQuizRecommendation {
  vertical: string;
  launchStatus: VerticalLaunchStatus;
  recommendedPlanId: string;
  needsSalesConsultation?: boolean;
  confidence?: "high" | "custom_required";
  reason: string;
  matchedSignals?: string[];
  catalogCard: VerticalPlanCard;
  verticalCatalog: VerticalCatalogDefinition;
}

export type WebsiteLeadSource =
  | "contact_form"
  | "plan_quiz"
  | "waitlist"
  | "custom_quote"
  | "billing_fallback";

export interface WebsiteLeadPayload {
  source: WebsiteLeadSource;
  name?: string;
  email?: string;
  phone?: string;
  businessName?: string;
  vertical?: string;
  branchCount?: string | number;
  teamSize?: string | number;
  recommendedPlanId?: string;
  quizAnswers?: Record<string, unknown>;
  message?: string;
  referrerUrl?: string;
}

export interface CoreUserSummary {
  id: string;
  _id?: string;
  name: string;
  email: string;
  role: string;
  tenantId: string | null;
  twoFactorEnabled?: boolean;
}

export interface CoreWorkspaceSummary {
  tenantId: string;
  name: string;
  slug: string;
  vertical: string;
  role: string;
  legacyRole: string;
  hostUrl: string;
  branchId?: string | null;
  subEntityId?: string | null;
  subscriptionStatus?: string;
  billingStatus?: string;
}

export interface CorePendingInvite {
  id: string;
  tenantId: string;
  workspaceName: string;
  slug?: string;
  vertical: string;
  role: string;
  expiresAt: string;
  hostUrl: string;
}

export interface CoreAuthResponse {
  accessToken: string;
  sid?: string;
  user: CoreUserSummary;
  activeWorkspaces: CoreWorkspaceSummary[];
  pendingInvites: CorePendingInvite[];
}

export interface CoreChannelsResponse {
  channels: CoreChannelSummary[];
  maxWhatsAppNumbers: number;
  multiNumberEnabled: boolean;
  allowMemberSelfConnectWhatsapp: boolean;
  canSelfConnectChannel: boolean;
  metaAppId: string | null;
  metaConfigId: string | null;
  metaAppIdConfigured: boolean;
}

export interface CoreChannelSummary {
  channelId: string;
  label: string;
  branchId?: string | null;
  wabaId?: string;
  phoneNumberId?: string;
  displayPhoneNumber?: string;
  qualityRating?: string;
  messagingLimitTier?: string;
  isDefault?: boolean;
  status?: string;
  connectionMode?: "cloud_api" | "coex" | "cloud_api_only" | "coexistence";
  assignedAgentId?: string | null;
  throughputMps?: number;
  coexStatus?: string;
  webhookSubscribed?: boolean;
  historySyncRequestedAt?: string | null;
  historySyncStatus?: string;
  healthStatus?: string;
  connectedAt?: string | null;
}

export interface SaasCouponPreview {
  couponId: string;
  code: string;
  title: string;
  discountType: "percent" | "flat_inr";
  discountValue: number;
  maxDiscountInr: number | null;
  originalAmountInr: number;
  discountInr: number;
  finalAmountInr: number;
  isFreeCouponActivation: boolean;
  allowFreeActivation: boolean;
}

export interface CoreCheckoutResponse {
  success: boolean;
  freeActivation?: boolean;
  orderId: string;
  paymentSessionId?: string;
  environment?: "sandbox" | "production";
  simulated?: boolean;
  checkoutUrl: string;
  amountInr: number;
  originalAmountInr?: number;
  discountInr?: number;
  couponCode?: string | null;
  currency: string;
  planTier: SaasPlanTier;
  vertical: CanonicalVerticalKey;
  redirectUrl?: string;
}

export interface CoreCheckoutStatusResponse {
  orderId: string;
  status: "pending" | "paid" | "failed";
  vertical: string;
  planTier: SaasPlanTier;
  amountInr: number;
  workspace: {
    tenantId: string;
    name: string;
    slug: string;
    vertical: string;
    planTier: SaasPlanTier;
    subscriptionStatus?: string;
    hostUrl?: string;
  } | null;
}

export interface CoreWidgetMessage {
  _id?: string;
  direction: "inbound" | "outbound";
  content: string;
  messageType?: string;
  senderName?: string;
  status?: string;
  createdAt: string;
}

export class CoreApiError extends Error {
  status: number;
  code?: string;
  requires2FA?: boolean;

  constructor(message: string, status: number, opts?: { code?: string; requires2FA?: boolean }) {
    super(message);
    this.name = "CoreApiError";
    this.status = status;
    this.code = opts?.code;
    this.requires2FA = opts?.requires2FA;
  }
}

const CORE_API_PREFIX = "/api/core";

let memoryAccessToken: string | null = null;
let memoryTenantId: string | null = null;
let inFlightRefresh: Promise<string> | null = null;

function notifyAuthChange(user: CoreUserSummary | null = null) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("tharo:auth_changed", { detail: { user } }));
  }
}

export function getStoredAccessToken(): string | null {
  if (memoryAccessToken) return memoryAccessToken;
  if (typeof window !== "undefined") {
    const t = window.localStorage.getItem("tharo_jwt_token");
    if (t) {
      memoryAccessToken = t;
      return t;
    }
  }
  return null;
}

export function getStoredTenantId(): string | null {
  if (memoryTenantId) return memoryTenantId;
  if (typeof window !== "undefined") {
    const tid = window.localStorage.getItem("tharo_tenant_id");
    if (tid) {
      memoryTenantId = tid;
      return tid;
    }
  }
  return null;
}

export function storeAuthSession(params: {
  accessToken: string;
  user?: CoreUserSummary | null;
  tenantId?: string | null;
}): void {
  memoryAccessToken = params.accessToken;
  const resolvedTenant =
    params.tenantId ?? (typeof params.user?.tenantId === "string" ? params.user.tenantId : null);

  if (resolvedTenant) {
    memoryTenantId = resolvedTenant;
  }

  if (typeof window !== "undefined") {
    window.localStorage.setItem("tharo_jwt_token", params.accessToken);
    if (resolvedTenant) {
      window.localStorage.setItem("tharo_tenant_id", resolvedTenant);
    } else {
      window.localStorage.removeItem("tharo_tenant_id");
    }
    if (params.user) {
      const uid = params.user.id || params.user._id || "";
      if (uid) window.localStorage.setItem("tharo_user_id", uid);
      if (params.user.email) window.localStorage.setItem("tharo_user_email", params.user.email);
      if (params.user.name) window.localStorage.setItem("tharo_user_name", params.user.name);
      if (params.user.role) window.localStorage.setItem("tharo_user_role", params.user.role);
    }
    notifyAuthChange(params.user || null);
  }
}

export function clearAuthSession(): void {
  memoryAccessToken = null;
  memoryTenantId = null;
  if (typeof window !== "undefined") {
    window.localStorage.removeItem("tharo_jwt_token");
    window.localStorage.removeItem("tharo_tenant_id");
    window.localStorage.removeItem("tharo_user_id");
    window.localStorage.removeItem("tharo_user_email");
    window.localStorage.removeItem("tharo_user_name");
    window.localStorage.removeItem("tharo_user_role");
    notifyAuthChange(null);
  }
}

function extractErrorMessage(data: unknown, fallback: string): string {
  if (!data || typeof data !== "object") return fallback;
  const rec = data as Record<string, unknown>;
  if (typeof rec.error === "string" && rec.error.trim()) return rec.error;
  if (typeof rec.message === "string" && rec.message.trim()) return rec.message;
  if (rec.error && typeof rec.error === "object") {
    const firstFieldErrors = Object.values(rec.error as Record<string, unknown>).find(
      (v) => Array.isArray(v) && typeof v[0] === "string"
    ) as string[] | undefined;
    if (firstFieldErrors?.[0]) return firstFieldErrors[0];
  }
  return fallback;
}

async function parseJsonSafe(res: Response): Promise<unknown> {
  try {
    return await res.json();
  } catch {
    return null;
  }
}

export async function tryRefreshSession(): Promise<string> {
  if (inFlightRefresh) return inFlightRefresh;
  inFlightRefresh = (async () => {
    try {
      const res = await fetch(`${CORE_API_PREFIX}/auth/refresh`, {
        method: "POST",
        credentials: "include",
      });
      if (!res.ok) return "";
      const data = (await parseJsonSafe(res)) as { accessToken?: string } | null;
      if (data?.accessToken) {
        memoryAccessToken = data.accessToken;
        if (typeof window !== "undefined") {
          window.localStorage.setItem("tharo_jwt_token", data.accessToken);
        }
        return data.accessToken;
      }
      return "";
    } catch {
      return "";
    } finally {
      inFlightRefresh = null;
    }
  })();
  return inFlightRefresh;
}

async function coreRequest<T>(
  path: string,
  options: RequestInit & { skipAuth?: boolean; retryOn401?: boolean } = {}
): Promise<T> {
  const { skipAuth = false, retryOn401 = true, headers: rawHeaders, ...rest } = options;
  const headers = new Headers(rawHeaders || {});
  if (rest.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  let token = !skipAuth ? getStoredAccessToken() : null;
  if (!skipAuth && !token) {
    token = await tryRefreshSession();
  }
  if (!skipAuth && token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  let res: Response;
  try {
    res = await fetch(`${CORE_API_PREFIX}${path}`, {
      ...rest,
      headers,
      credentials: "include",
    });
  } catch {
    throw new CoreApiError(
      "Could not reach the Tharo Core API service. Check that your backend is online or try again shortly.",
      503,
      { code: "BACKEND_UNREACHABLE" }
    );
  }

  if (res.status === 401 && !skipAuth && retryOn401) {
    const refreshed = await tryRefreshSession();
    if (refreshed) {
      headers.set("Authorization", `Bearer ${refreshed}`);
      const retryRes = await fetch(`${CORE_API_PREFIX}${path}`, {
        ...rest,
        headers,
        credentials: "include",
      });
      const retryData = await parseJsonSafe(retryRes);
      if (!retryRes.ok) {
        const rec = (retryData || {}) as Record<string, unknown>;
        throw new CoreApiError(
          extractErrorMessage(retryData, `Request failed (${retryRes.status})`),
          retryRes.status,
          {
            code: typeof rec.code === "string" ? rec.code : undefined,
            requires2FA: Boolean(rec.requires2FA),
          }
        );
      }
      return retryData as T;
    }
  }

  const data = await parseJsonSafe(res);
  if (!res.ok) {
    const rec = (data || {}) as Record<string, unknown>;
    const fallback =
      res.status >= 502
        ? "Tharo Core backend is currently offline or starting up. Please try again in a few moments."
        : `Request failed (${res.status})`;
    throw new CoreApiError(extractErrorMessage(data, fallback), res.status, {
      code: typeof rec.code === "string" ? rec.code : undefined,
      requires2FA: Boolean(rec.requires2FA),
    });
  }

  return data as T;
}

/** Map marketing sector IDs cleanly onto tharo-core canonical vertical keys. */
export function mapSectorSlugToCoreVertical(sectorSlug?: string | null): CanonicalVerticalKey {
  const s = String(sectorSlug || "").trim().toLowerCase();
  if (s === "salons" || s === "salon") return "salon";
  if (s === "dental" || s === "clinic" || s === "hospitals") return "dental";
  if (s === "events" || s === "weds" || s === "wedding" || s === "wedding_os") return "wedding";
  if (s === "real-estate-developers" || s === "developer_os") return "developer_os";
  if (s === "real-estate-brokers" || s === "real-estate" || s === "broker_os" || s === "real_estate") {
    return "broker_os";
  }
  if (s === "ecommerce" || s === "retail" || s === "restaurants") return "retail";
  return "general";
}

function getConfiguredVerticalHosts(): Record<string, string> {
  const raw = (process.env.NEXT_PUBLIC_VERTICAL_HOSTS || "").trim();
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v !== "string" || !v.trim()) continue;
      const clean = v.trim().replace(/^https?:\/\//i, "").replace(/\/+$/, "");
      out[k.trim().toLowerCase()] = clean;
    }
    return out;
  } catch {
    return {};
  }
}

export function resolveVerticalDestinationUrl(
  vertical?: string | null,
  preferredHostUrl?: string | null,
  subPath = ""
): string {
  const suffix = subPath ? (subPath.startsWith("/") ? subPath : `/${subPath}`) : "";
  if (preferredHostUrl && /^https?:\/\//i.test(preferredHostUrl)) {
    return `${preferredHostUrl.replace(/\/+$/, "")}${suffix}`;
  }

  const baseFallback = (process.env.NEXT_PUBLIC_APP_BASE_URL || "https://salon.tharo.tech")
    .trim()
    .replace(/\/+$/, "");
  const key = String(vertical || "general").trim().toLowerCase();
  const hostMap = getConfiguredVerticalHosts();
  const matchedHost =
    hostMap[key] ||
    (key === "clinic" ? hostMap.dental : undefined) ||
    (key === "wedding_os" ? hostMap.wedding : undefined);

  const origin = matchedHost ? `https://${matchedHost}` : baseFallback;
  return `${origin}${suffix}`;
}

export interface CoreOtpChallengeResponse {
  success: boolean;
  challengeId: string;
  maskedPhone: string;
  expiresInSeconds: number;
  retryAfterSeconds: number;
  channel?: string;
  devPreviewCode?: string;
}

export async function getOtpConfig(): Promise<{
  whatsappOtpEnabled: boolean;
  configured: boolean;
  mode: "whatsapp" | "unconfigured" | "dev_console";
}> {
  return coreRequest("/auth/otp/config", {
    method: "GET",
    skipAuth: true,
  });
}

export async function requestSignupOtp(input: {
  name: string;
  email: string;
  phone: string;
  password: string;
}): Promise<CoreOtpChallengeResponse> {
  return coreRequest<CoreOtpChallengeResponse>("/auth/otp/request-signup", {
    method: "POST",
    skipAuth: true,
    body: JSON.stringify(input),
  });
}

export async function requestLoginOtp(input: {
  phone: string;
}): Promise<CoreOtpChallengeResponse> {
  return coreRequest<CoreOtpChallengeResponse>("/auth/otp/request-login", {
    method: "POST",
    skipAuth: true,
    body: JSON.stringify(input),
  });
}

export async function resendAuthOtp(input: {
  challengeId: string;
}): Promise<CoreOtpChallengeResponse> {
  return coreRequest<CoreOtpChallengeResponse>("/auth/otp/resend", {
    method: "POST",
    skipAuth: true,
    body: JSON.stringify(input),
  });
}

export async function verifyAuthOtp(input: {
  challengeId: string;
  code: string;
  totpCode?: string;
}): Promise<CoreAuthResponse> {
  const res = await coreRequest<CoreAuthResponse>("/auth/otp/verify", {
    method: "POST",
    skipAuth: true,
    body: JSON.stringify(input),
  });
  storeAuthSession({ accessToken: res.accessToken, user: res.user });
  return res;
}

export async function registerUser(input: {
  name: string;
  email: string;
  password: string;
}): Promise<CoreAuthResponse> {
  const res = await coreRequest<CoreAuthResponse>("/auth/register", {
    method: "POST",
    skipAuth: true,
    body: JSON.stringify(input),
  });
  storeAuthSession({ accessToken: res.accessToken, user: res.user });
  return res;
}

export async function loginUser(input: {
  email: string;
  password: string;
  totpCode?: string;
}): Promise<CoreAuthResponse> {
  const res = await coreRequest<CoreAuthResponse>("/auth/login", {
    method: "POST",
    skipAuth: true,
    body: JSON.stringify(input),
  });
  storeAuthSession({ accessToken: res.accessToken, user: res.user });
  return res;
}

export async function googleSignIn(input: {
  credential: string;
  totpCode?: string;
}): Promise<CoreAuthResponse> {
  const res = await coreRequest<CoreAuthResponse>("/auth/google", {
    method: "POST",
    skipAuth: true,
    body: JSON.stringify(input),
  });
  storeAuthSession({ accessToken: res.accessToken, user: res.user });
  return res;
}

export async function logoutUser(): Promise<void> {
  try {
    await coreRequest("/auth/logout", { method: "POST", retryOn401: false });
  } catch {
    // Always clear client session state
  } finally {
    clearAuthSession();
  }
}

export async function getWorkspaces(): Promise<{
  activeTenantId: string | null;
  currentTenantId: string | null;
  user: CoreUserSummary;
  activeWorkspaces: CoreWorkspaceSummary[];
  pendingInvites: CorePendingInvite[];
}> {
  return coreRequest("/auth/workspaces", { method: "GET" });
}

export async function switchWorkspace(tenantId: string): Promise<{
  accessToken: string;
  user: CoreUserSummary;
  workspace: CoreWorkspaceSummary;
}> {
  const res = await coreRequest<{
    accessToken: string;
    user: CoreUserSummary;
    workspace: CoreWorkspaceSummary;
  }>("/auth/switch-workspace", {
    method: "POST",
    body: JSON.stringify({ tenantId }),
  });
  storeAuthSession({
    accessToken: res.accessToken,
    user: res.user,
    tenantId,
  });
  return res;
}

export async function getPendingInvites(): Promise<{ invites: CorePendingInvite[] }> {
  return coreRequest("/invites/pending", { method: "GET" });
}

export async function acceptPendingInvite(inviteId: string): Promise<{
  accessToken: string;
  tenantId: string;
  bypassPayment: boolean;
  user: CoreUserSummary;
  workspace: CoreWorkspaceSummary;
}> {
  const res = await coreRequest<{
    accessToken: string;
    tenantId: string;
    bypassPayment: boolean;
    user: CoreUserSummary;
    workspace: CoreWorkspaceSummary;
  }>(`/invites/${encodeURIComponent(inviteId)}/accept-authenticated`, {
    method: "POST",
  });
  storeAuthSession({
    accessToken: res.accessToken,
    user: res.user,
    tenantId: res.tenantId,
  });
  return res;
}

export async function fetchSaasPlans(vertical?: string): Promise<SaasPlansResponse> {
  const qs = vertical ? `?vertical=${encodeURIComponent(vertical)}` : "";
  return coreRequest(`/saas/plans${qs}`, {
    method: "GET",
    skipAuth: true,
  });
}

export async function recommendSaasPlan(input: {
  vertical?: string;
  branchCount?: string | number;
  teamSize?: string | number;
  whatsappNumbers?: string | number;
  priority?: string;
  automationLevel?: string;
  integrations?: string;
}): Promise<PlanQuizRecommendation> {
  return coreRequest("/saas/recommend-plan", {
    method: "POST",
    skipAuth: true,
    body: JSON.stringify(input),
  });
}

export async function submitPublicWebsiteLead(input: WebsiteLeadPayload): Promise<{
  success: boolean;
  leadId?: string;
  storedInDatabase: boolean;
}> {
  return coreRequest("/public/website-leads", {
    method: "POST",
    body: JSON.stringify({
      ...input,
      referrerUrl:
        input.referrerUrl ||
        (typeof window !== "undefined" ? window.location.href : undefined),
    }),
  });
}

export async function validateSaasCoupon(input: {
  code: string;
  orderType?: "new_workspace" | "plan_upgrade" | "pipo_credit_pack" | "calling_credit_pack" | "india_did_activation";
  vertical?: CanonicalVerticalKey | string;
  planTier?: SaasPlanTier | string;
  packId?: string;
}): Promise<{ success: boolean; valid: boolean; coupon: SaasCouponPreview }> {
  return coreRequest("/saas/coupons/validate", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function createSaasCheckoutOrder(input: {
  workspaceName: string;
  vertical: CanonicalVerticalKey;
  planTier: SaasPlanTier;
  couponCode?: string;
  termsAccepted?: boolean;
  termsVersion?: string;
  returnUrl?: string;
}): Promise<CoreCheckoutResponse> {
  const returnUrl =
    input.returnUrl ||
    (typeof window !== "undefined" ? `${window.location.origin}/onboarding` : undefined);
  return coreRequest("/saas/checkout", {
    method: "POST",
    body: JSON.stringify({
      ...input,
      returnUrl,
    }),
  });
}

export async function completeDevSaasOrder(orderId: string): Promise<{
  success: boolean;
  status: string;
}> {
  return coreRequest(`/saas/checkout/${encodeURIComponent(orderId)}/dev-complete`, {
    method: "POST",
  });
}

export async function getSaasCheckoutStatus(orderId: string): Promise<CoreCheckoutStatusResponse> {
  return coreRequest(`/saas/checkout/${encodeURIComponent(orderId)}/status`, {
    method: "GET",
  });
}

export async function getTenantChannels(): Promise<CoreChannelsResponse> {
  return coreRequest("/channels", { method: "GET" });
}

export async function completeEmbeddedSignup(input: {
  code: string;
  label: string;
  assignedAgentId?: string | null;
  isDefault?: boolean;
  sessionMeta?: MetaEmbeddedSignupSessionMeta;
}): Promise<{
  channel: CoreChannelSummary;
  channels: CoreChannelSummary[];
  multiNumberEnabled: boolean;
  detectedMode: "coex" | "cloud_api";
  reauthenticated: boolean;
}> {
  return coreRequest("/channels/embedded-signup", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function retryCoexHistorySync(channelId: string): Promise<{
  historySyncStatus: string;
  message?: string;
  channel: CoreChannelSummary;
}> {
  return coreRequest(`/channels/${encodeURIComponent(channelId)}/retry-history-sync`, {
    method: "POST",
  });
}

export function getSalesWorkspaceSlug(): string {
  return (process.env.NEXT_PUBLIC_THARO_SALES_WORKSPACE_SLUG || "").trim();
}

export async function submitWebsiteLead(
  slug: string,
  input: { name: string; phone: string; message: string }
): Promise<{
  success: boolean;
  isNew: boolean;
  customerId: string;
  waUrl: string | null;
}> {
  return coreRequest(`/widget/${encodeURIComponent(slug)}/lead`, {
    method: "POST",
    skipAuth: true,
    body: JSON.stringify(input),
  });
}

export async function startWidgetSession(
  slug: string,
  input: { token?: string; name?: string; phone?: string; message?: string }
): Promise<{
  success: boolean;
  isNew?: boolean;
  resumed?: boolean;
  customerId: string;
  visitorToken: string;
  waUrl?: string | null;
}> {
  return coreRequest(`/widget/${encodeURIComponent(slug)}/session`, {
    method: "POST",
    skipAuth: true,
    body: JSON.stringify(input),
  });
}

export async function fetchWidgetMessages(
  slug: string,
  token: string
): Promise<{ messages: CoreWidgetMessage[] }> {
  return coreRequest(
    `/widget/${encodeURIComponent(slug)}/messages?token=${encodeURIComponent(token)}`,
    { method: "GET", skipAuth: true }
  );
}

export async function sendWidgetMessage(
  slug: string,
  token: string,
  content: string
): Promise<{ success: boolean; message: CoreWidgetMessage }> {
  return coreRequest(`/widget/${encodeURIComponent(slug)}/messages`, {
    method: "POST",
    skipAuth: true,
    body: JSON.stringify({ token, content }),
  });
}
