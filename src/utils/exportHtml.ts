import { SimConfig } from '../types/drone';

export function buildStandaloneHtml(config: SimConfig): string {
  const safeTitle = config.labTitle.replace(/[<>&"]/g, '');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${safeTitle} | MVP</title>
<style>
  :root {
    --bg: #08111f;
    --panel: #111e30;
    --line: #263b55;
    --gold: ${config.accentColor};
    --cyan: #56d8e8;
    --text: #eaf2fb;
    --muted: #9db0c7;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    background: radial-gradient(circle at top, #172a42, #07101c 65%);
    color: var(--text);
    font: 15px/1.45 system-ui, Segoe UI, Arial, sans-serif;
  }
  header { padding: 22px 18px 10px; text-align: center; }
  header h1 {
    margin: 0;
    color: var(--gold);
    letter-spacing: 0.08em;
    font-size: clamp(24px, 4vw, 36px);
  }
  header p { margin: 7px 0 0; color: var(--muted); }
  .app {
    width: min(1100px, 96vw);
    margin: 16px auto 34px;
    display: grid;
    grid-template-columns: minmax(0, 1fr) 285px;
    gap: 14px;
  }
  .screen, .panel {
    background: rgba(17, 30, 48, 0.94);
    border: 1px solid var(--line);
    border-radius: 16px;
    box-shadow: 0 18px 50px #0005;
    overflow: hidden;
  }
  .screen-top {
    display: flex;
    justify-content: space-between;
    gap: 10px;
    padding: 12px 15px;
    border-bottom: 1px solid var(--line);
    color: var(--muted);
    font-size: 13px;
  }
  canvas {
    display: block;
    width: 100%;
    height: auto;
    aspect-ratio: 16/10;
    background: #0b1725;
  }
  .panel { padding: 16px; }
  .panel h2 { margin: 0 0 12px; font-size: 16px; color: var(--gold); }
  .stats { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .stat {
    background: #0b1725;
    border: 1px solid var(--line);
    border-radius: 10px;
    padding: 10px;
  }
  .stat small {
    display: block;
    color: var(--muted);
    font-size: 11px;
    text-transform: uppercase;
  }
  .stat strong { display: block; font-size: 19px; margin-top: 3px; }
  .bar {
    height: 7px;
    background: #26384d;
    border-radius: 8px;
    overflow: hidden;
    margin-top: 7px;
  }
  .bar span {
    display: block;
    height: 100%;
    width: 100%;
    background: var(--cyan);
    transition: width 0.2s;
  }
  .controls {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    margin-top: 15px;
  }
  button {
    border: 1px solid #36516f;
    background: #1a2d45;
    color: var(--text);
    padding: 10px 9px;
    border-radius: 9px;
    font-weight: 650;
    cursor: pointer;
  }
  button:hover { border-color: var(--cyan); transform: translateY(-1px); }
  button.primary { background: var(--gold); color: #1b1a16; border-color: var(--gold); }
  button.wide { grid-column: 1 / -1; }
  .keys {
    margin-top: 16px;
    padding-top: 13px;
    border-top: 1px solid var(--line);
  }
  .keys p { color: var(--muted); font-size: 12px; margin: 5px 0; }
  kbd {
    display: inline-block;
    min-width: 24px;
    padding: 2px 6px;
    margin: 1px;
    text-align: center;
    background: #233951;
    border: 1px solid #3b5875;
    border-radius: 5px;
    color: #fff;
    font: 12px ui-monospace, monospace;
  }
  .status {
    margin-top: 13px;
    color: var(--cyan);
    font-size: 13px;
    min-height: 38px;
  }
  .hint {
    width: min(1100px, 96vw);
    margin: -20px auto 28px;
    color: var(--muted);
    font-size: 12px;
    text-align: center;
  }
  @media (max-width: 760px) {
    .app { grid-template-columns: 1fr; }
    .panel { order: -1; }
  }
</style>
</head>
<body>
<header>
  <h1>${safeTitle.toUpperCase()}</h1>
  <p>Build • Fly • Understand — a browser-based flight simulator MVP</p>
</header>
<main class="app">
  <section class="screen">
    <div class="screen-top">
      <span>FLIGHT DECK / SIMULATION MODE</span>
      <span id="flightState">GROUNDED</span>
    </div>
    <canvas id="flightCanvas" width="960" height="600" aria-label="Virtual drone flight simulation"></canvas>
  </section>
  <aside class="panel">
    <h2>LIVE TELEMETRY</h2>
    <div class="stats">
      <div class="stat"><small>Altitude</small><strong id="altitude">0 m</strong></div>
      <div class="stat"><small>Speed</small><strong id="speed">0 km/h</strong></div>
      <div class="stat"><small>Heading</small><strong id="heading">000°</strong></div>
      <div class="stat">
        <small>Battery</small>
        <strong id="battery">100%</strong>
        <div class="bar"><span id="batteryBar"></span></div>
      </div>
      <div class="stat"><small>Position X</small><strong id="posX">0</strong></div>
      <div class="stat"><small>Position Y</small><strong id="posY">0</strong></div>
    </div>
    <div class="controls">
      <button class="primary" id="takeoff">▲ TAKE OFF</button>
      <button id="land">▼ LAND</button>
      <button id="reset">■ RESET</button>
      <button id="stabilize">■ STABILIZE</button>
      <button class="wide" id="mission">■ RUN MINI MISSION</button>
    </div>
    <div class="keys">
      <h2>FLIGHT CONTROLS</h2>
      <p><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> Move forward / left / back / right</p>
      <p><kbd>Q</kbd><kbd>E</kbd> Rotate heading</p>
      <p><kbd>R</kbd><kbd>F</kbd> Increase / decrease altitude</p>
      <p><kbd>Space</kbd> Stabilize and hover</p>
      <p><kbd>↑</kbd><kbd>←</kbd><kbd>↓</kbd><kbd>→</kbd> Also move the drone</p>
    </div>
    <div class="status" id="status" role="status">System ready. Press TAKE OFF to begin.</div>
  </aside>
</main>
<p class="hint">Learning prototype only. This is a visual simulation — it does not connect to or control a physical drone.</p>
<script>
(() => {
  const canvas = document.getElementById("flightCanvas");
  const ctx = canvas.getContext("2d");
  const $ = id => document.getElementById(id);
  const THRUST = ${config.thrustPower.toFixed(2)};
  const DAMPING = ${config.dragDamping.toFixed(2)};
  const MISSION_ALT = ${config.missionAltitude};
  const DRAIN_SCALE = ${config.batteryDrainScale.toFixed(2)};
  const ACCENT = "${config.accentColor}";

  const state = { x: 0, y: 0, z: 0, heading: 0, vx: 0, vy: 0, battery: 100, flying: false, mission: false };
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const rad = d => d * Math.PI / 180;

  function notify(message) { $("status").textContent = message; }

  function takeoff() {
    if (state.battery <= 1) { notify("Battery depleted. Reset the simulator to recharge."); return; }
    state.flying = true;
    state.z = Math.max(state.z, 2);
    $("flightState").textContent = "AIRBORNE";
    notify("Take-off successful. Your drone is airborne.");
  }

  function land() {
    state.z = 0; state.vx = 0; state.vy = 0; state.flying = false; state.mission = false;
    $("flightState").textContent = "GROUNDED";
    notify("Landing complete. Flight data retained until reset.");
  }

  function stabilize() {
    state.vx = 0; state.vy = 0;
    notify("Stabilized: horizontal movement set to zero.");
  }

  function reset() {
    Object.assign(state, { x: 0, y: 0, z: 0, heading: 0, vx: 0, vy: 0, battery: 100, flying: false, mission: false });
    $("flightState").textContent = "GROUNDED";
    notify("Simulator reset. Battery recharged to 100%.");
  }

  function move(forward, side) {
    if (!state.flying) { notify("Take off first to enable flight controls."); return; }
    const a = rad(state.heading);
    state.vx += (side * Math.cos(a) + forward * Math.sin(a)) * THRUST;
    state.vy += (side * Math.sin(a) - forward * Math.cos(a)) * THRUST;
  }

  function keydown(e) {
    const k = e.key.toLowerCase();
    if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) e.preventDefault();
    if (k === " ") { stabilize(); return; }
    if (k === "w" || k === "arrowup") move(1, 0);
    if (k === "s" || k === "arrowdown") move(-1, 0);
    if (k === "a" || k === "arrowleft") move(0, -1);
    if (k === "d" || k === "arrowright") move(0, 1);
    if (k === "q" && state.flying) state.heading = (state.heading - 5 + 360) % 360;
    if (k === "e" && state.flying) state.heading = (state.heading + 5) % 360;
    if (k === "r" && state.flying) state.z = clamp(state.z + 1, 0, 50);
    if (k === "f" && state.flying) state.z = clamp(state.z - 1, 0, 50);
  }

  window.addEventListener("keydown", keydown);
  $("takeoff").addEventListener("click", takeoff);
  $("land").addEventListener("click", land);
  $("reset").addEventListener("click", reset);
  $("stabilize").addEventListener("click", stabilize);
  $("mission").addEventListener("click", () => {
    takeoff();
    if (!state.flying) return;
    state.mission = true;
    notify("Mini mission started: climb, move forward, rotate, then hover.");
    state.z = MISSION_ALT;
    state.vy = -2;
    state.heading = 45;
    setTimeout(() => {
      if (state.flying) {
        stabilize();
        state.mission = false;
        notify("Mini mission complete. You executed climb -> translate -> rotate -> hover.");
      }
    }, 3500);
  });

  function draw() {
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#0b1725";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#1b3046";
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 48) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 0; y < h; y += 48) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }

    ctx.strokeStyle = "#2e5268";
    ctx.setLineDash([8, 8]);
    ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke();
    ctx.setLineDash([]);

    const cx = w / 2 + state.x * 8, cy = h / 2 + state.y * 8;
    ctx.beginPath(); ctx.arc(w / 2, h / 2, 38, 0, Math.PI * 2);
    ctx.strokeStyle = "#47627c"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "#1b3148"; ctx.fill();
    ctx.fillStyle = "#9db0c7"; ctx.font = "12px system-ui";
    ctx.fillText("HOME / TAKE-OFF PAD", w / 2 - 57, h / 2 + 58);

    ctx.save();
    ctx.translate(cx, cy);
    const scale = 1 + state.z * 0.006;
    ctx.scale(scale, scale);
    ctx.fillStyle = "#0008";
    ctx.beginPath(); ctx.ellipse(5, 13, 43, 18, 0, 0, Math.PI * 2); ctx.fill();
    ctx.rotate(rad(state.heading));
    ctx.strokeStyle = "#56d8e8"; ctx.lineWidth = 8; ctx.lineCap = "round";
    [[-35, -25, 35, 25], [-35, 25, 35, -25]].forEach(p => {
      ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(p[2], p[3]); ctx.stroke();
    });
    [[-35, -25], [35, -25], [-35, 25], [35, 25]].forEach((p, i) => {
      ctx.beginPath(); ctx.arc(p[0], p[1], 13, 0, Math.PI * 2);
      ctx.fillStyle = i < 2 ? ACCENT : "#56d8e8"; ctx.fill();
      ctx.strokeStyle = "#dceaf7"; ctx.lineWidth = 2; ctx.stroke();
    });
    ctx.fillStyle = "#eaf2fb"; ctx.fillRect(-15, -11, 30, 22);
    ctx.fillStyle = ACCENT;
    ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(-8, -8); ctx.lineTo(8, -8); ctx.closePath(); ctx.fill();
    ctx.restore();

    ctx.fillStyle = "#d8e7f5"; ctx.font = "bold 16px system-ui";
    ctx.fillText("VIRTUAL FLIGHT ZONE", 22, 32);
    ctx.font = "13px ui-monospace, monospace"; ctx.fillStyle = "#9db0c7";
    ctx.fillText("ALT " + state.z.toFixed(1) + " m", 22, 56);
    ctx.fillText("HDG " + String(Math.round(state.heading)).padStart(3, "0") + "°", 22, 76);
    ctx.fillText("SIMULATION ONLY", w - 170, h - 20);

    const speed = Math.hypot(state.vx, state.vy);
    $("altitude").textContent = state.z.toFixed(1) + " m";
    $("speed").textContent = (speed * 3.6).toFixed(1) + " km/h";
    $("heading").textContent = String(Math.round(state.heading)).padStart(3, "0") + "°";
    $("battery").textContent = Math.round(state.battery) + "%";
    $("batteryBar").style.width = state.battery + "%";
    $("batteryBar").style.background = state.battery < 20 ? "#ff6b6b" : "#56d8e8";
    $("posX").textContent = state.x.toFixed(1);
    $("posY").textContent = state.y.toFixed(1);
  }

  function tick() {
    if (state.flying) {
      state.x = clamp(state.x + state.vx, -48, 48);
      state.y = clamp(state.y + state.vy, -30, 30);
      state.vx *= DAMPING;
      state.vy *= DAMPING;
      state.battery = Math.max(0, state.battery - (0.025 + state.z * 0.0008) * DRAIN_SCALE);
      if (state.battery === 0) {
        land();
        notify("Battery depleted. Drone landed automatically.");
      }
    }
    draw();
    requestAnimationFrame(tick);
  }

  draw();
  tick();
})();
</script>
</body>
</html>`;
}
