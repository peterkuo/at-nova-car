# at-nova-car 接手紀錄

## 專案定位與目前狀態（2026-12-28）

- **專案識別**：`at-nova-car`（顯示名稱：`AT Car NoVA & Motor Tax`／奧地利購車 NoVA 與馬力稅）
- **地區分類**：**(A) 類硬法規／硬格式地區限定 App**，ISO 3166-1 alpha-2 **`data-region="AT"`**（Austria）
- **目前版本**：**`v001 · Beta`**（`version.js` 為 `v001`，頁首低調純文字 `v001 · Beta by TaiOne`）
- **語系範圍（Beta）**：雙語 `['de', 'en']`，首選非德語自動回退 `en`；`#language` 收折於「？」彈窗頂端（`R127`），手機 `390×844` `<header>` 單行 44px。
- **發布狀態**：已完成本機開發、硬防線與評審團 2.1 驗收並乾淨提交本機 `main`；**待 GH 發布員統一建倉、推送、啟用 Pages 與投遞 directory-queue**（`R181` 單線解耦，嚴禁開發對話各自 `gh repo create`）。

## 驗收與評審團 2.1 紀錄

- `node tools/prepare-preview.mjs`：產出 `v001` 與 `offline.html`。
- `node --test tools/verify.mjs`：21/21 全數通過（含 `LAW_META`、2025/2026 NoVA 與 mVSt 整數分零尾差測試、BEV 0% NoVA + post-04/2025 功率／車重階梯稅、Groß→Net 反推守恆、UTC `reviewDue` 邊界、R127/R110/R053 DOM 檢查、18 語 `directory-names.json` 檢查）。
- `node ../webapp-kit/tools/stability-lint.mjs . --strict`：**0 error(s), 0 warn(s)**。
- `node ../webapp-kit/tools/stability-smoke.mjs .`：**8/8 gates PASS**。
- **獨立唯讀「評審團 2.1」實機截圖審查**：
  - Round 1：88/100（指出 2 項 P1：小重設鈕／重複範例鈕、手機分頁二重複 KPI 條；1 項 P2：桌機對比捲軸截斷與標題截字）。
  - Round 2：88/100（修完上輪後，指出 `@media screen` 限縮 R105 導致 `@media print` 印出 `[hidden]` 節點之 P1）。
  - **Final（Round 3）**：**93 / 100（PASS，0 P0 / 0 P1）**，桌機 `1280×800` `shRatio=1.00`（對比態 `1.18`）、手機 `390×844` `shRatio=1.01 / 1.07`、`headerH=44px`、A4 列印單頁乾淨。隨後已順手補齊 A4 表頭頂置翻譯與失焦數值夾緊同步，並再次通過全套自動化防線。

## 公開清單 18 語系一句話自然簡介草稿（R040）

| 語系 | 公開清單名稱（`directory-names.json`） | 一句話簡介草稿 |
| --- | --- | --- |
| `en` | Austria Car NoVA & Motor Tax | Calculate Austria car NoVA registration tax and monthly motor tax (kW + CO₂ / EV) offline. |
| `zh-TW` | 奧地利購車 NoVA 與馬力稅 | 離線試算奧地利購車一次性 NoVA 註冊稅與每月馬力／CO₂ 稅（含純電與減免），適用奧地利。 |
| `zh-CN` | 奥地利购车 NoVA 与马力税 | 离线试算奥地利购车一次性 NoVA 注册税与每月马力／CO₂ 税（含纯电与减免），适用奥地利。 |
| `ja` | オーストリア自動車税（NoVA・mVSt） | オーストリアの自動車登録税 NoVA と月額自動車税（kW・CO₂・EV）をオフラインで試算。 |
| `ko` | 오스트리아 자동차세 (NoVA·mVSt) | 오스트리아 차량 등록세 NoVA 및 월간 자동차세(kW·CO₂·EV)를 오프라인으로 계산합니다. |
| `es` | NoVA e Impuesto de Motor (Austria) | Calcula sin conexión el impuesto NoVA y la tasa mensual del motor (kW + CO₂ / EV) en Austria. |
| `pt` | NoVA e Imposto Automóvel (Áustria) | Calcule offline a taxa NoVA e o imposto automóvel mensal (kW + CO₂ / EV) na Áustria. |
| `fr` | NoVA et taxe auto (Autriche) | Calculez hors ligne la taxe NoVA et la taxe moteur mensuelle (kW + CO₂ / EV) en Autriche. |
| `de` | NoVA & Kfz-Steuer Rechner (AT) | Österreichische NoVA und monatliche motorbezogene Versicherungssteuer (kW + CO₂ / E-Auto) offline berechnen. |
| `it` | NoVA e tassa auto (Austria) | Calcola offline la tassa NoVA e l’imposta mensile sul motore (kW + CO₂ / EV) in Austria. |
| `ru` | Налог NoVA и автоналог (Австрия) | Офлайн-расчёт австрийского налога NoVA и ежемесячного автоналога (кВт + CO₂ / электро). |
| `tr` | Avusturya NoVA ve Motor Vergisi | Avusturya araç NoVA kayıt vergisi ve aylık motor vergisini (kW + CO₂ / EV) çevrimdışı hesaplayın. |
| `ar` | ضريبة السيارات NoVA والمحرك (النمسا) | احسب ضريبة تسجيل السيارات NoVA وضريبة المحرك الشهرية في النمسا دون إنترنت. |
| `hi` | ऑस्ट्रिया कार NoVA व मोटर कर | ऑस्ट्रिया कार NoVA पंजीकरण कर और मासिक मोटर कर (kW + CO₂ / EV) ऑफ़लाइन गणना करें। |
| `bn` | অস্ট্রিয়া গাড়ি NoVA ও মোটর কর | অস্ট্রিয়ার গাড়ির NoVA নিবন্ধন কর ও মাসিক মোটর কর (kW + CO₂ / EV) অফলাইনে হিসাব করুন। |
| `id` | Pajak Mobil NoVA & Motor (Austria) | Hitung pajak registrasi mobil NoVA dan pajak motor bulanan Austria (kW + CO₂ / EV) secara luring. |
| `vi` | Thuế xe NoVA & Động cơ (Áo) | Tính ngoại tuyến thuế đăng ký xe NoVA và thuế động cơ hằng tháng tại Áo (kW + CO₂ / EV). |
| `th` | ภาษีรถยนต์ NoVA และมอเตอร์ (ออสเตรีย) | คำนวณภาษีจดทะเบียนรถ NoVA และภาษีมอเตอร์รายเดือนของออสเตรียแบบออฟไลน์ |

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-27T17:39:43.101Z
- **GitHub 儲存庫**：https://github.com/peterkuo/at-nova-car（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/at-nova-car/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs at-nova-car --sync --queue` 投遞至 `webApps` 待合批收錄。
