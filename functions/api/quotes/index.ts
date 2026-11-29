import { verifyAdminRequest } from "../../../server/auth";
import { jsonResponse } from "../../../server/http";
import { computeNextQuoteNumber, generateShareToken, normalizeQuotePayload, rowToQuoteDto } from "../../../server/quotes";
import { Env, QuoteRow } from "../../../server/types";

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
    const search = (url.searchParams.get("q") || "").trim().toLowerCase();
    const statusFilter = (url.searchParams.get("status") || "").trim().toLowerCase();

    const rowsRes = await db
      .prepare("SELECT * FROM quotes ORDER BY updated_at DESC")
      .all<QuoteRow>();
    const allDtos = (rowsRes.results || []).map(rowToQuoteDto);

    const byStatus = { draft: 0, sent: 0, accepted: 0, declined: 0 };
    const totalsByCurrency = { EGP: 0, USD: 0, EUR: 0 };
    let totalViews = 0;

    for (const q of allDtos) {
      if (q.status in byStatus) byStatus[q.status]++;
      if (q.currency in totalsByCurrency) totalsByCurrency[q.currency] += q.grandTotal;
      totalViews += q.viewCount;
    }

    const filtered = allDtos.filter((q) => {
      if (statusFilter && statusFilter !== "all" && q.status !== statusFilter) return false;
      if (!search) return true;
      return (
        q.quoteNumber.toLowerCase().includes(search) ||
        q.clientName.toLowerCase().includes(search) ||
        q.clientCompany.toLowerCase().includes(search) ||
        q.clientEmail.toLowerCase().includes(search) ||
        q.projectName.toLowerCase().includes(search) ||
        q.serviceLabel.toLowerCase().includes(search) ||
        q.brandName.toLowerCase().includes(search)
      );
    });

    return jsonResponse({
      ok: true,
      quotes: filtered,
      stats: {
        total: allDtos.length,
        byStatus,
        totalsByCurrency,
        totalViews,
      },
    });
  } catch (err) {
    return jsonResponse(
      { ok: false, error: err instanceof Error ? err.message : "Failed to list quotes." },
      500
    );
  }
};

export const onRequestPost: PagesFunction<Env> = async (context) => {
  const session = await verifyAdminRequest(context.request, context.env);
  if (!session) {
    return jsonResponse({ ok: false, error: "Authentication required." }, 401);
  }
  const db = context.env.DB;
  if (!db) {
    return jsonResponse({ ok: false, error: "D1 database binding missing." }, 503);
  }

  try {
    const raw = await context.request.json().catch(() => null);
    if (!raw || typeof raw !== "object") {
      return jsonResponse({ ok: false, error: "Invalid quote payload." }, 400);
    }

    const input = normalizeQuotePayload(raw);
    let quoteNumber = input.quoteNumber;
    if (!quoteNumber) {
      const prefix = input.brandPreset === "mitry_visuals" ? "MV" : "MTX";
      const year = new Date().getUTCFullYear();
      const existing = await db
        .prepare("SELECT quote_number FROM quotes WHERE quote_number LIKE ?1")
        .bind(`${prefix}-${year}-%`)
        .all<{ quote_number: string }>();
      quoteNumber = computeNextQuoteNumber(
        (existing.results || []).map((r) => r.quote_number),
        prefix,
        year
      );
    }

    const existingDup = await db
      .prepare("SELECT id FROM quotes WHERE quote_number = ?1")
      .bind(quoteNumber)
      .first<{ id: string }>();
    if (existingDup) {
      return jsonResponse(
        { ok: false, error: `Quote number ${quoteNumber} already exists.`, existingId: existingDup.id },
        409
      );
    }

    const id = crypto.randomUUID();
    const shareToken = generateShareToken(24);
    const now = new Date().toISOString();

    await db
      .prepare(
        `INSERT INTO quotes (
          id, quote_number, share_token, is_public, status,
          brand_preset, brand_name, brand_subtitle, brand_website, brand_email, brand_phone,
          service_key, service_label, currency,
          client_name, client_company, client_email,
          project_name, project_desc,
          quote_date, valid_until, items_json,
          discount, tax, subtotal, grand_total,
          timeline, payment_terms, closing_note,
          client_response_note, responded_at, view_count, last_viewed_at,
          created_at, updated_at
        ) VALUES (
          ?1, ?2, ?3, ?4, ?5,
          ?6, ?7, ?8, ?9, ?10, ?11,
          ?12, ?13, ?14,
          ?15, ?16, ?17,
          ?18, ?19,
          ?20, ?21, ?22,
          ?23, ?24, ?25, ?26,
          ?27, ?28, ?29,
          '', NULL, 0, NULL,
          ?30, ?31
        )`
      )
      .bind(
        id,
        quoteNumber,
        shareToken,
        input.isPublic ? 1 : 0,
        input.status,
        input.brandPreset,
        input.brandName,
        input.brandSubtitle,
        input.brandWebsite,
        input.brandEmail,
        input.brandPhone,
        input.serviceKey,
        input.serviceLabel,
        input.currency,
        input.clientName,
        input.clientCompany,
        input.clientEmail,
        input.projectName,
        input.projectDesc,
        input.quoteDate,
        input.validUntil,
        JSON.stringify(input.items),
        input.discount,
        input.tax,
        input.subtotal,
        input.grandTotal,
        input.timeline,
        input.paymentTerms,
        input.closingNote,
        now,
        now
      )
      .run();

    const created = await db
      .prepare("SELECT * FROM quotes WHERE id = ?1")
      .bind(id)
      .first<QuoteRow>();

    return jsonResponse(
      { ok: true, quote: created ? rowToQuoteDto(created) : null },
      201
    );
  } catch (err) {
    return jsonResponse(
      { ok: false, error: err instanceof Error ? err.message : "Failed to save quote." },
      500
    );
  }
};
