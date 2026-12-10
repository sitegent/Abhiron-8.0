/**
 * UddoktaPay billing provider adapter.
 *
 * UddoktaPay is a Bangladesh-focused payment gateway supporting bKash, Nagad,
 * Rocket, Upay, and local card schemes. The API is REST/JSON over HTTPS.
 *
 * Environment variables required (set via Super Admin → Gateways):
 *   UDDOKTAPAY_API_KEY          — API key from UddoktaPay dashboard
 *   UDDOKTAPAY_API_BASE_URL     — Your UddoktaPay instance base URL
 *                                  e.g. https://sandbox.uddoktapay.com
 *   UDDOKTAPAY_WEBHOOK_SECRET   — Webhook secret for HMAC-SHA256 signature
 *                                  verification (verify-hash header)
 *
 * API reference: https://uddoktapay.readme.io/reference
 *
 * UddoktaPay does not support subscriptions or a hosted customer portal;
 * the adapter focuses on one-time payment intents and refunds.
 */

import type {
  BillingProvider,
  CheckoutSession,
  CheckoutSessionInput,
  CustomerInput,
  CustomerRef,
  InvoicePreview,
  PaymentIntent,
  PaymentIntentInput,
  Refund,
  RefundInput,
  SubscriptionSnapshot,
  WebhookEvent,
  WebhookVerifyInput,
} from "./types";
import { BillingProviderUnsupported } from "./types";

// ─── Helpers ────────────────────────────────────────────────────────────────

function env(name: string): string {
  const val = process.env[name];
  if (!val) throw new Error(`UddoktaPay: missing env var ${name}`);
  return val.trim();
}

/** Normalize base URL — strip trailing slash. */
function baseUrl(): string {
  return env("UDDOKTAPAY_API_BASE_URL").replace(/\/$/, "");
}

async function uddoktaFetch<T>(
  path: string,
  body: Record<string, unknown>,
): Promise<T> {
  const apiKey = env("UDDOKTAPAY_API_KEY");
  const url = `${baseUrl()}${path}`;

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      "RT-UDDOKTAPAY-API-KEY": apiKey,
    },
    body: JSON.stringify(body),
  });

  const text = await res.text();
  let json: Record<string, unknown>;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error(
      `UddoktaPay: non-JSON response (HTTP ${res.status}): ${text.slice(0, 200)}`,
    );
  }

  if (!res.ok || json.status === false) {
    const msg =
      (json.message as string | undefined) ??
      (json.error as string | undefined) ??
      `HTTP ${res.status}`;
    throw new Error(`UddoktaPay: ${msg}`);
  }
  return json as T;
}

/** Convert BDT fractional unit (poisha, 1 BDT = 100 poisha) to main unit. */
function centsToAmount(cents: number, currency: string): number {
  // UddoktaPay expects full BDT amounts (not sub-units). Most currencies they
  // support are expressed in whole units; we convert from cents safely.
  if (currency.toUpperCase() === "BDT") return cents / 100;
  return cents / 100;
}

// ─── Webhook signature verification ─────────────────────────────────────────

/**
 * UddoktaPay signs webhooks using HMAC-SHA256.
 * The signature arrives in the `verify-hash` header.
 * The signed payload is the raw request body (JSON string).
 */
async function verifyHmacSha256(
  secret: string,
  rawBody: string,
  signature: string,
): Promise<boolean> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"],
  );
  const sigBytes = hexToBytes(signature);
  return crypto.subtle.verify("HMAC", key, sigBytes, enc.encode(rawBody));
}

function hexToBytes(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.substring(i, i + 2), 16);
  }
  return bytes;
}

function uint8ArrayToHex(arr: Uint8Array): string {
  return Array.from(arr)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/** Compute HMAC-SHA256 hex digest of a message with the given secret. */
async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return uint8ArrayToHex(new Uint8Array(sig));
}

// ─── Response shapes ─────────────────────────────────────────────────────────

interface UddoktaChargeResponse {
  status: boolean;
  payment_url: string;
  invoice_id: string;
  metadata?: Record<string, unknown>;
}

