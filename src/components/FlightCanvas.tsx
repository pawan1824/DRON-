import React, { useEffect, useRef } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Camera,
  Play,
  RotateCcw,
  RotateCw,
  TrendingDown,
  TrendingUp,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  BatteryPickup,
  CameraMode,
  CanvasParticle,
  DroneState,
  GameMode,
  GameSession,
  HighScores,
  SimConfig,
  StormHazard,
  WaypointTarget,
} from '../types/drone';

interface FlightCanvasProps {
  droneRef: React.MutableRefObject<DroneState>;
  trailRef: React.MutableRefObject<Array<{ x: number; y: number }>>;
  targetsRef: React.MutableRefObject<WaypointTarget[]>;
  pickupsRef: React.MutableRefObject<BatteryPickup[]>;
  hazardsRef: React.MutableRefObject<StormHazard[]>;
  particlesRef: React.MutableRefObject<CanvasParticle[]>;
  windRef: React.MutableRefObject<{ vx: number; vy: number }>;
  config: SimConfig;
  cameraMode: CameraMode;
  onCameraModeChange: (mode: CameraMode) => void;
  gameSession: GameSession;
  highScores: HighScores;
  onSelectGameMode: (mode: GameMode) => void;
  onStartGame: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onCapturePhoto: (dataUrl: string) => void;
  onMoveInput: (forward: number, side: number) => void;
  onYawInput: (delta: number) => void;
  onAltitudeInput: (delta: number) => void;
  shutterFlash: boolean;
  flying: boolean;
  boundaryWarning: boolean;
  lowBattery: boolean;
  captureTriggerRef: React.MutableRefObject<(() => void) | null>;
}

const CAMERA_LABELS: Record<CameraMode, string> = {
  grid: 'Flight Grid',
  topographic: 'Topographic',
  thermal: 'Night Thermal',
};

const MODE_LABELS: Record<GameMode, string> = {
  free: 'Free Flight',
  rally: 'Checkpoint Rally',
  recon: 'Survey Recon',
  storm: 'Storm Slalom',
};

const MODE_OBJECTIVES: Record<GameMode, string> = {
  free: 'Open educational sandbox with live telemetry and mini mission.',
  rally: 'Fly through numbered rings inside their target altitude band before time runs out.',
  recon: 'Hover inside each recon zone at target altitude and press Capture (or C) to photograph it.',
  storm: 'Collect all sky rings while dodging drifting storm cells and crosswinds. Grab +20% battery cells.',
};

