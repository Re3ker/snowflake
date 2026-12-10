"use strict";

const byId = (id) => document.getElementById(id);
const canvas = byId("canvas");
const context = canvas.getContext("2d", { alpha: false });
const makeCanvas = () => document.createElement("canvas");
const sky = makeCanvas();
const ink = makeCanvas();
const light = makeCanvas();
const tau = Math.PI * 2;
const loopSeconds = 3.2;
const drawingRadius = 326;
const crystalForms = ["Eislanzenflocke", "Kronenflocke", "Sternflocke", "Spitzenrosette"];
const remainingForms = [];
let lastForm;
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");

let arms = 6;
let guides = true;
let color = "#daf8ff";
let strokes = [
  sample(3.2, [[0, 0], [0, -235]]),
  sample(3, [[0, -191], [26, -217]]),
  sample(3.7, [[0, -146], [48, -185], [48, -153], [0, -115]]),
  sample(3.7, [[0, -99], [70, -145], [65, -112], [0, -75]]),
  sample(3.1, [[0, -57], [48, -83], [39, -57], [0, -34]]),
  sample(2.5, [[0, -27], [13.5, -23.38]]),
  sample(2.1, [[0, -250]]),
  sample(2.5, [[34, -217]]),
  sample(2.1, [[76, -162]]),
  sample(2.4, [[92, -110]]),
];
let active = null;
let view;
let dirty = true;
let frame = 0;
const past = [];
const future = [];
const mirror = byId("mirror");
const shimmer = byId("shimmer");
const width = byId("width");
const smooth = byId("smooth");
const armButtons = [...byId("arms").querySelectorAll("button")];
const swatches = [...byId("swatches").querySelectorAll("button")];
const colorInput = byId("color");
const choice = colorInput.parentElement;
const status = byId("status");
const studio = byId("studio");
const toolsPanel = byId("tools");
const toolsToggle = byId("tools-toggle");
const compactLayout = matchMedia("(max-width: 800px), (max-height: 620px)");

function setToolsOpen(open) {
  studio.toggleAttribute("data-tools-open", open);
  toolsToggle.setAttribute("aria-expanded", open);
}

toolsToggle.addEventListener("click", () => {
  setToolsOpen(!studio.hasAttribute("data-tools-open"));
});

document.addEventListener("pointerdown", (event) => {
  if (!studio.hasAttribute("data-tools-open") || toolsPanel.contains(event.target) || toolsToggle.contains(event.target)) return;
  const restoreFocus = toolsPanel.contains(document.activeElement);
  setToolsOpen(false);
  if (restoreFocus) toolsToggle.focus({ preventScroll: true });
});

compactLayout.addEventListener("change", () => {
  if (compactLayout.matches && toolsPanel.contains(document.activeElement)) toolsToggle.focus();
  setToolsOpen(false);
});

function sample(size, points) {
  return { size, points, color: "#daf8ff", smooth: false, reflect: true };
}

function nextCrystalForm() {
  if (!remainingForms.length) remainingForms.push(...crystalForms);
  const choices = remainingForms.filter((form) => form !== lastForm);
  lastForm = choices[Math.floor(Math.random() * choices.length)];
  remainingForms.splice(remainingForms.indexOf(lastForm), 1);
  return lastForm;
}

