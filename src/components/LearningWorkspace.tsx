import React, { useState } from 'react';
import {
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Download,
  ExternalLink,
  RotateCcw,
  Square,
} from 'lucide-react';
import {
  CapturedPhoto,
  DroneState,
  MissionProgress,
  SimConfig,
  WorkspaceTab,
} from '../types/drone';

interface LearningWorkspaceProps {
  activeTab: WorkspaceTab;
  onTabChange: (tab: WorkspaceTab) => void;
  telemetry: DroneState;
  config: SimConfig;
  onConfigChange: (next: Partial<SimConfig>) => void;
  onResetConfig: () => void;
  onDownloadStandalone: () => void;
  progress: MissionProgress;
  onToggleExplained: () => void;
  missionScore: number;
  photos: CapturedPhoto[];
  onClearPhotos: () => void;
}

const ACCENT_PRESETS = [
  { label: 'Amber Gold', hex: '#F4C76B' },
  { label: 'Signal Cyan', hex: '#56D8E8' },
  { label: 'Emerald Mint', hex: '#34D399' },
  { label: 'Solar Coral', hex: '#FB923C' },
];

const CONCEPTS = [
  {
    title: 'HTML — Structure',
    summary:
      'Defines the page title, the 16:10 canvas element, telemetry labels, flight control buttons, and keyboard reference.',
    codeHint: '<canvas id="flightCanvas" width="960" height="600"></canvas>',
  },
  {
    title: 'CSS — Appearance',
    summary:
      'Builds the dark flight-deck grid, hairline panel dividers, responsive two-column layout, and button contrast states.',
    codeHint: 'grid-template-columns: minmax(0, 1fr) 285px;',
  },
  {
    title: 'JavaScript — Behaviour',
    summary:
      'Stores the drone state object, listens for keyboard and button events, updates velocity/position, and triggers redraws.',
    codeHint: 'window.addEventListener("keydown", keydown);',
  },
  {
    title: 'Canvas — Drawing Surface',
    summary:
      'JavaScript paints the coordinate grid, landing-zone perimeter, home pad, altitude-scaled shadow, drone arms, and HUD each frame.',
    codeHint: 'ctx.rotate(rad(state.heading));',
  },
  {
    title: 'requestAnimationFrame() — Loop',
    summary:
      'Synchronizes physics ticks and canvas rendering with the display refresh rate so movement and telemetry update smoothly.',
    codeHint: 'function tick() { ... draw(); requestAnimationFrame(tick); }',
  },
  {
    title: 'State Object — Single Source of Truth',
    summary:
      'Keeps position (x, y), altitude (z), heading, horizontal velocity (vx, vy), battery level, and airborne status together.',
    codeHint: 'const state = { x: 0, y: 0, z: 0, heading: 0, ... };',
  },
];

const ASSESSMENT_ITEMS = [
  {
    q: '1. Which part of the page is drawn using HTML canvas?',
    a: 'The interactive Virtual Flight Zone — including the flight grid, Home / Take-Off Pad, boundary perimeter, breadcrumb trail, drone shadow, rotor blades, and HUD text.',
  },
  {
    q: '2. What happens when Take Off is clicked?',
    a: 'If battery is above 1%, state.flying becomes true, altitude (state.z) climbs to at least 2 m, and the flight state switches from GROUNDED to AIRBORNE.',
  },
  {
    q: '3. Which JavaScript values represent altitude and heading?',
    a: 'state.z stores altitude in meters (0–50 m), and state.heading stores compass orientation in degrees (000°–359°).',
  },
  {
    q: '4. Why does the drone slow down after you release a movement key?',
    a: 'Each animation frame multiplies horizontal velocities state.vx and state.vy by the drag damping factor (default 0.94), smoothly bleeding off momentum.',
  },
  {
    q: '5. What does Stabilize do?',
    a: 'Stabilize immediately sets both horizontal velocity components (state.vx = 0 and state.vy = 0) so the drone stops drifting and hovers in place.',
  },
  {
    q: '6. Name one improvement you would build next.',
    a: 'Examples from the Stretch Challenges: camera-mode toggles (Grid / Topographic / Thermal), aerial photo capture, low-battery & boundary alerts, or mission scoring.',
  },
];

