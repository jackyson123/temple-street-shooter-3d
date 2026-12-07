import * as THREE from "three";

const textureCache = new Map<string, THREE.CanvasTexture>();

let fontsPromise: Promise<void> | null = null;

/** Load the bundled Noto Sans HK faces so canvas textures never render tofu. */
export function ensureFonts(): Promise<void> {
  if (typeof document === "undefined") return Promise.resolve();
  if (fontsPromise) return fontsPromise;
  fontsPromise = (async () => {
    const faces: Array<[string, string, string, string?]> = [
      ["400", "/fonts/noto-sans-hk-chinese-hongkong-400-normal.woff2", "U+2E80-2FFF, U+3000-303F, U+3400-4DBF, U+4E00-9FFF, U+F900-FAFF, U+FF00-FFEF"],
      ["700", "/fonts/noto-sans-hk-chinese-hongkong-700-normal.woff2", "U+2E80-2FFF, U+3000-303F, U+3400-4DBF, U+4E00-9FFF, U+F900-FAFF, U+FF00-FFEF"],
      ["400", "/fonts/noto-sans-hk-latin-400-normal.woff2", "U+0000-00FF"],
      ["700", "/fonts/noto-sans-hk-latin-700-normal.woff2", "U+0000-00FF"],
    ];
    try {
      for (const [weight, url, unicodeRange] of faces) {
        const face = new FontFace("Noto Sans HK", `url(${url})`, {
          weight,
          style: "normal",
          unicodeRange,
        });
        await face.load();
        document.fonts.add(face);
      }
      await document.fonts.ready;
    } catch {
      // Falling back to a system CJK face still renders readable textures.
    }
  })();
  return fontsPromise;
}

function canvasOf(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function toTexture(
  canvas: HTMLCanvasElement,
  options: { repeat?: [number, number]; wrap?: boolean; nearest?: boolean } = {},
): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  if (options.wrap ?? options.repeat) {
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
  }
  if (options.repeat) texture.repeat.set(options.repeat[0], options.repeat[1]);
  if (options.nearest) {
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.LinearFilter;
  }
  texture.needsUpdate = true;
  return texture;
}