function generateFlake(form, count, reflect, brushColor, brushSize) {
  const drawing = [];
  const between = (min, max) => min + Math.random() * (max - min);
  const half = Math.PI / count;
  const radius = between(236, 280);
  const skew = between(.15, .26) * (Math.random() < .5 ? -1 : 1);
  const sideDepth = between(.06, .16);
  const line = (vertices, weight = 1) => {
    for (const side of reflect ? [1] : [1, -1]) {
      const points = vertices.map(([length, sector]) => {
        const offset = reflect ? 0 : side * sector * (1 - sector);
        const angle = side * half * (sector + skew * 3 * offset);
        const distance = radius * length * (1 + sideDepth * 4 * offset);
        return [distance * Math.sin(angle), -distance * Math.cos(angle)];
      });
      drawing.push({ points, color: brushColor, size: brushSize * weight, smooth: false, reflect });
    }
  };
  // Only the small center meets the neighboring arm at the sector boundary.
  const core = between(.14, .21);
  line([[core, 0], [core * Math.cos(half), 1]], .72);

  switch (form) {
    case "Eislanzenflocke": {
      const shoulder = [between(.58, .72), between(.48, .64)];
      const collar = [between(.37, .44), between(.65, .81)];
      const neck = [between(.29, .33), .26];
      line([[1, 0], shoulder, neck, collar, [core, 0]], 1.08);
      line([[1, 0], [shoulder[0] * .9, shoulder[1] * .42], [neck[0] + .09, 0]], .55);
      line([shoulder, [neck[0] + .09, 0]], .62);
      break;
    }
    case "Kronenflocke": {
      const prong = [between(.84, .93), between(.58, .74)];
      const wing = [between(.57, .67), between(.68, .84)];
      const upperCut = [between(.72, .79), .30];
      const lowerCut = [between(.48, .54), .35];
      line([[1, 0], upperCut, prong, lowerCut, wing, [core, 0]], 1.06);
      line([[.88, 0], [upperCut[0] * .87, .21], [.44, 0]], .61);
      line([[.44, 0], [wing[0] * .75, .43], [core + .07, 0]], .55);
      if (Math.random() < .6) line([[1.045, 0]], 1.18);
      break;
    }
    case "Sternflocke": {
      const spread = between(.67, .82);
      const top = between(.74, .82);
      const middle = between(.54, .64);
      line([[core, 0], [.91, 0]], .9);
      line([[1, 0], [.91, .21], [.82, 0]], .83);
      line([[top - .14, 0], [top, spread * .67], [top - .14, spread * .69], [top - .25, 0]], .95);
      line([[middle - .12, 0], [middle, spread], [middle - .12, spread * .89], [middle - .27, 0]], .95);
      line([[core, 0], [core + .13, spread * .8], [core + .04, spread * .62]], .72);
      line([[top + .07, spread * .87]], 1.32);
      break;
    }
    case "Spitzenrosette": {
      const eye = between(.48, .56);
      const petal = [between(.36, .44), between(.70, .83)];
      const needle = [between(.69, .76), between(.32, .46)];
      line([[core, 0], [.28, .63], petal, [eye, 0]], 1);
      line([[core + .05, 0], [.32, .44], [eye - .085, 0]], .62);
      line([[eye, 0], needle, [1, 0]], 1.03);
      line([needle, [.71, 0]], .57);
      if (Math.random() < .65) line([[1.055, 0]], 1.2);
      break;
    }
  }

  return drawing;
}

function layout(w, h, pixelRatio, scale = Math.min(w, h) / 760) {
  return { w, h, pixelRatio, scale, tintedInk: makeCanvas(), highlight: makeCanvas() };
}

function resizeSurface(surface, scene) {
  surface.width = Math.max(1, Math.round(scene.w * scene.pixelRatio));
  surface.height = Math.max(1, Math.round(scene.h * scene.pixelRatio));
}

function begin(target, scene) {
  target.setTransform(scene.pixelRatio, 0, 0, scene.pixelRatio, 0, 0);
}

function drawSky(target, scene, showGuides, count, reflect) {
  const { w, h, scale } = scene;
  begin(target, scene);
  const cx = w / 2;
  const cy = h / 2;
  const gradient = target.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w * .54, h * .65));
  gradient.addColorStop(0, "#1c4169");
  gradient.addColorStop(.43, "#112746");
  gradient.addColorStop(1, "#080f21");
  target.fillStyle = gradient;
  target.fillRect(0, 0, w, h);

  let seed = 75217;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 145; i++) {
    const x = random() * w;
    const y = random() * h;
    const radius = .35 + random() ** 3 * 1.55;
    target.fillStyle = `rgba(175, 221, 255, ${.08 + random() * .30})`;
    target.beginPath();
    target.arc(x, y, radius, 0, tau);
    target.fill();
    if (i % 19 === 0) star(target, x, y, radius + 2.4, .30);
  }
  if (!showGuides) return;

  target.save();
  target.translate(cx, cy);
  target.strokeStyle = "#b4d9ff30";
  target.lineWidth = 1;
  for (const radius of [108, 182, 288, drawingRadius]) {
    target.setLineDash(radius === 288 ? [] : [2, 6]);
    target.beginPath();
    target.arc(0, 0, radius * scale, 0, tau);
    target.stroke();
  }
  target.setLineDash([3, 5]);
  const rays = count * (reflect ? 2 : 1);
  for (let i = 0; i < rays; i++) {
    const angle = i * tau / rays;
    target.strokeStyle = i % (reflect ? 2 : 1) === 0 ? "#b4d9ff43" : "#b4d9ff24";
    target.beginPath();
    target.moveTo(Math.sin(angle) * 8, -Math.cos(angle) * 8);
    target.lineTo(Math.sin(angle) * drawingRadius * scale, -Math.cos(angle) * drawingRadius * scale);
    target.stroke();
  }
  target.restore();
}

