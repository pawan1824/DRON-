import React from 'react';
import { DroneState, GameMode, SimConfig } from '../types/drone';

interface TelemetryPanelProps {
  telemetry: DroneState;
  config: SimConfig;
  gameMode: GameMode;
  photoCount: number;
  missionScore: number;
  statusMessage: string;
  onTakeOff: () => void;
  onLand: () => void;
  onReset: () => void;
  onStabilize: () => void;
  onRunMiniMission: () => void;
}

export const TelemetryPanel: React.FC<TelemetryPanelProps> = ({
  telemetry,
  config,
  gameMode,
  photoCount,
  missionScore,
  statusMessage,
  onTakeOff,
  onLand,
  onReset,
  onStabilize,
  onRunMiniMission,
}) => {
  const speedKmh = (Math.hypot(telemetry.vx, telemetry.vy) * 3.6).toFixed(1);
  const batteryPct = Math.round(telemetry.battery);
  const hullPct = Math.round(telemetry.hull);
  const isLowBattery = telemetry.battery < 20;
  const isLowHull = telemetry.hull < 40;
  const isGameMode = gameMode !== 'free';

  return (
    <aside className="flex-1 bg-[#0F1B2D] border border-[#1E324B] rounded-xl p-4 flex flex-col justify-between gap-4">
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-semibold tracking-tight text-[#EAF2FB]">
            Live Telemetry
          </h2>
          <span className="text-xs font-mono tabular-nums text-[#9DB0C7]">
            Lab {missionScore}/100
          </span>
        </div>

        {/* Hairline Telemetry Grid */}
        <div className="grid grid-cols-2 border border-[#1E324B] rounded-lg overflow-hidden bg-[#091423]">
          <div className="p-3 border-b border-r border-[#1E324B]">
            <div className="text-xs text-[#9DB0C7]">Altitude</div>
            <div className="text-lg font-mono font-semibold tabular-nums text-[#EAF2FB] mt-0.5">
              {telemetry.z.toFixed(1)} m
            </div>
          </div>

          <div className="p-3 border-b border-[#1E324B]">
            <div className="text-xs text-[#9DB0C7]">Speed</div>
            <div className="text-lg font-mono font-semibold tabular-nums text-[#EAF2FB] mt-0.5">
              {speedKmh} km/h
            </div>
          </div>

          <div className="p-3 border-b border-r border-[#1E324B]">
            <div className="text-xs text-[#9DB0C7]">Heading</div>
            <div className="text-lg font-mono font-semibold tabular-nums text-[#EAF2FB] mt-0.5">
              {String(Math.round(telemetry.heading)).padStart(3, '0')}°
            </div>
          </div>

          <div className="p-3 border-b border-[#1E324B]">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#9DB0C7]">Battery</span>
              <span
                className={`font-mono font-medium ${
                  isLowBattery ? 'text-[#FCA5A5]' : 'text-[#56D8E8]'
                }`}
              >
                {isLowBattery ? 'LOW' : 'NOMINAL'}
              </span>
            </div>
            <div className="text-lg font-mono font-semibold tabular-nums text-[#EAF2FB] mt-0.5">
              {batteryPct}%
            </div>
            <div className="h-1.5 w-full bg-[#1D3148] rounded-full overflow-hidden mt-1.5">
              <div
                className="h-full transition-[width] duration-150"
                style={{
                  width: `${Math.max(0, Math.min(100, telemetry.battery))}%`,
                  backgroundColor: isLowBattery ? '#EF4444' : '#56D8E8',
                }}
              />
            </div>
          </div>

          <div className="p-3 border-b border-r border-[#1E324B]">
            <div className="text-xs text-[#9DB0C7]">Position X</div>
            <div className="text-lg font-mono font-semibold tabular-nums text-[#EAF2FB] mt-0.5">
              {telemetry.x.toFixed(1)}
            </div>
          </div>

          <div className="p-3 border-b border-[#1E324B]">
            <div className="text-xs text-[#9DB0C7]">Position Y</div>
            <div className="text-lg font-mono font-semibold tabular-nums text-[#EAF2FB] mt-0.5">
              {telemetry.y.toFixed(1)}
            </div>
          </div>

          {isGameMode ? (
            <div className="p-3 border-r border-[#1E324B]">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#9DB0C7]">Hull</span>
                <span
                  className={`font-mono font-medium ${
                    isLowHull ? 'text-[#FCA5A5]' : 'text-[#34D399]'
                  }`}
                >
                  {isLowHull ? 'CRITICAL' : 'INTACT'}
                </span>
              </div>
              <div className="text-base font-mono font-semibold tabular-nums text-[#EAF2FB] mt-0.5">
                {hullPct}%
              </div>
            </div>
          ) : (
            <div className="p-3 border-r border-[#1E324B]">
              <div className="text-xs text-[#9DB0C7]">Photos</div>
              <div className="text-base font-mono font-semibold tabular-nums text-[#EAF2FB] mt-0.5">
                {photoCount} captured
              </div>
            </div>
          )}

          <div className="p-3">
            <div className="text-xs text-[#9DB0C7]">Flight Mode</div>
            <div className="text-base font-mono font-semibold text-[#EAF2FB] mt-0.5">
              {telemetry.mission
                ? 'Mission'
                : telemetry.flying
                  ? 'Manual'
                  : 'Standby'}
            </div>
          </div>
        </div>

        {/* Flight Action Buttons */}
        <div className="grid grid-cols-2 gap-2 mt-4">
          <button
            type="button"
            onClick={onTakeOff}
            style={{
              backgroundColor: config.accentColor,
              borderColor: config.accentColor,
            }}
            className="px-4 py-2.5 text-xs font-bold rounded-lg text-[#131518] hover:opacity-90 active:scale-[0.99] transition whitespace-nowrap shrink-0 cursor-pointer"
          >
            ▲ Take Off
          </button>

          <button
            type="button"
            onClick={onLand}
            className="px-4 py-2.5 text-xs font-semibold rounded-lg bg-[#172A41] border border-[#2C4768] text-[#EAF2FB] hover:border-[#56D8E8] active:scale-[0.99] transition whitespace-nowrap shrink-0 cursor-pointer"
          >
            ▼ Land
          </button>

          <button
            type="button"
            onClick={onStabilize}
            className="px-4 py-2.5 text-xs font-semibold rounded-lg bg-[#172A41] border border-[#2C4768] text-[#EAF2FB] hover:border-[#56D8E8] active:scale-[0.99] transition whitespace-nowrap shrink-0 cursor-pointer"
          >
            Stabilize
          </button>

          <button
            type="button"
            onClick={onReset}
            className="px-4 py-2.5 text-xs font-semibold rounded-lg bg-[#172A41] border border-[#2C4768] text-[#EAF2FB] hover:border-[#56D8E8] active:scale-[0.99] transition whitespace-nowrap shrink-0 cursor-pointer"
          >
            Reset
          </button>

          <button
            type="button"
            onClick={onRunMiniMission}
            className="col-span-2 px-4 py-2.5 text-xs font-semibold rounded-lg bg-[#172A41] border border-[#2C4768] text-[#EAF2FB] hover:border-[#56D8E8] active:scale-[0.99] transition whitespace-nowrap shrink-0 cursor-pointer"
          >
            Run Mini Mission ({config.missionAltitude} m target)
          </button>
        </div>

        {/* Keyboard Controls Guide */}
        <div className="mt-4 pt-3.5 border-t border-[#1E324B]">
          <h3 className="text-xs font-semibold text-[#EAF2FB] mb-2">
            Keyboard Controls
          </h3>
          <div className="space-y-1.5 text-xs text-[#9DB0C7]">
            <div className="flex items-center justify-between gap-2">
              <span>Move (hold for smooth flight)</span>
              <span className="shrink-0 font-mono text-[#EAF2FB]">
                <kbd className="px-1.5 py-0.5 bg-[#192C42] border border-[#2D4866] rounded">W</kbd>{' '}
                <kbd className="px-1.5 py-0.5 bg-[#192C42] border border-[#2D4866] rounded">A</kbd>{' '}
                <kbd className="px-1.5 py-0.5 bg-[#192C42] border border-[#2D4866] rounded">S</kbd>{' '}
                <kbd className="px-1.5 py-0.5 bg-[#192C42] border border-[#2D4866] rounded">D</kbd>
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span>Rotate heading left / right</span>
              <span className="shrink-0 font-mono text-[#EAF2FB]">
                <kbd className="px-1.5 py-0.5 bg-[#192C42] border border-[#2D4866] rounded">Q</kbd>{' '}
                <kbd className="px-1.5 py-0.5 bg-[#192C42] border border-[#2D4866] rounded">E</kbd>
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span>Increase / decrease altitude</span>
              <span className="shrink-0 font-mono text-[#EAF2FB]">
                <kbd className="px-1.5 py-0.5 bg-[#192C42] border border-[#2D4866] rounded">R</kbd>{' '}
                <kbd className="px-1.5 py-0.5 bg-[#192C42] border border-[#2D4866] rounded">F</kbd>
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span>Capture photo / Stabilize</span>
              <span className="shrink-0 font-mono text-[#EAF2FB]">
                <kbd className="px-1.5 py-0.5 bg-[#192C42] border border-[#2D4866] rounded">C</kbd>{' '}
                <kbd className="px-1.5 py-0.5 bg-[#192C42] border border-[#2D4866] rounded">Space</kbd>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Live Status Message */}
      <div
        role="status"
        className="pt-3 border-t border-[#1E324B] text-xs leading-relaxed text-[#56D8E8] min-h-[44px]"
      >
        {statusMessage}
      </div>
    </aside>
  );
};