function cached(key: string, make: () => THREE.CanvasTexture): THREE.CanvasTexture {
  const hit = textureCache.get(key);
  if (hit) return hit;
  const made = make();
  textureCache.set(key, made);
  return made;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function text(
  ctx: CanvasRenderingContext2D,
  value: string,
  x: number,
  y: number,
  font: string,
  color: string,
  options: { align?: CanvasTextAlign; baseline?: CanvasTextBaseline; spacing?: number } = {},
): void {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = options.align ?? "center";
  ctx.textBaseline = options.baseline ?? "middle";
  if (options.spacing && "letterSpacing" in ctx) {
    (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${options.spacing}px`;
  }
  ctx.fillText(value, x, y);
  if (options.spacing && "letterSpacing" in ctx) {
    (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "0px";
  }
}

function noise(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  amount: number,
  alpha: number,
  seed = 1,
): void {
  let s = seed;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  ctx.save();
  for (let i = 0; i < amount; i += 1) {
    const x = rnd() * width;
    const y = rnd() * height;
    const a = alpha * rnd();
    ctx.fillStyle = rnd() > 0.5 ? `rgba(255,236,196,${a})` : `rgba(20,8,0,${a})`;
    ctx.fillRect(x, y, 1 + rnd() * 2, 1 + rnd() * 2);
  }
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* Booth sign                                                          */
/* ------------------------------------------------------------------ */

export function signTexture(): THREE.CanvasTexture {
  return cached("sign", () => {
    const w = 1400;
    const h = 320;
    const canvas = canvasOf(w, h);
    const ctx = canvas.getContext("2d")!;
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#efe2c2");
    grad.addColorStop(0.55, "#e3d2ab");
    grad.addColorStop(1, "#cdb98d");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    noise(ctx, w, h, 900, 0.16);

    ctx.strokeStyle = "#7d241a";
    ctx.lineWidth = 10;
    ctx.strokeRect(16, 16, w - 32, h - 32);
    ctx.strokeStyle = "rgba(125,36,26,0.55)";
    ctx.lineWidth = 3;
    ctx.strokeRect(34, 34, w - 68, h - 68);

    // Worn edges.
    const edge = ctx.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, w * 0.62);
    edge.addColorStop(0, "rgba(60,30,10,0)");
    edge.addColorStop(1, "rgba(60,30,10,0.35)");
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, w, h);

    text(ctx, "廟街夜市射擊場", w / 2, 128, '700 128px "Noto Sans HK", "WenQuanYi Zen Hei", serif', "#8e1d14", {
      spacing: 10,
    });
    ctx.save();
    ctx.globalAlpha = 0.35;
    text(ctx, "廟街夜市射擊場", w / 2 + 3, 132, '700 128px "Noto Sans HK", "WenQuanYi Zen Hei", serif', "#4a0d08", {
      spacing: 10,
    });
    ctx.restore();
    text(ctx, "TEMPLE STREET SHOOTING GALLERY", w / 2, 240, '700 44px "Noto Sans HK", sans-serif', "#6f2a1a", {
      spacing: 8,
    });

    ctx.fillStyle = "#8e1d14";
    for (const x of [w / 2 - 470, w / 2 + 470]) {
      ctx.save();
      ctx.translate(x, 240);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-9, -9, 18, 18);
      ctx.restore();
    }
    return toTexture(canvas);
  });
}

export function shopShutterTexture(): THREE.CanvasTexture {
  return cached("shutter", () => {
    const w = 512;
    const h = 512;
    const canvas = canvasOf(w, h);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#2a2724";
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 18) {
      ctx.fillStyle = y % 36 === 0 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.18)";
      ctx.fillRect(0, y, w, 9);
    }
    noise(ctx, w, h, 500, 0.08, 7);
    return toTexture(canvas, { repeat: [2, 1], wrap: true });
  });
}

/* ------------------------------------------------------------------ */
/* Awning + wood                                                       */
/* ------------------------------------------------------------------ */

const AWNING_COLORS = ["#a92530", "#e6ddc8", "#274a8d", "#a92530", "#e6ddc8", "#274a8d"];

export function awningStripeTexture(index: number): THREE.CanvasTexture {
  const key = `awning-${index % AWNING_COLORS.length}`;
  return cached(key, () => {
    const w = 128;
    const h = 256;
    const canvas = canvasOf(w, h);
    const ctx = canvas.getContext("2d")!;
    const base = AWNING_COLORS[index % AWNING_COLORS.length];
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.fillRect(w * 0.46, 0, w * 0.08, h);
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.fillRect(0, 0, w * 0.1, h);
    const shade = ctx.createLinearGradient(0, 0, 0, h);
    shade.addColorStop(0, "rgba(255,230,180,0.18)");
    shade.addColorStop(0.45, "rgba(0,0,0,0)");
    shade.addColorStop(1, "rgba(0,0,0,0.35)");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, w, h);
    noise(ctx, w, h, 200, 0.08, index + 3);
    return toTexture(canvas);
  });
}

export function woodTexture(): THREE.CanvasTexture {
  return cached("wood", () => {
    const w = 512;
    const h = 512;
    const canvas = canvasOf(w, h);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#4a2c18";
    ctx.fillRect(0, 0, w, h);
    let seed = 5;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    for (let i = 0; i < 160; i += 1) {
      const y = rnd() * h;
      ctx.strokeStyle = `rgba(${30 + rnd() * 40},${16 + rnd() * 22},${8 + rnd() * 14},${0.18 + rnd() * 0.3})`;
      ctx.lineWidth = 0.6 + rnd() * 2.4;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= w; x += 24) {
        ctx.lineTo(x, y + Math.sin((x / w) * Math.PI * 2 + i) * (1 + rnd() * 3));
      }
      ctx.stroke();
    }
    const glow = ctx.createLinearGradient(0, 0, 0, h);
    glow.addColorStop(0, "rgba(255,180,90,0.16)");
    glow.addColorStop(1, "rgba(0,0,0,0.25)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
    return toTexture(canvas, { repeat: [1, 1], wrap: true });
  });
}

export function darkPlankTexture(): THREE.CanvasTexture {
  return cached("planks", () => {
    const w = 512;
    const h = 512;
    const canvas = canvasOf(w, h);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#241512";
    ctx.fillRect(0, 0, w, h);
    const plankH = 64;
    for (let i = 0; i < h / plankH; i += 1) {
      const tint = 18 + ((i * 37) % 30);
      ctx.fillStyle = `rgb(${tint + 22},${tint + 8},${tint})`;
      ctx.fillRect(0, i * plankH + 2, w, plankH - 4);
      ctx.fillStyle = "rgba(0,0,0,0.5)";
      ctx.fillRect(0, i * plankH, w, 3);
      for (let k = 0; k < 18; k += 1) {
        ctx.fillStyle = `rgba(10,4,2,${0.05 + ((k * 13) % 10) / 60})`;
        ctx.fillRect((k * 71 + i * 29) % w, i * plankH + (k * 17) % plankH, 60 + ((k * 23) % 90), 1);
      }
    }
    return toTexture(canvas, { repeat: [3, 1], wrap: true });
  });
}

/* ------------------------------------------------------------------ */
/* Neon text                                                           */
/* ------------------------------------------------------------------ */

function neonText(
  ctx: CanvasRenderingContext2D,
  value: string,
  x: number,
  y: number,
  font: string,
  color: string,
  blur = 26,
  passes = 3,
): void {
  ctx.save();
  ctx.font = font;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = color;
  for (let i = 0; i < passes; i += 1) {
    ctx.shadowBlur = blur * (i + 1);
    ctx.fillStyle = color;
    ctx.fillText(value, x, y);
  }
  ctx.shadowBlur = blur;
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  ctx.fillText(value, x, y);
  ctx.restore();
}

export function neonSideTexture(): THREE.CanvasTexture {
  return cached("neon-side", () => {
    const w = 512;
    const h = 640;
    const canvas = canvasOf(w, h);
    const ctx = canvas.getContext("2d")!;
    ctx.clearRect(0, 0, w, h);
    const panel = ctx.createLinearGradient(0, 0, 0, h);
    panel.addColorStop(0, "rgba(12,22,28,0.9)");
    panel.addColorStop(1, "rgba(6,12,16,0.9)");
    ctx.fillStyle = panel;
    roundRect(ctx, 18, 18, w - 36, h - 36, 26);
    ctx.fill();
    ctx.strokeStyle = "rgba(95,230,255,0.85)";
    ctx.lineWidth = 8;
    ctx.shadowColor = "#5fe6ff";
    ctx.shadowBlur = 30;
    roundRect(ctx, 30, 30, w - 60, h - 60, 20);
    ctx.stroke();
    ctx.shadowBlur = 0;
    neonText(ctx, "廟", w / 2, 190, '700 190px "Noto Sans HK", sans-serif', "#ff3b30", 30);
    neonText(ctx, "街", w / 2, 380, '700 190px "Noto Sans HK", sans-serif', "#ff3b30", 30);
    neonText(ctx, "Temple", w / 2, 500, '700 58px "Noto Sans HK", sans-serif', "#5fe6ff", 18, 2);
    neonText(ctx, "Street", w / 2, 560, '700 58px "Noto Sans HK", sans-serif', "#5fe6ff", 18, 2);
    return toTexture(canvas);
  });
}

const NEON_COLORS: Record<string, string> = {
  香港: "#4fe3ff",
  奶茶: "#ff77c8",
  好運: "#ffd34d",
  發財: "#5cff9d",
  開心: "#ff9d4d",
  平安: "#8fb4ff",
};

export function neonWordColor(word: string): string {
  return NEON_COLORS[word] ?? "#4fe3ff";
}

export function neonTileTexture(word: string): THREE.CanvasTexture {
  return cached(`neon-tile-${word}`, () => {
    const size = 512;
    const canvas = canvasOf(size, size);
    const ctx = canvas.getContext("2d")!;
    ctx.clearRect(0, 0, size, size);
    const color = neonWordColor(word);
    ctx.fillStyle = "rgba(8,10,14,0.94)";
    roundRect(ctx, 26, 26, size - 52, size - 52, 44);
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 10;
    ctx.shadowColor = color;
    ctx.shadowBlur = 34;
    roundRect(ctx, 40, 40, size - 80, size - 80, 34);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.lineWidth = 3;
    roundRect(ctx, 58, 58, size - 116, size - 116, 26);
    ctx.stroke();
    neonText(ctx, word, size / 2, size / 2, '700 178px "Noto Sans HK", sans-serif', color, 32);
    return toTexture(canvas);
  });
}

export function neonSignBoardTexture(): THREE.CanvasTexture {
  return cached("neon-signboard", () => {
    const w = 1024;
    const h = 512;
    const canvas = canvasOf(w, h);
    const ctx = canvas.getContext("2d")!;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "rgba(10,8,10,0.92)";
    roundRect(ctx, 12, 12, w - 24, h - 24, 36);
    ctx.fill();
    ctx.strokeStyle = "#ff3b30";
    ctx.lineWidth = 12;
    ctx.shadowColor = "#ff3b30";
    ctx.shadowBlur = 36;
    roundRect(ctx, 28, 28, w - 56, h - 56, 30);
    ctx.stroke();
    ctx.shadowBlur = 0;
    neonText(ctx, "夜 市 大 獎", w / 2, 160, '700 128px "Noto Sans HK", sans-serif', "#ffd34d", 28);
    neonText(ctx, "百發百中", w / 2, 300, '700 116px "Noto Sans HK", sans-serif', "#4fe3ff", 26);
    neonText(ctx, "WIN A PRIZE", w / 2, 420, '700 54px "Noto Sans HK", sans-serif', "#ff77c8", 18, 2);
    return toTexture(canvas);
  });
}

/* ------------------------------------------------------------------ */
/* Painted boards                                                      */
/* ------------------------------------------------------------------ */

export function priceBoardTexture(): THREE.CanvasTexture {
  return cached("price-board", () => {
    const w = 512;
    const h = 640;
    const canvas = canvasOf(w, h);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#e6d7b2";
    ctx.fillRect(0, 0, w, h);
    noise(ctx, w, h, 500, 0.2, 11);
    ctx.strokeStyle = "#a32118";
    ctx.lineWidth = 8;
    ctx.strokeRect(18, 18, w - 36, h - 36);
    text(ctx, "50", w / 2, 150, '700 210px "Noto Sans HK", sans-serif', "#b3231a");
    text(ctx, "發", w / 2, 300, '700 130px "Noto Sans HK", sans-serif', "#b3231a");
    ctx.fillStyle = "#b3231a";
    ctx.fillRect(80, 372, w - 160, 6);
    text(ctx, "$30", w / 2, 470, '700 150px "Noto Sans HK", sans-serif', "#22372a");
    text(ctx, "50 SHOTS", w / 2, 570, '700 54px "Noto Sans HK", sans-serif', "#22372a", { spacing: 4 });
    return toTexture(canvas);
  });
}

export function prizeBannerTexture(): THREE.CanvasTexture {
  return cached("prize-banner", () => {
    const w = 384;
    const h = 900;
    const canvas = canvasOf(w, h);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#efe3c4";
    ctx.fillRect(0, 0, w, h);
    noise(ctx, w, h, 500, 0.18, 19);
    ctx.strokeStyle = "#9c2218";
    ctx.lineWidth = 7;
    ctx.strokeRect(14, 14, w - 28, h - 28);
    const chars = ["百", "發", "百", "中"];
    chars.forEach((char, i) => {
      text(ctx, char, w / 2, 120 + i * 170, '700 138px "Noto Sans HK", sans-serif', "#9c2218");
    });
    text(ctx, "大獎等你", w / 2, 800, '700 56px "Noto Sans HK", sans-serif', "#4a2c18");
    return toTexture(canvas);
  });
}

export function cautionTexture(): THREE.CanvasTexture {
  return cached("caution", () => {
    const w = 420;
    const h = 300;
    const canvas = canvasOf(w, h);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#e5d5ad";
    ctx.fillRect(0, 0, w, h);
    noise(ctx, w, h, 240, 0.2, 23);
    ctx.strokeStyle = "#5b3a1e";
    ctx.lineWidth = 6;
    ctx.strokeRect(12, 12, w - 24, h - 24);
    text(ctx, "小心漫手", w / 2, 120, '700 92px "Noto Sans HK", sans-serif', "#5b3a1e");
    text(ctx, "CAUTION", w / 2, 220, '700 46px "Noto Sans HK", sans-serif', "#8a5a2b", { spacing: 6 });
    return toTexture(canvas);
  });
}

export function tinLabelTexture(): THREE.CanvasTexture {
  return cached("tin-label", () => {
    const w = 1024;
    const h = 512;
    const canvas = canvasOf(w, h);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#efe4c8";
    ctx.fillRect(0, 0, w, h);
    for (const cx of [w * 0.25]) {
      ctx.save();
      ctx.translate(cx, 0);
      ctx.strokeStyle = "#b3231a";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(-190, 54);
      ctx.lineTo(190, 54);
      ctx.stroke();
      ctx.scale(1.9, 1);
      text(ctx, "黑白淡奶", 0, 118, '700 74px "Noto Sans HK", sans-serif', "#b3231a", {
        spacing: 2,
      });
      text(ctx, "BLACK & WHITE", 0, 205, '700 42px "Noto Sans HK", sans-serif', "#231f1c", {
        spacing: 3,
      });
      text(ctx, "MILK", 0, 265, '700 46px "Noto Sans HK", sans-serif', "#b3231a", { spacing: 8 });
      // Little cow mark.
      ctx.fillStyle = "#231f1c";
      ctx.beginPath();
      ctx.ellipse(0, 380, 96, 46, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#efe4c8";
      ctx.beginPath();
      ctx.ellipse(-34, 374, 22, 16, 0.2, 0, Math.PI * 2);
      ctx.ellipse(30, 392, 18, 12, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#231f1c";
      ctx.beginPath();
      ctx.ellipse(86, 352, 30, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(-60, 410, 10, 40);
      ctx.fillRect(20, 410, 10, 40);
      ctx.restore();
    }
    ctx.fillStyle = "#b3231a";
    ctx.fillRect(0, 20, w, 6);
    ctx.fillRect(0, h - 26, w, 6);
    return toTexture(canvas);
  });
}

/* ------------------------------------------------------------------ */
/* Background city                                                     */
/* ------------------------------------------------------------------ */

export function skyTexture(): THREE.CanvasTexture {
  return cached("sky", () => {
    const w = 512;
    const h = 512;
    const canvas = canvasOf(w, h);
    const ctx = canvas.getContext("2d")!;
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#05070f");
    grad.addColorStop(0.45, "#0b1020");
    grad.addColorStop(0.72, "#251827");
    grad.addColorStop(0.9, "#5c2f28");
    grad.addColorStop(1, "#7a3a26");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    const haze = ctx.createRadialGradient(w * 0.55, h * 0.86, 10, w * 0.55, h * 0.86, w * 0.6);
    haze.addColorStop(0, "rgba(255,168,92,0.42)");
    haze.addColorStop(0.5, "rgba(190,90,60,0.14)");
    haze.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = haze;
    ctx.fillRect(0, 0, w, h);
    return toTexture(canvas);
  });
}

export function buildingTexture(seed: number, lit = true): THREE.CanvasTexture {
  return cached(`building-${seed}-${lit ? 1 : 0}`, () => {
    const w = 256;
    const h = 512;
    const canvas = canvasOf(w, h);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#0b0d14";
    ctx.fillRect(0, 0, w, h);
    let s = seed * 7919 + 13;
    const rnd = () => {
      s = (s * 16807) % 2147483647;
      return s / 2147483647;
    };
    const cols = 5;
    const rows = 14;
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const x = 14 + c * 48;
        const y = 14 + r * 35;
        const on = lit && rnd() > 0.42;
        if (!on) continue;
        const warm = rnd() > 0.28;
        ctx.fillStyle = warm
          ? `rgba(255,${180 + Math.floor(rnd() * 50)},${90 + Math.floor(rnd() * 70)},${0.5 + rnd() * 0.45})`
          : `rgba(140,220,255,${0.4 + rnd() * 0.45})`;
        ctx.fillRect(x, y, 26, 18);
        ctx.fillStyle = "rgba(0,0,0,0.25)";
        ctx.fillRect(x, y + 9, 26, 3);
      }
    }
    // Air conditioner boxes and pipes.
    for (let i = 0; i < 26; i += 1) {
      ctx.fillStyle = "rgba(120,120,125,0.35)";
      ctx.fillRect(rnd() * w, rnd() * h, 8 + rnd() * 8, 6 + rnd() * 5);
    }
    const grime = ctx.createLinearGradient(0, 0, 0, h);
    grime.addColorStop(0, "rgba(0,0,0,0.4)");
    grime.addColorStop(0.6, "rgba(0,0,0,0.05)");
    grime.addColorStop(1, "rgba(0,0,0,0.55)");
    ctx.fillStyle = grime;
    ctx.fillRect(0, 0, w, h);
    return toTexture(canvas);
  });
}

export function posterTexture(index: number): THREE.CanvasTexture {
  return cached(`poster-${index}`, () => {
    const w = 360;
    const h = 512;
    const canvas = canvasOf(w, h);
    const ctx = canvas.getContext("2d")!;
    const palettes = [
      { bg: "#a51f17", ink: "#f6e2b4", trim: "#f0b93f", word: "大獎" },
      { bg: "#123c4a", ink: "#f3e6c8", trim: "#5fe6ff", word: "勁歌" },
      { bg: "#1d3a22", ink: "#f3e6c8", trim: "#ffd166", word: "夜市" },
    ];
    const palette = palettes[index % palettes.length];
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = palette.trim;
    ctx.lineWidth = 8;
    ctx.strokeRect(16, 16, w - 32, h - 32);
    ctx.strokeStyle = "rgba(255,255,255,0.25)";
    ctx.lineWidth = 2;
    ctx.strokeRect(30, 30, w - 60, h - 60);
    text(ctx, palette.word, w / 2, 150, '700 104px "Noto Sans HK", sans-serif', palette.trim, { spacing: 8 });
    ctx.fillStyle = palette.trim;
    ctx.beginPath();
    ctx.arc(w / 2, 300, 86, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = palette.bg;
    ctx.beginPath();
    ctx.arc(w / 2, 300, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = palette.ink;
    ctx.font = '700 44px "Noto Sans HK", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText("50", w / 2, 316);
    ctx.fillStyle = palette.trim;
    ctx.font = '700 40px "Noto Sans HK", sans-serif';
    ctx.fillText("$30", w / 2, 430);
    noise(ctx, w, h, 320, 0.16, index + 31);
    return toTexture(canvas);
  });
}

export function backGlowTexture(): THREE.CanvasTexture {
  return cached("back-glow", () => {
    const w = 512;
    const h = 512;
    const canvas = canvasOf(w, h);
    const ctx = canvas.getContext("2d")!;
    ctx.clearRect(0, 0, w, h);
    const glow = ctx.createRadialGradient(w / 2, h * 0.46, 20, w / 2, h * 0.46, w * 0.62);
    glow.addColorStop(0, "rgba(255,186,110,0.55)");
    glow.addColorStop(0.42, "rgba(214,120,58,0.22)");
    glow.addColorStop(0.75, "rgba(90,34,20,0.14)");
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
    const top = ctx.createLinearGradient(0, 0, 0, h);
    top.addColorStop(0, "rgba(8,4,6,0.55)");
    top.addColorStop(0.3, "rgba(8,4,6,0)");
    top.addColorStop(1, "rgba(8,4,6,0.45)");
    ctx.fillStyle = top;
    ctx.fillRect(0, 0, w, h);
    return toTexture(canvas);
  });
}

export function priceTagTexture(): THREE.CanvasTexture {
  return cached("price-tag", () => {
    const w = 256;
    const h = 160;
    const canvas = canvasOf(w, h);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#f2e3bd";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#9c2218";
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    text(ctx, "50發", w / 2, 52, '700 50px "Noto Sans HK", sans-serif', "#9c2218");
    text(ctx, "$30", w / 2, 112, '700 56px "Noto Sans HK", sans-serif', "#1f3a2b");
    return toTexture(canvas);
  });
}

export function pineappleTexture(): THREE.CanvasTexture {
  return cached("pineapple", () => {
    const size = 256;
    const canvas = canvasOf(size, size);
    const ctx = canvas.getContext("2d")!;
    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, "#e0a63c");
    grad.addColorStop(0.5, "#c9852a");
    grad.addColorStop(1, "#a3641c");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = "rgba(90,48,8,0.6)";
    ctx.lineWidth = 3;
    for (let i = -size; i < size * 2; i += 26) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + size * 0.55, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(i, size);
      ctx.lineTo(i + size * 0.55, 0);
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(255,230,150,0.5)";
    for (let i = 0; i < 60; i += 1) {
      ctx.beginPath();
      ctx.arc((i * 47) % size, (i * 83) % size, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    return toTexture(canvas);
  });
}

export function hazardTexture(): THREE.CanvasTexture {
  return cached("hazard", () => {
    const w = 256;
    const h = 64;
    const canvas = canvasOf(w, h);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#d9c26a";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#1a1a1a";
    for (let x = -h; x < w + h; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, h);
      ctx.lineTo(x + 20, h);
      ctx.lineTo(x + 20 + h, 0);
      ctx.lineTo(x + h, 0);
      ctx.closePath();
      ctx.fill();
    }
    return toTexture(canvas, { repeat: [2, 1], wrap: true });
  });
}

/* ------------------------------------------------------------------ */
/* Particles                                                           */
/* ------------------------------------------------------------------ */

export function glowSpriteTexture(): THREE.CanvasTexture {
  return cached("glow-sprite", () => {
    const size = 128;
    const canvas = canvasOf(size, size);
    const ctx = canvas.getContext("2d")!;
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(0.25, "rgba(255,255,255,0.72)");
    grad.addColorStop(0.6, "rgba(255,255,255,0.16)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    return toTexture(canvas);
  });
}

export function sparkTexture(): THREE.CanvasTexture {
  return cached("spark", () => {
    const size = 64;
    const canvas = canvasOf(size, size);
    const ctx = canvas.getContext("2d")!;
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(0.4, "rgba(255,235,190,0.9)");
    grad.addColorStop(1, "rgba(255,200,120,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    return toTexture(canvas);
  });
}

export function scorePopupTexture(points: number, variant: "gold" | "cyan" | "red" = "gold"): THREE.CanvasTexture {
  return cached(`popup-${points}-${variant}`, () => {
    const w = 512;
    const h = 256;
    const canvas = canvasOf(w, h);
    const ctx = canvas.getContext("2d")!;
    ctx.clearRect(0, 0, w, h);
    const color = variant === "cyan" ? "#8ff4ff" : variant === "red" ? "#ff5a4e" : "#ffd86b";
    const outline = variant === "cyan" ? "#0d4350" : variant === "red" ? "#4a0d08" : "#3a2405";
    const label = `+${points}`;
    ctx.font = '900 118px "Noto Sans HK", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineWidth = 18;
    ctx.strokeStyle = outline;
    ctx.strokeText(label, w / 2, h / 2);
    ctx.fillStyle = color;
    ctx.fillText(label, w / 2, h / 2);
    ctx.font = '700 34px "Noto Sans HK", sans-serif';
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.fillText("HIT", w / 2, h / 2 - 82);
    return toTexture(canvas);
  });
}

export function awardTexture(label: string, sub: string): THREE.CanvasTexture {
  return cached(`award-${label}-${sub}`, () => {
    const w = 512;
    const h = 256;
    const canvas = canvasOf(w, h);
    const ctx = canvas.getContext("2d")!;
    ctx.clearRect(0, 0, w, h);
    ctx.font = '900 96px "Noto Sans HK", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineWidth = 16;
    ctx.strokeStyle = "#3a2405";
    ctx.strokeText(label, w / 2, 96);
    ctx.fillStyle = "#ffd86b";
    ctx.fillText(label, w / 2, 96);
    text(ctx, sub, w / 2, 186, '700 42px "Noto Sans HK", sans-serif', "#ffe9b0", { spacing: 3 });
    return toTexture(canvas);
  });
}

export function iconTexture(kind: string): THREE.CanvasTexture {
  return cached(`icon-${kind}`, () => {
    const size = 128;
    const canvas = canvasOf(size, size);
    const ctx = canvas.getContext("2d")!;
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = "rgba(255,210,120,0.95)";
    ctx.font = '700 96px "Noto Sans HK", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(kind, size / 2, size / 2);
    return toTexture(canvas);
  });
}

/** Frees every cached texture. Called when the scene is torn down for good. */
export function disposeTextureCache(): void {
  for (const texture of textureCache.values()) texture.dispose();
  textureCache.clear();
}