function star(target, x, y, size, alpha, tint = "#e5f8ff") {
  target.globalAlpha = alpha;
  target.fillStyle = tint;
  target.beginPath();
  target.moveTo(x, y - size);
  target.quadraticCurveTo(x + size * .15, y - size * .16, x + size * .7, y);
  target.quadraticCurveTo(x + size * .15, y + size * .16, x, y + size);
  target.quadraticCurveTo(x - size * .15, y + size * .16, x - size * .7, y);
  target.quadraticCurveTo(x - size * .15, y - size * .16, x, y - size);
  target.fill();
  target.globalAlpha = 1;
}

function strokePath(stroke) {
  const path = new Path2D();
  const points = stroke.points;
  path.moveTo(...points[0]);
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i];
    if (stroke.smooth && i < points.length - 1) {
      const [nextX, nextY] = points[i + 1];
      path.quadraticCurveTo(x, y, (x + nextX) / 2, (y + nextY) / 2);
    } else {
      path.lineTo(x, y);
    }
  }
  if (points.length === 1) path.lineTo(points[0][0] + .001, points[0][1]);
  return path;
}

function drawInk(surface, scene, drawing, count) {
  const target = surface.getContext("2d");
  begin(target, scene);
  target.clearRect(0, 0, scene.w, scene.h);
  target.save();
  target.translate(scene.w / 2, scene.h / 2);
  target.scale(scene.scale, scene.scale);
  target.lineCap = "round";
  target.lineJoin = "round";
  const paths = drawing.map((stroke) => ({ stroke, path: strokePath(stroke) }));
  for (const { stroke, path } of paths) {
    target.lineWidth = stroke.size;
    target.strokeStyle = stroke.color;
    for (let i = 0; i < count; i++) {
      target.save();
      target.rotate(i * tau / count);
      target.stroke(path);
      if (stroke.reflect) {
        target.scale(-1, 1);
        target.stroke(path);
      }
      target.restore();
    }
  }
  target.restore();
}

function prepareShimmer(surface, drawing, scene) {
  const { tintedInk, pixelRatio } = scene;
  if (tintedInk.width !== drawing.width || tintedInk.height !== drawing.height) {
    tintedInk.width = drawing.width;
    tintedInk.height = drawing.height;
  }
  const tint = tintedInk.getContext("2d");
  tint.clearRect(0, 0, tintedInk.width, tintedInk.height);
  tint.drawImage(drawing, 0, 0);
  tint.globalCompositeOperation = "source-atop";
  tint.fillStyle = "rgba(255, 255, 255, .4)";
  tint.fillRect(0, 0, tintedInk.width, tintedInk.height);
  tint.globalCompositeOperation = "source-over";

  // The blurred halo needs fewer pixels than the sharp strokes.
  const w = Math.ceil(drawing.width / 2);
  const h = Math.ceil(drawing.height / 2);
  if (surface.width !== w || surface.height !== h) {
    surface.width = w;
    surface.height = h;
  }
  const target = surface.getContext("2d");
  target.clearRect(0, 0, w, h);
  target.filter = `blur(${2.5 * pixelRatio}px)`;
  target.drawImage(tintedInk, 0, 0, w, h);
  target.filter = "none";
}