export const FlightCanvas: React.FC<FlightCanvasProps> = ({
  droneRef,
  trailRef,
  targetsRef,
  pickupsRef,
  hazardsRef,
  particlesRef,
  windRef,
  config,
  cameraMode,
  onCameraModeChange,
  gameSession,
  highScores,
  onSelectGameMode,
  onStartGame,
  soundEnabled,
  onToggleSound,
  onCapturePhoto,
  onMoveInput,
  onYawInput,
  onAltitudeInput,
  shutterFlash,
  flying,
  boundaryWarning,
  lowBattery,
  captureTriggerRef,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rotorAngleRef = useRef(0);
  const windOffsetsRef = useRef(
    Array.from({ length: 24 }, (_, i) => ({
      x: (i * 47) % 960,
      y: (i * 73) % 600,
    }))
  );

  const triggerCapture = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    onCapturePhoto(canvas.toDataURL('image/png'));
  };

  captureTriggerRef.current = triggerCapture;

  useEffect(() => {
    let rafId = 0;

    const render = (now: number) => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          const s = droneRef.current;
          const rad = (d: number) => (d * Math.PI) / 180;

          if (s.flying) {
            rotorAngleRef.current = (rotorAngleRef.current + 0.44) % (Math.PI * 2);
          }

          ctx.clearRect(0, 0, w, h);

          // 1. Camera-mode backdrop
          if (cameraMode === 'grid') {
            ctx.fillStyle = '#091423';
            ctx.fillRect(0, 0, w, h);
            ctx.strokeStyle = '#16293F';
            ctx.lineWidth = 1;
            for (let x = 0; x < w; x += 48) {
              ctx.beginPath();
              ctx.moveTo(x, 0);
              ctx.lineTo(x, h);
              ctx.stroke();
            }
            for (let y = 0; y < h; y += 48) {
              ctx.beginPath();
              ctx.moveTo(0, y);
              ctx.lineTo(w, y);
              ctx.stroke();
            }
          } else if (cameraMode === 'topographic') {
            ctx.fillStyle = '#0B1A22';
            ctx.fillRect(0, 0, w, h);
            ctx.strokeStyle = '#193744';
            ctx.lineWidth = 1.25;
            for (let r = 80; r <= 520; r += 55) {
              ctx.beginPath();
              ctx.ellipse(w * 0.3, h * 0.42, r * 1.15, r * 0.68, -0.2, 0, Math.PI * 2);
              ctx.stroke();
            }
            for (let r = 60; r <= 340; r += 52) {
              ctx.beginPath();
              ctx.ellipse(w * 0.74, h * 0.68, r * 1.05, r * 0.72, 0.35, 0, Math.PI * 2);
              ctx.stroke();
            }
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.07)';
            ctx.lineWidth = 1;
            for (let x = 0; x < w; x += 60) {
              ctx.beginPath();
              ctx.moveTo(x, 0);
              ctx.lineTo(x, h);
              ctx.stroke();
            }
            for (let y = 0; y < h; y += 60) {
              ctx.beginPath();
              ctx.moveTo(0, y);
              ctx.lineTo(w, y);
              ctx.stroke();
            }
          } else {
            ctx.fillStyle = '#070E14';
            ctx.fillRect(0, 0, w, h);
            const thermalPad = ctx.createRadialGradient(w / 2, h / 2, 8, w / 2, h / 2, 120);
            thermalPad.addColorStop(0, 'rgba(244, 199, 107, 0.22)');
            thermalPad.addColorStop(0.5, 'rgba(16, 185, 129, 0.08)');
            thermalPad.addColorStop(1, 'rgba(7, 14, 20, 0)');
            ctx.fillStyle = thermalPad;
            ctx.fillRect(0, 0, w, h);
            ctx.strokeStyle = 'rgba(52, 211, 153, 0.14)';
            ctx.lineWidth = 1;
            for (let x = 0; x < w; x += 48) {
              ctx.beginPath();
              ctx.moveTo(x, 0);
              ctx.lineTo(x, h);
              ctx.stroke();
            }
            for (let y = 0; y < h; y += 48) {
              ctx.beginPath();
              ctx.moveTo(0, y);
              ctx.lineTo(w, y);
              ctx.stroke();
            }
          }

          // Wind streaks when crosswind is active
          const wind = windRef.current;
          if (Math.hypot(wind.vx, wind.vy) > 0.002) {
            ctx.save();
            ctx.strokeStyle = 'rgba(148, 197, 255, 0.22)';
            ctx.lineWidth = 1.5;
            windOffsetsRef.current.forEach((pt) => {
              pt.x = (pt.x + wind.vx * 180 + w) % w;
              pt.y = (pt.y + wind.vy * 180 + h) % h;
              ctx.beginPath();
              ctx.moveTo(pt.x, pt.y);
              ctx.lineTo(pt.x - wind.vx * 550, pt.y - wind.vy * 550);
              ctx.stroke();
            });
            ctx.restore();
          }

          // 2. Landing-zone boundary perimeter (±40 X, ±24 Y)
          const bw = 40 * 8 * 2;
          const bh = 24 * 8 * 2;
          const bx = w / 2 - bw / 2;
          const by = h / 2 - bh / 2;
          const nearBoundary = Math.abs(s.x) > 40 || Math.abs(s.y) > 24;

          ctx.save();
          ctx.setLineDash([6, 6]);
          ctx.lineWidth = nearBoundary ? 2 : 1;
          ctx.strokeStyle = nearBoundary ? '#F87171' : 'rgba(157, 176, 199, 0.22)';
          ctx.strokeRect(bx, by, bw, bh);
          ctx.restore();

          // Center axes
          ctx.save();
          ctx.strokeStyle = cameraMode === 'thermal' ? 'rgba(52, 211, 153, 0.25)' : '#254258';
          ctx.setLineDash([8, 8]);
          ctx.beginPath();
          ctx.moveTo(0, h / 2);
          ctx.lineTo(w, h / 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(w / 2, 0);
          ctx.lineTo(w / 2, h);
          ctx.stroke();
          ctx.restore();

          // 3. Home / Take-Off Pad
          ctx.save();
          ctx.beginPath();
          ctx.arc(w / 2, h / 2, 42, 0, Math.PI * 2);
          ctx.fillStyle = cameraMode === 'thermal' ? '#0D2124' : '#14263B';
          ctx.fill();
          ctx.strokeStyle = cameraMode === 'thermal' ? '#34D399' : '#47627C';
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(w / 2, h / 2, 26, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(234, 242, 251, 0.22)';
          ctx.lineWidth = 1;
          ctx.stroke();

          ctx.fillStyle = '#9DB0C7';
          ctx.font = '600 11px "IBM Plex Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText('N', w / 2, h / 2 - 48);
          ctx.fillText('HOME / PAD', w / 2, h / 2 + 58);
          ctx.restore();

          // 4. Storm Hazards (moving no-fly turbulence cells)
          hazardsRef.current.forEach((hz) => {
            const hx = w / 2 + hz.x * 8;
            const hy = h / 2 + hz.y * 8;
            const hr = hz.radius * 8;

            ctx.save();
            const grad = ctx.createRadialGradient(hx, hy, 4, hx, hy, hr);
            grad.addColorStop(0, 'rgba(239, 68, 68, 0.34)');
            grad.addColorStop(0.7, 'rgba(245, 158, 11, 0.16)');
            grad.addColorStop(1, 'rgba(239, 68, 68, 0.04)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(hx, hy, hr, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = 'rgba(248, 113, 113, 0.72)';
            ctx.lineWidth = 1.75;
            ctx.setLineDash([5, 5]);
            ctx.stroke();
            ctx.setLineDash([]);

            // Rotating radar sweep inside storm cell
            const sweep = (now * 0.0025 + hz.id) % (Math.PI * 2);
            ctx.beginPath();
            ctx.moveTo(hx, hy);
            ctx.lineTo(hx + Math.cos(sweep) * hr, hy + Math.sin(sweep) * hr);
            ctx.strokeStyle = 'rgba(252, 165, 165, 0.6)';
            ctx.lineWidth = 2;
            ctx.stroke();

            ctx.fillStyle = '#FCA5A5';
            ctx.font = '600 10px "IBM Plex Mono", monospace';
            ctx.textAlign = 'center';
            ctx.fillText('▲ STORM', hx, hy + 4);
            ctx.restore();
          });

          // 5. Battery Power-Up Pickups
          pickupsRef.current.forEach((pk) => {
            if (!pk.active) return;
            const px = w / 2 + pk.x * 8;
            const py = h / 2 + pk.y * 8 + Math.sin(now * 0.004 + pk.id) * 3;

            ctx.save();
            ctx.translate(px, py);
            ctx.fillStyle = 'rgba(52, 211, 153, 0.2)';
            ctx.beginPath();
            ctx.arc(0, 0, 18, 0, Math.PI * 2);
            ctx.fill();

            ctx.rotate(Math.PI / 4);
            ctx.fillStyle = '#34D399';
            ctx.strokeStyle = '#ECFDF5';
            ctx.lineWidth = 1.5;
            ctx.fillRect(-8, -8, 16, 16);
            ctx.strokeRect(-8, -8, 16, 16);
            ctx.restore();

            ctx.save();
            ctx.fillStyle = '#A7F3D0';
            ctx.font = '600 10px "IBM Plex Mono", monospace';
            ctx.textAlign = 'center';
            ctx.fillText('+20% BAT', px, py + 28);
            ctx.restore();
          });

          // 6. Game Waypoints / Recon Targets
          const targets = targetsRef.current;
          const activeTarget = targets.find((t) => !t.collected);
          const cx = w / 2 + s.x * 8;
          const cy = h / 2 + s.y * 8;

          // Subtle guidance line from drone to active target
          if (activeTarget && s.flying) {
            const tx = w / 2 + activeTarget.x * 8;
            const ty = h / 2 + activeTarget.y * 8;
            ctx.save();
            ctx.setLineDash([4, 6]);
            ctx.strokeStyle = 'rgba(244, 199, 107, 0.42)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(tx, ty);
            ctx.stroke();
            ctx.restore();
          }

          targets.forEach((t) => {
            if (t.collected) return;
            const tx = w / 2 + t.x * 8;
            const ty = h / 2 + t.y * 8;
            const tr = t.radius * 8;
            const isActive = activeTarget?.id === t.id;
            const dist = Math.hypot(s.x - t.x, s.y - t.y);
            const inXY = dist <= t.radius;
            const inAlt = s.z >= t.minAlt && s.z <= t.maxAlt;
            const readyToCapture = isActive && inXY && inAlt;

            ctx.save();
            const pulse = isActive ? Math.sin(now * 0.006) * 4 : 0;

            if (t.kind === 'recon') {
              // Recon target square reticle
              const half = tr * 0.85 + pulse * 0.5;
              ctx.strokeStyle = readyToCapture
                ? '#34D399'
                : isActive
                  ? config.accentColor
                  : 'rgba(157, 176, 199, 0.35)';
              ctx.lineWidth = isActive ? 2.5 : 1.25;
              ctx.strokeRect(tx - half, ty - half, half * 2, half * 2);

              // Crosshair ticks
              ctx.beginPath();
              ctx.moveTo(tx - 10, ty);
              ctx.lineTo(tx + 10, ty);
              ctx.moveTo(tx, ty - 10);
              ctx.lineTo(tx, ty + 10);
              ctx.stroke();
            } else {
              // Aerial checkpoint ring
              ctx.beginPath();
              ctx.arc(tx, ty, tr + pulse, 0, Math.PI * 2);
              ctx.strokeStyle = readyToCapture
                ? '#34D399'
                : isActive
                  ? config.accentColor
                  : 'rgba(157, 176, 199, 0.32)';
              ctx.lineWidth = isActive ? 3 : 1.25;
              ctx.stroke();

              if (isActive) {
                ctx.beginPath();
                ctx.arc(tx, ty, tr * 0.55, 0, Math.PI * 2);
                ctx.strokeStyle = 'rgba(86, 216, 232, 0.55)';
                ctx.lineWidth = 1.25;
                ctx.stroke();
              }
            }

            // Target label & altitude band
            ctx.textAlign = 'center';
            ctx.fillStyle = isActive ? '#EAF2FB' : '#7C93AD';
            ctx.font = '600 11px "IBM Plex Mono", monospace';
            const prefix = t.kind === 'recon' ? 'RECON' : 'WP';
            ctx.fillText(`${prefix} ${t.id}`, tx, ty - tr - 10);

            if (isActive) {
              ctx.fillStyle = inAlt ? '#34D399' : '#F4C76B';
              ctx.font = '500 10px "IBM Plex Mono", monospace';
              ctx.fillText(
                `ALT ${t.minAlt}-${t.maxAlt}m`,
                tx,
                ty + tr + 15
              );
              if (t.kind === 'recon' && readyToCapture) {
                ctx.fillStyle = '#34D399';
                ctx.fillText('PRESS C / CAPTURE', tx, ty + tr + 29);
              }
            }
            ctx.restore();
          });

          // 7. Flight Breadcrumb Trail
          const trail = trailRef.current;
          if (trail.length > 1) {
            ctx.save();
            ctx.beginPath();
            for (let i = 0; i < trail.length; i++) {
              const px = w / 2 + trail[i].x * 8;
              const py = h / 2 + trail[i].y * 8;
              if (i === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.strokeStyle =
              cameraMode === 'thermal'
                ? 'rgba(52, 211, 153, 0.45)'
                : 'rgba(86, 216, 232, 0.4)';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.restore();
          }

          // 8. Particle Bursts
          const particles = particlesRef.current;
          for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            ctx.save();
            ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(w / 2 + p.x * 8, h / 2 + p.y * 8, p.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          // 9. Drone Shadow & Body
          const scale = 1 + s.z * 0.007;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.scale(scale, scale);

          const shadowOffset = 6 + s.z * 0.35;
          ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
          ctx.beginPath();
          ctx.ellipse(shadowOffset * 0.5, shadowOffset + 8, 42, 17, 0, 0, Math.PI * 2);
          ctx.fill();

          if (cameraMode === 'thermal' && s.flying) {
            const heat = ctx.createRadialGradient(0, 0, 4, 0, 0, 56);
            heat.addColorStop(0, 'rgba(244, 199, 107, 0.55)');
            heat.addColorStop(0.6, 'rgba(239, 68, 68, 0.2)');
            heat.addColorStop(1, 'rgba(239, 68, 68, 0)');
            ctx.fillStyle = heat;
            ctx.beginPath();
            ctx.arc(0, 0, 56, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.rotate(rad(s.heading));

          const armColor = cameraMode === 'thermal' ? '#34D399' : '#56D8E8';
          ctx.strokeStyle = armColor;
          ctx.lineWidth = 7;
          ctx.lineCap = 'round';
          [
            [-34, -24, 34, 24],
            [-34, 24, 34, -24],
          ].forEach(([x1, y1, x2, y2]) => {
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();
          });

          const rotors: Array<[number, number, boolean]> = [
            [-34, -24, true],
            [34, -24, true],
            [-34, 24, false],
            [34, 24, false],
          ];

          rotors.forEach(([rx, ry, isFront], idx) => {
            ctx.beginPath();
            ctx.arc(rx, ry, 13, 0, Math.PI * 2);
            ctx.fillStyle = isFront ? config.accentColor : armColor;
            ctx.fill();
            ctx.strokeStyle = '#DCEAF7';
            ctx.lineWidth = 1.75;
            ctx.stroke();

            const bladeSpin = rotorAngleRef.current * (idx % 2 === 0 ? 1 : -1);
            ctx.save();
            ctx.translate(rx, ry);
            ctx.rotate(bladeSpin);
            ctx.strokeStyle = s.flying ? 'rgba(255,255,255,0.85)' : 'rgba(15,27,45,0.65)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(-10, 0);
            ctx.lineTo(10, 0);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(0, -10);
            ctx.lineTo(0, 10);
            ctx.stroke();
            ctx.restore();
          });

          ctx.fillStyle = '#EAF2FB';
          ctx.fillRect(-14, -11, 28, 22);
          ctx.strokeStyle = '#1E324B';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(-14, -11, 28, 22);

          ctx.fillStyle = config.accentColor;
          ctx.beginPath();
          ctx.moveTo(0, -23);
          ctx.lineTo(-8, -9);
          ctx.lineTo(8, -9);
          ctx.closePath();
          ctx.fill();

          ctx.restore();

          // 10. Canvas HUD Overlay
          const speedKmh = (Math.hypot(s.vx, s.vy) * 3.6).toFixed(1);
          ctx.save();
          ctx.fillStyle = '#D8E7F5';
          ctx.font = '600 15px "Plus Jakarta Sans", system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.fillText(MODE_LABELS[gameSession.mode], 22, 32);

          ctx.font = '500 12px "IBM Plex Mono", monospace';
          ctx.fillStyle = '#9DB0C7';
          ctx.fillText(`ALT  ${s.z.toFixed(1)} m`, 22, 54);
          ctx.fillText(`HDG  ${String(Math.round(s.heading)).padStart(3, '0')}°`, 22, 72);
          ctx.fillText(`SPD  ${speedKmh} km/h`, 22, 90);
          ctx.fillText(`CAM  ${CAMERA_LABELS[cameraMode]}`, 22, 108);

          let alertY = 32;
          ctx.textAlign = 'right';
          if (nearBoundary) {
            ctx.fillStyle = '#FCA5A5';
            ctx.font = '600 12px "IBM Plex Mono", monospace';
            ctx.fillText('▲ BOUNDARY PROXIMITY', w - 22, alertY);
            alertY += 20;
          }
          if (s.battery < 20) {
            ctx.fillStyle = '#FCA5A5';
            ctx.font = '600 12px "IBM Plex Mono", monospace';
            ctx.fillText('▲ LOW BATTERY (<20%)', w - 22, alertY);
            alertY += 20;
          }
          if (s.hull < 50 && gameSession.mode !== 'free') {
            ctx.fillStyle = '#FCA5A5';
            ctx.font = '600 12px "IBM Plex Mono", monospace';
            ctx.fillText(`▲ HULL ${Math.round(s.hull)}%`, w - 22, alertY);
          }

          ctx.fillStyle = '#7C93AD';
          ctx.font = '500 11px "IBM Plex Mono", monospace';
          ctx.fillText('SIMULATION ONLY', w - 22, h - 20);
          ctx.restore();
        }
      }
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [
    cameraMode,
    config.accentColor,
    droneRef,
    gameSession.mode,
    hazardsRef,
    particlesRef,
    pickupsRef,
    targetsRef,
    trailRef,
    windRef,
  ]);

  const isGameMode = gameSession.mode !== 'free';
  const currentBest =
    gameSession.mode === 'rally'
      ? highScores.rally
      : gameSession.mode === 'recon'
        ? highScores.recon
        : highScores.storm;

  return (
    <div className="bg-[#0F1B2D] border border-[#1E324B] rounded-xl overflow-hidden flex flex-col">
      {/* Stage Mode & Camera Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-[#1E324B]">
        {/* Game Mode Selector */}
        <div
          className="flex items-center gap-1 p-1 bg-[#091423] border border-[#1E324B] rounded-lg overflow-x-auto"
          role="group"
          aria-label="Simulation mode"
        >
          {(['free', 'rally', 'recon', 'storm'] as GameMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => onSelectGameMode(mode)}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                gameSession.mode === mode
                  ? 'bg-[#1A2D45] text-[#EAF2FB] border border-[#2F4B6E]'
                  : 'text-[#9DB0C7] hover:text-[#EAF2FB] border border-transparent'
              }`}
            >
              {MODE_LABELS[mode]}
            </button>
          ))}
        </div>

        {/* Camera Mode, Sound Toggle, Capture */}
        <div className="flex items-center gap-2">
          <div
            className="hidden sm:flex items-center gap-1 p-1 bg-[#091423] border border-[#1E324B] rounded-lg"
            role="group"
            aria-label="Camera mode"
          >
            {(['grid', 'topographic', 'thermal'] as CameraMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => onCameraModeChange(mode)}
                className={`px-2 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  cameraMode === mode
                    ? 'bg-[#1A2D45] text-[#EAF2FB] border border-[#2F4B6E]'
                    : 'text-[#9DB0C7] hover:text-[#EAF2FB] border border-transparent'
                }`}
              >
                {CAMERA_LABELS[mode]}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onToggleSound}
            title={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
            aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
            className="p-2 rounded-lg bg-[#1A2D45] border border-[#2F4B6E] text-[#EAF2FB] hover:border-[#56D8E8] transition-colors cursor-pointer"
          >
            {soundEnabled ? (
              <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 text-[#9DB0C7]" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={triggerCapture}
            title="Capture aerial snapshot (C)"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#1A2D45] border border-[#2F4B6E] text-[#EAF2FB] hover:border-[#56D8E8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Capture</span>
          </button>
        </div>
      </div>

      {/* Live Game HUD Strip (visible in Rally, Recon, Storm modes) */}
      {isGameMode ? (
        <div className="px-4 py-2 border-b border-[#1E324B] bg-[#0B1523] flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-4 font-mono tabular-nums">
            <span>
              <span className="text-[#9DB0C7]">SCORE </span>
              <strong className="text-[#F4C76B]">{gameSession.score}</strong>
            </span>
            <span>
              <span className="text-[#9DB0C7]">COMBO </span>
              <strong className="text-[#56D8E8]">{gameSession.combo}×</strong>
            </span>
            <span>
              <span className="text-[#9DB0C7]">TIME </span>
              <strong
                className={
                  gameSession.timeLeft <= 15 ? 'text-[#FCA5A5]' : 'text-[#EAF2FB]'
                }
              >
                {gameSession.timeLeft.toFixed(1)}s
              </strong>
            </span>
            <span>
              <span className="text-[#9DB0C7]">TARGETS </span>
              <strong className="text-[#EAF2FB]">
                {gameSession.targetsCleared}/{gameSession.targetsTotal}
              </strong>
            </span>
            <span>
              <span className="text-[#9DB0C7]">BEST </span>
              <strong className="text-[#EAF2FB]">{currentBest}</strong>
            </span>
          </div>

          <div className="flex items-center gap-3 text-xs text-[#9DB0C7]">
            <span className="font-mono">
              {flying ? 'AIRBORNE' : 'GROUNDED'}
            </span>
            {boundaryWarning && (
              <span className="font-mono text-[#FCA5A5]">▲ Boundary</span>
            )}
            {lowBattery && (
              <span className="font-mono text-[#FCA5A5]">▲ Low Battery</span>
            )}
          </div>
        </div>
      ) : (
        <div className="px-4 py-2 border-b border-[#1E324B] bg-[#0B1523] flex flex-wrap items-center justify-between gap-3 text-xs text-[#9DB0C7]">
          <div className="flex items-center gap-3">
            <span className="font-mono text-[#EAF2FB]">
              {flying ? 'AIRBORNE' : 'GROUNDED'}
            </span>
            {boundaryWarning && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-[#FCA5A5]">▲ Boundary Warning</span>
              </>
            )}
            {lowBattery && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-[#FCA5A5]">▲ Low Battery</span>
              </>
            )}
          </div>
          <span className="text-xs text-[#9DB0C7]">
            Hold W/A/S/D to fly smoothly · Press C to capture
          </span>
        </div>
      )}

      {/* Main 16:10 Interactive Canvas + Game Overlays */}
      <div className="relative bg-[#091423]">
        <canvas
          ref={canvasRef}
          width={960}
          height={600}
          aria-label="Virtual drone flight simulation"
          className="block w-full h-auto aspect-[16/10]"
        />

        {shutterFlash && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-white/35 transition-opacity duration-150"
          />
        )}

        {/* Ready Briefing Overlay for Game Modes */}
        {isGameMode && gameSession.phase === 'ready' && (
          <div className="absolute inset-0 bg-[#07101C]/75 flex items-center justify-center p-6">
            <div className="max-w-md w-full bg-[#0F1B2D] border border-[#2C4768] rounded-xl p-6 text-center space-y-4">
              <div>
                <div className="text-xs font-mono text-[#56D8E8] mb-1">
                  GAME MISSION BRIEFING
                </div>
                <h3 className="text-xl font-bold text-[#EAF2FB]">
                  {MODE_LABELS[gameSession.mode]}
                </h3>
                <p className="text-sm text-[#9DB0C7] mt-2 leading-relaxed">
                  {MODE_OBJECTIVES[gameSession.mode]}
                </p>
              </div>

              <div className="grid grid-cols-3 border border-[#1E324B] rounded-lg bg-[#091423] divide-x divide-[#1E324B] py-2.5 text-xs font-mono tabular-nums">
                <div>
                  <div className="text-[#9DB0C7]">Targets</div>
                  <div className="text-[#EAF2FB] font-semibold mt-0.5">
                    {gameSession.targetsTotal}
                  </div>
                </div>
                <div>
                  <div className="text-[#9DB0C7]">Time Limit</div>
                  <div className="text-[#EAF2FB] font-semibold mt-0.5">
                    {gameSession.timeLeft.toFixed(0)}s
                  </div>
                </div>
                <div>
                  <div className="text-[#9DB0C7]">Best Score</div>
                  <div className="text-[#F4C76B] font-semibold mt-0.5">
                    {currentBest}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={onStartGame}
                style={{
                  backgroundColor: config.accentColor,
                  borderColor: config.accentColor,
                }}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-bold rounded-lg text-[#131518] hover:opacity-90 transition cursor-pointer whitespace-nowrap"
              >
                <Play className="w-4 h-4" aria-hidden="true" />
                <span>Start Mission</span>
              </button>
            </div>
          </div>
        )}

        {/* Victory / Game Over Summary Overlay */}
        {isGameMode &&
          (gameSession.phase === 'victory' || gameSession.phase === 'gameover') && (
            <div className="absolute inset-0 bg-[#07101C]/80 flex items-center justify-center p-6">
              <div className="max-w-md w-full bg-[#0F1B2D] border border-[#2C4768] rounded-xl p-6 text-center space-y-4">
                <div>
                  <div
                    className={`text-xs font-mono font-semibold mb-1 ${
                      gameSession.phase === 'victory'
                        ? 'text-[#34D399]'
                        : 'text-[#FCA5A5]'
                    }`}
                  >
                    {gameSession.phase === 'victory'
                      ? 'MISSION COMPLETE'
                      : 'MISSION ENDED'}
                  </div>
                  <h3 className="text-xl font-bold text-[#EAF2FB]">
                    {MODE_LABELS[gameSession.mode]}
                  </h3>
                  <p className="text-sm text-[#9DB0C7] mt-1">
                    {gameSession.reason}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-px bg-[#1E324B] border border-[#1E324B] rounded-lg overflow-hidden text-xs font-mono tabular-nums">
                  <div className="bg-[#091423] p-3">
                    <div className="text-[#9DB0C7]">Final Score</div>
                    <div className="text-lg font-bold text-[#F4C76B] mt-0.5">
                      {gameSession.score}
                    </div>
                  </div>
                  <div className="bg-[#091423] p-3">
                    <div className="text-[#9DB0C7]">Best Score</div>
                    <div className="text-lg font-bold text-[#EAF2FB] mt-0.5">
                      {currentBest}
                    </div>
                  </div>
                  <div className="bg-[#091423] p-3">
                    <div className="text-[#9DB0C7]">Targets Cleared</div>
                    <div className="text-base font-semibold text-[#EAF2FB] mt-0.5">
                      {gameSession.targetsCleared} / {gameSession.targetsTotal}
                    </div>
                  </div>
                  <div className="bg-[#091423] p-3">
                    <div className="text-[#9DB0C7]">Peak Combo</div>
                    <div className="text-base font-semibold text-[#56D8E8] mt-0.5">
                      {gameSession.bestCombo}×
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={onStartGame}
                    style={{
                      backgroundColor: config.accentColor,
                      borderColor: config.accentColor,
                    }}
                    className="flex-1 px-4 py-2.5 text-xs font-bold rounded-lg text-[#131518] hover:opacity-90 transition cursor-pointer whitespace-nowrap"
                  >
                    Play Again
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectGameMode('free')}
                    className="px-4 py-2.5 text-xs font-semibold rounded-lg bg-[#172A41] border border-[#2C4768] text-[#EAF2FB] hover:border-[#56D8E8] transition cursor-pointer whitespace-nowrap"
                  >
                    Free Flight
                  </button>
                </div>
              </div>
            </div>
          )}
      </div>

      {/* Tactile On-Screen Flight Deck Bar */}
      <div className="px-4 py-2.5 border-t border-[#1E324B] bg-[#0B1523] flex flex-wrap items-center justify-between gap-3">
        <div
          className="flex items-center gap-1.5"
          role="group"
          aria-label="Directional thrust controls"
        >
          <span className="text-xs text-[#9DB0C7] mr-1">Move:</span>
          <button
            type="button"
            onClick={() => onMoveInput(1, 0)}
            title="Move Forward (W)"
            aria-label="Move Forward"
            className="p-2 rounded-lg bg-[#142438] border border-[#243B57] text-[#EAF2FB] hover:border-[#56D8E8] active:scale-95 transition cursor-pointer"
          >
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onMoveInput(-1, 0)}
            title="Move Back (S)"
            aria-label="Move Back"
            className="p-2 rounded-lg bg-[#142438] border border-[#243B57] text-[#EAF2FB] hover:border-[#56D8E8] active:scale-95 transition cursor-pointer"
          >
            <ArrowDown className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onMoveInput(0, -1)}
            title="Move Left (A)"
            aria-label="Move Left"
            className="p-2 rounded-lg bg-[#142438] border border-[#243B57] text-[#EAF2FB] hover:border-[#56D8E8] active:scale-95 transition cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onMoveInput(0, 1)}
            title="Move Right (D)"
            aria-label="Move Right"
            className="p-2 rounded-lg bg-[#142438] border border-[#243B57] text-[#EAF2FB] hover:border-[#56D8E8] active:scale-95 transition cursor-pointer"
          >
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div
          className="flex items-center gap-1.5"
          role="group"
          aria-label="Heading and altitude controls"
        >
          <span className="text-xs text-[#9DB0C7] mr-1">Yaw &amp; Alt:</span>
          <button
            type="button"
            onClick={() => onYawInput(-10)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-[#142438] border border-[#243B57] text-[#EAF2FB] hover:border-[#56D8E8] active:scale-95 transition whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Yaw L</span>
          </button>
          <button
            type="button"
            onClick={() => onYawInput(10)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-[#142438] border border-[#243B57] text-[#EAF2FB] hover:border-[#56D8E8] active:scale-95 transition whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Yaw R</span>
          </button>
          <button
            type="button"
            onClick={() => onAltitudeInput(2)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-[#142438] border border-[#243B57] text-[#EAF2FB] hover:border-[#56D8E8] active:scale-95 transition whitespace-nowrap shrink-0 cursor-pointer"
          >
            <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Climb</span>
          </button>
          <button
            type="button"
            onClick={() => onAltitudeInput(-2)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-[#142438] border border-[#243B57] text-[#EAF2FB] hover:border-[#56D8E8] active:scale-95 transition whitespace-nowrap shrink-0 cursor-pointer"
          >
            <TrendingDown className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Descend</span>
          </button>
        </div>
      </div>
    </div>
  );
};
