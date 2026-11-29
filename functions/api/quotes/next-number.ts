import { verifyAdminRequest } from "../../../server/auth";
import { jsonResponse } from "../../../server/http";
import { computeNextQuoteNumber } from "../../../server/quotes";
import { Env } from "../../../server/types";

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const session = await verifyAdminRequest(context.request, context.env);
  if (!session) {
    return jsonResponse({ ok: false, error: "Authentication required." }, 401);
  }
  const db = context.env.DB;
  if (!db) {
    return jsonResponse({ ok: false, error: "D1 database binding missing." }, 503);
  }

  try {
    const url = new URL(context.request.url);
    const prefix = (url.searchParams.get("prefix") || "MTX").toUpperCase().replace(/[^A-Z0-9]/g, "") || "MTX";
    const year = new Date().getUTCFullYear();

    const existing = await db
      .prepare("SELECT quote_number FROM quotes WHERE quote_number LIKE ?1")
      .bind(`${prefix}-${year}-%`)
      .all<{ quote_number: string }>();

    const quoteNumber = computeNextQuoteNumber(
      (existing.results || []).map((r) => r.quote_number),
      prefix,
      year
    );

    return jsonResponse({ ok: true, quoteNumber });
  } catch (err) {
    return jsonResponse(
      { ok: false, error: err instanceof Error ? err.message : "Failed to generate quote number." },
      500
    );
  }
};
