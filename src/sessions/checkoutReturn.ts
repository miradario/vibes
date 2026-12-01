import { APP_SCHEME, checkoutReturnLooksSuccessful, hasPendingMercadoPayment, sessionIdFromReturnUrl, type StudentSession } from "./sessions";

/** How often we refetch after a successful Mercado Pago return, while the webhook may still be in flight. */
export const CHECKOUT_POLL_INTERVAL_MS = 5_000;
/** Stop polling and clear the in-progress state this long after each return (24 tries at 5 s). */
export const CHECKOUT_POLL_MAX_MS = 120_000;
export const CHECKOUT_POLL_MAX_TRIES = CHECKOUT_POLL_MAX_MS / CHECKOUT_POLL_INTERVAL_MS;
/** How long, after opening the checkout, we still accept the return deep link (real checkouts take longer than a few seconds). */
export const CHECKOUT_RETURN_ARM_MS = 30 * 60_000;
/** After a successful return, swallow `session/<id>` deep links for this long so SessionDetail is not pushed on top. */
export const CHECKOUT_RETURN_IGNORE_MS = 30_000;

export const CHECKOUT_PROCESSING_LABEL = "Procesando pago…";
export const CHECKOUT_PROCESSING_DETAIL =
  "Procesando pago… Esperando la confirmación de Mercado Pago. Si ya pagaste, no vuelvas a pagar.";
export const CHECKOUT_RETRY_WARNING = "Si ya pagaste, no vuelvas a pagar.";

export type CheckoutProcessingState = "processing" | "expired";
export type CheckoutProcessingEntry = {
  orderId: string;
  bookingId: string;
  startedAt: number;
  expiresAt: number;
  state: CheckoutProcessingState;
};

let armedBookingId: string | null = null;
/** `awaiting` = checkout is open; `swallow` = just returned, ignore late SessionDetail links. */
let returnPhase: "idle" | "awaiting" | "swallow" = "idle";
let armUntil = 0;
let swallowUntil = 0;
let capturedUrl: string | null = null;
let waiter: { bookingId: string; resolve: (url: string | null) => void } | null = null;

const processing = new Map<string, CheckoutProcessingEntry>();
const listeners = new Set<() => void>();
const expireTimers = new Map<string, ReturnType<typeof setTimeout>>();

function notify(): void {
  for (const listener of listeners) listener();
}

export function subscribeCheckoutProcessing(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Call just before opening the Mercado Pago auth session. */
export function armCheckoutReturn(id: string, now = Date.now()): void {
  clearCheckoutReturn();
  armedBookingId = id;
  returnPhase = "awaiting";
  armUntil = now + CHECKOUT_RETURN_ARM_MS;
  swallowUntil = 0;
  capturedUrl = null;
  waiter = null;
}

/** After a successful return, keep swallowing `session/<id>` deep links briefly so SessionDetail is not pushed on top. */
export function extendCheckoutReturnIgnore(now = Date.now()): void {
  if (!armedBookingId) return;
  returnPhase = "swallow";
  swallowUntil = now + CHECKOUT_RETURN_IGNORE_MS;
  waiter?.resolve(null);
  waiter = null;
}

export function clearCheckoutReturn(): void {
  waiter?.resolve(null);
  armedBookingId = null;
  returnPhase = "idle";
  armUntil = 0;
  swallowUntil = 0;
  capturedUrl = null;
  waiter = null;
}

function normalizeSessionUrl(value: string): string {
  if (value.includes("://")) return value;
  return `${APP_SCHEME}://${value.replace(/^\//, "")}`;
}

export function isArmedCheckoutReturn(urlOrPath: string, now = Date.now()): boolean {
  if (!armedBookingId) return false;
  if (returnPhase === "awaiting" && now > armUntil) return false;
  if (returnPhase === "swallow" && now > swallowUntil) return false;
  if (returnPhase === "idle") return false;
  return sessionIdFromReturnUrl(normalizeSessionUrl(urlOrPath)) === armedBookingId;
}

/**
 * When the OS delivers the checkout return URL through Linking (instead of, or as well as,
 * `openAuthSessionAsync`), remember it and tell the caller not to navigate to SessionDetail.
 */
export function captureCheckoutReturnUrl(urlOrPath: string, now = Date.now()): boolean {
  if (!isArmedCheckoutReturn(urlOrPath, now)) return false;
  const url = normalizeSessionUrl(urlOrPath);
  capturedUrl = url;
  if (waiter && sessionIdFromReturnUrl(url) === waiter.bookingId) {
    waiter.resolve(url);
    waiter = null;
  }
  return true;
}

export function takeCapturedCheckoutReturnUrl(): string | null {
  const url = capturedUrl;
  capturedUrl = null;
  return url;
}

/** Wait for the checkout return until it is cleared or `timeoutMs` elapses (default 10 minutes). */
export function waitForCheckoutReturnUrl(id: string, timeoutMs = 10 * 60_000): Promise<string | null> {
  const already = capturedUrl && sessionIdFromReturnUrl(capturedUrl) === id ? capturedUrl : null;
  if (already) return Promise.resolve(already);
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      if (waiter?.bookingId === id) waiter = null;
      resolve(null);
    }, timeoutMs);
    waiter = {
      bookingId: id,
      resolve: (url) => {
        clearTimeout(timer);
        resolve(url);
      },
    };
  });
}

