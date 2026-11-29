import { verifyAdminRequest } from "../../../../server/auth";
import { jsonResponse } from "../../../../server/http";
import { generateShareToken } from "../../../../server/quotes";
import { Env } from "../../../../server/types";

export const onRequestPost: PagesFunction<Env> = async (context) => {
  const session = await verifyAdminRequest(context.request, context.env);
  if (!session) {
    return jsonResponse({ ok: false, error: "Authentication required." }, 401);
  }
  const db = context.env.DB;
  if (!db) {
    return jsonResponse({ ok: false, error: "D1 database binding missing." }, 503);
  }

  const id = String(context.params.id || "");
  const shareToken = generateShareToken(24);
  const now = new Date().toISOString();

  const res = await db
    .prepare("UPDATE quotes SET share_token = ?1, updated_at = ?2 WHERE id = ?3")
    .bind(shareToken, now, id)
    .run();

  if ((res.meta?.changes ?? 0) === 0) {
    return jsonResponse({ ok: false, error: "Quote not found." }, 404);
  }

  return jsonResponse({ ok: true, shareToken, updatedAt: now });
};