const TROUBLESHOOTING_ROWS = [
  {
    problem: 'Browser shows code as text',
    solution: 'Confirm the exported or saved filename ends in .html, not .txt.',
  },
  {
    problem: 'Buttons do not respond',
    solution: 'Verify the full script block is intact, save the file, and reload.',
  },
  {
    problem: 'Keyboard does not move drone',
    solution: 'Click Take Off first, then click inside the page so keyboard focus is active.',
  },
  {
    problem: 'Drone seems to drift',
    solution: 'Press Space or click Stabilize to zero horizontal velocity.',
  },
  {
    problem: 'Screen looks cramped',
    solution: 'Maximize the browser window; the two-zone layout adapts automatically on narrower screens.',
  },
];

export const LearningWorkspace: React.FC<LearningWorkspaceProps> = ({
  activeTab,
  onTabChange,
  telemetry,
  config,
  onConfigChange,
  onResetConfig,
  onDownloadStandalone,
  progress,
  onToggleExplained,
  missionScore,
  photos,
  onClearPhotos,
}) => {
  const [openQuizIdx, setOpenQuizIdx] = useState<number | null>(0);

  const checklistItems = [
    { label: 'Flight deck opens in the browser', done: true },
    { label: 'Take off and observe AIRBORNE status', done: progress.tookOff },
    {
      label: 'Move in at least two directions (W/A/S/D or Arrows)',
      done: progress.directionsMoved.size >= 2,
    },
    {
      label: 'Rotate heading (Q/E) and change altitude (R/F)',
      done: progress.rotated && progress.changedAltitude,
    },
    {
      label: 'Stabilize (Space) and land the drone',
      done: progress.stabilized && progress.landed,
    },
    {
      label: 'Explain what HTML, CSS, and JavaScript contribute (click to mark)',
      done: progress.explainedArchitecture,
      interactive: true,
    },
    {
      label: 'Change one parameter in Parameter Lab and observe the result',
      done: progress.customizedParameter,
    },
  ];

  const completedChecklistCount = checklistItems.filter((item) => item.done).length;

  const scoreBreakdown = [
    { label: 'Take Off', pts: progress.tookOff ? 20 : 0, max: 20 },
    {
      label: 'Multi-axis Navigation',
      pts: progress.directionsMoved.size >= 2 ? 20 : progress.directionsMoved.size * 10,
      max: 20,
    },
    {
      label: 'Heading & Altitude Control',
      pts: (progress.rotated ? 10 : 0) + (progress.changedAltitude ? 10 : 0),
      max: 20,
    },
    { label: 'Stabilize & Hover', pts: progress.stabilized ? 15 : 0, max: 15 },
    { label: 'Aerial Photo Capture', pts: progress.capturedPhoto ? 10 : 0, max: 10 },
    { label: 'Safe Landing', pts: progress.landed ? 15 : 0, max: 15 },
  ];

  return (
    <section
      id="learning-workspace"
      className="bg-[#0F1B2D] border border-[#1E324B] rounded-xl overflow-hidden"
    >
      {/* Section Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 border-b border-[#1E324B]">
        <div className="flex items-center gap-1 p-1 bg-[#091423] border border-[#1E324B] rounded-lg overflow-x-auto">
          {(
            [
              { id: 'checklist', label: 'Checklist & Score' },
              { id: 'sandbox', label: 'Parameter Lab' },
              { id: 'concepts', label: 'Code & Concepts' },
              { id: 'assessment', label: 'Assessment & Guide' },
            ] as Array<{ id: WorkspaceTab; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-[#1A2D45] text-[#EAF2FB] border border-[#2F4B6E]'
                  : 'text-[#9DB0C7] hover:text-[#EAF2FB] border border-transparent'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 text-xs text-[#9DB0C7]">
          <span>
            Checklist {completedChecklistCount}/{checklistItems.length}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums text-[#EAF2FB]">
            Mission Score {missionScore}/100
          </span>
        </div>
      </div>

      {/* Tab Panels */}
      <div className="p-6">
        {activeTab === 'checklist' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Left: Learner Mission Checklist */}
            <div className="lg:col-span-6">
              <h3 className="text-base font-semibold text-[#EAF2FB]">
                Learner Mission Checklist
              </h3>
              <p className="text-sm text-[#9DB0C7] mt-1 mb-4">
                Checklist items update automatically as you fly and customize the simulator.
              </p>

              <ul className="divide-y divide-[#1E324B] border border-[#1E324B] rounded-lg bg-[#091423]">
                {checklistItems.map((item) => (
                  <li key={item.label}>
                    {item.interactive ? (
                      <button
                        type="button"
                        onClick={onToggleExplained}
                        className="w-full flex items-center gap-3 px-4 py-3 text-left text-sm hover:bg-[#112136] transition-colors cursor-pointer"
                      >
                        {item.done ? (
                          <CheckSquare
                            className="w-4 h-4 text-[#34D399] shrink-0"
                            aria-hidden="true"
                          />
                        ) : (
                          <Square
                            className="w-4 h-4 text-[#647D99] shrink-0"
                            aria-hidden="true"
                          />
                        )}
                        <span
                          className={
                            item.done ? 'text-[#EAF2FB] font-medium' : 'text-[#9DB0C7]'
                          }
                        >
                          {item.label}
                        </span>
                      </button>
                    ) : (
                      <div className="flex items-center gap-3 px-4 py-3 text-sm">
                        {item.done ? (
                          <CheckSquare
                            className="w-4 h-4 text-[#34D399] shrink-0"
                            aria-hidden="true"
                          />
                        ) : (
                          <Square
                            className="w-4 h-4 text-[#647D99] shrink-0"
                            aria-hidden="true"
                          />
                        )}
                        <span
                          className={
                            item.done ? 'text-[#EAF2FB] font-medium' : 'text-[#9DB0C7]'
                          }
                        >
                          {item.label}
                        </span>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </div>

            {/* Right: Mission Score Rubric & Aerial Photos */}
            <div className="lg:col-span-6 space-y-6">
              <div>
                <div className="flex items-baseline justify-between mb-3">
                  <h3 className="text-base font-semibold text-[#EAF2FB]">
                    Flight Mission Rubric
                  </h3>
                  <span className="text-sm font-mono tabular-nums text-[#F4C76B]">
                    {missionScore} / 100 pts
                  </span>
                </div>

                <div className="border border-[#1E324B] rounded-lg bg-[#091423] divide-y divide-[#1E324B]">
                  {scoreBreakdown.map((row) => (
                    <div
                      key={row.label}
                      className="flex items-center justify-between px-4 py-2.5 text-sm"
                    >
                      <span className="text-[#9DB0C7]">{row.label}</span>
                      <span
                        className={`font-mono tabular-nums font-medium ${
                          row.pts === row.max ? 'text-[#34D399]' : 'text-[#EAF2FB]'
                        }`}
                      >
                        {row.pts} / {row.max}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Aerial Snapshot Log */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-base font-semibold text-[#EAF2FB]">
                    Aerial Snapshot Log
                  </h3>
                  {photos.length > 0 && (
                    <button
                      type="button"
                      onClick={onClearPhotos}
                      className="text-xs text-[#9DB0C7] hover:text-[#EAF2FB] underline underline-offset-4 cursor-pointer"
                    >
                      Clear log
                    </button>
                  )}
                </div>

                {photos.length === 0 ? (
                  <div className="border border-[#1E324B] rounded-lg bg-[#091423] px-4 py-6 text-sm text-[#9DB0C7]">
                    No snapshots captured yet. Use the Capture button above the flight canvas while airborne to log aerial frames.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {photos.slice(0, 4).map((photo) => (
                      <div
                        key={photo.id}
                        className="border border-[#1E324B] rounded-lg overflow-hidden bg-[#091423]"
                      >
                        <img
                          src={photo.dataUrl}
                          alt={`Drone snapshot at X ${photo.x.toFixed(1)}, Y ${photo.y.toFixed(1)}`}
                          className="w-full h-28 object-cover block"
                        />
                        <div className="px-3 py-2 text-xs text-[#9DB0C7] font-mono tabular-nums">
                          <span>{photo.timestamp}</span>
                          <span aria-hidden="true"> · </span>
                          <span>ALT {photo.z.toFixed(1)}m</span>
                          <span aria-hidden="true"> · </span>
                          <span>HDG {String(Math.round(photo.heading)).padStart(3, '0')}°</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'sandbox' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-[#EAF2FB]">
                    Make It Yours — Parameter Lab
                  </h3>
                  <p className="text-sm text-[#9DB0C7] mt-1">
                    Modify simulation physics, mission altitude, or visual livery live, then export your own standalone one-file HTML MVP.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={onResetConfig}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-[#172A41] border border-[#2C4768] text-[#EAF2FB] hover:border-[#56D8E8] cursor-pointer whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reset Defaults</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div>
                  <label
                    htmlFor="labTitleInput"
                    className="block text-xs font-medium text-[#9DB0C7] mb-1.5"
                  >
                    Simulator Title
                  </label>
                  <input
                    id="labTitleInput"
                    type="text"
                    value={config.labTitle}
                    onChange={(e) => onConfigChange({ labTitle: e.target.value })}
                    maxLength={40}
                    className="w-full px-3 py-2 text-sm bg-[#091423] border border-[#1E324B] rounded-lg text-[#EAF2FB] focus:border-[#56D8E8] focus:outline-none"
                  />
                </div>

                <div>
                  <span className="block text-xs font-medium text-[#9DB0C7] mb-1.5">
                    Primary Accent Color
                  </span>
                  <div className="flex items-center gap-2">
                    {ACCENT_PRESETS.map((preset) => (
                      <button
                        key={preset.hex}
                        type="button"
                        onClick={() => onConfigChange({ accentColor: preset.hex })}
                        title={preset.label}
                        className={`flex-1 py-2 px-2 text-xs font-medium rounded-lg border transition cursor-pointer whitespace-nowrap shrink-0 ${
                          config.accentColor === preset.hex
                            ? 'border-[#EAF2FB] bg-[#1A2D45] text-[#EAF2FB]'
                            : 'border-[#1E324B] bg-[#091423] text-[#9DB0C7] hover:text-[#EAF2FB]'
                        }`}
                      >
                        <span
                          className="inline-block w-2.5 h-2.5 rounded-sm mr-1.5 align-middle"
                          style={{ backgroundColor: preset.hex }}
                          aria-hidden="true"
                        />
                        <span>{preset.label.split(' ')[1]}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-3.5 bg-[#091423] border border-[#1E324B] rounded-lg">
                  <div className="flex items-center justify-between text-xs mb-2">
                    <label htmlFor="missionAltSlider" className="text-[#9DB0C7] font-medium">
                      Mini Mission Altitude
                    </label>
                    <span className="font-mono tabular-nums text-[#EAF2FB]">
                      {config.missionAltitude} m
                    </span>
                  </div>
                  <input
                    id="missionAltSlider"
                    type="range"
                    min={4}
                    max={30}
                    step={1}
                    value={config.missionAltitude}
                    onChange={(e) =>
                      onConfigChange({ missionAltitude: Number(e.target.value) })
                    }
                    className="w-full accent-[#F4C76B] cursor-pointer"
                  />
                </div>

                <div className="p-3.5 bg-[#091423] border border-[#1E324B] rounded-lg">
                  <div className="flex items-center justify-between text-xs mb-2">
                    <label htmlFor="thrustSlider" className="text-[#9DB0C7] font-medium">
                      Thrust Acceleration
                    </label>
                    <span className="font-mono tabular-nums text-[#EAF2FB]">
                      {config.thrustPower.toFixed(2)} u/tick
                    </span>
                  </div>
                  <input
                    id="thrustSlider"
                    type="range"
                    min={0.1}
                    max={0.32}
                    step={0.02}
                    value={config.thrustPower}
                    onChange={(e) =>
                      onConfigChange({ thrustPower: Number(e.target.value) })
                    }
                    className="w-full accent-[#56D8E8] cursor-pointer"
                  />
                </div>

                <div className="p-3.5 bg-[#091423] border border-[#1E324B] rounded-lg">
                  <div className="flex items-center justify-between text-xs mb-2">
                    <label htmlFor="dampingSlider" className="text-[#9DB0C7] font-medium">
                      Air Drag Damping
                    </label>
                    <span className="font-mono tabular-nums text-[#EAF2FB]">
                      {config.dragDamping.toFixed(2)}
                    </span>
                  </div>
                  <input
                    id="dampingSlider"
                    type="range"
                    min={0.88}
                    max={0.98}
                    step={0.01}
                    value={config.dragDamping}
                    onChange={(e) =>
                      onConfigChange({ dragDamping: Number(e.target.value) })
                    }
                    className="w-full accent-[#56D8E8] cursor-pointer"
                  />
                </div>

                <div className="p-3.5 bg-[#091423] border border-[#1E324B] rounded-lg">
                  <div className="flex items-center justify-between text-xs mb-2">
                    <label htmlFor="drainSlider" className="text-[#9DB0C7] font-medium">
                      Battery Drain Rate
                    </label>
                    <span className="font-mono tabular-nums text-[#EAF2FB]">
                      {config.batteryDrainScale.toFixed(1)}×
                    </span>
                  </div>
                  <input
                    id="drainSlider"
                    type="range"
                    min={0.5}
                    max={2.5}
                    step={0.5}
                    value={config.batteryDrainScale}
                    onChange={(e) =>
                      onConfigChange({ batteryDrainScale: Number(e.target.value) })
                    }
                    className="w-full accent-[#56D8E8] cursor-pointer"
                  />
                </div>
              </div>
            </div>

            {/* Right: Standalone Export Summary */}
            <div className="lg:col-span-5 bg-[#091423] border border-[#1E324B] rounded-lg p-5 flex flex-col justify-between gap-4">
              <div>
                <h4 className="text-sm font-semibold text-[#EAF2FB]">
                  Export Your Custom One-File MVP
                </h4>
                <p className="text-sm text-[#9DB0C7] mt-1.5 leading-relaxed">
                  Download a self-contained <code className="font-mono text-[#EAF2FB]">index.html</code> file containing HTML, CSS, and JavaScript configured with your custom parameters. Open it directly in any browser with zero installs.
                </p>

                <dl className="mt-4 border-t border-[#1E324B] divide-y divide-[#1E324B] text-xs">
                  <div className="py-2 flex justify-between">
                    <dt className="text-[#9DB0C7]">Title</dt>
                    <dd className="font-mono text-[#EAF2FB] truncate max-w-[200px]">
                      {config.labTitle || 'Virtual Drone Lab'}
                    </dd>
                  </div>
                  <div className="py-2 flex justify-between">
                    <dt className="text-[#9DB0C7]">Accent Hex</dt>
                    <dd className="font-mono text-[#EAF2FB]">{config.accentColor}</dd>
                  </div>
                  <div className="py-2 flex justify-between">
                    <dt className="text-[#9DB0C7]">Mission Target Altitude</dt>
                    <dd className="font-mono tabular-nums text-[#EAF2FB]">
                      {config.missionAltitude} m
                    </dd>
                  </div>
                  <div className="py-2 flex justify-between">
                    <dt className="text-[#9DB0C7]">Physics (Thrust / Drag)</dt>
                    <dd className="font-mono tabular-nums text-[#EAF2FB]">
                      {config.thrustPower.toFixed(2)} / {config.dragDamping.toFixed(2)}
                    </dd>
                  </div>
                </dl>
              </div>

              <button
                type="button"
                onClick={onDownloadStandalone}
                style={{
                  backgroundColor: config.accentColor,
                  borderColor: config.accentColor,
                }}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold rounded-lg text-[#131518] hover:opacity-90 transition cursor-pointer whitespace-nowrap"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Download Standalone index.html</span>
              </button>
            </div>
          </div>
        )}

        {activeTab === 'concepts' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-8">
              <h3 className="text-base font-semibold text-[#EAF2FB] mb-1">
                How the Simulator Works
              </h3>
              <p className="text-sm text-[#9DB0C7] mb-4">
                The six core web technologies working together inside the Virtual Drone Lab.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {CONCEPTS.map((item) => (
                  <div
                    key={item.title}
                    className="p-4 bg-[#091423] border border-[#1E324B] rounded-lg flex flex-col justify-between gap-2.5"
                  >
                    <div>
                      <h4 className="text-sm font-semibold text-[#EAF2FB]">{item.title}</h4>
                      <p className="text-xs text-[#9DB0C7] mt-1 leading-relaxed">
                        {item.summary}
                      </p>
                    </div>
                    <code className="block text-[11px] font-mono text-[#56D8E8] bg-[#0F1B2D] border border-[#1E324B] rounded px-2.5 py-1.5 overflow-x-auto">
                      {item.codeHint}
                    </code>
                  </div>
                ))}
              </div>
            </div>

            {/* Live State Object Inspector */}
            <div className="lg:col-span-4">
              <h3 className="text-base font-semibold text-[#EAF2FB] mb-1">
                Live State Object
              </h3>
              <p className="text-sm text-[#9DB0C7] mb-4">
                Watch these properties mutate in real time as you pilot the drone.
              </p>

              <pre className="p-4 bg-[#091423] border border-[#1E324B] rounded-lg text-xs font-mono tabular-nums leading-relaxed text-[#EAF2FB] overflow-x-auto">
                {JSON.stringify(
                  {
                    x: Number(telemetry.x.toFixed(2)),
                    y: Number(telemetry.y.toFixed(2)),
                    z: Number(telemetry.z.toFixed(1)),
                    heading: Math.round(telemetry.heading),
                    vx: Number(telemetry.vx.toFixed(3)),
                    vy: Number(telemetry.vy.toFixed(3)),
                    battery: Number(telemetry.battery.toFixed(1)),
                    flying: telemetry.flying,
                    mission: telemetry.mission,
                  },
                  null,
                  2
                )}
              </pre>
            </div>
          </div>
        )}

        {activeTab === 'assessment' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Quick Assessment */}
            <div className="lg:col-span-7">
              <h3 className="text-base font-semibold text-[#EAF2FB] mb-1">
                Quick Assessment — Explain Your Build
              </h3>
              <p className="text-sm text-[#9DB0C7] mb-4">
                Test your understanding of each interaction before reviewing the answer.
              </p>

              <div className="border border-[#1E324B] rounded-lg bg-[#091423] divide-y divide-[#1E324B]">
                {ASSESSMENT_ITEMS.map((item, idx) => {
                  const isOpen = openQuizIdx === idx;
                  return (
                    <div key={item.q}>
                      <button
                        type="button"
                        onClick={() => setOpenQuizIdx(isOpen ? null : idx)}
                        aria-expanded={isOpen}
                        className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left text-sm font-medium text-[#EAF2FB] hover:bg-[#112136] transition-colors cursor-pointer"
                      >
                        <span>{item.q}</span>
                        {isOpen ? (
                          <ChevronDown className="w-4 h-4 text-[#9DB0C7] shrink-0" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-[#9DB0C7] shrink-0" />
                        )}
                      </button>
                      {isOpen && (
                        <div className="px-4 pb-3.5 text-xs leading-relaxed text-[#9DB0C7]">
                          {item.a}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Troubleshooting & Guidebook PDF */}
            <div className="lg:col-span-5 space-y-6">
              <div>
                <h3 className="text-base font-semibold text-[#EAF2FB] mb-1">
                  Troubleshooting Reference
                </h3>
                <p className="text-sm text-[#9DB0C7] mb-3">
                  Common classroom sprint issues and quick fixes.
                </p>

                <div className="border border-[#1E324B] rounded-lg bg-[#091423] divide-y divide-[#1E324B]">
                  {TROUBLESHOOTING_ROWS.map((row) => (
                    <div key={row.problem} className="px-4 py-2.5">
                      <div className="text-xs font-semibold text-[#EAF2FB]">
                        {row.problem}
                      </div>
                      <div className="text-xs text-[#9DB0C7] mt-0.5">{row.solution}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-4 border border-[#1E324B] rounded-lg bg-[#091423] flex items-center justify-between gap-4">
                <div>
                  <h4 className="text-sm font-semibold text-[#EAF2FB]">
                    SarlaYash Mission Guidebook
                  </h4>
                  <p className="text-xs text-[#9DB0C7] mt-0.5">
                    Original 7-page learner handbook PDF
                  </p>
                </div>
                <a
                  href="/assets/aistudio/virtual_drone_10_minute_guidebook_b9b7aaa5.pdf"
                  download="virtual_drone_10_minute_guidebook.pdf"
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-[#172A41] border border-[#2C4768] text-[#EAF2FB] hover:border-[#56D8E8] whitespace-nowrap shrink-0"
                >
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Download PDF</span>
                </a>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
