#!/usr/bin/env bun
// Renders a swimlane explainer spec to stills, an mp4, and/or a scrubbable preview page.
// Usage: bun render.ts <spec.json> [--stills] [--out video.mp4] [--audio music.mp3] [--preview page.html]
import { existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";

const here = dirname(new URL(import.meta.url).pathname);
const { values: args, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    stills: { type: "boolean" },
    out: { type: "string" },
    audio: { type: "string" },
    preview: { type: "string" },
    fps: { type: "string" },
  },
});
if (positionals.length !== 1) {
  console.error("usage: bun render.ts <spec.json> [--stills] [--out video.mp4] [--audio music.mp3] [--preview page.html]");
  process.exit(2);
}
const specPath = resolve(positionals[0]);
const spec = await Bun.file(specPath).json();
const engine = await Bun.file(join(here, "../engine/swimlane.js")).text();

// ---- validation: fail with every problem listed, before launching a browser ----
const KINDS = ["bar", "arrow", "event", "span", "note"];
const TONES: Record<string, string[]> = {
  bar: ["ink", "work", "wait", "outline", "accent"],
  arrow: ["ink", "muted", "accent"],
  note: ["muted", "ink", "accent"],
};
const errors: string[] = [];
const err = (m: string) => errors.push(m);
const num = (v: unknown) => typeof v === "number" && Number.isFinite(v);
const laneIds = new Map<string, number>();
if (!Array.isArray(spec.lanes) || !spec.lanes.length) err("lanes: need a non-empty array");
for (const l of spec.lanes || []) {
  if (!l.id || !l.label) err(`lane ${JSON.stringify(l)}: needs id and label`);
  if (laneIds.has(l.id)) err(`lane ${l.id}: duplicate id`);
  laneIds.set(l.id, l.rows || 1);
}
if (!Array.isArray(spec.beats) || !spec.beats.length) err("beats: need a non-empty array");
if (spec.beats?.[0] && spec.beats[0].view !== "all" && !(num(spec.beats[0].view?.from) && num(spec.beats[0].view?.to)))
  err("beats[0].view: needs numeric from and to (or \"all\")");
const known = new Set<string>();
const checkLane = (where: string, lane: unknown, row: unknown) => {
  if (!laneIds.has(lane as string)) return err(`${where}: unknown lane ${JSON.stringify(lane)}`);
  if (row !== undefined && (!Number.isInteger(row) || (row as number) < 0 || (row as number) >= laneIds.get(lane as string)!))
    err(`${where}: row ${row} out of range for lane ${lane} (rows: ${laneIds.get(lane as string)})`);
};
(spec.beats || []).forEach((b: any, i: number) => {
  const at = `beats[${i}]`;
  if (typeof b.caption !== "string" || !b.caption) err(`${at}: needs a caption`);
  if (b.view && b.view !== "all") {
    for (const id of b.view.lanes || []) if (!laneIds.has(id)) err(`${at}.view.lanes: unknown lane ${id}`);
    if (num(b.view.from) && num(b.view.to) && b.view.from >= b.view.to) err(`${at}.view: from must be < to`);
  }
  (b.add || []).forEach((it: any, j: number) => {
    const w = `${at}.add[${j}]${it.id ? ` (${it.id})` : ""}`;
    if (!KINDS.includes(it.kind)) return err(`${w}: kind must be one of ${KINDS.join(", ")}`);
    if (it.id) {
      if (known.has(it.id)) err(`${w}: id already used`);
      known.add(it.id);
    }
    if (it.tone && TONES[it.kind] && !TONES[it.kind].includes(it.tone)) err(`${w}: tone must be one of ${TONES[it.kind].join(", ")}`);
    if (it.delay !== undefined && !(num(it.delay) && it.delay >= 0 && it.delay < 1)) err(`${w}: delay must be in [0, 1)`);
    if (it.kind === "arrow") {
      if (!num(it.at)) err(`${w}: needs numeric at`);
      checkLane(`${w}.from`, it.from, it.fromRow);
      checkLane(`${w}.to`, it.to, it.toRow);
    } else {
      checkLane(w, it.lane, it.row);
      if (it.kind === "bar" || it.kind === "span") {
        if (!num(it.from) || !num(it.to)) err(`${w}: needs numeric from and to`);
        else if (it.from > it.to) err(`${w}: from > to`);
      } else if (!num(it.at)) err(`${w}: needs numeric at`);
      if (it.kind === "note" && !it.label) err(`${w}: a note needs a label`);
    }
  });
  for (const id of Object.keys(b.set || {})) if (!known.has(id)) err(`${at}.set: unknown id ${id} (only items with an id can change)`);
  for (const id of b.remove || []) if (!known.has(id)) err(`${at}.remove: unknown id ${id}`);
});
if (errors.length) {
  console.error(`spec invalid:\n  ${errors.join("\n  ")}`);
  process.exit(1);
}

