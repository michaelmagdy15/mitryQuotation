import { Env } from "../../server/types";

export const onRequestGet: PagesFunction<Env> = async (context) => {
  if (!context.env.ASSETS) {
    return new Response("Static assets binding unavailable.", { status: 500 });
  }
  const url = new URL(context.request.url);
  const assetUrl = new URL("/share.html", url.origin);
  const res = await context.env.ASSETS.fetch(new Request(assetUrl.toString(), { method: "GET" }));
  return new Response(res.body, {
    status: res.status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
};
