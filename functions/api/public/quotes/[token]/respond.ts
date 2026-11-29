import { jsonResponse } from "../../../../../server/http";
import { Env, QuoteRow } from "../../../../../server/types";

export const onRequestPost: PagesFunction<Env> = async (context) => {
  const db = context.env.DB;
  if (!db) {
    return jsonResponse({ ok: false, error: "D1 database binding missing." }, 503);
  }

  const token = String(context.params.token || "").trim();
  if (!token) {
    return jsonResponse({ ok: false, error: "Quote not found." }, 404);
  }

  try {
    const body = (await context.request.json().catch(() => null)) as {
      action?: unknown;
      note?: unknown;
    } | null;

    const action = typeof body?.action === "string" ? body.action.trim().toLowerCase() : "";
    if (action !== "accepted" && action !== "declined") {
      return jsonResponse(
        { ok: false, error: "Action must be 'accepted' or 'declined'." },
        400
      );
    }

    const note = typeof body?.note === "string" ? body.note.trim().slice(0, 1000) : "";

    const row = await db
      .prepare("SELECT id, is_public FROM quotes WHERE share_token = ?1")
      .bind(token)
      .first<Pick<QuoteRow, "id" | "is_public">>();

    if (!row || !row.is_public) {
      return jsonResponse({ ok: false, error: "This quotation link is invalid or disabled." }, 404);
    }

    const now = new Date().toISOString();
    await db
      .prepare(
        `UPDATE quotes
         SET status = ?1, client_response_note = ?2, responded_at = ?3, updated_at = ?4
         WHERE id = ?5`
      )
      .bind(action, note, now, now, row.id)
      .run();

    return jsonResponse({
      ok: true,
      status: action,
      clientResponseNote: note,
      respondedAt: now,
    });
  } catch (err) {
    return jsonResponse(
      { ok: false, error: err instanceof Error ? err.message : "Failed to record response." },
      500
    );
  }
};
