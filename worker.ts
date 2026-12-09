/**
 * Cloudflare Worker entry: enforce HTTPS + apex host before Astro.
 * Static asset middleware alone does not always run for every request.
 */
// @ts-expect-error Astro Cloudflare server entry is resolved by Wrangler at build/deploy.
import handler from "@astrojs/cloudflare/entrypoints/server";

const APEX_HOST = "cleaningweekly.com";

export default {
  async fetch(
    request: Request,
    env: unknown,
    ctx: { waitUntil: (promise: Promise<unknown>) => void },
  ) {
    const url = new URL(request.url);
    const forwardedProto = request.headers.get("x-forwarded-proto");
    const hostHeader = (request.headers.get("host") ?? url.hostname)
      .split(":")[0]
      .replace(/\.$/, "")
      .toLowerCase();

    const isHttp =
      url.protocol === "http:" ||
      forwardedProto?.split(",")[0]?.trim() === "http";
    const isWww = hostHeader === `www.${APEX_HOST}`;

    if (isHttp || isWww) {
      const target = new URL(url.toString());
      target.protocol = "https:";
      target.hostname = APEX_HOST;
      target.port = "";
      return Response.redirect(target.toString(), 301);
    }

    return handler.fetch(request, env, ctx);
  },
};
