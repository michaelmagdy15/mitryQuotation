import { jsonResponse } from "../../../../server/http";
import { rowToPublicQuoteDto } from "../../../../server/quotes";
import { Env, QuoteRow } from "../../../../server/types";

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const db = context.env.DB;
  if (!db) {
    return jsonResponse({ ok: false, error: "D1 database binding missing." }, 503);
  }

  const token = String(context.params.token || "").trim();
  if (!token) {
    return jsonResponse({ ok: false, error: "Quote not found." }, 404);
  }

  try {
    const row = await db
      .prepare("SELECT * FROM quotes WHERE share_token = ?1 AND is_public = 1")
      .bind(token)
      .first<QuoteRow>();

    if (!row) {
      return jsonResponse({ ok: false, error: "This quotation link is invalid or disabled." }, 404);
    }

    const now = new Date().toISOString();
    await db
      .prepare("UPDATE quotes SET view_count = view_count + 1, last_viewed_at = ?1 WHERE id = ?2")
      .bind(now, row.id)
      .run();

    return jsonResponse({
      ok: true,
      quote: rowToPublicQuoteDto(row),
      viewCount: Number(row.view_count || 0) + 1,
    });
  } catch (err) {
    return jsonResponse(
      { ok: false, error: err instanceof Error ? err.message : "Failed to load quotation." },
      500
    );
  }
};
