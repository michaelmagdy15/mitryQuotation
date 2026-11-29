import { verifyAdminRequest } from "../../../server/auth";
import { jsonResponse } from "../../../server/http";
import { normalizeLineItems, rowToCustomTemplateDto } from "../../../server/quotes";
import { Currency, CustomTemplateRow, Env } from "../../../server/types";

const VALID_CURRENCIES = new Set<Currency>(["EGP", "USD", "EUR"]);

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const session = await verifyAdminRequest(context.request, context.env);
  if (!session) {
    return jsonResponse({ ok: false, error: "Authentication required." }, 401);
  }
  const db = context.env.DB;
  if (!db) {
    return jsonResponse({ ok: false, error: "D1 database binding missing." }, 503);
  }

  const res = await db
    .prepare("SELECT * FROM custom_templates ORDER BY updated_at DESC")
    .all<CustomTemplateRow>();

  return jsonResponse({
    ok: true,
    templates: (res.results || []).map(rowToCustomTemplateDto),
  });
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
    const raw = (await context.request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!raw || typeof raw !== "object") {
      return jsonResponse({ ok: false, error: "Invalid template payload." }, 400);
    }

    const name = typeof raw.name === "string" ? raw.name.trim().slice(0, 120) : "";
    if (!name) {
      return jsonResponse({ ok: false, error: "Template name is required." }, 400);
    }

    const meta = typeof raw.meta === "string" ? raw.meta.trim().slice(0, 120) : "";
    const curRaw = typeof raw.currency === "string" ? raw.currency.toUpperCase() : "EGP";
    const currency: Currency = VALID_CURRENCIES.has(curRaw as Currency) ? (curRaw as Currency) : "EGP";
    const timeline = typeof raw.timeline === "string" ? raw.timeline.trim().slice(0, 300) : "";
    const paymentTerms = typeof raw.paymentTerms === "string" ? raw.paymentTerms.trim().slice(0, 300) : "";
    const closingNote = typeof raw.closingNote === "string" ? raw.closingNote.trim().slice(0, 2000) : "";
    const items = normalizeLineItems(raw.items);

    const id = crypto.randomUUID();
    const now = new Date().toISOString();

    await db
      .prepare(
        `INSERT INTO custom_templates (
          id, name, meta, currency, timeline, payment_terms, closing_note, items_json, created_at, updated_at
        ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)`
      )
      .bind(id, name, meta, currency, timeline, paymentTerms, closingNote, JSON.stringify(items), now, now)
      .run();

    const row = await db
      .prepare("SELECT * FROM custom_templates WHERE id = ?1")
      .bind(id)
      .first<CustomTemplateRow>();

    return jsonResponse(
      { ok: true, template: row ? rowToCustomTemplateDto(row) : null },
      201
    );
  } catch (err) {
    return jsonResponse(
      { ok: false, error: err instanceof Error ? err.message : "Failed to save template." },
      500
    );
  }
};