export function checkoutReturnedSuccessfully(url: string | null | undefined, bookingId: string): boolean {
  if (!url || sessionIdFromReturnUrl(url) !== bookingId) return false;
  return checkoutReturnLooksSuccessful(url);
}

export function markCheckoutProcessing(orderId: string, bookingId: string, now = Date.now()): CheckoutProcessingEntry {
  const entry: CheckoutProcessingEntry = {
    orderId,
    bookingId,
    startedAt: now,
    expiresAt: now + CHECKOUT_POLL_MAX_MS,
    state: "processing",
  };
  processing.set(orderId, entry);
  const previous = expireTimers.get(orderId);
  if (previous) clearTimeout(previous);
  const wait = Math.max(0, entry.expiresAt - now);
  expireTimers.set(
    orderId,
    setTimeout(() => expireCheckoutProcessing(orderId), wait),
  );
  notify();
  return entry;
}

export function expireCheckoutProcessing(orderId: string): void {
  const entry = processing.get(orderId);
  if (!entry || entry.state === "expired") return;
  processing.set(orderId, { ...entry, state: "expired" });
  const timer = expireTimers.get(orderId);
  if (timer) clearTimeout(timer);
  expireTimers.delete(orderId);
  notify();
}

export function clearCheckoutProcessing(orderId: string): void {
  if (!processing.has(orderId)) return;
  processing.delete(orderId);
  const timer = expireTimers.get(orderId);
  if (timer) clearTimeout(timer);
  expireTimers.delete(orderId);
  notify();
}

export function getCheckoutProcessing(orderId: string | null | undefined, now = Date.now()): CheckoutProcessingEntry | null {
  if (!orderId) return null;
  const entry = processing.get(orderId);
  if (!entry) return null;
  if (entry.state === "processing" && now >= entry.expiresAt) {
    expireCheckoutProcessing(orderId);
    return processing.get(orderId) ?? null;
  }
  return entry;
}

export function isCheckoutProcessingActive(orderId: string | null | undefined, now = Date.now()): boolean {
  return getCheckoutProcessing(orderId, now)?.state === "processing";
}

export function hasActiveCheckoutProcessing(now = Date.now()): boolean {
  for (const orderId of processing.keys()) {
    if (isCheckoutProcessingActive(orderId, now)) return true;
  }
  return false;
}

/** Poll only while a recent successful return still has a pending MP order, within the time cap. */
export function shouldPollCheckoutPayments(sessions: StudentSession[] | undefined, now = Date.now()): boolean {
  if (!hasActiveCheckoutProcessing(now)) return false;
  if (!sessions) return true;
  let sawActive = false;
  for (const [orderId] of processing) {
    if (!isCheckoutProcessingActive(orderId, now)) continue;
    sawActive = true;
    const session = sessions.find((item) => item.order_id === orderId);
    if (!session || hasPendingMercadoPayment(session)) return true;
  }
  return sawActive && sessions.length === 0;
}

/** Drop processing once the server has settled the order; expire entries whose window ran out. */
export function syncCheckoutProcessingWithSessions(sessions: StudentSession[] | undefined, now = Date.now()): void {
  for (const orderId of [...processing.keys()]) {
    getCheckoutProcessing(orderId, now);
    const session = sessions?.find((item) => item.order_id === orderId);
    if (session && !hasPendingMercadoPayment(session)) clearCheckoutProcessing(orderId);
  }
}

/** Tests only: drop armed-return and processing state. */
export function resetCheckoutReturnState(): void {
  clearCheckoutReturn();
  for (const timer of expireTimers.values()) clearTimeout(timer);
  expireTimers.clear();
  processing.clear();
  notify();
}
