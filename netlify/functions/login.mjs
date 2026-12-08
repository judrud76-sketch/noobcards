import { json, isAdmin, rateLimit, clientIp } from "../lib/shared.mjs";

// POST /api/login  -> 200 if the x-admin-password header matches ADMIN_PASSWORD
export default async (req, context) => {
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  if (!process.env.ADMIN_PASSWORD) return json({ error: "not_configured" }, 503);
  if (!(await rateLimit(`login/${clientIp(req, context)}`, 10, 600))) return json({ error: "too_many_tries" }, 429);
  return isAdmin(req) ? json({ ok: true }) : json({ error: "wrong_password" }, 401);
};

export const config = { path: "/api/login" };