// ---- page ----
const W = spec.width || 1920;
const H = spec.height || 1080;
const fps = Number(args.fps || spec.fps || 30);
const page = (controls: boolean) => `<!doctype html><html><head><meta charset="utf-8"><title>${spec.title || "swimlane"}</title>
<style>html,body{margin:0;background:#111}canvas{display:block;${controls ? "width:100%;height:auto;max-width:1600px;margin:0 auto" : ""}}
#bar{display:flex;gap:12px;align-items:center;max-width:1600px;margin:8px auto;color:#ddd;font:14px system-ui}#bar input{flex:1}</style></head>
<body><canvas id="c" width="${W}" height="${H}"></canvas>
${controls ? '<div id="bar"><button id="play">pause</button><input id="t" type="range" min="0" step="0.01"><span id="lbl"></span></div>' : ""}
<script>${engine}</script>
<script>
const spec = ${JSON.stringify(spec)};
const compiled = Swimlane.compile(spec);
const ctx = document.getElementById("c").getContext("2d");
window.renderAt = (t) => Swimlane.drawFrame(ctx, spec, compiled, t);
window.info = () => ({ duration: compiled.duration, stills: compiled.beats.map((b) => Math.max(b.settle, b.end - 0.1)) });
${controls ? `
const r = document.getElementById("t"), lbl = document.getElementById("lbl"), btn = document.getElementById("play");
r.max = compiled.duration; let playing = true, t0 = performance.now(), base = 0;
btn.onclick = () => { playing = !playing; btn.textContent = playing ? "pause" : "play"; base = +r.value; t0 = performance.now(); };
r.oninput = () => { base = +r.value; t0 = performance.now(); renderAt(base); };
(function loop() { if (playing) { let t = base + (performance.now() - t0) / 1000; if (t > compiled.duration) { base = 0; t0 = performance.now(); t = 0; } r.value = t; renderAt(t); }
  lbl.textContent = (+r.value).toFixed(1) + " / " + compiled.duration.toFixed(1) + "s"; requestAnimationFrame(loop); })();` : "renderAt(0);"}
</script></body></html>`;

const stem = join(dirname(specPath), basename(specPath).replace(/\.json$/, ""));
if (args.preview) {
  await Bun.write(resolve(args.preview), page(true));
  console.log(`preview: ${resolve(args.preview)}`);
  if (!args.stills && !args.out) process.exit(0);
}

