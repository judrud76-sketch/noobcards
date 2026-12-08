import { getStore } from "@netlify/blobs";
import { timingSafeEqual, createHash } from "node:crypto";

export const cardsStore = () => getStore({ name: "noobcards-data", consistency: "strong" });
export const photoStore = () => getStore("noobcards-photos");

export const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers },
  });

// Compares the password sent by the admin page with the ADMIN_PASSWORD set in Netlify.
export function isAdmin(req) {
  const expected = process.env.ADMIN_PASSWORD || "";
  const given = req.headers.get("x-admin-password") || "";
  if (!expected || !given) return false;
  const a = createHash("sha256").update(given).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

export function clientIp(req, context) {
  return (context && context.ip) || req.headers.get("x-nf-client-connection-ip") || "unknown";
}

// Small per-IP limiter stored in Blobs (good enough for a small shop).
export async function rateLimit(key, limit, windowSeconds) {
  const store = cardsStore();
  const now = Math.floor(Date.now() / 1000);
  const slot = Math.floor(now / windowSeconds);
  const k = `rl/${key}/${slot}`;
  const count = ((await store.get(k, { type: "json" })) || 0) + 1;
  await store.setJSON(k, count);
  return count <= limit;
}

export function cleanCard(c, i) {
  const s = (v, max) => String(v ?? "").slice(0, max).trim();
  const price = c.price === "" || c.price == null || isNaN(+c.price) ? null : Math.max(0, Math.round(+c.price * 100) / 100);
  const image = s(c.image, 300);
  return {
    id: s(c.id, 80) || `c${Date.now().toString(36)}${i}`,
    name: s(c.name, 120),
    set: s(c.set, 200),
    price,
    obo: !!c.obo,
    sold: !!c.sold,
    image: /^(images\/cards\/[\w.-]+|\/api\/photo\/[\w.-]+)$/.test(image) ? image : "",
  };
}
