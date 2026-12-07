"use client";

import type { HudState } from "@/lib/game/types";
import { MODE_LABELS } from "@/lib/game/constants";
import {
  BulletIcon,
  ClockIcon,
  FlameIcon,
  InfinityIcon,
  TargetIcon,
} from "./icons";

interface HudProps {
  hud: HudState;
}

function comboText(hud: HudState): string {
  if (hud.fever) return "FEVER";
  if (hud.multiplier > 1) return `×${hud.multiplier}`;
  return "";
}

export default function Hud({ hud }: HudProps) {
  const label = MODE_LABELS[hud.mode];
  const seconds = Math.ceil(hud.timeLeft);
  const lowTime = hud.mode === "time" && seconds <= 10;
  const combo = comboText(hud);
  const progress =
    hud.mode === "wave" && hud.waveTarget > 0
      ? Math.min(1, hud.waveScore / hud.waveTarget)
      : 0;

  return (
    <div className="pointer-events-none absolute inset-0 z-20 select-none" data-testid="hud">
      <div className="flex items-start justify-between gap-2 p-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:p-5">
        <div className="flex flex-col gap-2">
          <div className="hud-glass inline-flex items-center gap-2 rounded-full px-3 py-1.5 sm:px-4 sm:py-2">
            <TargetIcon className="h-4 w-4 text-gold" aria-hidden />
            <span className="text-[11px] font-bold tracking-[0.14em] text-gold-soft sm:text-xs">
              {label.zh}
            </span>
            <span className="hidden text-[10px] tracking-[0.2em] text-gold/55 sm:inline">
              {label.en}
            </span>
          </div>

          {hud.mode === "wave" && (
            <div className="hud-glass w-[164px] rounded-xl px-3 py-2 sm:w-[214px]" data-testid="wave-panel">
              <div className="flex items-baseline justify-between">
                <span className="text-[10px] tracking-[0.22em] text-gold/70">WAVE</span>
                <span className="font-num text-sm text-gold-soft">
                  {hud.wave.toString().padStart(2, "0")}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#e0a02c] via-[#ffd166] to-[#fff3c8] transition-[width] duration-200"
                  style={{ width: `${Math.round(progress * 100)}%` }}
                  data-testid="wave-progress"
                />
              </div>
              <div className="mt-1 flex justify-between text-[10px] text-gold/60">
                <span className="font-num">{hud.waveScore}</span>
                <span className="font-num">{hud.waveTarget}</span>
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-col items-end gap-2">
          <div className="hud-glass w-[150px] rounded-2xl px-3 py-2.5 sm:w-[212px] sm:px-4 sm:py-3">
            <div className="flex items-center justify-between">
              <span className="text-[9px] font-bold tracking-[0.32em] text-gold/70 sm:text-[10px]">
                SCORE
              </span>
              <span className="flex h-1.5 w-1.5 rounded-full bg-[#5fe6ff] shadow-[0_0_8px_#5fe6ff]" />
            </div>
            <div
              className="font-num gold-text mt-0.5 text-[30px] leading-none sm:text-[42px]"
              data-testid="hud-score"
            >
              {hud.score.toLocaleString("en-US")}
            </div>
            <div className="hairline-gold mt-2 mb-1.5 h-px w-full opacity-70" />
            <div className="flex items-baseline justify-between">
              <span className="text-[9px] tracking-[0.26em] text-gold/55">BEST</span>
              <span className="font-num text-[13px] text-gold-soft/90 sm:text-[15px]" data-testid="hud-best">
                {hud.best > 0 ? hud.best.toLocaleString("en-US") : "—"}
              </span>
            </div>
          </div>

          <div
            className={`hud-glass flex items-center gap-2 rounded-full px-3 py-1.5 ${
              hud.mode === "time" && lowTime ? "border-[#ff6a4d]/70 text-[#ff8f74]" : "text-gold-soft"
            }`}
            data-testid="hud-metric"
          >
            {hud.mode === "time" ? (
              <ClockIcon className="h-4 w-4" aria-hidden />
            ) : hud.mode === "wave" ? (
              <BulletIcon className="h-4 w-4" aria-hidden />
            ) : (
              <InfinityIcon className="h-4 w-4" aria-hidden />
            )}
            <span className="font-num text-sm tabular-nums sm:text-base">
              {hud.mode === "time"
                ? `${seconds}s`
                : hud.mode === "wave"
                  ? `×${hud.ammo}`
                  : "∞"}
            </span>
          </div>

          {combo && (
            <div
              className={`hud-glass flex items-center gap-1.5 rounded-full px-3 py-1.5 ${
                hud.fever
                  ? "fever-pulse border-[#ff9a3d]/70 text-[#ffca6a]"
                  : hud.multiplier === 3
                    ? "border-[#ffd166]/70 text-[#ffd166]"
                    : "text-[#8ff4ff]"
              }`}
              data-testid="combo-badge"
            >
              {hud.fever ? (
                <FlameIcon className="h-4 w-4" aria-hidden />
              ) : (
                <TargetIcon className="h-3.5 w-3.5" aria-hidden />
              )}
              <span className="font-num text-sm font-bold tracking-wide">
                {hud.fever ? "FEVER ×4" : combo}
              </span>
            </div>
          )}
        </div>
      </div>

      {hud.waveBanner && (
        <div
          key={hud.bannerId}
          className={`banner-in absolute left-1/2 top-[24%] z-30 -translate-x-1/2 whitespace-nowrap rounded-full px-5 py-2 text-center text-sm font-bold tracking-[0.16em] backdrop-blur-sm sm:top-[26%] sm:px-7 sm:py-2.5 sm:text-lg ${
            hud.bannerKind === "fever"
              ? "border border-[#ffb347]/70 bg-[#3a1608]/75 text-[#ffd48a] shadow-[0_0_36px_-4px_rgba(255,150,50,0.75)]"
              : hud.bannerKind === "award"
                ? "border border-[#ffd166]/80 bg-[#3a2405]/75 text-[#ffe9ae] shadow-[0_0_40px_-6px_rgba(255,210,90,0.8)]"
                : hud.bannerKind === "blocked"
                  ? "border border-[#8fb4ff]/50 bg-[#0e1524]/75 text-[#cfe0ff]"
                  : "border border-[#5fe6ff]/45 bg-[#082229]/70 text-[#a9f2ff]"
          }`}
          data-testid="game-banner"
        >
          {hud.waveBanner}
        </div>
      )}

    </div>
  );
}
