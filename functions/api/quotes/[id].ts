import { verifyAdminRequest } from "../../../server/auth";
import { jsonResponse } from "../../../server/http";
import { normalizeQuotePayload, rowToQuoteDto } from "../../../server/quotes";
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

  const id = String(context.params.id || "");
  const row = await db.prepare("SELECT * FROM quotes WHERE id = ?1").bind(id).first<QuoteRow>();
  if (!row) {
    return jsonResponse({ ok: false, error: "Quote not found." }, 404);
  }
  return jsonResponse({ ok: true, quote: rowToQuoteDto(row) });
};

export const onRequestPut: PagesFunction<Env> = async (context) => {
  const session = await verifyAdminRequest(context.request, context.env);
  if (!session) {
    return jsonResponse({ ok: false, error: "Authentication required." }, 401);
  }
  const db = context.env.DB;
  if (!db) {
    return jsonResponse({ ok: false, error: "D1 database binding missing." }, 503);
  }

  const id = String(context.params.id || "");
  try {
    const existing = await db.prepare("SELECT * FROM quotes WHERE id = ?1").bind(id).first<QuoteRow>();
    if (!existing) {
      return jsonResponse({ ok: false, error: "Quote not found." }, 404);
    }

    const raw = await context.request.json().catch(() => null);
    if (!raw || typeof raw !== "object") {
      return jsonResponse({ ok: false, error: "Invalid update payload." }, 400);
    }

    const input = normalizeQuotePayload(raw);
    const quoteNumber = input.quoteNumber || existing.quote_number;

    if (quoteNumber !== existing.quote_number) {
      const conflict = await db
        .prepare("SELECT id FROM quotes WHERE quote_number = ?1 AND id != ?2")
        .bind(quoteNumber, id)
        .first<{ id: string }>();
      if (conflict) {
        return jsonResponse(
          { ok: false, error: `Quote number ${quoteNumber} is already used by another quote.` },
          409
        );
      }
    }

    const now = new Date().toISOString();
    await db
      .prepare(
        `UPDATE quotes SET
          quote_number = ?1,
          is_public = ?2,
          status = ?3,
          brand_preset = ?4,
          brand_name = ?5,
          brand_subtitle = ?6,
          brand_website = ?7,
          brand_email = ?8,
          brand_phone = ?9,
          service_key = ?10,
          service_label = ?11,
          currency = ?12,
          client_name = ?13,
          client_company = ?14,
          client_email = ?15,
          project_name = ?16,
          project_desc = ?17,
          quote_date = ?18,
          valid_until = ?19,
          items_json = ?20,
          discount = ?21,
          tax = ?22,
          subtotal = ?23,
          grand_total = ?24,
          timeline = ?25,
          payment_terms = ?26,
          closing_note = ?27,
          updated_at = ?28
        WHERE id = ?29`
      )
      .bind(
        quoteNumber,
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
        id
      )
      .run();

    const updated = await db.prepare("SELECT * FROM quotes WHERE id = ?1").bind(id).first<QuoteRow>();
    return jsonResponse({ ok: true, quote: updated ? rowToQuoteDto(updated) : null });
  } catch (err) {
    return jsonResponse(
      { ok: false, error: err instanceof Error ? err.message : "Failed to update quote." },
      500
    );
  }
};

export const onRequestDelete: PagesFunction<Env> = async (context) => {
  const session = await verifyAdminRequest(context.request, context.env);
  if (!session) {
    return jsonResponse({ ok: false, error: "Authentication required." }, 401);
  }
  const db = context.env.DB;
  if (!db) {
    return jsonResponse({ ok: false, error: "D1 database binding missing." }, 503);
  }

  const id = String(context.params.id || "");
  const res = await db.prepare("DELETE FROM quotes WHERE id = ?1").bind(id).run();
  if ((res.meta?.changes ?? 0) === 0) {
    return jsonResponse({ ok: false, error: "Quote not found." }, 404);
  }
  return jsonResponse({ ok: true, deleted: true });
};
