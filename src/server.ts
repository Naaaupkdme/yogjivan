import "./lib/error-capture";
import { ANALYTICS_URL_PARAMS, MARKETING_URL_PARAMS } from "./lib/consent-attribution";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!body.includes('"unhandled":true') || !body.includes('"message":"HTTPError"')) {
    return response;
  }

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    try {
      const url = new URL(request.url);
      // Only retire the two old homepage addresses. Unknown routes must still return 404.
      if (
        (request.method === "GET" || request.method === "HEAD") &&
        ["/home", "/home/", "/index.php"].includes(url.pathname)
      ) {
        const attribution = new URLSearchParams();
        for (const key of [...ANALYTICS_URL_PARAMS, ...MARKETING_URL_PARAMS]) {
          const value = url.searchParams.get(key);
          if (value) attribution.set(key, value);
        }
        const location = attribution.toString() ? "/?" + attribution.toString() : "/";
        return new Response(null, { status: 301, headers: { Location: location } });
      }
      const isLocalOrPreview =
        url.hostname === "localhost" ||
        url.hostname === "127.0.0.1" ||
        url.hostname.endsWith(".local") ||
        url.hostname.includes("preview");

      if (isLocalOrPreview && url.pathname.startsWith("/__l5e/")) {
        // In local preview only: proxy Lovable R2 assets to production CDN so preview renders real assets without 404s
        const proxied = await fetch(`https://www.yogjivan.com${url.pathname}${url.search}`);
        return proxied;
      }
      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      const normalized = await normalizeCatastrophicSsrResponse(response);

      // Edge country hint: extract platform header without storing IP or calling third parties
      const rawCountry = (
        request.headers.get("cf-ipcountry") ||
        request.headers.get("x-vercel-ip-country") ||
        request.headers.get("x-country-code") ||
        request.headers.get("x-country") ||
        request.headers.get("cloudfront-viewer-country") ||
        ""
      ).trim().toUpperCase();

      if (/^[A-Z]{2}$/.test(rawCountry)) {
        // Supported 2-letter country bucket: append cookie if not already set
        const resHeaders = new Headers(normalized.headers);
        resHeaders.append("set-cookie", `yj_edge_country=${rawCountry}; Path=/; SameSite=Lax`);
        return new Response(normalized.body, {
          status: normalized.status,
          statusText: normalized.statusText,
          headers: resHeaders,
        });
      }

      return normalized;
    } catch (error) {
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  },
};
