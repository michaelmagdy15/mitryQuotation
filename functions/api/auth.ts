import {
  buildSessionCookie,
  createAdminToken,
  isAuthConfigured,
  validateAdminCredentials,
  verifyAdminRequest,
} from "../../server/auth";
import { jsonResponse } from "../../server/http";
import { Env } from "../../server/types";

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const authConfigured = isAuthConfigured(context.env);
  if (!authConfigured) {
    return jsonResponse({ ok: true, authenticated: false, authConfigured: false });
  }
  const session = await verifyAdminRequest(context.request, context.env);
  if (!session) {
    return jsonResponse({ ok: true, authenticated: false, authConfigured: true });
  }
  return jsonResponse({
    ok: true,
    authenticated: true,
    authConfigured: true,
    username: session.username,
    role: session.role,
  });
};

export const onRequestPost: PagesFunction<Env> = async (context) => {
  if (!isAuthConfigured(context.env)) {
    return jsonResponse(
      { ok: false, authenticated: false, error: "Server authentication secrets are not configured." },
      503
    );
  }

  try {
    const body = (await context.request.json().catch(() => null)) as {
      username?: string;
      password?: string;
    } | null;
    const username = typeof body?.username === "string" ? body.username : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (!validateAdminCredentials(username, password, context.env)) {
      return jsonResponse(
        { ok: false, authenticated: false, error: "Invalid username or password." },
        401
      );
    }

    const canonicalUsername = (context.env.ADMIN_USERNAME || "michael").trim();
    const token = await createAdminToken(canonicalUsername, context.env);
    const cookie = buildSessionCookie(token, context.request.url, false);

    return jsonResponse(
      {
        ok: true,
        authenticated: true,
        username: canonicalUsername,
        role: "admin",
      },
      200,
      { "Set-Cookie": cookie }
    );
  } catch {
    return jsonResponse(
      { ok: false, authenticated: false, error: "Invalid login payload." },
      400
    );
  }
};

export const onRequestDelete: PagesFunction<Env> = async (context) => {
  const clearCookie = buildSessionCookie("", context.request.url, true);
  return jsonResponse(
    { ok: true, authenticated: false },
    200,
    { "Set-Cookie": clearCookie }
  );
};
