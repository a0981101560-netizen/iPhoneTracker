// netlify/functions/latest.js
// 給 dashboard 輪詢：回傳最新座標（零依賴，讀私有 GitHub repo）
const OWNER = "a0981101560-netizen";
const REPO  = "tracker-data";
const PATH  = "latest.json";
const TOKEN = process.env.GITHUB_TOKEN;

const GH = `https://api.github.com/repos/${OWNER}/${REPO}/contents/${PATH}`;

export async function handler() {
  const r = await fetch(GH, {
    headers: {
      Authorization: `token ${TOKEN}`,
      "User-Agent": "location-tracker"
    }
  });

  if (r.status === 404) {
    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ points: [] })
    };
  }

  const j = await r.json();
  const parsed = JSON.parse(Buffer.from(j.content, "base64").toString("utf8"));

  return {
    statusCode: 200,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ points: parsed.points || [] })
  };
}
