// 讀取 iPhone 裝置識別碼(UDID)
// 裝置安裝描述檔後,會把 UDID 送回這裡,我們存進 tracker-data 的 udid.json
// GET  → 回傳所有已註冊裝置清單(供你檢視)
// POST → 接收 iPhone 送來的裝置資料

const OWNER = "a0981101560-netizen";
const REPO = "tracker-data";
const PATH = "udid.json";
const TOKEN = process.env.GITHUB_TOKEN;

async function loadList() {
  if (!TOKEN) return [];
  const r = await fetch(`https://api.github.com/repos/${OWNER}/${REPO}/contents/${PATH}`, {
    headers: { Authorization: `token ${TOKEN}`, "User-Agent": "tracker" },
  });
  if (!r.ok) return [];
  const j = await r.json();
  const decoded = Buffer.from(j.content.replace(/\n/g, ""), "base64").toString("utf8");
  try {
    const parsed = JSON.parse(decoded);
    return Array.isArray(parsed.devices) ? parsed.devices : [];
  } catch {
    return [];
  }
}

async function saveList(devices) {
  if (!TOKEN) return;
  const r = await fetch(`https://api.github.com/repos/${OWNER}/${REPO}/contents/${PATH}`, {
    headers: { Authorization: `token ${TOKEN}`, "User-Agent": "tracker" },
  });
  let sha;
  if (r.ok) sha = (await r.json()).sha;
  const body = {
    message: `udid register ${new Date().toISOString()}`,
    content: Buffer.from(JSON.stringify({ devices }, null, 2)).toString("base64"),
  };
  if (sha) body.sha = sha;
  await fetch(`https://api.github.com/repos/${OWNER}/${REPO}/contents/${PATH}`, {
    method: "PUT",
    headers: { Authorization: `token ${TOKEN}`, "User-Agent": "tracker", "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

const ACK = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Command</key>
  <dict>
    <key>RequestType</key>
    <string>ProfileInstalled</string>
  </dict>
</dict>
</plist>`;

export async function handler(event) {
  // 你開 /api/udid-checkin 查看已註冊裝置
  if (event.httpMethod === "GET") {
    const devices = await loadList();
    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ok: true, count: devices.length, devices }, null, 2),
    };
  }

  // iPhone 安裝描述檔後自動 POST 回來的裝置資料
  let raw = "";
  try {
    const b64 = event.isBase64Encoded ? event.body : Buffer.from(event.body || "", "utf8").toString("base64");
    raw = Buffer.from(b64, "base64").toString("utf8");
  } catch {
    // 解析失敗仍回 ACK,避免手機卡住
  }

  const grab = (k) => {
    const m = raw.match(new RegExp(`<key>${k}</key>\\s*<string>([^<]+)</string>`));
    return m ? m[1] : null;
  };

  const dev = {
    udid: grab("UDID"),
    product: grab("PRODUCT"),
    serial: grab("SERIAL"),
    version: grab("VERSION"),
    name: grab("DEVICE_NAME"),
    imei: grab("IMEI"),
    ts: new Date().toISOString(),
  };

  if (dev.udid) {
    try {
      const devices = await loadList();
      if (!devices.some((d) => d.udid === dev.udid)) {
        devices.push(dev);
        await saveList(devices);
      }
    } catch {
      // 存檔失敗不影響手機端流程
    }
  }

  return {
    statusCode: 200,
    headers: { "Content-Type": "application/x-apple-plist" },
    body: ACK,
  };
}
