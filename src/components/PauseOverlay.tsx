"use client";

import type { HudState } from "@/lib/game/types";
import { MODE_LABELS } from "@/lib/game/constants";
import { HomeIcon, PlayIcon, RestartIcon, TrophyIcon } from "./icons";

interface PauseOverlayProps {
  hud: HudState;
  onResume: () => void;
  onRestart: () => void;
  onQuit: () => void;
  onFinish: () => void;
}

export default function PauseOverlay({ hud, onResume, onRestart, onQuit, onFinish }: PauseOverlayProps) {
  return (
    <div
      className="absolute inset-0 z-40 flex items-center justify-center bg-[#05030799] px-4 backdrop-blur-md"
      data-testid="pause-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="遊戲暫停"
    >
      <div className="screen-fade w-full max-w-sm overflow-hidden rounded-2xl border border-gold/25 bg-[#0d080a]/95 shadow-[0_40px_90px_-30px_rgba(0,0,0,1)]">
        <div className="h-1 w-full bg-gradient-to-r from-transparent via-gold/80 to-transparent" />
        <div className="px-6 pb-6 pt-5">
          <div className="text-center">
            <div className="text-[10px] font-bold tracking-[0.4em] text-gold/60">PAUSED</div>
            <h2 className="gold-text mt-1 text-3xl font-bold tracking-[0.14em]">暫停</h2>
            <p className="mt-1.5 text-[11px] text-[#e8d3ae]/55">
              {MODE_LABELS[hud.mode].zh} · {MODE_LABELS[hud.mode].en}
            </p>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-2">
            <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
              <div className="text-[9px] tracking-[0.28em] text-gold/50">SCORE</div>
              <div className="font-num mt-0.5 text-xl text-gold-soft">{hud.score.toLocaleString("en-US")}</div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
              <div className="flex items-center gap-1 text-[9px] tracking-[0.28em] text-gold/50">
                <TrophyIcon className="h-3 w-3" /> BEST
              </div>
              <div className="font-num mt-0.5 text-xl text-gold-soft/80">{hud.best.toLocaleString("en-US")}</div>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-2">
            <button
              type="button"
              onClick={onResume}
              className="btn-primary flex items-center justify-center gap-2 rounded-full py-3 text-sm font-bold tracking-[0.1em]"
              data-testid="resume-button"
            >
              <PlayIcon className="h-3.5 w-3.5" /> 繼續遊戲
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onRestart}
                className="btn-ghost flex items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-bold"
                data-testid="restart-button"
              >
                <RestartIcon className="h-3.5 w-3.5" /> 重新開始
              </button>
              <button
                type="button"
                onClick={onQuit}
                className="btn-ghost flex items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-bold"
                data-testid="quit-button"
              >
                <HomeIcon className="h-3.5 w-3.5" /> 返回標題
              </button>
            </div>
            {hud.mode === "endless" && (
              <button
                type="button"
                onClick={onFinish}
                className="text-[11px] text-[#e8d3ae]/45 underline-offset-2 hover:text-gold hover:underline"
                data-testid="finish-button"
              >
                結束今次練習，睇成績
              </button>
            )}
          </div>

          <p className="mt-4 text-center text-[9px] tracking-wide text-[#e8d3ae]/30">
            按 P 或 Esc 繼續 · Space 發射 · M 靜音
          </p>
        </div>
      </div>
    </div>
  );
}
