// netlify/functions/report.js
// 接收手機 / 網頁回報的座標，存進 Netlify Blobs（含來源 IP）
import { getStore } from "@netlify/blobs";

const SECRET = process.env.TRACKER_SECRET || "k7Xp2mQ9zL4tR8wB";

export async function handler(event) {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: "Method Not Allowed" };
  }

  if (event.headers["x-tracker-secret"] !== SECRET) {
    return { statusCode: 401, body: "Unauthorized" };
  }

  let body;
  try {
    body = JSON.parse(event.body);
  } catch {
    return { statusCode: 400, body: "Bad JSON" };
  }

  const points = Array.isArray(body.points) ? body.points : [];
  if (!points.length) {
    return { statusCode: 400, body: "No points" };
  }

  // 記下來源 IP（網頁版拒絕定位時至少能知道城市）
  const ip = event.headers["client-ip"] || event.headers["x-forwarded-for"] || "";
  const enriched = points.map(p => ({ ...p, ip }));

  const store = getStore("tracker");
  await store.setJSON(`loc_${Date.now()}`, enriched);

  return {
    statusCode: 200,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ok: true, saved: enriched.length })
  };
}
