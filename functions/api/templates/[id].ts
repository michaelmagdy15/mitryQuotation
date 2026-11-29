import { verifyAdminRequest } from "../../../server/auth";
import { jsonResponse } from "../../../server/http";
import { Env } from "../../../server/types";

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
  const res = await db.prepare("DELETE FROM custom_templates WHERE id = ?1").bind(id).run();
  if ((res.meta?.changes ?? 0) === 0) {
    return jsonResponse({ ok: false, error: "Template not found." }, 404);
  }

  return jsonResponse({ ok: true, deleted: true });
};
