import { photoStore, json, isAdmin } from "../lib/shared.mjs";

const TYPES = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const MAX = 8 * 1024 * 1024;

// POST /api/photo          -> upload a card photo (admin), body = image bytes
// GET  /api/photo/:key     -> serve a stored photo (anyone)
export default async (req, context) => {
  const store = photoStore();

  if (req.method === "GET") {
    const key = context.params && context.params.key;
    if (!key || !/^[\w.-]+$/.test(key)) return new Response("Not found", { status: 404 });
    const hit = await store.getWithMetadata(key, { type: "arrayBuffer" });
    if (!hit) return new Response("Not found", { status: 404 });
    return new Response(hit.data, {
      headers: {
        "content-type": (hit.metadata && hit.metadata.type) || "image/jpeg",
        "cache-control": "public, max-age=31536000, immutable",
      },
    });
  }

  if (req.method === "POST") {
    if (!isAdmin(req)) return json({ error: "wrong_password" }, 401);
    const type = (req.headers.get("content-type") || "").split(";")[0].trim();
    if (!TYPES[type]) return json({ error: "unsupported_type" }, 415);
    const buf = await req.arrayBuffer();
    if (!buf.byteLength || buf.byteLength > MAX) return json({ error: "too_large" }, 413);
    const key = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}.${TYPES[type]}`;
    await store.set(key, buf, { metadata: { type } });
    return json({ url: `/api/photo/${key}` });
  }

  return json({ error: "method_not_allowed" }, 405);
};

export const config = { path: ["/api/photo", "/api/photo/:key"] };
