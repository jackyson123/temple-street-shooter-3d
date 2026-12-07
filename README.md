# 廟街夜市神射手 3D · Temple Street Shooter 3D

> 一槍一個夜市大獎。Warm bulbs, red-white-blue canvas, neon signs — a first-person cork-gun shooting gallery set in a Hong Kong night market.

[**▶ 立即遊玩 / Play now**](https://temple-street-shooter-3d.vercel.app)

![廟街夜市神射手 3D 標題畫面](docs/screenshots/title.png)

<p align="center">
  <img src="docs/screenshots/desktop.png" alt="桌面版遊戲畫面" width="70%" />
  <img src="docs/screenshots/mobile.png" alt="手機版遊戲畫面" width="24%" />
</p>

---

## 繁體中文

### 關於

《廟街夜市神射手 3D》係一個香港廟街夜市射擊場嘅第一身汽槍遊戲。整個攤位、招財貓、黑白淡奶罐、霓虹招牌、金菠蘿、炮仗罐、金屬擋板，連燈光、音效同介面，全部由程式即時生成——冇外部 3D 模型、冇 CDN 圖、冇音效檔，斷網都玩得。

### 三種模式

| 模式 | 玩法 |
| --- | --- |
| **60 秒夜市狂歡**（Time Attack） | 60 秒內連環命中。連中 3 下 ×2、6 下 ×3、10 下進入 **FEVER ×4**，時間愈少貨架郁得愈快。 |
| **過關挑戰**（Wave Challenge） | 每關有限子彈，打夠目標分數先晉級。後面嘅關卡有更快貨架、金屬擋板、金貓同炮仗罐。 |
| **無盡練習**（Endless Chill） | 無限子彈、冇時限，慢慢練準頭。 |

### 玩法

- **滑鼠／手指** 瞄準，**點擊／輕觸** 發射波子；汽槍會跟住準星擺動，波子有拋物線同後座力。
- 打中 **招財貓**（100）、**黑白淡奶罐**（80）、**霓虹招牌**（120）、**金菠蘿**（150）、**炮仗罐**（60 + 範圍爆炸）、**稀有金貓**（400）。
- **金屬擋板** 會擋子彈並且斷連擊——等佢移開再打。
- 打中會爆金光、彈分數、貨架貨品應聲跌落，再自動補貨。
- 最高分會按模式儲存在瀏覽器 `localStorage`。

**鍵盤**：`Space` 發射 · `P` / `Esc` 暫停 · `M` 靜音 · `1` `2` `3` 揀模式 · `Enter` 開始

### 技術重點

- **Next.js 15 + React 19 + TypeScript + Tailwind CSS 4 + Three.js 0.171**
- **100% 程序生成**：所有 3D 物件由基本幾何體砌成，招牌、霓虹字、淡奶招紙、炮仗、價錢牌、背景大廈全部用 Canvas 即時繪製；音效用 Web Audio API 合成。
- **物件池**：波子、火花、分數彈字、撞擊光環全部重用，唔會愈玩愈食記憶體。
- **WebGL 復原**：監聽 `webglcontextlost` / `webglcontextrestored`，自動重建場景、材質同燈光。
- **自適應構圖**：三個版面（桌面、平板、手機）各有鏡頭距離、貨架數目同目標密度，手機直向都玩得。
- **燈光**：ACES tone mapping、PCF soft shadow、暖鎢絲燈 + 冷色霓虹補光、程序生成環境反射。
- **無縫 HUD**：深色玻璃分數板、連擊徽章、計時／子彈、FEVER 視覺脈衝、命中標記同準星。

### 本機執行

```bash
npm install
npm run dev          # http://localhost:3000
npm run build && npm start
```

需要支援 WebGL 嘅瀏覽器（桌面 Chrome / Safari / Edge，手機 Chrome / Safari）。

### 測試

```bash
npm run lint             # ESLint：0 warnings
npx tsc --noEmit         # TypeScript 嚴格模式
npm run test             # Vitest：物理、計分、關卡、儲存、引擎（30 個測試）
npm run build            # production build
npm run test:e2e         # Playwright：1440×900 / 980×1400 / 390×844
npx playwright test e2e/stability.spec.ts   # 120 秒 WebGL 長跑
npm audit                # 0 vulnerabilities
```

E2E 覆蓋：標題／模式畫面、三個視口零橫向溢出、連續命中建立 combo、暫停／繼續、靜音、子彈消耗、WebGL context 失去後自動復原、結果畫面同最高分寫入。

### 部署

Vercel 直接匯入此 repo 即可（Framework：Next.js，無需環境變數）。

---

## English

### About

**Temple Street Shooter 3D** is a first-person cork-gun shooting gallery inside a Hong Kong night-market diorama. The booth, lucky cats, Black & White milk tins, neon tiles, golden pineapples, firecracker cans, metal shields, lighting, sound and UI are all generated at runtime — no external models, textures, audio files or CDN calls.

### Modes

- **Time Attack (60s)** — chain hits before the clock runs out. 3 hits → ×2, 6 → ×3, 10 → **FEVER ×4**; the shelves speed up as time drains.
- **Wave Challenge** — limited corks per wave; reach the wave target score to advance. Later waves bring faster shelves, metal blockers, golden cats and AoE firecrackers.
- **Endless Chill** — unlimited corks, no timer, pure practice.

### Controls

Mouse / touch to aim, click / tap to fire. `Space` fire · `P` / `Esc` pause · `M` mute · `1` `2` `3` modes · `Enter` start. High scores are stored per mode in `localStorage`.

### Tech

Next.js 15 · React 19 · TypeScript · Tailwind CSS 4 · Three.js 0.171 · Vitest · Playwright.

Every mesh is built from a small set of shared geometries with a procedural Canvas texture kit (signboards, awning stripes, milk-tin labels, neon type, city facades, posters, score popups) and Web Audio synthesis for the airgun, tin clink, ceramic chime, feve chord and UI. Object pools cover corks, sparks, popups and impact rings; `webglcontextlost` / `webglcontextrestored` rebuild the world without losing the run. Three responsive rigs (desktop, tablet, phone portrait) reframe the booth and target density.

### Develop & test

```bash
npm install
npm run dev
npm run lint && npx tsc --noEmit && npm run test && npm run build
npm run test:e2e
npx playwright test e2e/stability.spec.ts
```

### License

MIT © 2026 Jacky

---

*所有商標名稱（黑白淡奶等）只作懷舊場景點綴，本作與相關品牌無關。*
