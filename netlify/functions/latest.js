// netlify/functions/latest.js
// 給你的 #admin 頁面輪詢：回傳最新一批座標
import { getStore } from "@netlify/blobs";

export async function handler() {
  const store = getStore("tracker");
  const { blobs } = await store.list();

  if (!blobs.length) {
    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ points: [] })
    };
  }

  // key 是 loc_<timestamp>，取最新（數值最大）的那筆
  const latestKey = blobs
    .map(b => b.key)
    .sort((a, b) => Number(b.replace("loc_", "")) - Number(a.replace("loc_", "")))[0];

  const points = await store.get(latestKey, { type: "json" });

  return {
    statusCode: 200,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ points })
  };
}
