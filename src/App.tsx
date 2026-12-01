import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlightCanvas } from './components/FlightCanvas';
import { LearningWorkspace } from './components/LearningWorkspace';
import { TelemetryPanel } from './components/TelemetryPanel';
import {
  BatteryPickup,
  CameraMode,
  CanvasParticle,
  CapturedPhoto,
  DroneState,
  GameMode,
  GameSession,
  HighScores,
  MissionProgress,
  SimConfig,
  StormHazard,
  WaypointTarget,
  WorkspaceTab,
} from './types/drone';
import { buildStandaloneHtml } from './utils/exportHtml';
import { generateArena } from './utils/gameGenerator';
import { soundFx } from './utils/soundFx';

const INITIAL_DRONE_STATE: DroneState = {
  x: 0,
  y: 0,
  z: 0,
  heading: 0,
  vx: 0,
  vy: 0,
  battery: 100,
  hull: 100,
  flying: false,
  mission: false,
};

const DEFAULT_CONFIG: SimConfig = {
  labTitle: 'Virtual Drone Lab',
  accentColor: '#F4C76B',
  missionAltitude: 8,
  thrustPower: 0.18,
  dragDamping: 0.94,
  batteryDrainScale: 1,
};

const HIGH_SCORES_KEY = 'virtual_drone_lab_highscores_v1';

