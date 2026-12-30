export type LeadSource = "homepage" | "studio";

export interface SubmitLeadInput {
  email: string;
  source: LeadSource;
  configUrl?: string;
  estimatedTotal?: number | null;
  unit?: "in" | "cm";
  intent?: "reserve_first_batch" | "save_email_design" | "footer_newsletter";
  presetId?: string;
  monthlyUsd?: number;
  dimensionsLabel?: string;
  locale?: "en" | "zh";
  shopifyCartUrl?: string;
}

export interface LeadRecord {
  email: string;
  source: LeadSource;
  configUrl: string;
  estimatedTotal: number | null;
  unit: "in" | "cm";
  createdAt: string;
  intent?: "reserve_first_batch" | "save_email_design" | "footer_newsletter";
  presetId?: string;
  monthlyUsd?: number;
  dimensionsLabel?: string;
  locale?: "en" | "zh";
  shopifyCartUrl?: string;
}

export interface SubmitLeadResult {
  ok: boolean;
  mode?: "webhook" | "local";
  record?: LeadRecord;
  error?: string;
}

export const LEAD_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const LEADS_STORAGE_KEY = "rendly-leads-v1";

function saveLeadLocally(record: LeadRecord) {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(LEADS_STORAGE_KEY);
    const prev = raw ? (JSON.parse(raw) as unknown) : [];
    const list = Array.isArray(prev) ? prev : [];
    list.push(record);
    window.localStorage.setItem(LEADS_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota or private-mode failures
  }
}

export async function submitLead(input: SubmitLeadInput): Promise<SubmitLeadResult> {
  const email = input.email.trim().toLowerCase();
  if (!email || !LEAD_EMAIL_RE.test(email)) {
    return { ok: false, error: "Please enter a valid email address." };
  }

  const record: LeadRecord = {
    email,
    source: input.source,
    configUrl:
      input.configUrl ??
      (typeof window !== "undefined" ? window.location.href : ""),
    estimatedTotal:
      typeof input.estimatedTotal === "number" && Number.isFinite(input.estimatedTotal)
        ? Math.max(0, Math.round(input.estimatedTotal))
        : null,
    unit: input.unit === "cm" ? "cm" : "in",
    createdAt: new Date().toISOString(),
    ...(input.intent ? { intent: input.intent } : {}),
    ...(input.presetId ? { presetId: input.presetId } : {}),
    ...(typeof input.monthlyUsd === "number"
      ? { monthlyUsd: Math.max(0, Math.round(input.monthlyUsd)) }
      : {}),
    ...(input.dimensionsLabel ? { dimensionsLabel: input.dimensionsLabel } : {}),
    ...(input.locale ? { locale: input.locale } : {}),
    ...(input.shopifyCartUrl ? { shopifyCartUrl: input.shopifyCartUrl } : {}),
  };

  const webhookUrl = process.env.NEXT_PUBLIC_LEAD_WEBHOOK_URL?.trim();

  if (webhookUrl) {
    try {
      const res = await fetch(webhookUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(record),
      });
      if (!res.ok) {
        throw new Error(`Webhook responded with status ${res.status}`);
      }
      saveLeadLocally(record);
      return { ok: true, mode: "webhook", record };
    } catch (err) {
      saveLeadLocally(record);
      console.warn(
        "[rendly-lead] Webhook POST failed; saved locally as fallback:",
        err,
        record
      );
      return { ok: true, mode: "local", record };
    }
  }

  // No external webhook configured: persist cleanly to localStorage and log structured payload
  saveLeadLocally(record);
  console.info(
    "[rendly-lead] NEXT_PUBLIC_LEAD_WEBHOOK_URL not configured — lead saved to localStorage:",
    record
  );
  return { ok: true, mode: "local", record };
}
