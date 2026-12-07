"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { HudState, ModeId, RunSummary } from "@/lib/game/types";
import type { TempleStreetScene } from "@/lib/scene/game-scene";
import type { FxKind } from "@/lib/scene/game-scene";
import TitleScreen from "./TitleScreen";
import Hud from "./Hud";
import ModeBar from "./ModeBar";
import Crosshair from "./Crosshair";
import PauseOverlay from "./PauseOverlay";
import ResultScreen from "./ResultScreen";
import { EMPTY_BESTS, type BestScores } from "@/lib/game/storage";

interface PointerState {
  x: number;
  y: number;
}

export default function GameShell() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<TempleStreetScene | null>(null);
  const [hud, setHud] = useState<HudState | null>(null);
  const [summary, setSummary] = useState<RunSummary | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedMode, setSelectedMode] = useState<ModeId>("time");
  const [bests, setBests] = useState<BestScores>(EMPTY_BESTS);
  const [muted, setMuted] = useState(false);
  const [pointer, setPointer] = useState<PointerState>({ x: 0, y: 0 });
  const [mark, setMark] = useState<{ id: number; tone: "hit" | "blocked" | "miss" }>({ id: 0, tone: "hit" });
  const [feverFlash, setFeverFlash] = useState(false);
  const shellRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setPointer({ x: window.innerWidth / 2, y: window.innerHeight * 0.6 });
  }, []);

  useEffect(() => {
    let cancelled = false;
    const element = containerRef.current;
    if (!element) return;

    (async () => {
      try {
        const { TempleStreetScene: Scene } = await import("@/lib/scene/game-scene");
        if (cancelled) return;
        const scene = new Scene(element, {
          onHud: (state) => {
            if (cancelled) return;
            setHud(state);
            setMuted(state.muted);
            setSelectedMode(state.mode);
            setBests((previous) => ({ ...previous, [state.mode]: Math.max(previous[state.mode], state.best) }));
          },
          onRunOver: (result) => {
            if (cancelled) return;
            setSummary(result);
            setBests((previous) => ({ ...previous, [result.mode]: Math.max(previous[result.mode], result.best) }));
          },
          onFx: (kind: FxKind) => {
            if (cancelled) return;
            setMark((previous) => ({
              id: previous.id + 1,
              tone: kind === "blocked" ? "blocked" : kind === "miss" ? "miss" : "hit",
            }));
            if (kind === "fever" || kind === "award") {
              setFeverFlash(true);
              window.setTimeout(() => setFeverFlash(false), 900);
            }
          },
          onReady: () => {
            if (!cancelled) setReady(true);
          },
          onError: (message) => {
            if (!cancelled) setError(message);
          },
        });
        sceneRef.current = scene;
        await scene.init();
        if (cancelled) {
          scene.dispose();
          return;
        }

        const api = {
          ready: true,
          start: (mode?: ModeId) => scene.start(mode),
          restart: () => scene.restart(),
          quit: () => scene.quit(),
          pause: () => scene.pause(),
          resume: () => scene.resume(),
          togglePause: () => scene.togglePause(),
          shoot: () => scene.shoot(),
          shootAt: (x: number, y: number) => scene.debugShootAt(x, y),
          shootTarget: (id: string) => scene.debugShootTarget(id),
          targets: () => scene.debugTargets(),
          state: () => scene.debugState(),
          endRun: () => scene.debugEndRun(),
          finish: () => scene.finishRunNow(),
          loseContext: () => scene.debugLoseContext(),
          restoreContext: () => scene.debugRestoreContext(),
          setTime: (seconds: number) => scene.debugSetTime(seconds),
          step: (seconds?: number) => scene.debugStep(seconds),
          project: (x: number, y: number, z: number) => scene.debugProject(x, y, z),
          mute: (value: boolean) => scene.setMuted(value),
        };
        (window as unknown as { __templeStreet?: typeof api }).__templeStreet = api;
      } catch (caught) {
        if (!cancelled) {
          setError(caught instanceof Error ? caught.message : "3D 場景載入失敗");
        }
      }
    })();

    return () => {
      cancelled = true;
      sceneRef.current?.dispose();
      sceneRef.current = null;
      delete (window as unknown as { __templeStreet?: unknown }).__templeStreet;
    };
  }, []);

  const toggleMute = useCallback(() => {
    const next = !muted;
    setMuted(next);
    sceneRef.current?.setMuted(next);
  }, [muted]);

  const startGame = useCallback(() => {
    setSummary(null);
    setError(null);
    sceneRef.current?.start(selectedMode);
  }, [selectedMode]);

  const selectMode = useCallback(
    (mode: ModeId) => {
      setSelectedMode(mode);
      const scene = sceneRef.current;
      if (!scene) return;
      if (hud?.status === "playing" || hud?.status === "paused") {
        setSummary(null);
        scene.start(mode);
      } else if (hud?.status === "title") {
        scene.setPendingMode(mode);
      }
    },
    [hud?.status],
  );

  const retry = useCallback(() => {
    setSummary(null);
    sceneRef.current?.restart();
  }, []);

  const quit = useCallback(() => {
    setSummary(null);
    sceneRef.current?.quit();
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const scene = sceneRef.current;
      if (!scene) return;
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;

      if (event.code === "Space") {
        if (hud?.status === "playing") {
          event.preventDefault();
          scene.shoot();
        }
        return;
      }
      if (event.key === "p" || event.key === "P" || event.key === "Escape") {
        if (hud?.status === "playing" || hud?.status === "paused") {
          event.preventDefault();
          scene.togglePause();
        }
        return;
      }
      if (event.key === "m" || event.key === "M") {
        toggleMute();
        return;
      }
      if (hud?.status === "title" && ["1", "2", "3"].includes(event.key)) {
        const map: Record<string, ModeId> = { "1": "time", "2": "wave", "3": "endless" };
        const next = map[event.key];
        setSelectedMode(next);
        scene.setPendingMode(next);
        return;
      }
      if (hud?.status === "title" && event.key === "Enter") {
        startGame();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [hud?.status, toggleMute, startGame]);

  const trackPointer = useCallback((clientX: number, clientY: number) => {
    const rect = shellRef.current?.getBoundingClientRect();
    if (!rect) return;
    setPointer({ x: clientX - rect.left, y: clientY - rect.top });
  }, []);

  const status = hud?.status ?? "title";
  const showHud = hud !== null && (status === "playing" || status === "paused");
  const showCrosshair = status === "playing";

  return (
    <main
      ref={shellRef}
      className="relative h-[100dvh] w-full overflow-hidden bg-[#07050a] text-[#f6ead2]"
      onPointerMove={(event) => trackPointer(event.clientX, event.clientY)}
      onPointerDown={(event) => trackPointer(event.clientX, event.clientY)}
      data-testid="game-shell"
    >
      <div ref={containerRef} className="absolute inset-0" data-testid="game-container" />

      <div className="pointer-events-none absolute inset-0 z-10 bg-[radial-gradient(130%_100%_at_50%_40%,transparent_45%,rgba(4,2,5,0.36)_100%)]" />
      {feverFlash && <div className="fever-vignette pointer-events-none absolute inset-0 z-10" aria-hidden />}

      {showHud && hud && <Hud hud={hud} />}
      {showHud && hud && (
        <ModeBar
          mode={hud.mode}
          muted={muted}
          onSelect={selectMode}
          onMute={toggleMute}
          onPause={() => (hud.status === "paused" ? sceneRef.current?.resume() : sceneRef.current?.pause())}
        />
      )}

      <Crosshair
        x={pointer.x}
        y={pointer.y}
        visible={showCrosshair}
        mark={mark.id}
        tone={mark.tone}
        fever={hud?.fever ?? false}
      />

      {hud?.status === "title" && (
        <TitleScreen
          mode={selectedMode}
          bests={bests}
          muted={muted}
          ready={ready}
          onSelect={selectMode}
          onStart={startGame}
          onMute={toggleMute}
        />
      )}

      {hud?.status === "paused" && hud && (
        <PauseOverlay
          hud={hud}
          onResume={() => sceneRef.current?.resume()}
          onRestart={retry}
          onQuit={quit}
          onFinish={() => sceneRef.current?.finishRunNow()}
        />
      )}

      {summary && <ResultScreen summary={summary} onRetry={retry} onQuit={quit} />}

      {!ready && !error && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-[#07050a]">
          <div className="relative flex h-16 w-16 items-center justify-center">
            <div className="absolute inset-0 animate-ping rounded-full border border-gold/30" />
            <div className="h-9 w-9 rounded-full border-2 border-gold/60 border-t-transparent motion-safe:animate-spin" />
          </div>
          <p className="text-[11px] tracking-[0.36em] text-gold/60">載入廟街夜市…</p>
        </div>
      )}

      {error && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-[#07050a] px-6 text-center">
          <p className="text-sm font-bold text-[#ff8f74]">3D 場景載入失敗</p>
          <p className="max-w-sm text-xs text-[#e8d3ae]/60">{error}</p>
          <p className="text-[10px] text-[#e8d3ae]/35">請確認瀏覽器已開啟 WebGL，然後重新載入。</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="btn-primary mt-2 rounded-full px-5 py-2 text-xs font-bold"
          >
            重新載入
          </button>
        </div>
      )}
    </main>
  );
}