function loadHighScores(): HighScores {
  try {
    const raw = localStorage.getItem(HIGH_SCORES_KEY);
    if (!raw) return { rally: 0, recon: 0, storm: 0 };
    const parsed = JSON.parse(raw) as Partial<HighScores>;
    return {
      rally: Number(parsed.rally) || 0,
      recon: Number(parsed.recon) || 0,
      storm: Number(parsed.storm) || 0,
    };
  } catch {
    return { rally: 0, recon: 0, storm: 0 };
  }
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const rad = (d: number) => (d * Math.PI) / 180;

export default function App() {
  const droneRef = useRef<DroneState>({ ...INITIAL_DRONE_STATE });
  const trailRef = useRef<Array<{ x: number; y: number }>>([]);
  const targetsRef = useRef<WaypointTarget[]>([]);
  const pickupsRef = useRef<BatteryPickup[]>([]);
  const hazardsRef = useRef<StormHazard[]>([]);
  const particlesRef = useRef<CanvasParticle[]>([]);
  const windRef = useRef<{ vx: number; vy: number }>({ vx: 0, vy: 0 });
  const pressedKeysRef = useRef<Set<string>>(new Set());
  const missionTimersRef = useRef<number[]>([]);
  const hazardCooldownRef = useRef<number>(0);
  const captureTriggerRef = useRef<(() => void) | null>(null);

  const [telemetry, setTelemetry] = useState<DroneState>({ ...INITIAL_DRONE_STATE });
  const [config, setConfig] = useState<SimConfig>({ ...DEFAULT_CONFIG });
  const configRef = useRef<SimConfig>(config);
  configRef.current = config;

  const [cameraMode, setCameraMode] = useState<CameraMode>('grid');
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('checklist');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [statusMessage, setStatusMessage] = useState(
    'System ready. Press Take Off or choose a game mode to fly.'
  );
  const [shutterFlash, setShutterFlash] = useState(false);
  const [photos, setPhotos] = useState<CapturedPhoto[]>([]);
  const [highScores, setHighScores] = useState<HighScores>(() => loadHighScores());

  const [gameSession, setGameSession] = useState<GameSession>({
    mode: 'free',
    phase: 'ready',
    score: 0,
    combo: 1,
    bestCombo: 1,
    timeLeft: 0,
    elapsed: 0,
    targetsCleared: 0,
    targetsTotal: 0,
    reason: '',
  });
  const gameSessionRef = useRef<GameSession>(gameSession);
  gameSessionRef.current = gameSession;

  const [progress, setProgress] = useState<MissionProgress>({
    tookOff: false,
    directionsMoved: new Set<string>(),
    rotated: false,
    changedAltitude: false,
    stabilized: false,
    landed: false,
    capturedPhoto: false,
    ranMiniMission: false,
    customizedParameter: false,
    explainedArchitecture: false,
  });

  const spawnBurst = useCallback((x: number, y: number, color: string, count = 16) => {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.3;
      const speed = 0.08 + Math.random() * 0.22;
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 32,
        maxLife: 32,
        color,
        size: 2.5 + Math.random() * 2,
      });
    }
  }, []);

  const persistHighScore = useCallback((mode: GameMode, finalScore: number) => {
    if (mode === 'free') return;
    setHighScores((prev) => {
      const existing = prev[mode];
      if (finalScore <= existing) return prev;
      const updated = { ...prev, [mode]: finalScore };
      try {
        localStorage.setItem(HIGH_SCORES_KEY, JSON.stringify(updated));
      } catch {
        // ignore storage errors
      }
      return updated;
    });
  }, []);

  const clearMissionTimers = useCallback(() => {
    missionTimersRef.current.forEach((id) => window.clearTimeout(id));
    missionTimersRef.current = [];
  }, []);

  const syncTelemetryNow = useCallback(() => {
    setTelemetry({ ...droneRef.current });
  }, []);

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      soundFx.enabled = next;
      return next;
    });
  }, []);

  const handleSelectGameMode = useCallback(
    (mode: GameMode) => {
      clearMissionTimers();
      droneRef.current = { ...INITIAL_DRONE_STATE };
      trailRef.current = [];
      particlesRef.current = [];
      windRef.current = { vx: 0, vy: 0 };

      const arena = generateArena(mode);
      targetsRef.current = arena.targets;
      pickupsRef.current = arena.pickups;
      hazardsRef.current = arena.hazards;

      const nextSession: GameSession = {
        mode,
        phase: mode === 'free' ? 'playing' : 'ready',
        score: 0,
        combo: 1,
        bestCombo: 1,
        timeLeft: arena.timeLimit,
        elapsed: 0,
        targetsCleared: 0,
        targetsTotal: arena.targets.length,
        reason: '',
      };
      gameSessionRef.current = nextSession;
      setGameSession(nextSession);

      setStatusMessage(
        mode === 'free'
          ? 'Free Flight mode active. Press Take Off to begin.'
          : `Selected ${mode.toUpperCase()} mission. Click Start Mission to launch.`
      );
      syncTelemetryNow();
    },
    [clearMissionTimers, syncTelemetryNow]
  );

  const handleStartGame = useCallback(() => {
    const mode = gameSessionRef.current.mode;
    if (mode === 'free') return;
    clearMissionTimers();

    const arena = generateArena(mode);
    targetsRef.current = arena.targets;
    pickupsRef.current = arena.pickups;
    hazardsRef.current = arena.hazards;
    particlesRef.current = [];
    trailRef.current = [{ x: 0, y: 0 }];
    windRef.current = { vx: 0, vy: 0 };
    hazardCooldownRef.current = 0;

    droneRef.current = {
      ...INITIAL_DRONE_STATE,
      flying: true,
      z: 6,
    };

    const nextSession: GameSession = {
      mode,
      phase: 'playing',
      score: 0,
      combo: 1,
      bestCombo: 1,
      timeLeft: arena.timeLimit,
      elapsed: 0,
      targetsCleared: 0,
      targetsTotal: arena.targets.length,
      reason: '',
    };
    gameSessionRef.current = nextSession;
    setGameSession(nextSession);

    setProgress((prev) => ({ ...prev, tookOff: true }));
    soundFx.playTakeOff();
    setStatusMessage('Mission launched! Follow the dashed guidance vector to your first target.');
    syncTelemetryNow();
  }, [clearMissionTimers, syncTelemetryNow]);

  const handleTakeOff = useCallback(() => {
    const gs = gameSessionRef.current;
    if (gs.mode !== 'free' && gs.phase !== 'playing') {
      handleStartGame();
      return;
    }

    const s = droneRef.current;
    if (s.battery <= 1) {
      setStatusMessage('Battery depleted. Reset the simulator to recharge.');
      return;
    }
    if (!s.flying) {
      soundFx.playTakeOff();
    }
    s.flying = true;
    s.z = Math.max(s.z, 2);
    if (trailRef.current.length === 0) {
      trailRef.current.push({ x: s.x, y: s.y });
    }
    setProgress((prev) => ({ ...prev, tookOff: true }));
    setStatusMessage('Take-off successful. Your drone is airborne.');
    syncTelemetryNow();
  }, [handleStartGame, syncTelemetryNow]);

  const handleLand = useCallback(() => {
    clearMissionTimers();
    const s = droneRef.current;
    const wasFlying = s.flying;
    s.z = 0;
    s.vx = 0;
    s.vy = 0;
    s.flying = false;
    s.mission = false;
    if (wasFlying) {
      soundFx.playLand();
      setProgress((prev) => ({ ...prev, landed: true }));
    }
    setStatusMessage('Landing complete. Flight data retained until reset.');
    syncTelemetryNow();
  }, [clearMissionTimers, syncTelemetryNow]);

  const handleStabilize = useCallback(() => {
    const s = droneRef.current;
    s.vx = 0;
    s.vy = 0;
    if (s.flying) {
      setProgress((prev) => ({ ...prev, stabilized: true }));
    }
    setStatusMessage('Stabilized: horizontal velocity set to zero.');
    syncTelemetryNow();
  }, [syncTelemetryNow]);

  const handleReset = useCallback(() => {
    clearMissionTimers();
    const mode = gameSessionRef.current.mode;
    if (mode !== 'free') {
      handleSelectGameMode(mode);
      return;
    }
    droneRef.current = { ...INITIAL_DRONE_STATE };
    trailRef.current = [];
    particlesRef.current = [];
    setStatusMessage('Simulator reset. Battery recharged to 100%.');
    syncTelemetryNow();
  }, [clearMissionTimers, handleSelectGameMode, syncTelemetryNow]);

  const handleMove = useCallback(
    (forward: number, side: number) => {
      const s = droneRef.current;
      if (!s.flying) {
        setStatusMessage('Take off first to enable flight controls.');
        return;
      }
      const a = rad(s.heading);
      const thrust = configRef.current.thrustPower;
      s.vx += (side * Math.cos(a) + forward * Math.sin(a)) * thrust;
      s.vy += (side * Math.sin(a) - forward * Math.cos(a)) * thrust;

      const dirKey = `${forward},${side}`;
      setProgress((prev) => {
        if (prev.directionsMoved.has(dirKey)) return prev;
        const nextSet = new Set(prev.directionsMoved);
        nextSet.add(dirKey);
        return { ...prev, directionsMoved: nextSet };
      });
      syncTelemetryNow();
    },
    [syncTelemetryNow]
  );

  const handleYaw = useCallback(
    (delta: number) => {
      const s = droneRef.current;
      if (!s.flying) {
        setStatusMessage('Take off first to rotate heading.');
        return;
      }
      s.heading = (s.heading + delta + 360) % 360;
      setProgress((prev) => (prev.rotated ? prev : { ...prev, rotated: true }));
      syncTelemetryNow();
    },
    [syncTelemetryNow]
  );

  const handleAltitude = useCallback(
    (delta: number) => {
      const s = droneRef.current;
      if (!s.flying) {
        setStatusMessage('Take off first to adjust altitude.');
        return;
      }
      s.z = clamp(s.z + delta, 0, 50);
      setProgress((prev) =>
        prev.changedAltitude ? prev : { ...prev, changedAltitude: true }
      );
      syncTelemetryNow();
    },
    [syncTelemetryNow]
  );

  const handleRunMiniMission = useCallback(() => {
    clearMissionTimers();
    if (gameSessionRef.current.mode !== 'free') {
      handleSelectGameMode('free');
    }

    const s = droneRef.current;
    if (s.battery <= 1) {
      setStatusMessage('Battery depleted. Reset the simulator to recharge.');
      return;
    }

    if (!s.flying) {
      s.flying = true;
      s.z = Math.max(s.z, 2);
      soundFx.playTakeOff();
      setProgress((prev) => ({ ...prev, tookOff: true }));
    }

    s.mission = true;
    const targetAlt = configRef.current.missionAltitude;
    setStatusMessage(
      `Mini mission started: climbing to ${targetAlt} m, translating, rotating, and stabilizing.`
    );

    s.z = targetAlt;
    setProgress((prev) => ({
      ...prev,
      changedAltitude: true,
      ranMiniMission: true,
    }));
    syncTelemetryNow();

    const t1 = window.setTimeout(() => {
      if (!droneRef.current.flying) return;
      droneRef.current.vy = -1.1;
      droneRef.current.vx = 0.55;
      droneRef.current.heading = 45;
      setProgress((prev) => {
        const nextSet = new Set(prev.directionsMoved);
        nextSet.add('1,0');
        nextSet.add('0,1');
        return { ...prev, directionsMoved: nextSet, rotated: true };
      });
      syncTelemetryNow();
    }, 900);

    const t2 = window.setTimeout(() => {
      if (!droneRef.current.flying) return;
      droneRef.current.vx = 0;
      droneRef.current.vy = 0;
      droneRef.current.mission = false;
      setProgress((prev) => ({ ...prev, stabilized: true }));
      setStatusMessage(
        'Mini mission complete: executed climb, translate, rotate, and hover.'
      );
      syncTelemetryNow();
    }, 3500);

    missionTimersRef.current = [t1, t2];
  }, [clearMissionTimers, handleSelectGameMode, syncTelemetryNow]);

  const handleCapturePhoto = useCallback(
    (dataUrl: string) => {
      const s = droneRef.current;
      const gs = gameSessionRef.current;

      soundFx.playShutter();
      setShutterFlash(true);
      window.setTimeout(() => setShutterFlash(false), 160);

      const now = new Date();
      const timestamp = now.toTimeString().slice(0, 8);
      const snapshot: CapturedPhoto = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp,
        x: s.x,
        y: s.y,
        z: s.z,
        heading: s.heading,
        cameraMode,
        dataUrl,
      };

      setPhotos((prev) => [snapshot, ...prev]);
      setProgress((prev) => ({ ...prev, capturedPhoto: true }));

      // Check Survey Recon objective capture
      if (gs.mode === 'recon' && gs.phase === 'playing' && s.flying) {
        const activeTarget = targetsRef.current.find((t) => !t.collected);
        if (activeTarget) {
          const dist = Math.hypot(s.x - activeTarget.x, s.y - activeTarget.y);
          const inAlt = s.z >= activeTarget.minAlt && s.z <= activeTarget.maxAlt;
          if (dist <= activeTarget.radius && inAlt) {
            activeTarget.collected = true;
            s.battery = Math.min(100, s.battery + 10);
            spawnBurst(activeTarget.x, activeTarget.y, '#34D399', 20);

            const nextCleared = gs.targetsCleared + 1;
            const nextCombo = gs.combo + 1;
            const gained = 200 * gs.combo;
            const isComplete = nextCleared >= gs.targetsTotal;
            const timeBonus = isComplete ? Math.round(gs.timeLeft * 15) : 0;
            const totalScore = gs.score + gained + timeBonus;

            if (isComplete) {
              soundFx.playVictory();
              persistHighScore('recon', totalScore);
            } else {
              soundFx.playCheckpoint(gs.combo);
            }

            const updatedSession: GameSession = {
              ...gs,
              phase: isComplete ? 'victory' : 'playing',
              score: totalScore,
              combo: isComplete ? gs.combo : nextCombo,
              bestCombo: Math.max(gs.bestCombo, gs.combo),
              targetsCleared: nextCleared,
              reason: isComplete
                ? `All ${gs.targetsTotal} recon targets photographed with ${gs.timeLeft.toFixed(1)}s remaining.`
                : '',
            };
            gameSessionRef.current = updatedSession;
            setGameSession(updatedSession);
            setStatusMessage(
              isComplete
                ? `Survey Recon complete! Final score: ${totalScore}.`
                : `Recon target #${activeTarget.id} captured (+${gained} pts, +10% battery).`
            );
            syncTelemetryNow();
            return;
          }
        }
      }

      setStatusMessage(
        `Captured aerial frame at (${s.x.toFixed(1)}, ${s.y.toFixed(1)}), ALT ${s.z.toFixed(1)} m.`
      );
    },
    [cameraMode, persistHighScore, spawnBurst, syncTelemetryNow]
  );

  // Main 60fps simulation, smooth continuous input, and game logic loop
  useEffect(() => {
    let rafId = 0;
    let lastFrame = performance.now();
    let lastUiSync = 0;
    let lastTrailSample = 0;

    const tick = (now: number) => {
      const dtMs = Math.min(50, now - lastFrame);
      lastFrame = now;
      const dtFactor = dtMs / 16.667;

      const s = droneRef.current;
      const cfg = configRef.current;
      const gs = gameSessionRef.current;
      const keys = pressedKeysRef.current;

      // Update particle lifetimes
      const particles = particlesRef.current;
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * dtFactor;
        p.y += p.vy * dtFactor;
        p.life -= dtFactor;
        if (p.life <= 0) {
          particles.splice(i, 1);
        }
      }

      // Smooth continuous keyboard flight when keys are held
      if (s.flying && (gs.mode === 'free' || gs.phase === 'playing')) {
        let fInput = 0;
        let sInput = 0;
        if (keys.has('w') || keys.has('arrowup')) fInput += 1;
        if (keys.has('s') || keys.has('arrowdown')) fInput -= 1;
        if (keys.has('a') || keys.has('arrowleft')) sInput -= 1;
        if (keys.has('d') || keys.has('arrowright')) sInput += 1;

        if (fInput !== 0 || sInput !== 0) {
          const mag = Math.hypot(fInput, sInput);
          const fn = fInput / mag;
          const sn = sInput / mag;
          const a = rad(s.heading);
          const contThrust = cfg.thrustPower * 0.42 * dtFactor;
          s.vx += (sn * Math.cos(a) + fn * Math.sin(a)) * contThrust;
          s.vy += (sn * Math.sin(a) - fn * Math.cos(a)) * contThrust;

          setProgress((prev) => {
            const nextSet = new Set(prev.directionsMoved);
            let changed = false;
            if (fInput > 0 && !nextSet.has('1,0')) {
              nextSet.add('1,0');
              changed = true;
            }
            if (fInput < 0 && !nextSet.has('-1,0')) {
              nextSet.add('-1,0');
              changed = true;
            }
            if (sInput < 0 && !nextSet.has('0,-1')) {
              nextSet.add('0,-1');
              changed = true;
            }
            if (sInput > 0 && !nextSet.has('0,1')) {
              nextSet.add('0,1');
              changed = true;
            }
            return changed ? { ...prev, directionsMoved: nextSet } : prev;
          });
        }

        if (keys.has('q')) {
          s.heading = (s.heading - 2.4 * dtFactor + 360) % 360;
          setProgress((prev) => (prev.rotated ? prev : { ...prev, rotated: true }));
        }
        if (keys.has('e')) {
          s.heading = (s.heading + 2.4 * dtFactor) % 360;
          setProgress((prev) => (prev.rotated ? prev : { ...prev, rotated: true }));
        }
        if (keys.has('r')) {
          s.z = clamp(s.z + 0.25 * dtFactor, 0, 50);
          setProgress((prev) =>
            prev.changedAltitude ? prev : { ...prev, changedAltitude: true }
          );
        }
        if (keys.has('f')) {
          s.z = clamp(s.z - 0.25 * dtFactor, 0, 50);
          setProgress((prev) =>
            prev.changedAltitude ? prev : { ...prev, changedAltitude: true }
          );
        }
      }

      // Move storm hazards & wind
      if (gs.mode === 'storm' && gs.phase === 'playing') {
        windRef.current = {
          vx: Math.sin(now * 0.0005) * 0.022,
          vy: Math.cos(now * 0.00037) * 0.014,
        };
      } else {
        windRef.current = { vx: 0, vy: 0 };
      }

      hazardsRef.current.forEach((hz) => {
        if (gs.phase !== 'playing') return;
        hz.x += hz.vx * dtFactor;
        hz.y += hz.vy * dtFactor;
        if (hz.x > 42 || hz.x < -42) hz.vx *= -1;
        if (hz.y > 25 || hz.y < -25) hz.vy *= -1;
      });

      // Physics integration when airborne
      if (s.flying) {
        s.vx += windRef.current.vx * dtFactor;
        s.vy += windRef.current.vy * dtFactor;

        s.x = clamp(s.x + s.vx * dtFactor, -48, 48);
        s.y = clamp(s.y + s.vy * dtFactor, -30, 30);

        const damping = Math.pow(cfg.dragDamping, dtFactor);
        s.vx *= damping;
        s.vy *= damping;

        if (Math.abs(s.vx) < 0.001) s.vx = 0;
        if (Math.abs(s.vy) < 0.001) s.vy = 0;

        s.battery = Math.max(
          0,
          s.battery -
            (0.025 + s.z * 0.0008) * cfg.batteryDrainScale * dtFactor
        );

        if (now - lastTrailSample > 90) {
          const trail = trailRef.current;
          const lastPt = trail[trail.length - 1];
          if (!lastPt || Math.hypot(s.x - lastPt.x, s.y - lastPt.y) > 0.25) {
            trail.push({ x: s.x, y: s.y });
            if (trail.length > 140) trail.shift();
          }
          lastTrailSample = now;
        }

        // Game mode objectives & collisions
        if (gs.mode !== 'free' && gs.phase === 'playing') {
          let sessionChanged = false;
          let nextSession = { ...gs };
          nextSession.timeLeft = Math.max(0, gs.timeLeft - dtMs / 1000);
          nextSession.elapsed += dtMs / 1000;

          // 1. Collect Battery Pickups
          pickupsRef.current.forEach((pk) => {
            if (!pk.active) return;
            if (Math.hypot(s.x - pk.x, s.y - pk.y) <= 3.3) {
              pk.active = false;
              s.battery = Math.min(100, s.battery + 20);
              nextSession.score += 50;
              spawnBurst(pk.x, pk.y, '#34D399', 14);
              soundFx.playBatteryPickup();
              setStatusMessage('Battery cell collected (+20% battery, +50 pts).');
              sessionChanged = true;
            }
          });

          // 2. Check Storm Hazard collision
          for (const hz of hazardsRef.current) {
            const dist = Math.hypot(s.x - hz.x, s.y - hz.y);
            if (dist < hz.radius && now > hazardCooldownRef.current) {
              hazardCooldownRef.current = now + 1100;
              s.hull = Math.max(0, s.hull - 25);
              // Knockback away from storm core
              const nx = (s.x - hz.x) / Math.max(0.1, dist);
              const ny = (s.y - hz.y) / Math.max(0.1, dist);
              s.vx += nx * 0.7;
              s.vy += ny * 0.7;
              nextSession.combo = 1;
              spawnBurst(s.x, s.y, '#F87171', 18);
              soundFx.playDamage();
              setStatusMessage('Turbulence impact! Hull -25%, combo reset.');
              sessionChanged = true;

              if (s.hull <= 0) {
                s.flying = false;
                s.vx = 0;
                s.vy = 0;
                nextSession.phase = 'gameover';
                nextSession.reason = 'Hull breached by storm turbulence.';
                soundFx.playGameOver();
                persistHighScore(gs.mode, nextSession.score);
              }
            }
          }

          // 3. Check Waypoint Ring collection (Rally & Storm)
          if (
            nextSession.phase === 'playing' &&
            (gs.mode === 'rally' || gs.mode === 'storm')
          ) {
            const activeTarget = targetsRef.current.find((t) => !t.collected);
            if (activeTarget) {
              const dist = Math.hypot(s.x - activeTarget.x, s.y - activeTarget.y);
              const inAlt = s.z >= activeTarget.minAlt && s.z <= activeTarget.maxAlt;
              if (dist <= activeTarget.radius && inAlt) {
                activeTarget.collected = true;
                spawnBurst(activeTarget.x, activeTarget.y, cfg.accentColor, 20);
                const gained = 150 * nextSession.combo;
                nextSession.score += gained;
                nextSession.bestCombo = Math.max(
                  nextSession.bestCombo,
                  nextSession.combo
                );
                nextSession.combo += 1;
                nextSession.targetsCleared += 1;
                sessionChanged = true;

                if (nextSession.targetsCleared >= nextSession.targetsTotal) {
                  const timeBonus = Math.round(nextSession.timeLeft * 15);
                  nextSession.score += timeBonus;
                  nextSession.phase = 'victory';
                  nextSession.reason = `All ${nextSession.targetsTotal} waypoints cleared with ${nextSession.timeLeft.toFixed(1)}s remaining (+${timeBonus} time bonus).`;
                  soundFx.playVictory();
                  persistHighScore(gs.mode, nextSession.score);
                  setStatusMessage(
                    `Mission complete! Final score: ${nextSession.score}.`
                  );
                } else {
                  soundFx.playCheckpoint(nextSession.combo - 1);
                  setStatusMessage(
                    `Waypoint #${activeTarget.id} cleared (+${gained} pts, ${nextSession.combo}× combo).`
                  );
                }
              }
            }
          }

          // 4. Time / Battery failure checks
          if (nextSession.phase === 'playing' && nextSession.timeLeft <= 0) {
            s.flying = false;
            s.vx = 0;
            s.vy = 0;
            nextSession.phase = 'gameover';
            nextSession.reason = 'Mission timer expired before all targets were cleared.';
            soundFx.playGameOver();
            persistHighScore(gs.mode, nextSession.score);
            sessionChanged = true;
          } else if (nextSession.phase === 'playing' && s.battery === 0) {
            s.z = 0;
            s.vx = 0;
            s.vy = 0;
            s.flying = false;
            nextSession.phase = 'gameover';
            nextSession.reason = 'Battery depleted before mission completion.';
            soundFx.playGameOver();
            persistHighScore(gs.mode, nextSession.score);
            sessionChanged = true;
          }

          gameSessionRef.current = nextSession;
          if (sessionChanged || now - lastUiSync > 80) {
            setGameSession(nextSession);
          }
        } else if (s.battery === 0) {
          clearMissionTimers();
          s.z = 0;
          s.vx = 0;
          s.vy = 0;
          s.flying = false;
          s.mission = false;
          setStatusMessage('Battery depleted. Drone landed automatically.');
          setTelemetry({ ...s });
          lastUiSync = now;
        }
      }

      if (now - lastUiSync > 50) {
        setTelemetry({ ...s });
        if (gs.mode !== 'free' && gs.phase === 'playing') {
          setGameSession({ ...gameSessionRef.current });
        }
        lastUiSync = now;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      clearMissionTimers();
    };
  }, [clearMissionTimers, persistHighScore, spawnBurst]);

  // Keyboard flight bindings (continuous key set + discrete triggers)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }

      const k = e.key.toLowerCase();
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        e.preventDefault();
      }

      if (k === ' ') {
        handleStabilize();
        return;
      }
      if (k === 'c' && !e.repeat) {
        captureTriggerRef.current?.();
        return;
      }

      if (
        !e.repeat &&
        !droneRef.current.flying &&
        ['w', 'a', 's', 'd', 'q', 'e', 'r', 'f', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)
      ) {
        setStatusMessage('Take off first (or click Start Mission) to enable flight controls.');
      }

      pressedKeysRef.current.add(k);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      pressedKeysRef.current.delete(e.key.toLowerCase());
    };

    const onBlur = () => {
      pressedKeysRef.current.clear();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [handleStabilize]);

  const handleConfigChange = useCallback((next: Partial<SimConfig>) => {
    setConfig((prev) => ({ ...prev, ...next }));
    setProgress((prev) =>
      prev.customizedParameter ? prev : { ...prev, customizedParameter: true }
    );
  }, []);

  const handleResetConfig = useCallback(() => {
    setConfig({ ...DEFAULT_CONFIG });
  }, []);

  const handleDownloadStandalone = useCallback(() => {
    const html = buildStandaloneHtml(config);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'virtual-drone-lab.html';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setStatusMessage('Exported standalone virtual-drone-lab.html.');
  }, [config]);

  const missionScore = useMemo(() => {
    let score = 0;
    if (progress.tookOff) score += 20;
    score += Math.min(2, progress.directionsMoved.size) * 10;
    if (progress.rotated) score += 10;
    if (progress.changedAltitude) score += 10;
    if (progress.stabilized) score += 15;
    if (progress.capturedPhoto) score += 10;
    if (progress.landed) score += 15;
    return score;
  }, [progress]);

  const boundaryWarning =
    Math.abs(telemetry.x) > 40 || Math.abs(telemetry.y) > 24;
  const lowBattery = telemetry.battery < 20;

  const navigateToTab = (tab: WorkspaceTab) => {
    setActiveTab(tab);
    const el = document.getElementById('learning-workspace');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen bg-[#07101C] text-[#EAF2FB] flex flex-col">
      {/* Top Bar (3-zone contract: Wordmark — 4 single-line links — 1 primary CTA) */}
      <header className="border-b border-[#1E324B] bg-[#091423]">
        <div className="max-w-[1360px] mx-auto px-6 py-3.5 flex items-center justify-between gap-8">
          <a
            href="#flight-deck"
            className="text-lg font-bold tracking-tight text-[#EAF2FB] whitespace-nowrap shrink-0"
          >
            {config.labTitle || 'Virtual Drone Lab'}
          </a>

          <nav
            aria-label="Primary sections"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#9DB0C7]"
          >
            <a
              href="#flight-deck"
              className="hover:text-[#EAF2FB] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Flight Deck
            </a>
            <button
              type="button"
              onClick={() => navigateToTab('checklist')}
              className="hover:text-[#EAF2FB] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Checklist
            </button>
            <button
              type="button"
              onClick={() => navigateToTab('sandbox')}
              className="hover:text-[#EAF2FB] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Parameter Lab
            </button>
            <button
              type="button"
              onClick={() => navigateToTab('assessment')}
              className="hover:text-[#EAF2FB] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Assessment
            </button>
          </nav>

          <button
            type="button"
            onClick={handleDownloadStandalone}
            style={{
              backgroundColor: config.accentColor,
              borderColor: config.accentColor,
            }}
            className="px-4 py-2 text-xs font-bold rounded-lg text-[#131518] hover:opacity-90 transition whitespace-nowrap shrink-0 cursor-pointer"
          >
            Export HTML
          </button>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-[1360px] mx-auto px-6 py-6 space-y-6">
        {/* Compact Intro Heading */}
        <div id="flight-deck" className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#EAF2FB] text-balance">
              Browser Flight Simulator &amp; Arcade Mission Deck
            </h1>
            <p className="text-sm text-[#9DB0C7] mt-1">
              Fly Free Flight for the 10-minute lab or switch to Checkpoint Rally, Survey Recon, and Storm Slalom missions.
            </p>
          </div>
          <div className="text-xs text-[#9DB0C7] font-mono tabular-nums">
            <span>Best Rally {highScores.rally}</span>
            <span aria-hidden="true"> · </span>
            <span>Recon {highScores.recon}</span>
            <span aria-hidden="true"> · </span>
            <span>Storm {highScores.storm}</span>
          </div>
        </div>

        {/* Two-Zone Flight Sandbox */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-8">
            <FlightCanvas
              droneRef={droneRef}
              trailRef={trailRef}
              targetsRef={targetsRef}
              pickupsRef={pickupsRef}
              hazardsRef={hazardsRef}
              particlesRef={particlesRef}
              windRef={windRef}
              config={config}
              cameraMode={cameraMode}
              onCameraModeChange={setCameraMode}
              gameSession={gameSession}
              highScores={highScores}
              onSelectGameMode={handleSelectGameMode}
              onStartGame={handleStartGame}
              soundEnabled={soundEnabled}
              onToggleSound={handleToggleSound}
              onCapturePhoto={handleCapturePhoto}
              onMoveInput={handleMove}
              onYawInput={handleYaw}
              onAltitudeInput={handleAltitude}
              shutterFlash={shutterFlash}
              flying={telemetry.flying}
              boundaryWarning={boundaryWarning}
              lowBattery={lowBattery}
              captureTriggerRef={captureTriggerRef}
            />
          </div>

          <div className="lg:col-span-4 flex flex-col">
            <TelemetryPanel
              telemetry={telemetry}
              config={config}
              gameMode={gameSession.mode}
              photoCount={photos.length}
              missionScore={missionScore}
              statusMessage={statusMessage}
              onTakeOff={handleTakeOff}
              onLand={handleLand}
              onReset={handleReset}
              onStabilize={handleStabilize}
              onRunMiniMission={handleRunMiniMission}
            />
          </div>
        </div>

        {/* Interactive Educational Workspace */}
        <LearningWorkspace
          activeTab={activeTab}
          onTabChange={setActiveTab}
          telemetry={telemetry}
          config={config}
          onConfigChange={handleConfigChange}
          onResetConfig={handleResetConfig}
          onDownloadStandalone={handleDownloadStandalone}
          progress={progress}
          onToggleExplained={() =>
            setProgress((prev) => ({
              ...prev,
              explainedArchitecture: !prev.explainedArchitecture,
            }))
          }
          missionScore={missionScore}
          photos={photos}
          onClearPhotos={() => setPhotos([])}
        />
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-[#1E324B] mt-6 py-5 px-6 text-center text-xs text-[#9DB0C7]">
        Learning prototype only — visual browser simulation that does not connect to or control a physical drone · Powered by SarlaYash Mission
      </footer>
    </div>
  );
}