interface UddoktaVerifyResponse {
  status: boolean;
  full_name?: string;
  email?: string;
  amount: string | number;
  fee: string | number;
  charge: string | number;
  invoice_id: string;
  transaction_id: string;
  payment_method?: string;
  sender_number?: string;
  currency?: string;
  date?: string;
  metadata?: Record<string, unknown>;
}

interface UddoktaRefundResponse {
  status: boolean;
  refund_id?: string;
  message?: string;
}

interface UddoktaWebhookPayload {
  status: string;
  full_name?: string;
  email?: string;
  amount: string | number;
  invoice_id: string;
  transaction_id: string;
  payment_method?: string;
  sender_number?: string;
  currency?: string;
  date?: string;
  metadata?: Record<string, unknown>;
}

/**
 * Ask UddoktaPay for the authoritative state of an invoice. Used on the return
 * trip from checkout (the invoice_id arrives on the success URL) so a payment
 * can be confirmed even if no webhook is delivered.
 */
export async function verifyUddoktaInvoice(invoiceId: string): Promise<{
  completed: boolean;
  amount: number;
  metadata: Record<string, unknown>;
  transaction_id?: string;
  payment_method?: string;
}> {
  const r = await uddoktaFetch<Record<string, unknown>>("/api/verify-payment", {
    invoice_id: invoiceId,
  });
  return {
    completed: String(r.status ?? "").toUpperCase() === "COMPLETED",
    amount: Number(r.amount ?? 0),
    metadata: (r.metadata as Record<string, unknown> | undefined) ?? {},
    transaction_id: r.transaction_id as string | undefined,
    payment_method: r.payment_method as string | undefined,
  };
}

// ─── Provider ────────────────────────────────────────────────────────────────