function compose(target, scene, background, drawing, glow, effect, phase, points) {
  target.setTransform(1, 0, 0, 1, 0, 0);
  target.drawImage(background, 0, 0);
  if (effect) {
    target.globalCompositeOperation = "screen";
    target.globalAlpha = .8;
    target.drawImage(glow, 0, 0, drawing.width, drawing.height);
    target.globalAlpha = 1;
    target.globalCompositeOperation = "source-over";
  }
  target.drawImage(drawing, 0, 0);
  if (!effect) return;

  const { w, h, scale, highlight, tintedInk } = scene;
  if (highlight.width !== drawing.width || highlight.height !== drawing.height) {
    highlight.width = drawing.width;
    highlight.height = drawing.height;
  }
  const shine = highlight.getContext("2d");
  begin(shine, scene);
  shine.clearRect(0, 0, w, h);
  shine.drawImage(tintedInk, 0, 0, w, h);
  shine.globalCompositeOperation = "destination-in";
  const gradient = shine.createLinearGradient(w / 2 - 300 * scale, h / 2 - 260 * scale, w / 2 + 300 * scale, h / 2 + 260 * scale);
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    const a = .08 + .83 * ((1 + Math.cos(tau * (t - phase))) / 2) ** 8;
    gradient.addColorStop(t, `rgba(0, 0, 0, ${a})`);
  }
  shine.fillStyle = gradient;
  shine.fillRect(0, 0, w, h);
  shine.globalCompositeOperation = "source-over";
  target.drawImage(highlight, 0, 0);

  begin(target, scene);
  points.forEach(([x, y, tint], i) => {
    const pulse = ((1 + Math.cos(tau * (phase + i * .38197))) / 2) ** 8;
    if (pulse > .12) star(target, w / 2 + x * scale, h / 2 + y * scale, Math.max(2, 9 * scale) * pulse, pulse * .85, tint);
  });
}

function sparkles(drawing, count) {
  const points = [];
  const step = Math.max(1, Math.ceil(drawing.length / 8));
  drawing.forEach((stroke, index) => {
    if (index % step !== 0) return;
    const [x, y] = stroke.points.at(-1);
    const angle = index * tau / count;
    const offset = stroke.reflect && index % 2 ? -x : x;
    const channels = stroke.color.slice(1).match(/../g).map((hex) => Math.round(parseInt(hex, 16) * .5 + 127.5));
    points.push([offset * Math.cos(angle) - y * Math.sin(angle), offset * Math.sin(angle) + y * Math.cos(angle), `rgb(${channels.join(",")})`]);
  });
  return points;
}

let liveSparkles = [];

function schedule() {
  if (!frame) frame = requestAnimationFrame(render);
}

function invalidate() {
  dirty = true;
  schedule();
}

function render(time) {
  frame = 0;
  if (active?.lag) advanceBrush(time);
  const skyKey = `${guides}:${arms}:${mirror.checked}`;
  if (view.skyKey !== skyKey) {
    drawSky(sky.getContext("2d"), view, guides, arms, mirror.checked);
    view.skyKey = skyKey;
  }
  if (dirty) {
    const drawing = active ? [...strokes, currentStroke()] : strokes;
    drawInk(ink, view, drawing, arms);
    liveSparkles = sparkles(drawing, arms);
    dirty = false;
  }
  if (shimmer.checked && glowDirty) {
    prepareShimmer(light, ink, view);
    glowDirty = false;
  }
  compose(context, view, sky, ink, light, shimmer.checked, reduceMotion.matches ? .28 : time / (loopSeconds * 1000), liveSparkles);
  if (active?.lag || (shimmer.checked && !reduceMotion.matches)) schedule();
}

let glowDirty = true;
function refreshDrawing() {
  glowDirty = true;
  invalidate();
}

function resize() {
  const bounds = canvas.getBoundingClientRect();
  view = layout(Math.max(1, bounds.width), Math.max(1, bounds.height), Math.min(devicePixelRatio || 1, 2));
  for (const surface of [canvas, sky, ink]) resizeSurface(surface, view);
  refreshDrawing();
}

new ResizeObserver(resize).observe(canvas);
reduceMotion.addEventListener("change", schedule);
resize();

function point(event, limit = drawingRadius) {
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left - view.w / 2) / view.scale;
  const y = (event.clientY - rect.top - view.h / 2) / view.scale;
  const fit = Math.min(1, limit / Math.hypot(x, y));
  return [x * fit, y * fit];
}

function appendPoint(next, force = false) {
  const previous = active.stroke.points.at(-1);
  const distance = Math.hypot(next[0] - previous[0], next[1] - previous[1]);
  if (distance < (force ? .0001 : .45)) return;
  active.stroke.points.push(next);
  if (!active.straight) refreshDrawing();
}

function advanceBrush(time) {
  const last = active.stroke.points.at(-1);
  const dt = Math.min(40, Math.max(1, time - active.time));
  active.time = time;
  const weight = 1 - Math.exp(-dt / active.lag);
  const [x, y] = active.target;
  const distance = Math.hypot(x - last[0], y - last[1]);
  if (distance < 1) {
    if (active.released) finishStroke();
    return;
  }
  appendPoint([last[0] + (x - last[0]) * weight, last[1] + (y - last[1]) * weight], true);
}

function snapshot() {
  return { strokes, arms };
}

