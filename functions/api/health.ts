import { isAuthConfigured } from "../../server/auth";
import { jsonResponse } from "../../server/http";
import { Env } from "../../server/types";

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const authConfigured = isAuthConfigured(context.env);
  const db = context.env.DB;
  if (!db) {
    return jsonResponse(
      { ok: false, service: "mitrixo-quotes", db: "missing", authConfigured },
      503
    );
  }

  try {
    await db.prepare("SELECT 1 AS ok").first();
    return jsonResponse({
      ok: true,
      service: "mitrixo-quotes",
      db: "connected",
      authConfigured,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return jsonResponse(
      {
        ok: false,
        service: "mitrixo-quotes",
        db: "error",
        authConfigured,
        error: err instanceof Error ? err.message : "Database error",
      },
      500
    );
  }
};
