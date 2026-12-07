"use client";

import type { BestScores } from "@/lib/game/storage";
import type { ModeInfo, ModeId } from "@/lib/game/types";
import { MODES } from "@/lib/game/types";
import { ClockIcon, InfinityIcon, LayersIcon, PlayIcon, SoundOffIcon, SoundOnIcon, TargetIcon, TrophyIcon } from "./icons";

interface TitleScreenProps {
  mode: ModeId;
  bests: BestScores;
  muted: boolean;
  ready: boolean;
  onSelect: (mode: ModeId) => void;
  onStart: () => void;
  onMute: () => void;
}

function ModeIcon({ icon, className }: { icon: ModeInfo["icon"]; className?: string }) {
  if (icon === "clock") return <ClockIcon className={className} aria-hidden />;
  if (icon === "layers") return <LayersIcon className={className} aria-hidden />;
  return <InfinityIcon className={className} aria-hidden />;
}

export default function TitleScreen({
  mode,
  bests,
  muted,
  ready,
  onSelect,
  onStart,
  onMute,
}: TitleScreenProps) {
  return (
    <div
      className="absolute inset-0 z-30 flex flex-col justify-between overflow-hidden"
      data-testid="title-screen"
    >
      <div className="vignette scan-line pointer-events-none absolute inset-0" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[44%] bg-gradient-to-b from-[#060308]/94 via-[#060308]/62 to-transparent" />

      <button
        type="button"
        onClick={onMute}
        aria-label={muted ? "開啟音效" : "靜音"}
        className="btn-ghost absolute right-4 top-[max(1rem,env(safe-area-inset-top))] z-10 flex h-10 w-10 items-center justify-center rounded-full"
        data-testid="title-mute"
      >
        {muted ? <SoundOffIcon className="h-4 w-4" /> : <SoundOnIcon className="h-4 w-4" />}
      </button>

      <div className="relative px-5 pt-[max(2rem,env(safe-area-inset-top))] text-center sm:pt-10">
        <div className="mx-auto mb-2 flex items-center justify-center gap-2 text-[10px] font-bold tracking-[0.42em] text-gold/70 sm:text-[11px]">
          <span className="hairline-gold h-px w-8 sm:w-12" />
          TEMPLE STREET · KOWLOON
          <span className="hairline-gold h-px w-8 sm:w-12" />
        </div>

        <h1 className="title-ink mx-auto max-w-3xl">
          <span className="block text-[34px] font-bold leading-[1.08] tracking-[0.08em] text-[#f8e6c4] sm:text-6xl">
            廟街夜市
          </span>
          <span className="mt-1 flex flex-wrap items-baseline justify-center gap-x-3 gap-y-1">
            <span className="gold-text text-[42px] font-bold leading-none tracking-[0.1em] sm:text-7xl">
              神射手
            </span>
            <span className="font-num rounded-md border border-gold/60 bg-gold/10 px-2 py-0.5 text-lg font-bold text-gold-soft sm:text-2xl">
              3D
            </span>
          </span>
        </h1>

        <p className="mx-auto mt-3 max-w-md text-[12px] leading-relaxed text-[#e8d3ae]/75 sm:text-sm">
          一槍一個夜市大獎。瞄準、開火，睇你可以連中幾多下。
        </p>
        <p className="mx-auto mt-1 text-[10px] font-bold tracking-[0.3em] text-[#ffd166]/60 sm:text-[11px]">
          TEMPLE STREET SHOOTING GALLERY
        </p>
      </div>

      <div className="relative mx-auto w-full max-w-4xl px-4 pb-[max(0.85rem,env(safe-area-inset-bottom))] sm:px-6">
        <div className="mb-3 text-center text-[10px] font-bold tracking-[0.34em] text-gold/55 sm:mb-4 sm:text-[11px]">
          揀一個模式 · CHOOSE YOUR GAME
        </div>

        <div className="grid gap-2 sm:grid-cols-3 sm:gap-3" role="radiogroup" aria-label="遊戲模式">
          {MODES.map((item) => {
            const active = item.id === mode;
            return (
              <button
                key={item.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => onSelect(item.id)}
                className="mode-card group flex items-center gap-3 rounded-xl px-3 py-2.5 text-left sm:flex-col sm:items-start sm:gap-2 sm:rounded-2xl sm:p-4"
                data-active={active}
                data-testid={`mode-${item.id}`}
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border sm:h-10 sm:w-10 sm:rounded-xl ${
                    active
                      ? "border-gold/70 bg-gold/15 text-gold"
                      : "border-white/10 bg-white/5 text-gold/70"
                  }`}
                >
                  <ModeIcon icon={item.icon} className="h-[18px] w-[18px]" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-baseline gap-x-2">
                    <span className="text-[15px] font-bold text-[#f8e8c8] sm:text-base">{item.zh}</span>
                    <span className="text-[9px] font-bold tracking-[0.18em] text-gold/50">
                      {item.en}
                    </span>
                  </span>
                  <span className="mt-0.5 hidden text-[11px] leading-snug text-[#e5d0ab]/60 sm:block">
                    {item.tagline}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-1 rounded-full border border-white/10 bg-black/30 px-2 py-1 sm:mt-1">
                  <TrophyIcon className="h-3 w-3 text-gold/70" aria-hidden />
                  <span className="font-num text-[11px] text-gold-soft/90" data-testid={`best-${item.id}`}>
                    {bests[item.id] > 0 ? bests[item.id].toLocaleString("en-US") : "—"}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex flex-col items-center gap-2 sm:mt-5">
          <button
            type="button"
            onClick={onStart}
            disabled={!ready}
            className="btn-primary group flex w-full max-w-sm items-center justify-center gap-2.5 rounded-full px-6 py-3.5 text-base font-bold tracking-[0.08em] disabled:cursor-wait disabled:opacity-60 sm:py-4 sm:text-lg"
            data-testid="start-button"
          >
            <TargetIcon className="h-[18px] w-[18px] transition-transform group-hover:rotate-12" aria-hidden />
            {ready ? "開始遊戲" : "載入中…"}
            <span className="text-[10px] font-bold tracking-[0.22em] opacity-70">TAP TO PLAY</span>
            <PlayIcon className="h-3 w-3 opacity-80" aria-hidden />
          </button>

          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[10px] text-[#e8d3ae]/55 sm:text-[11px]">
            <span>瞄準 · 點擊／輕觸發射</span>
            <span className="hidden sm:inline text-gold/30">·</span>
            <span>
              <kbd className="rounded border border-white/15 px-1 text-[9px]">Space</kbd> 發射
            </span>
            <span className="hidden sm:inline text-gold/30">·</span>
            <span>
              <kbd className="rounded border border-white/15 px-1 text-[9px]">P</kbd> 暫停
            </span>
          </div>
          <p className="max-w-md text-center text-[9px] leading-relaxed text-[#e8d3ae]/35 sm:text-[10px]">
            100% 程序生成 3D 場景與音效 · 無外部素材 · 最高分自動儲存
          </p>
        </div>
      </div>
    </div>
  );
}