function remember() {
  past.push(snapshot());
  if (past.length > 100) past.shift();
  future.length = 0;
}

function currentStroke() {
  const { stroke, straight, target } = active;
  if (!straight) return stroke;
  const start = stroke.points[0];
  const points = start[0] === target[0] && start[1] === target[1] ? [start] : [start, target];
  return { ...stroke, points, smooth: false };
}

function setStraight(straight) {
  if (!active || active.released || active.straight === straight) return;
  active.straight = straight;
  refreshDrawing();
}

function finishStroke() {
  if (!active) return;
  if (active.released) appendPoint(active.target, true);
  remember();
  strokes = [...strokes, currentStroke()];
  active = null;
  updateControls();
  refreshDrawing();
}

canvas.addEventListener("pointerdown", (event) => {
  if (studio.hasAttribute("data-tools-open")) return;
  if (event.button !== 0 || (active && !active.released)) return;
  if (active) finishStroke();
  const start = point(event, Infinity);
  if (Math.hypot(...start) > drawingRadius) return;
  const amount = Number(smooth.value) / 100;
  active = {
    id: event.pointerId,
    stroke: { points: [start], color, size: Number(width.value) / view.scale, smooth: amount > 0, reflect: mirror.checked },
    target: start,
    straight: event.shiftKey,
    time: performance.now(),
    lag: amount ? 8 + 154 * amount ** 1.6 : 0,
    released: false,
  };
  canvas.setPointerCapture(event.pointerId);
  status.textContent = "";
  updateControls();
  refreshDrawing();
});

canvas.addEventListener("pointermove", (event) => {
  if (active?.id !== event.pointerId || active.released) return;
  active.target = point(event);
  setStraight(event.shiftKey);
  if (!active.lag) {
    const events = event.getCoalescedEvents?.();
    for (const sample of events?.length ? events : [event]) appendPoint(point(sample));
  }
  if (active.straight) refreshDrawing();
});

canvas.addEventListener("pointerup", (event) => {
  if (active?.id !== event.pointerId) return;
  active.target = point(event);
  setStraight(event.shiftKey);
  if (active.straight) {
    finishStroke();
  } else if (active.lag) {
    active.released = true;
    schedule();
  } else {
    appendPoint(active.target, true);
    finishStroke();
  }
});

function cancelPointer(event) {
  if (active?.id === event.pointerId && !active.released) finishStroke();
}
canvas.addEventListener("pointercancel", cancelPointer);
canvas.addEventListener("lostpointercapture", cancelPointer);

function updateControls() {
  armButtons.forEach((button) => button.setAttribute("aria-pressed", Number(button.textContent) === arms));
  byId("arm-count").value = `${arms} Arme`;
  byId("undo").disabled = !active && !past.length;
  byId("redo").disabled = Boolean(active) || !future.length;
  byId("clear").disabled = !active && !strokes.length;
  byId("png").disabled = !strokes.length || exportRunning;
  byId("gif").disabled = !strokes.length || exportRunning;
}

function restore(from, to) {
  if (active) finishStroke();
  if (!from.length) return;
  to.push(snapshot());
  const previous = from.pop();
  strokes = previous.strokes;
  arms = previous.arms;
  updateControls();
  refreshDrawing();
}

byId("undo").addEventListener("click", () => restore(past, future));
byId("redo").addEventListener("click", () => restore(future, past));
document.addEventListener("keydown", (event) => {
  if (event.key === "Shift") setStraight(true);
  if (event.key === "Escape" && compactLayout.matches && studio.hasAttribute("data-tools-open")) {
    setToolsOpen(false);
    toolsToggle.focus();
    return;
  }
  if (!(event.ctrlKey || event.metaKey) || event.altKey || !["z", "y"].includes(event.key.toLowerCase())) return;
  event.preventDefault();
  if (event.shiftKey || event.key.toLowerCase() === "y") restore(future, past);
  else restore(past, future);
});
document.addEventListener("keyup", (event) => {
  if (event.key === "Shift") setStraight(event.shiftKey);
});

function replaceDrawing(drawing, message = "") {
  if (active) finishStroke();
  remember();
  strokes = drawing;
  status.textContent = message;
  updateControls();
  refreshDrawing();
}

byId("clear").addEventListener("click", () => replaceDrawing([]));
byId("random").addEventListener("click", () => {
  const form = nextCrystalForm();
  const drawing = generateFlake(form, arms, mirror.checked, color, Number(width.value) / view.scale);
  replaceDrawing(drawing, `${form} erstellt.`);
});