export const uddoktapayProvider: BillingProvider = {
  id: "uddoktapay",
  displayName: "UddoktaPay",

  supports: {
    checkout: true,
    customer_portal: false,
    usage_reporting: false,
    tax: false,
    coupons: false,
    payments: true,
    refunds: true,
    partial_refunds: false,
    webhooks: true,
  },

  // ── Customer management (lightweight — UddoktaPay is session-based) ─────

  async createCustomer(input: CustomerInput): Promise<CustomerRef> {
    // UddoktaPay is stateless — customer data travels in each charge request.
    // We generate a stable local reference so the layer above can store it.
    return {
      provider: "uddoktapay",
      provider_customer_id: `uddokta_${input.organization_id}`,
    };
  },

  async updateCustomer(): Promise<void> {
    // No customer objects to update server-side.
  },

  // ── Checkout ─────────────────────────────────────────────────────────────

  async createCheckoutSession(
    input: CheckoutSessionInput,
  ): Promise<CheckoutSession> {
    // For subscription-style checkouts we map to a one-time charge.
    // UddoktaPay does not natively support recurring billing.
    const charge = await uddoktaFetch<UddoktaChargeResponse>(
      "/api/checkout-v2",
      {
        full_name: input.metadata?.customer_name ?? "Customer",
        email: input.metadata?.customer_email,
        amount: input.metadata?.amount,
        metadata: {
          organization_id: input.organization_id,
          plan_code: input.plan_code,
          ...input.metadata,
        },
        redirect_url: input.success_url,
        cancel_url: input.cancel_url,
        webhook_url:
          input.metadata?.webhook_url ??
          `${process.env.PUBLIC_URL ?? ""}/api/public/webhooks/billing/uddoktapay`,
      },
    );

    return {
      // The create-charge response carries only `payment_url`; fall back to
      // its last path segment when no invoice_id is returned.
      id: charge.invoice_id ?? charge.payment_url.split("/").filter(Boolean).pop() ?? "",
      url: charge.payment_url,
      provider: "uddoktapay",
    };
  },

  async createCustomerPortalSession(): Promise<{ url: string }> {
    throw new BillingProviderUnsupported(
      "uddoktapay",
      "customer_portal — UddoktaPay has no hosted portal",
    );
  },

  // ── Subscriptions (not natively supported) ───────────────────────────────

  async getSubscription(id: string): Promise<SubscriptionSnapshot> {
    throw new BillingProviderUnsupported(
      "uddoktapay",
      `getSubscription(${id}) — UddoktaPay does not support subscriptions`,
    );
  },

  async cancelSubscription(id: string): Promise<SubscriptionSnapshot> {
    throw new BillingProviderUnsupported(
      "uddoktapay",
      `cancelSubscription(${id}) — UddoktaPay does not support subscriptions`,
    );
  },

  async updateSubscriptionQuantity(id: string): Promise<SubscriptionSnapshot> {
    throw new BillingProviderUnsupported(
      "uddoktapay",
      `updateSubscriptionQuantity(${id}) — UddoktaPay does not support subscriptions`,
    );
  },

  async reportUsage(): Promise<void> {
    throw new BillingProviderUnsupported(
      "uddoktapay",
      "reportUsage — UddoktaPay does not support usage reporting",
    );
  },

  async previewInvoice(): Promise<InvoicePreview> {
    throw new BillingProviderUnsupported(
      "uddoktapay",
      "previewInvoice — UddoktaPay does not support invoice preview",
    );
  },

  // ── Payment intents ───────────────────────────────────────────────────────

  /**
   * Create a UddoktaPay payment session.
   * Returns a `next_action_url` pointing to the hosted checkout page.
   * The caller should redirect the user to that URL to complete payment.
   */
  async createPaymentIntent(
    input: PaymentIntentInput,
  ): Promise<PaymentIntent> {
    const amount = centsToAmount(input.amount_cents, input.currency);

    const charge = await uddoktaFetch<UddoktaChargeResponse>(
      "/api/checkout-v2",
      {
        full_name:
          (input.metadata?.customer_name as string | undefined) ?? "Customer",
        email:
          (input.metadata?.customer_email as string | undefined) ??
          "noreply@example.com",
        amount,
        metadata: {
          organization_id: input.organization_id,
          invoice_id: input.invoice_id ?? null,
          idempotency_key: input.idempotency_key ?? null,
          ...input.metadata,
        },
        redirect_url:
          input.return_url ??
          `${process.env.PUBLIC_URL ?? ""}/billing/payment-complete`,
        cancel_url: `${process.env.PUBLIC_URL ?? ""}/billing/payment-cancelled`,
        webhook_url: `${process.env.PUBLIC_URL ?? ""}/api/public/webhooks/billing/uddoktapay`,
      },
    );

    return {
      provider: "uddoktapay",
      provider_payment_id: charge.invoice_id,
      provider_intent_id: charge.invoice_id,
      status: "pending",
      amount_cents: input.amount_cents,
      currency: input.currency.toUpperCase(),
      next_action_url: charge.payment_url,
      metadata: { invoice_id: charge.invoice_id },
    };
  },

  /**
   * Verify and fetch payment status by invoice_id.
   * UddoktaPay uses invoice_id as the primary payment reference.
   */
  async getPayment(providerPaymentId: string): Promise<PaymentIntent> {
    const result = await uddoktaFetch<UddoktaVerifyResponse>(
      "/api/verify-payment",
      { invoice_id: providerPaymentId },
    );

    const amountCents = Math.round(Number(result.amount) * 100);
    const currency = (result.currency ?? "BDT").toUpperCase();

    return {
      provider: "uddoktapay",
      provider_payment_id: result.invoice_id,
      provider_intent_id: result.transaction_id,
      status: String(result.status).toUpperCase() === "COMPLETED" ? "succeeded" : "failed",
      amount_cents: amountCents,
      currency,
      metadata: {
        transaction_id: result.transaction_id,
        payment_method: result.payment_method,
        sender_number: result.sender_number,
        fee: result.fee,
        charge: result.charge,
      },
    };
  },

  /**
   * Retry: re-create a new payment session for the same amount.
   * UddoktaPay invoice IDs are single-use; retrying creates a new session.
   */
  async retryPayment(providerPaymentId: string): Promise<PaymentIntent> {
    // Fetch original payment details to re-create with same amount.
    const original = await uddoktaFetch<UddoktaVerifyResponse>(
      "/api/verify-payment",
      { invoice_id: providerPaymentId },
    );

    const amount = Number(original.amount);
    const currency = (original.currency ?? "BDT").toUpperCase();

    const charge = await uddoktaFetch<UddoktaChargeResponse>(
      "/api/checkout-v2",
      {
        full_name: original.full_name ?? "Customer",
        email: original.email ?? "noreply@example.com",
        amount,
        metadata: {
          retry_of: providerPaymentId,
          ...(original.metadata ?? {}),
        },
        redirect_url: `${process.env.PUBLIC_URL ?? ""}/billing/payment-complete`,
        cancel_url: `${process.env.PUBLIC_URL ?? ""}/billing/payment-cancelled`,
        webhook_url: `${process.env.PUBLIC_URL ?? ""}/api/public/webhooks/billing/uddoktapay`,
      },
    );

    return {
      provider: "uddoktapay",
      provider_payment_id: charge.invoice_id,
      provider_intent_id: charge.invoice_id,
      status: "pending",
      amount_cents: Math.round(amount * 100),
      currency,
      next_action_url: charge.payment_url,
      metadata: { invoice_id: charge.invoice_id, retry_of: providerPaymentId },
    };
  },

  /**
   * Refund a payment by invoice_id.
   * UddoktaPay only supports full refunds (partial_refunds: false).
   */
  async refundPayment(input: RefundInput): Promise<Refund> {
    const result = await uddoktaFetch<UddoktaRefundResponse>(
      "/api/refund",
      {
        invoice_id: input.provider_payment_id,
        reason: input.reason ?? "requested_by_customer",
        ...(input.metadata ?? {}),
      },
    );

    return {
      provider: "uddoktapay",
      provider_refund_id:
        result.refund_id ?? `uddokta_refund_${input.provider_payment_id}`,
      provider_payment_id: input.provider_payment_id,
      amount_cents: input.amount_cents ?? 0,
      currency: "BDT",
      status: result.status ? "succeeded" : "failed",
      reason: input.reason ?? "requested_by_customer",
      created_at: new Date().toISOString(),
    };
  },

  // ── Webhooks ──────────────────────────────────────────────────────────────

  /**
   * Verify a UddoktaPay webhook delivery.
   *
   * UddoktaPay signs the raw JSON body with HMAC-SHA256 and places the hex
   * digest in the `verify-hash` header. The `signature` parameter here is
   * expected to be the value of that header (passed by the webhook route).
   *
   * Webhook route should read:
   *   const signature = request.headers.get("verify-hash");
   */
  async verifyWebhook(input: WebhookVerifyInput): Promise<WebhookEvent> {
    // UddoktaPay sends the merchant API key in the `RT-UDDOKTAPAY-API-KEY`
    // header (the route passes it as `signature`). Some setups use an HMAC
    // `verify-hash` instead, so accept either.
    if (!input.signature) {
      throw new Error("UddoktaPay webhook: missing authentication header");
    }

    const apiKey = process.env.UDDOKTAPAY_API_KEY?.trim() ?? "";
    const sig = input.signature.trim();
    const sameKey =
      apiKey.length > 0 &&
      sig.length === apiKey.length &&
      Array.from(sig).reduce((d, c, i) => d | (c.charCodeAt(0) ^ apiKey.charCodeAt(i)), 0) === 0;

    if (!sameKey) {
      const expected = await hmacSha256Hex(input.secret, input.raw_body);
      if (expected.toLowerCase() !== sig.toLowerCase()) {
        throw new Error("UddoktaPay webhook: authentication failed");
      }
    }

    let payload: UddoktaWebhookPayload;
    try {
      payload = JSON.parse(input.raw_body);
    } catch {
      throw new Error("UddoktaPay webhook: invalid JSON body");
    }

    // Never trust the body alone: confirm the invoice with UddoktaPay itself.
    if (payload.invoice_id) {
      const verified = await uddoktaFetch<UddoktaWebhookPayload>(
        "/api/verify-payment",
        { invoice_id: payload.invoice_id },
      );
      payload = {
        ...payload,
        ...verified,
        metadata: verified.metadata ?? payload.metadata,
      };
    }

    const eventType =
      payload.status === "COMPLETED"
        ? "payment.completed"
        : payload.status === "PENDING"
          ? "payment.pending"
          : payload.status === "CANCELLED"
            ? "payment.cancelled"
            : `payment.${(payload.status ?? "unknown").toLowerCase()}`;

    return {
      provider: "uddoktapay",
      id: payload.invoice_id ?? payload.transaction_id ?? `uddokta_${Date.now()}`,
      type: eventType,
      data: payload,
    };
  },
};
