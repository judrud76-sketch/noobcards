import { cardsStore, json, isAdmin, cleanCard } from "../lib/shared.mjs";

// GET  /api/cards  -> { cards, source }   (anyone)
// POST /api/cards  -> save the full card list (admin password required)
export default async (req) => {
  const store = cardsStore();

  if (req.method === "GET") {
    const saved = await store.get("cards", { type: "json" });
    if (saved && Array.isArray(saved.cards)) return json({ cards: saved.cards, source: "saved" });
    return json({ cards: null, source: "seed" }); // page falls back to data/cards.json
  }

  if (req.method === "POST") {
    if (!isAdmin(req)) return json({ error: "wrong_password" }, 401);
    let body;
    try { body = await req.json(); } catch { return json({ error: "bad_request" }, 400); }
    if (!body || !Array.isArray(body.cards) || body.cards.length > 1000) return json({ error: "bad_request" }, 400);
    const cards = body.cards.map(cleanCard).filter((c) => c.name);
    await store.setJSON("cards", { cards, savedAt: new Date().toISOString() });
    return json({ ok: true, cards });
  }

  return json({ error: "method_not_allowed" }, 405);
};

export const config = { path: "/api/cards" };