// ---- browser ----
async function ensureDeps() {
  if (existsSync(join(here, "node_modules/playwright-core"))) return;
  const p = Bun.spawnSync(["bun", "install", "--silent"], { cwd: here, stdout: "inherit", stderr: "inherit" });
  if (p.exitCode !== 0) throw new Error("bun install failed in " + here);
}
function findChromium(): string | undefined {
  if (process.env.SWIMLANE_CHROMIUM) return process.env.SWIMLANE_CHROMIUM;
  const caches = [join(homedir(), ".cache/ms-playwright"), join(homedir(), "Library/Caches/ms-playwright")];
  const bins = [
    "chrome-headless-shell-linux64/chrome-headless-shell",
    "chrome-headless-shell-mac-arm64/chrome-headless-shell",
    "chrome-headless-shell-mac-x64/chrome-headless-shell",
    "chrome-linux64/chrome",
    "chrome-linux/chrome",
  ];
  for (const c of caches) {
    if (!existsSync(c)) continue;
    const dirs = readdirSync(c).filter((d) => d.startsWith("chromium")).sort().reverse();
    for (const d of dirs) for (const b of bins) if (existsSync(join(c, d, b))) return join(c, d, b);
  }
}
await ensureDeps();
const { chromium } = await import(join(here, "node_modules/playwright-core/index.mjs"));
let browser;
try {
  browser = await chromium.launch();
} catch {
  const exe = findChromium();
  if (!exe) {
    console.error("no Chromium found. Run: bunx playwright install chromium-headless-shell  (or set SWIMLANE_CHROMIUM)");
    process.exit(1);
  }
  browser = await chromium.launch({ executablePath: exe });
}
const tab = await browser.newPage({ viewport: { width: W, height: H } });
await tab.setContent(page(false));
await tab.evaluate(() => document.fonts.ready);
const { duration, stills } = await tab.evaluate(() => (window as any).info());
const frame = async (t: number) => {
  const url: string = await tab.evaluate((t: number) => {
    (window as any).renderAt(t);
    return (document.getElementById("c") as HTMLCanvasElement).toDataURL("image/png");
  }, t);
  return Buffer.from(url.slice(url.indexOf(",") + 1), "base64");
};

if (args.stills) {
  const dir = `${stem}-stills`;
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  for (const [i, t] of stills.entries()) await Bun.write(join(dir, `beat-${String(i + 1).padStart(2, "0")}.png`), await frame(t));
  const cols = Math.min(4, stills.length);
  const sheet = join(dir, "contact.jpg");
  Bun.spawnSync(["ffmpeg", "-v", "error", "-y", "-pattern_type", "glob", "-i", join(dir, "beat-*.png"), "-vf", `scale=640:-1,tile=${cols}x${Math.ceil(stills.length / cols)}:padding=6:color=white`, "-frames:v", "1", sheet]);
  console.log(`stills: ${dir} (${stills.length} beats, contact sheet ${sheet}), duration ${duration.toFixed(1)}s`);
}

if (args.out || !args.stills) {
  const out = resolve(args.out || `${stem}.mp4`);
  const audio = args.audio ? ["-i", resolve(args.audio)] : [];
  const audioOut = args.audio
    ? ["-map", "0:v", "-map", "1:a", "-af", `afade=t=in:d=0.5,afade=t=out:st=${Math.max(0, duration - 2)}:d=2`, "-c:a", "aac", "-b:a", "192k", "-shortest"]
    : [];
  const ff = Bun.spawn(
    ["ffmpeg", "-v", "error", "-y", "-f", "image2pipe", "-framerate", String(fps), "-c:v", "png", "-i", "-", ...audio,
      "-c:v", "libx264", "-preset", "medium", "-crf", "16", "-pix_fmt", "yuv420p", "-movflags", "+faststart", ...audioOut, out],
    { stdin: "pipe", stderr: "inherit" },
  );
  const n = Math.ceil(duration * fps);
  const started = performance.now();
  for (let f = 0; f < n; f++) {
    ff.stdin.write(await frame(f / fps));
    if (f % (fps * 5) === 0) process.stdout.write(`\rframes ${f}/${n}`);
  }
  ff.stdin.end();
  if ((await ff.exited) !== 0) throw new Error("ffmpeg failed");
  console.log(`\rvideo: ${out} (${duration.toFixed(1)}s, ${n} frames, ${((performance.now() - started) / 1000).toFixed(0)}s to render)`);
}
await browser.close();
