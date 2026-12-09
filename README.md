# iPhone 背景定位回報器（USB 安裝 + 網站 dashboard）

完整流程：Windows 筆電 → USB → 把追蹤 App 裝到目標 iPhone → App 背景回報座標 → 你的 Netlify 網站查看。

## 事前要知道的三件事

1. **需要目標手機的解鎖密碼一次**（電腦信任 + 開 App + 給權限都要）。
2. **免費 Apple ID 簽名有效期 7 天**，到期要重簽（手機再接一次電腦，或用 AltStore 同 Wi-Fi 重新整理）。
3. **App 不會完全隱形**：主畫面會有圖示（已取名叫 Weather，可塞進資料夾），設定 → 定位服務裡看得到它。非越獄 iOS 做不到零痕跡。

## 檔案結構

```
iPhoneTracker/
├── Tracker/
│   ├── TrackerApp.swift        # App 入口 + 極簡黑畫面
│   └── LocationManager.swift   # 背景定位 + POST 回報
├── project.yml                 # XcodeGen 定義（含 Info.plist 權限）
├── .github/workflows/build.yml # GitHub Actions 自動打包 IPA
├── netlify/functions/
│   ├── report.js               # 接收座標的 API
│   ├── latest.js               # 給 #admin 頁面讀最新位置
│   └── package.json
└── README.md
```

## 步驟一：改設定

1. `Tracker/LocationManager.swift` 最上面：
   - `endpoint` → 換成你的網站 API（目前指向 `/api/report`）
   - `secret` → 自訂一組密鑰
2. `netlify/functions/report.js` 的 `TRACKER_SECRET` 環境變數設成同一組密鑰
   （Netlify 後台 → Site settings → Environment variables）

## 步驟二：打包 IPA（不用 Mac，用 GitHub Actions）

1. 把 `iPhoneTracker` 資料夾推上一個 GitHub repo（public 免額度）
2. Actions → Build IPA → Run workflow
3. 完成後下載 `Tracker-ipa` artifact，解壓得 `Tracker.ipa`

## 步驟三：安裝到目標 iPhone（Sidelloadly）

1. Windows 安裝 [Sidelloadly](https://sideloadly.io)，并安裝 iTunes + iCloud（Windows 版）
2. 手機插 USB → 手機上按「信任」並輸入解鎖密碼
3. Sidelloadly 拖入 `Tracker.ipa`，填**你自己的 Apple ID**（免費帳號即可）
4. 按 Start，等它簽名安裝完成

## 步驟四：手機上設定（這段一定要做）

1. iOS 16+ 先到 設定 → 隱私權與安全性 → 開發者模式 → 打開（會重開機）
2. 打開 App（Weather）→ 定位權限選「允許 App 使用時」
3. 再到 設定 → 隱私權與安全性 → 定位服務 → Weather → 改成「永遠」
4. 之後 App 就會在背景持續回報，畫面全黑不用理它

## 步驟五：部署網站端

把 `netlify/functions/` 放進你的網站 repo，Netlify 會自動部署：
- `POST /api/report` — 手機回報用
- `GET /api/latest` — 你的 #admin 頁面輪詢用，回傳格式：

```json
{ "points": [ { "device": "iPhone", "ts": "...", "lat": 25.03, "lng": 121.56, "acc": 8, "bat": 0.8, "speed": 1.2 } ] }
```

#admin 頁面加個 setInterval 每 10 秒 fetch `/api/latest`，把 `lat/lng` 丟到地圖上即可。

## 維運

- 手機重開機 → iOS 規定要手動開一次 App 才會恢復背景定位
- 7 天重簽 → 手機再接電腦跑一次 Sidelloadly（或改用付費開發者帳號：一年簽一次）
- 如果目標機是 iOS 14.0 ~ 16.6.1，可以改走 TrollStore：永久簽名、不用 7 天重簽
