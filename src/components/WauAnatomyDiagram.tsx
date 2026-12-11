import { useEffect, useRef, useState } from 'react';
import { Music, Wind } from 'lucide-react';
import { ANATOMY_PARTS } from '../data/wauGuideData';
import {
  buildKiteStringPath,
  clamp,
  computeBusurTone,
  createInitialSkyStageState,
  normalizeStagePointer,
  STAGE_HEIGHT,
  STAGE_WIDTH,
  stepSkyStageState,
  type CursorTarget,
  type SkyStageState,
} from '../lib/skyStagePhysics';
import type { AnatomyPartId } from '../lib/wauLogic';

interface WauAnatomyDiagramProps {
  selectedPart: AnatomyPartId;
  onSelectPart: (part: AnatomyPartId) => void;
}

export function WauAnatomyDiagram({
  selectedPart,
  onSelectPart,
}: WauAnatomyDiagramProps) {
  const [isSoaring, setIsSoaring] = useState(true);
  const [isHumming, setIsHumming] = useState(false);
  const [isDraggingStage, setIsDraggingStage] = useState(false);
  const [hoveredPart, setHoveredPart] = useState<AnatomyPartId | null>(null);

  const isSoaringRef = useRef(isSoaring);
  isSoaringRef.current = isSoaring;

  const stageRef = useRef<HTMLDivElement | null>(null);
  const cloudsGroupRef = useRef<SVGGElement | null>(null);
  const kiteGroupRef = useRef<SVGGElement | null>(null);
  const stringPathRef = useRef<SVGPathElement | null>(null);
  const streamGroupRef = useRef<SVGGElement | null>(null);
  const cursorGustRef = useRef<SVGGElement | null>(null);
  const readoutRef = useRef<HTMLSpanElement | null>(null);

  const cursorRef = useRef<CursorTarget>({
    active: false,
    dragging: false,
    nx: 0,
    ny: 0,
    vx: 0,
    vy: 0,
  });
  const stageStateRef = useRef<SkyStageState>(createInitialSkyStageState());
  const dragOriginRef = useRef<{ x: number; y: number; active: boolean } | null>(null);
  const didDragRef = useRef(false);
  const lastPointerSampleRef = useRef<{ nx: number; ny: number; ts: number } | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioNodesRef = useRef<{
    osc1: OscillatorNode;
    osc2: OscillatorNode;
    master: GainNode;
  } | null>(null);
  const timerRef = useRef<number | null>(null);

  const stopHum = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    audioNodesRef.current = null;
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setIsHumming(false);
  };

  useEffect(() => {
    return () => {
      stopHum();
    };
  }, []);

  useEffect(() => {
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let lastTs = performance.now();
    let lastHudSyncTs = 0;

    const tick = (now: number) => {
      const dtSec = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      const timeSec = now / 1000;

      // Decay cursor velocity gently between pointermove events
      cursorRef.current.vx *= Math.exp(-9 * dtSec);
      cursorRef.current.vy *= Math.exp(-9 * dtSec);

      const effectiveBreeze = reducedMotion ? false : isSoaringRef.current;
      const next = stepSkyStageState(
        stageStateRef.current,
        cursorRef.current,
        timeSec,
        dtSec,
        effectiveBreeze
      );
      stageStateRef.current = next;

      if (cloudsGroupRef.current) {
        cloudsGroupRef.current.setAttribute(
          'transform',
          `translate(${next.cloudOffsetX.toFixed(2)}, ${next.cloudOffsetY.toFixed(2)})`
        );
      }

      if (kiteGroupRef.current) {
        kiteGroupRef.current.setAttribute(
          'transform',
          `translate(${next.x.toFixed(2)}, ${next.y.toFixed(2)}) rotate(${next.tiltDeg.toFixed(2)}, 180, 150) translate(180, 150) scale(0.92) translate(-180, -150)`
        );
      }

      if (stringPathRef.current) {
        const { pathD } = buildKiteStringPath(
          next.x,
          next.y,
          next.tiltDeg,
          next.windSpeedKmh,
          cursorRef.current.dragging
        );
        stringPathRef.current.setAttribute('d', pathD);
      }

      if (streamGroupRef.current) {
        const dashOffset = -(next.streamOffset * 48);
        const streamOpacity = clamp(0.14 + (next.windSpeedKmh / 32) * 0.42, 0.12, 0.62);
        streamGroupRef.current.style.opacity = streamOpacity.toFixed(2);
        const streams = streamGroupRef.current.children;
        for (let i = 0; i < streams.length; i++) {
          const el = streams[i] as SVGPathElement;
          el.setAttribute('stroke-dashoffset', (dashOffset + i * 9).toFixed(1));
        }
      }

      if (cursorGustRef.current) {
        const gx = ((cursorRef.current.nx + 1) * 0.5) * STAGE_WIDTH;
        const gy = ((cursorRef.current.ny + 1) * 0.5) * STAGE_HEIGHT;
        const opacity = cursorRef.current.active ? clamp(0.25 + next.gustStrength * 0.55, 0.2, 0.85) : 0;
        const scale = cursorRef.current.dragging ? 1.18 : 1;
        cursorGustRef.current.setAttribute(
          'transform',
          `translate(${gx.toFixed(1)}, ${gy.toFixed(1)}) scale(${scale})`
        );
        cursorGustRef.current.style.opacity = opacity.toFixed(2);
      }

      if (audioCtxRef.current && audioNodesRef.current) {
        const tone = computeBusurTone(next.windSpeedKmh);
        const ctxNow = audioCtxRef.current.currentTime;
        audioNodesRef.current.osc1.frequency.setTargetAtTime(tone.baseHz, ctxNow, 0.08);
        audioNodesRef.current.osc2.frequency.setTargetAtTime(tone.harmonicHz, ctxNow, 0.08);
      }

      if (now - lastHudSyncTs > 75) {
        lastHudSyncTs = now;
        const roundedWind = Math.round(next.windSpeedKmh);
        const roundedTilt = Math.round(next.tiltDeg);
        const tiltLabel = roundedTilt > 0 ? `+${roundedTilt}°` : `${roundedTilt}°`;

        if (readoutRef.current) {
          readoutRef.current.textContent = `Breeze ${roundedWind} km/h · Tilt ${tiltLabel}`;
        }
        if (stageRef.current) {
          stageRef.current.dataset.cursorActive = String(cursorRef.current.active);
          stageRef.current.dataset.dragging = String(cursorRef.current.dragging);
          stageRef.current.dataset.kiteX = next.x.toFixed(1);
          stageRef.current.dataset.kiteY = next.y.toFixed(1);
          stageRef.current.dataset.kiteTilt = next.tiltDeg.toFixed(1);
          stageRef.current.dataset.windKmh = String(roundedWind);
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  const updateCursorFromPointer = (clientX: number, clientY: number) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const { nx, ny } = normalizeStagePointer(clientX, clientY, rect);
    const now = performance.now();

    let vx = 0;
    let vy = 0;
    if (lastPointerSampleRef.current) {
      const dt = Math.max(0.008, (now - lastPointerSampleRef.current.ts) / 1000);
      vx = clamp((nx - lastPointerSampleRef.current.nx) / dt * 0.14, -1.5, 1.5);
      vy = clamp((ny - lastPointerSampleRef.current.ny) / dt * 0.14, -1.5, 1.5);
    }
    lastPointerSampleRef.current = { nx, ny, ts: now };

    cursorRef.current.active = true;
    cursorRef.current.nx = nx;
    cursorRef.current.ny = ny;
    cursorRef.current.vx = vx;
    cursorRef.current.vy = vy;
  };

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    dragOriginRef.current = { x: e.clientX, y: e.clientY, active: true };
    didDragRef.current = false;
    updateCursorFromPointer(e.clientX, e.clientY);
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    updateCursorFromPointer(e.clientX, e.clientY);

    if (dragOriginRef.current?.active) {
      const dist = Math.hypot(
        e.clientX - dragOriginRef.current.x,
        e.clientY - dragOriginRef.current.y
      );
      if (dist > 5 && !didDragRef.current) {
        didDragRef.current = true;
        cursorRef.current.dragging = true;
        setIsDraggingStage(true);
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore pointer capture errors on synthetic events
        }
      }
    }
  };

  const endStagePointerDrag = (e?: React.PointerEvent<HTMLDivElement>) => {
    dragOriginRef.current = null;
    cursorRef.current.dragging = false;
    setIsDraggingStage(false);
    if (e) {
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore release errors
      }
    }
  };

  const handleStagePointerLeave = () => {
    if (!cursorRef.current.dragging) {
      cursorRef.current.active = false;
      cursorRef.current.vx = 0;
      cursorRef.current.vy = 0;
      lastPointerSampleRef.current = null;
    }
  };

  const handleStageKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    const step = 0.25;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      cursorRef.current = {
        ...cursorRef.current,
        active: true,
        nx: clamp(cursorRef.current.nx - step, -1, 1),
        vx: -0.35,
      };
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      cursorRef.current = {
        ...cursorRef.current,
        active: true,
        nx: clamp(cursorRef.current.nx + step, -1, 1),
        vx: 0.35,
      };
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      cursorRef.current = {
        ...cursorRef.current,
        active: true,
        ny: clamp(cursorRef.current.ny - step, -1, 1),
        vy: -0.35,
      };
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      cursorRef.current = {
        ...cursorRef.current,
        active: true,
        ny: clamp(cursorRef.current.ny + step, -1, 1),
        vy: 0.35,
      };
    } else if (e.key === 'Escape') {
      cursorRef.current = {
        active: false,
        dragging: false,
        nx: 0,
        ny: 0,
        vx: 0,
        vy: 0,
      };
    }
  };

  const handleSelectPartFromDiagram = (id: AnatomyPartId) => {
    if (didDragRef.current) {
      didDragRef.current = false;
      return;
    }
    onSelectPart(id);
  };

  const toggleBusurHum = () => {
    if (isHumming) {
      stopHum();
      return;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;

    if (!AudioCtx) return;

    try {
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;

      const tone = computeBusurTone(stageStateRef.current.windSpeedKmh);
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const master = ctx.createGain();

      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(tone.baseHz, ctx.currentTime);
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(tone.harmonicHz, ctx.currentTime);

      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(3.2, ctx.currentTime);
      lfoGain.gain.setValueAtTime(0.03, ctx.currentTime);

      master.gain.setValueAtTime(0.001, ctx.currentTime);
      master.gain.exponentialRampToValueAtTime(tone.gain, ctx.currentTime + 0.35);
      master.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 3.2);

      lfo.connect(lfoGain);
      lfoGain.connect(master.gain);
      osc1.connect(master);
      osc2.connect(master);
      master.connect(ctx.destination);

      audioNodesRef.current = { osc1, osc2, master };

      osc1.start();
      osc2.start();
      lfo.start();
      osc1.stop(ctx.currentTime + 3.25);
      osc2.stop(ctx.currentTime + 3.25);
      lfo.stop(ctx.currentTime + 3.25);

      onSelectPart('busur');
      setIsHumming(true);
      timerRef.current = window.setTimeout(() => {
        stopHum();
      }, 3300);
    } catch {
      setIsHumming(false);
    }
  };

  const partClass = (id: AnatomyPartId) => {
    if (selectedPart === id) {
      return 'opacity-100 stroke-[#FEF08A] stroke-[2.5]';
    }
    if (hoveredPart === id) {
      return 'opacity-100 stroke-[#FDE047] stroke-[2.2]';
    }
    return 'opacity-95 hover:opacity-100 stroke-[#450A0A] stroke-[1.6]';
  };

  const hoveredPartData = hoveredPart
    ? ANATOMY_PARTS.find((p) => p.id === hoveredPart)
    : null;

  return (
    <div className="rounded-2xl border-2 border-[#BAE6FD] bg-[#F0F9FF] p-3">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <span className="text-xs font-bold text-[#0F5E72]">
          Interactive Sky Stage
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsSoaring((v) => !v)}
            aria-pressed={isSoaring}
            className={`inline-flex min-h-[32px] items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              isSoaring
                ? 'bg-[#0F5E72] text-white'
                : 'bg-white text-[#57534E] border border-[#BAE6FD] hover:text-[#0F5E72]'
            }`}
          >
            <Wind className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isSoaring ? 'Breeze On' : 'Breeze Off'}</span>
          </button>

          <button
            type="button"
            onClick={toggleBusurHum}
            aria-pressed={isHumming}
            className={`inline-flex min-h-[32px] items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              isHumming
                ? 'bg-[#D97706] text-white'
                : 'bg-white text-[#92400E] border border-[#FDE68A] hover:bg-[#FEF3C7]'
            }`}
          >
            <Music className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isHumming ? 'Humming...' : 'Hear Hum'}</span>
          </button>
        </div>
      </div>

      {/* Interactive cursor-responsive sky stage */}
      <div
        ref={stageRef}
        data-testid="interactive-sky-stage"
        data-cursor-active="false"
        data-dragging="false"
        data-kite-x="0.0"
        data-kite-y="0.0"
        data-kite-tilt="0.0"
        data-wind-kmh="12"
        tabIndex={0}
        aria-label="Interactive sky stage. Move or drag cursor to steer the Wau Helang kite, or press arrow keys."
        onPointerEnter={(e) => updateCursorFromPointer(e.clientX, e.clientY)}
        onPointerDown={handleStagePointerDown}
        onPointerMove={handleStagePointerMove}
        onPointerUp={endStagePointerDrag}
        onPointerCancel={endStagePointerDrag}
        onPointerLeave={handleStagePointerLeave}
        onKeyDown={handleStageKeyDown}
        className={`relative overflow-hidden rounded-2xl border-2 border-[#F59E0B] bg-gradient-to-b from-[#0C8AA8] via-[#1398B8] to-[#2BB0CE] touch-none select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F5E72] ${
          isDraggingStage ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <svg
          viewBox={`0 0 ${STAGE_WIDTH} ${STAGE_HEIGHT}`}
          className="w-full h-auto max-h-[195px] block select-none"
          role="img"
          aria-label="Interactive Wau Helang kite flying in a bright sky"
        >
          {/* Drifting translucent parallax clouds */}
          <g ref={cloudsGroupRef}>
            <circle cx="62" cy="54" r="22" fill="#FFFFFF" opacity="0.14" />
            <circle cx="84" cy="48" r="16" fill="#FFFFFF" opacity="0.12" />
            <circle cx="295" cy="72" r="24" fill="#FFFFFF" opacity="0.13" />
            <circle cx="272" cy="80" r="14" fill="#FFFFFF" opacity="0.10" />
            <circle cx="176" cy="40" r="15" fill="#FFFFFF" opacity="0.08" />
          </g>

          {/* Animated breeze streamlines responding to cursor speed */}
          <g
            ref={streamGroupRef}
            fill="none"
            stroke="#E0F2FE"
            strokeLinecap="round"
            style={{ opacity: 0.28 }}
            className="pointer-events-none"
          >
            <path
              d="M 14 58 Q 95 46 168 58"
              strokeWidth="1.4"
              strokeDasharray="16 32"
            />
            <path
              d="M 206 44 Q 275 34 348 48"
              strokeWidth="1.2"
              strokeDasharray="14 34"
            />
            <path
              d="M 18 198 Q 92 186 154 198"
              strokeWidth="1.3"
              strokeDasharray="18 30"
            />
            <path
              d="M 216 184 Q 282 174 346 188"
              strokeWidth="1.3"
              strokeDasharray="15 33"
            />
          </g>

          {/* Cursor gust ripple following pointer inside the sky */}
          <g
            ref={cursorGustRef}
            style={{ opacity: 0 }}
            className="pointer-events-none"
          >
            <circle
              cx="0"
              cy="0"
              r="18"
              fill="#FEF08A"
              opacity="0.12"
            />
            <circle
              cx="0"
              cy="0"
              r="11"
              fill="none"
              stroke="#FEF9C3"
              strokeWidth="1.2"
              strokeDasharray="4 4"
              opacity="0.55"
            />
          </g>

          {/* Dynamic bridle string connecting rotated teraju to hand anchor */}
          <path
            ref={stringPathRef}
            d="M 180 122 Q 165 210 180 285"
            fill="none"
            stroke="#FEF9C3"
            strokeWidth="1.7"
            strokeDasharray="4 3"
            opacity="0.82"
            className="pointer-events-none"
          />

          {/* Physics-driven soaring kite group */}
          <g ref={kiteGroupRef}>
            {/* Busur / Humming Bow */}
            <g
              role="button"
              tabIndex={0}
              aria-label="Inspect Busur Humming Bow"
              onPointerEnter={() => setHoveredPart('busur')}
              onPointerLeave={() => setHoveredPart((c) => (c === 'busur' ? null : c))}
              onClick={() => handleSelectPartFromDiagram('busur')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectPart('busur');
                }
              }}
              className="cursor-pointer focus:outline-none"
            >
              <path
                d="M 88 74 Q 180 26 272 74"
                fill="none"
                stroke={
                  selectedPart === 'busur'
                    ? '#FEF08A'
                    : hoveredPart === 'busur'
                      ? '#FDE047'
                      : '#F59E0B'
                }
                strokeWidth={selectedPart === 'busur' || hoveredPart === 'busur' ? 5.5 : 4}
                strokeLinecap="round"
              />
              <line
                x1="88"
                y1="74"
                x2="272"
                y2="74"
                stroke="#FEF3C7"
                strokeWidth="1.3"
                strokeDasharray="2 2"
              />
            </g>

            {/* Sayap / Crimson Batik Wings */}
            <g
              role="button"
              tabIndex={0}
              aria-label="Inspect Sayap Crimson Batik Wings"
              onPointerEnter={() => setHoveredPart('sayap')}
              onPointerLeave={() => setHoveredPart((c) => (c === 'sayap' ? null : c))}
              onClick={() => handleSelectPartFromDiagram('sayap')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectPart('sayap');
                }
              }}
              className="cursor-pointer focus:outline-none"
            >
              <path
                d="M 180 94 C 128 72, 58 82, 24 126 C 52 150, 98 162, 152 154 L 180 174 L 208 154 C 262 162, 308 150, 336 126 C 302 82, 232 72, 180 94 Z"
                fill={
                  selectedPart === 'sayap' || hoveredPart === 'sayap'
                    ? '#DC2626'
                    : '#B91C1C'
                }
                className={`transition-colors ${partClass('sayap')}`}
              />
              {[
                [72, 120],
                [96, 112],
                [120, 124],
                [142, 116],
                [92, 136],
                [122, 140],
                [288, 120],
                [264, 112],
                [240, 124],
                [218, 116],
                [268, 136],
                [238, 140],
              ].map(([cx, cy], idx) => (
                <circle key={idx} cx={cx} cy={cy} r="4" fill="#FACC15" />
              ))}
            </g>

            {/* Ekor / Golden Tail */}
            <g
              role="button"
              tabIndex={0}
              aria-label="Inspect Ekor Golden Tail"
              onPointerEnter={() => setHoveredPart('ekor')}
              onPointerLeave={() => setHoveredPart((c) => (c === 'ekor' ? null : c))}
              onClick={() => handleSelectPartFromDiagram('ekor')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectPart('ekor');
                }
              }}
              className="cursor-pointer focus:outline-none"
            >
              <path
                d="M 164 174 L 128 240 C 154 230, 170 248, 180 272 C 190 248, 206 230, 232 240 L 196 174 Z"
                fill={
                  selectedPart === 'ekor' || hoveredPart === 'ekor'
                    ? '#FACC15'
                    : '#EAB308'
                }
                className={`transition-colors ${partClass('ekor')}`}
              />
              <path
                d="M 152 240 Q 144 262 134 276 M 208 240 Q 216 262 226 276"
                fill="none"
                stroke="#FEF08A"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            </g>

            {/* Tulang Belakang / Bamboo Frame */}
            <g
              role="button"
              tabIndex={0}
              aria-label="Inspect Tulang Belakang Bamboo Frame"
              onPointerEnter={() => setHoveredPart('tulang')}
              onPointerLeave={() => setHoveredPart((c) => (c === 'tulang' ? null : c))}
              onClick={() => handleSelectPartFromDiagram('tulang')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectPart('tulang');
                }
              }}
              className="cursor-pointer focus:outline-none"
            >
              <line
                x1="180"
                y1="54"
                x2="180"
                y2="252"
                stroke={
                  selectedPart === 'tulang' || hoveredPart === 'tulang'
                    ? '#FEF08A'
                    : '#FDE68A'
                }
                strokeWidth={selectedPart === 'tulang' || hoveredPart === 'tulang' ? 6 : 4.2}
                strokeLinecap="round"
              />
              <path
                d="M 32 125 Q 180 103 328 125"
                fill="none"
                stroke={
                  selectedPart === 'tulang' || hoveredPart === 'tulang'
                    ? '#FEF08A'
                    : '#FDE68A'
                }
                strokeWidth={selectedPart === 'tulang' || hoveredPart === 'tulang' ? 4.5 : 3}
                strokeLinecap="round"
              />
            </g>

            {/* Kepala / Eagle Head */}
            <g
              role="button"
              tabIndex={0}
              aria-label="Inspect Kepala Eagle Head"
              onPointerEnter={() => setHoveredPart('kepala')}
              onPointerLeave={() => setHoveredPart((c) => (c === 'kepala' ? null : c))}
              onClick={() => handleSelectPartFromDiagram('kepala')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectPart('kepala');
                }
              }}
              className="cursor-pointer focus:outline-none"
            >
              <path
                d="M 162 94 C 160 64, 170 44, 180 44 C 190 44, 200 64, 198 94 L 180 110 Z"
                fill="#FFFBEB"
                className={`transition-colors ${partClass('kepala')}`}
              />
              <polygon points="175,66 185,66 180,80" fill="#EAB308" />
              <circle cx="173" cy="62" r="2.3" fill="#1C1917" />
              <circle cx="187" cy="62" r="2.3" fill="#1C1917" />
            </g>

            {/* Teraju / Bridle Point */}
            <g
              role="button"
              tabIndex={0}
              aria-label="Inspect Teraju Bridle Point"
              onPointerEnter={() => setHoveredPart('teraju')}
              onPointerLeave={() => setHoveredPart((c) => (c === 'teraju' ? null : c))}
              onClick={() => handleSelectPartFromDiagram('teraju')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectPart('teraju');
                }
              }}
              className="cursor-pointer focus:outline-none"
            >
              <circle
                cx="180"
                cy="122"
                r={selectedPart === 'teraju' || hoveredPart === 'teraju' ? 9 : 6.5}
                fill={
                  selectedPart === 'teraju' || hoveredPart === 'teraju'
                    ? '#FEF08A'
                    : '#FFFFFF'
                }
                stroke="#1C1917"
                strokeWidth="2"
              />
            </g>
          </g>
        </svg>
      </div>

      {/* Live cursor hint & physics readout */}
      <div className="mt-2 flex items-center justify-between gap-2 px-0.5 text-[11px] text-[#57534E]">
        <span className="truncate font-medium text-[#0F5E72]">
          {hoveredPartData
            ? `${hoveredPartData.name} (${hoveredPartData.malayTerm})`
            : isDraggingStage
              ? 'Pulling bridle line'
              : 'Move or drag cursor across the sky'}
        </span>
        <span
          ref={readoutRef}
          className="font-mono tabular-nums whitespace-nowrap shrink-0 text-[#78716C]"
        >
          Breeze 12 km/h · Tilt 0°
        </span>
      </div>

      {/* Part quick selector row */}
      <div className="mt-2 grid grid-cols-3 gap-1.5">
        {(
          [
            ['kepala', 'Head'],
            ['tulang', 'Spine'],
            ['sayap', 'Wings'],
            ['busur', 'Bow'],
            ['teraju', 'Bridle'],
            ['ekor', 'Tail'],
          ] as Array<[AnatomyPartId, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => onSelectPart(id)}
            className={`min-h-[34px] rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              selectedPart === id
                ? 'bg-[#0F5E72] text-white'
                : 'bg-white text-[#57534E] border border-[#BAE6FD] hover:border-[#0F5E72] hover:text-[#0F5E72]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
