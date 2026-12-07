"use client";

import type { RunSummary } from "@/lib/game/types";
import { MODE_LABELS } from "@/lib/game/constants";
import { HomeIcon, RestartIcon, TargetIcon, TrophyIcon } from "./icons";

interface ResultScreenProps {
  summary: RunSummary;
  onRetry: () => void;
  onQuit: () => void;
}

export default function ResultScreen({ summary, onRetry, onQuit }: ResultScreenProps) {
  const accuracy = summary.shots > 0 ? Math.round((summary.hits / summary.shots) * 100) : 0;
  const title =
    summary.isNewBest
      ? "新紀錄！"
      : summary.mode === "time"
        ? "時間到！"
        : summary.mode === "wave"
          ? "子彈用完！"
          : "練習完成";

  return (
    <div
      className="absolute inset-0 z-40 flex items-center justify-center overflow-y-auto bg-[#050307b8] px-4 py-6 backdrop-blur-md"
      data-testid="result-screen"
      role="dialog"
      aria-modal="true"
      aria-label="遊戲結果"
    >
      <div className="screen-fade relative w-full max-w-md overflow-hidden rounded-2xl border border-gold/25 bg-[#0d080a]/95 shadow-[0_50px_110px_-30px_rgba(0,0,0,1)]">
        <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-gold to-transparent" />
        {summary.isNewBest && (
          <div className="trophy-shine pointer-events-none absolute inset-x-0 top-0 h-24" aria-hidden />
        )}

        <div className="px-6 pb-6 pt-6 sm:px-7">
          <div className="text-center">
            <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-full border border-gold/40 bg-gold/10 text-gold">
              <TrophyIcon className="h-5 w-5" />
            </div>
            <div className="text-[10px] font-bold tracking-[0.4em] text-gold/60">
              {MODE_LABELS[summary.mode].en}
            </div>
            <h2 className="gold-text mt-1 text-[32px] font-bold leading-tight tracking-[0.08em] sm:text-4xl">
              {title}
            </h2>
            <p className="mt-1 text-[11px] text-[#e8d3ae]/55">
              {MODE_LABELS[summary.mode].zh} · 第 {summary.wave} 關
            </p>
          </div>

          <div className="mt-5 rounded-2xl border border-gold/20 bg-gradient-to-b from-gold/[0.08] to-transparent px-4 py-4 text-center">
            <div className="text-[9px] font-bold tracking-[0.38em] text-gold/55">FINAL SCORE</div>
            <div className="font-num gold-text mt-1 text-[46px] leading-none sm:text-[56px]" data-testid="final-score">
              {summary.score.toLocaleString("en-US")}
            </div>
            <div className="mt-2 flex items-center justify-center gap-1.5 text-[11px] text-gold-soft/65">
              <TrophyIcon className="h-3.5 w-3.5 text-gold/70" />
              最高分 <span className="font-num text-gold-soft">{summary.best.toLocaleString("en-US")}</span>
              {summary.isNewBest && (
                <span className="ml-1 rounded-full border border-gold/50 bg-gold/15 px-2 py-0.5 text-[9px] font-bold tracking-[0.16em] text-gold">
                  NEW BEST
                </span>
              )}
            </div>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2">
            <div className="rounded-xl border border-white/10 bg-white/[0.035] px-2 py-2.5 text-center">
              <div className="flex items-center justify-center gap-1 text-[9px] tracking-[0.2em] text-gold/45">
                <TargetIcon className="h-3 w-3" /> 命中
              </div>
              <div className="font-num mt-1 text-lg text-[#f3e4c4]">{summary.hits}</div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.035] px-2 py-2.5 text-center">
              <div className="text-[9px] tracking-[0.2em] text-gold/45">命中率</div>
              <div className="font-num mt-1 text-lg text-[#f3e4c4]">{accuracy}%</div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.035] px-2 py-2.5 text-center">
              <div className="text-[9px] tracking-[0.2em] text-gold/45">最高連擊</div>
              <div className="font-num mt-1 text-lg text-[#f3e4c4]">×{summary.maxStreak}</div>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-2">
            <button
              type="button"
              onClick={onRetry}
              className="btn-primary flex items-center justify-center gap-2 rounded-full py-3 text-sm font-bold tracking-[0.12em]"
              data-testid="retry-button"
            >
              <RestartIcon className="h-4 w-4" /> 再玩一次
            </button>
            <button
              type="button"
              onClick={onQuit}
              className="btn-ghost flex items-center justify-center gap-2 rounded-full py-2.5 text-xs font-bold tracking-[0.08em]"
              data-testid="result-quit-button"
            >
              <HomeIcon className="h-3.5 w-3.5" /> 返回標題 · 換模式
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