armButtons.forEach((button) => button.addEventListener("click", () => {
  const count = Number(button.textContent);
  if (count === arms) return;
  if (active) finishStroke();
  remember();
  arms = count;
  updateControls();
  refreshDrawing();
}));

mirror.addEventListener("change", schedule);

byId("guides").addEventListener("click", (event) => {
  guides = !guides;
  event.currentTarget.setAttribute("aria-pressed", guides);
  schedule();
});
shimmer.addEventListener("change", schedule);

swatches.forEach((button) => button.addEventListener("click", () => {
  color = button.style.getPropertyValue("--swatch");
  colorInput.value = color;
  swatches.forEach((item) => item.setAttribute("aria-pressed", item === button));
  choice.dataset.selected = "false";
  choice.style.setProperty("--custom", color);
}));

colorInput.addEventListener("input", () => {
  color = colorInput.value;
  swatches.forEach((item) => item.setAttribute("aria-pressed", false));
  choice.dataset.selected = "true";
  choice.style.setProperty("--custom", color);
});

for (const [control, suffix] of [[width, " px"], [smooth, " %"]]) {
  const sync = () => {
    byId(`${control.id}-value`).value = control.value + suffix;
    control.style.setProperty("--fill", `${100 * (control.value - control.min) / (control.max - control.min)}%`);
  };
  control.addEventListener("input", sync);
  sync();
}

function exportScene(size, drawing, count) {
  let radius = 286;
  for (const stroke of drawing) {
    for (const [x, y] of stroke.points) {
      radius = Math.max(radius, Math.hypot(x, y) + stroke.size / 2 + 32);
    }
  }
  const scene = layout(size, size, 1, size / (radius * 2.3));
  const output = makeCanvas();
  const background = makeCanvas();
  const drawingLayer = makeCanvas();
  const glow = makeCanvas();
  for (const surface of [output, background, drawingLayer]) resizeSurface(surface, scene);
  drawSky(background.getContext("2d"), scene, false, count);
  drawInk(drawingLayer, scene, drawing, count);
  const exportContext = output.getContext("2d", { alpha: false, willReadFrequently: true });
  const points = sparkles(drawing, count);
  let shimmerReady = false;
  return {
    output,
    paint(effect, phase) {
      if (effect && !shimmerReady) {
        prepareShimmer(glow, drawingLayer, scene);
        shimmerReady = true;
      }
      compose(exportContext, scene, background, drawingLayer, glow, effect, phase, points);
      return exportContext;
    },
  };
}

function download(blob, extension) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `schneeflocke.${extension}`;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

let exportRunning = false;
async function save(format) {
  if (exportRunning) return;
  if (active) finishStroke();
  if (!strokes.length) return;
  exportRunning = true;
  updateControls();
  const isGif = format === "gif";
  const button = byId(format);
  const label = button.lastChild;
  label.textContent = "…";
  status.textContent = isGif ? "GIF wird erstellt …" : "PNG wird erstellt …";
  try {
    const size = isGif ? 560 : 1440;
    const scene = exportScene(size, strokes, arms);
    if (isGif) {
      const count = 32;
      const encoder = new IceGif(size, size, 10, strokes.map((stroke) => stroke.color));
      for (let i = 0; i < count; i++) {
        const bitmap = scene.paint(true, i / count).getImageData(0, 0, size, size);
        encoder.addFrame(bitmap.data);
        if (i % 3 === 0) await new Promise((resolve) => setTimeout(resolve, 0));
      }
      download(encoder.finish(), format);
    } else {
      scene.paint(shimmer.checked, reduceMotion.matches ? .28 : performance.now() / (loopSeconds * 1000));
      const blob = await new Promise((resolve) => scene.output.toBlob(resolve, "image/png"));
      if (!blob) throw new Error("PNG konnte nicht erzeugt werden.");
      download(blob, format);
    }
    status.textContent = `${format.toUpperCase()}-Download gestartet.`;
  } catch (error) {
    console.error(error);
    status.textContent = "Speichern fehlgeschlagen. Bitte erneut versuchen.";
  } finally {
    label.textContent = format.toUpperCase();
    exportRunning = false;
    updateControls();
  }
}

byId("png").addEventListener("click", () => save("png"));
byId("gif").addEventListener("click", () => save("gif"));
byId("gif").title = "Als animiertes GIF mit Eisschimmer speichern";
updateControls();
