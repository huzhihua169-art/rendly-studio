import { NextResponse } from "next/server";

export interface LeadSubmissionPayload {
  email: string;
  intent: "reserve_first_batch" | "save_email_design" | "footer_newsletter";
  cfgUrl?: string;
  presetId?: string;
  totalUsd?: number;
  monthlyUsd?: number;
  dimensionsLabel?: string;
  unit?: "in" | "cm";
  locale?: "en" | "zh";
  shopifyCartUrl?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as Partial<LeadSubmissionPayload>;
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";

    if (!email || !EMAIL_RE.test(email)) {
      return NextResponse.json(
        { ok: false, error: "Please provide a valid email address." },
        { status: 400 }
      );
    }

    const intent =
      body.intent === "reserve_first_batch" ||
      body.intent === "save_email_design" ||
      body.intent === "footer_newsletter"
        ? body.intent
        : "save_email_design";

    const id = `lead_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    const savedAt = new Date().toISOString();

    const record = {
      id,
      savedAt,
      email,
      intent,
      presetId: typeof body.presetId === "string" ? body.presetId.slice(0, 64) : undefined,
      totalUsd: typeof body.totalUsd === "number" ? Math.max(0, Math.round(body.totalUsd)) : undefined,
      monthlyUsd: typeof body.monthlyUsd === "number" ? Math.max(0, Math.round(body.monthlyUsd)) : undefined,
      dimensionsLabel:
        typeof body.dimensionsLabel === "string" ? body.dimensionsLabel.slice(0, 120) : undefined,
      unit: body.unit === "cm" ? "cm" : "in",
      locale: body.locale === "zh" ? "zh" : "en",
      cfgUrl: typeof body.cfgUrl === "string" ? body.cfgUrl.slice(0, 4096) : undefined,
      shopifyCartUrl:
        typeof body.shopifyCartUrl === "string" ? body.shopifyCartUrl.slice(0, 2048) : undefined,
    };

    // Structured server log for zero-cost validation (visible in Vercel Functions logs)
    console.info("[rendly-lead]", JSON.stringify(record));

    // Optional Resend dispatch (enabled automatically when RESEND_API_KEY is configured)
    const resendKey = process.env.RESEND_API_KEY;
    const resendFrom = process.env.RESEND_FROM_EMAIL;
    if (resendKey && resendFrom) {
      await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: resendFrom,
          to: [email],
          subject:
            intent === "reserve_first_batch"
              ? "Your Rendly first-batch spot is reserved"
              : intent === "footer_newsletter"
                ? "You are on the Rendly waitlist"
                : "Your saved Rendly 3D wall setup",
          text: [
            "Thanks for checking out Rendly Studio.",
            record.dimensionsLabel ? `Dimensions: ${record.dimensionsLabel}` : "",
            record.totalUsd ? `Estimated Kit Total: $${record.totalUsd} USD` : "",
            record.cfgUrl ? `Reopen your 3D design: ${record.cfgUrl}` : "",
          ]
            .filter(Boolean)
            .join("\n"),
        }),
      }).catch((err) => {
        console.warn("[rendly-lead] Resend dispatch skipped:", err?.message ?? err);
      });
    }

    // Optional Formspree forwarding (enabled automatically when FORMSPREE_ENDPOINT is configured)
    const formspreeEndpoint = process.env.FORMSPREE_ENDPOINT;
    if (formspreeEndpoint) {
      await fetch(formspreeEndpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(record),
      }).catch((err) => {
        console.warn("[rendly-lead] Formspree forwarding skipped:", err?.message ?? err);
      });
    }

    return NextResponse.json({
      ok: true,
      id,
      savedAt,
      provider: resendKey ? "resend" : formspreeEndpoint ? "formspree" : "local_log",
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request payload." },
      { status: 400 }
    );
  }
}
