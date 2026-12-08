import Anthropic from "@anthropic-ai/sdk";
import { json, rateLimit, clientIp } from "../lib/shared.mjs";

const PROMPT = `You are helping a small trading-card shop price a card from a photo.
1. Identify the card as exactly as you can: year, brand and set, card number, player or Pokémon, parallel or variant (color, refractor, insert name), serial numbering if visible (e.g. 12/25), autograph or patch, and the grading company and grade if it is in a slab.
2. Estimate what this exact card in this condition typically sells for on eBay (completed sales), from what you know. If you are unsure of the exact parallel, price the most likely one and say so.
Reply with only this JSON:
{"identified": true, "name": "player or Pokémon name", "set": "year brand set and card number", "variant": "parallel, numbering, auto/patch or empty", "grade": "e.g. PSA 10, or Raw", "average": 25, "low": 18, "high": 35, "confidence": "high|medium|low", "notes": "one or two short sentences on what drives the value or what to check on the card", "search": "best eBay search words for this exact card"}
Use numbers in US dollars without $ signs. If the photo is not a trading card, reply {"identified": false, "notes": "what you see instead"}.`;

const TYPES = ["image/jpeg", "image/png", "image/webp"];

// GET  /api/scan -> { enabled }
// POST /api/scan -> body = image bytes; returns the card estimate as JSON
export default async (req, context) => {
  const key = process.env.ANTHROPIC_API_KEY;
  if (req.method === "GET") return json({ enabled: !!key });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  if (!key) return json({ error: "not_configured" }, 503);

  // Limits protect the site's AI credits: per visitor per hour, and for the whole site per day.
  const perHour = Number(process.env.SCAN_LIMIT_PER_HOUR || 5);
  const perDay = Number(process.env.SCAN_LIMIT_PER_DAY || 25);
  if (!(await rateLimit(`scan/${clientIp(req, context)}`, perHour, 3600))) return json({ error: "too_many_scans" }, 429);
  if (!(await rateLimit("scan-day/all", perDay, 86400))) return json({ error: "daily_limit" }, 429);

  const type = (req.headers.get("content-type") || "").split(";")[0].trim();
  if (!TYPES.includes(type)) return json({ error: "unsupported_type" }, 415);
  const buf = await req.arrayBuffer();
  if (!buf.byteLength || buf.byteLength > 4.5 * 1024 * 1024) return json({ error: "too_large" }, 413);

  let text = "";
  try {
    const client = new Anthropic(); // Netlify AI Gateway supplies the key and address
    const msg = await client.messages.create({
      model: process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5",
      max_tokens: 800,
      messages: [{
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: type, data: Buffer.from(buf).toString("base64") } },
          { type: "text", text: PROMPT },
        ],
      }],
    });
    text = (msg.content || []).filter((b) => b.type === "text").map((b) => b.text).join("\n");
  } catch (e) {
    console.error("scan failed", e && e.status, e && e.message);
    return json({ error: e && e.status === 429 ? "busy" : "upstream_error" }, 502);
  }
  const start = text.indexOf("{"), end = text.lastIndexOf("}");
  if (start < 0 || end <= start) return json({ error: "unreadable" }, 502);
  try {
    return json(JSON.parse(text.slice(start, end + 1)));
  } catch {
    return json({ error: "unreadable" }, 502);
  }
};

export const config = { path: "/api/scan" };
