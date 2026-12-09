// netlify/functions/report.js
// 接收座標回報：支援 POST(JSON) 與 GET(網址參數) 兩種方式 → 存進私有 GitHub repo
const OWNER = "a0981101560-netizen";
const REPO  = "tracker-data";
const PATH  = "latest.json";
const TOKEN = process.env.GITHUB_TOKEN;
const SECRET = process.env.TRACKER_SECRET || "k7Xp2mQ9zL4tR8wB";

const GH = `https://api.github.com/repos/${OWNER}/${REPO}/contents/${PATH}`;
const headers = {
  Authorization: `token ${TOKEN}`,
  "User-Agent": "location-tracker",
  "Content-Type": "application/json"
};

async function readStore() {
  const r = await fetch(GH, { headers });
  if (r.status === 404) return { sha: null, points: [] };
  const j = await r.json();
  const parsed = JSON.parse(Buffer.from(j.content, "base64").toString("utf8"));
  return { sha: j.sha, points: Array.isArray(parsed.points) ? parsed.points : [] };
}

async function writeStore(points, sha) {
  const body = {
    message: `update ${new Date().toISOString()}`,
    content: Buffer.from(JSON.stringify({ points })).toString("base64")
  };
  if (sha) body.sha = sha;
  const r = await fetch(GH, { method: "PUT", headers, body: JSON.stringify(body) });
  return r.ok;
}

export async function handler(event) {
  let incoming = [];

  if (event.httpMethod === "GET") {
    // ===== 簡化版：網址直接帶參數（給捷徑用）=====
    // /api/report?lat=25.03&lng=121.56&acc=10&secret=xxx
    const q = event.queryStringParameters || {};
    if (q.secret !== SECRET) {
      return { statusCode: 401, body: "Unauthorized" };
    }
    if (!q.lat || !q.lng) {
      return { statusCode: 400, body: "Missing lat/lng" };
    }
    incoming = [{
      device: q.device || "iPhone",
      targetId: q.targetId || "",
      src: q.src || "shortcut",
      lat: Number(q.lat),
      lng: Number(q.lng),
      acc: q.acc !== undefined && q.acc !== "" ? Number(q.acc) : null
    }];
  } else if (event.httpMethod === "POST") {
    // ===== 完整版：JSON（給 App / 網頁用）=====
    if (event.headers["x-tracker-secret"] !== SECRET) {
      return { statusCode: 401, body: "Unauthorized" };
    }
    let body;
    try {
      body = JSON.parse(event.body);
    } catch {
      return { statusCode: 400, body: "Bad JSON" };
    }
    incoming = Array.isArray(body.points) ? body.points : [];
  } else {
    return { statusCode: 405, body: "Method Not Allowed" };
  }

  if (!incoming.length) {
    return { statusCode: 400, body: "No points" };
  }

  // 記下來源 IP + 伺服器收到時間
  const ip = event.headers["client-ip"] || event.headers["x-forwarded-for"] || "";
  const received = new Date().toISOString();
  const stamped = incoming.map(p => ({ ...p, ip, received }));

  // 讀取 → 合併 → 保留最新 1000 筆 → 寫回（衝突就重試一次）
  for (let attempt = 0; attempt < 2; attempt++) {
    const { sha, points } = await readStore();
    const merged = [...points, ...stamped].slice(-1000);
    if (await writeStore(merged, sha)) {
      return {
        statusCode: 200,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ok: true, saved: stamped.length, total: merged.length })
      };
    }
  }

  return { statusCode: 500, body: JSON.stringify({ ok: false, error: "write_failed" }) };
}
