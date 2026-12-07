"use client";

import type { ModeId } from "@/lib/game/types";
import { MODES } from "@/lib/game/types";
import { ClockIcon, InfinityIcon, LayersIcon, PauseIcon, SoundOffIcon, SoundOnIcon } from "./icons";

interface ModeBarProps {
  mode: ModeId;
  muted: boolean;
  onSelect: (mode: ModeId) => void;
  onMute: () => void;
  onPause: () => void;
}

function ModeIcon({ id, className }: { id: ModeId; className?: string }) {
  if (id === "time") return <ClockIcon className={className} aria-hidden />;
  if (id === "wave") return <LayersIcon className={className} aria-hidden />;
  return <InfinityIcon className={className} aria-hidden />;
}

export default function ModeBar({ mode, muted, onSelect, onMute, onPause }: ModeBarProps) {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex justify-center pb-[max(0.6rem,env(safe-area-inset-bottom))] sm:pb-4">
      <div className="pointer-events-auto flex items-center gap-1 rounded-2xl border border-white/10 bg-[#0b0709]/70 p-1.5 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.95)] backdrop-blur-md sm:gap-1.5 sm:rounded-full sm:p-2">
        {MODES.map((item) => {
          const active = item.id === mode;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.id)}
              aria-pressed={active}
              className={`flex items-center gap-1.5 rounded-xl px-2 py-2 text-[10px] font-bold tracking-wide transition sm:rounded-full sm:px-3.5 sm:text-[11px] ${
                active
                  ? "bg-gold/15 text-gold shadow-[inset_0_0_0_1px_rgba(245,196,81,0.55)]"
                  : "text-[#e8d3ae]/55 hover:bg-white/5 hover:text-[#e8d3ae]/90"
              }`}
              data-testid={`bar-mode-${item.id}`}
            >
              <ModeIcon id={item.id} className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{item.zh}</span>
              <span className="sm:hidden">
                {item.id === "time" ? "60秒" : item.id === "wave" ? "過關" : "無盡"}
              </span>
            </button>
          );
        })}

        <span className="mx-0.5 h-5 w-px bg-white/12" aria-hidden />

        <button
          type="button"
          onClick={onMute}
          aria-label={muted ? "開啟音效" : "靜音"}
          className="rounded-full p-2 text-[#e8d3ae]/60 transition hover:bg-white/5 hover:text-gold"
          data-testid="bar-mute"
        >
          {muted ? <SoundOffIcon className="h-4 w-4" /> : <SoundOnIcon className="h-4 w-4" />}
        </button>
        <button
          type="button"
          onClick={onPause}
          aria-label="暫停"
          className="rounded-full p-2 text-[#e8d3ae]/60 transition hover:bg-white/5 hover:text-gold"
          data-testid="bar-pause"
        >
          <PauseIcon className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
