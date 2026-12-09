// Swimlane explainer renderer. Every pixel is a pure function of (spec, t).
// Runs in a browser page: render.ts drives it headless, and the preview page drives it live.
(function (root) {
  const THEMES = {
    paper: {
      bg: "#f3f1ec", ink: "#161514", work: "#4b4845", wait: "#dcd9d2", waitInk: "#3a3836",
      muted: "#77736d", faint: "#cfcbc3", accent: "#c2410c", onInk: "#ffffff",
    },
    night: {
      bg: "#121212", ink: "#ecebe8", work: "#8a8782", wait: "#2c2b29", waitInk: "#c9c6c0",
      muted: "#8d8a84", faint: "#3a3936", accent: "#ff6b3d", onInk: "#121212",
    },
  };
  const SANS = '"Helvetica Neue", Helvetica, Inter, "IBM Plex Sans", Arial, sans-serif';
  const MONO = '"SF Mono", Menlo, "JetBrains Mono", "IBM Plex Mono", "DejaVu Sans Mono", monospace';

  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const lerp = (a, b, p) => a + (b - a) * p;
  const ease = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
  const countWords = (s) => (s ? s.trim().split(/\s+/).length : 0);

  function itemTimes(it) {
    return [it.from, it.to, it.at].filter((v) => typeof v === "number");
  }

  function allView(spec, items) {
    const ts = [...items.values()].flatMap(itemTimes);
    const lo = Math.min(0, ...ts);
    const hi = Math.max(...ts);
    const pad = (hi - lo) * 0.04;
    return { from: lo - pad, to: hi + pad, lanes: spec.lanes.map((l) => l.id), scale: 0.72 };
  }

  // Precomputes each beat's item state, view and timing. Pure; cache per spec.
  function compile(spec) {
    const timing = spec.timing || {};
    const move = timing.move ?? 1.2;
    const minHold = timing.minHold ?? 2;
    const wps = timing.wordsPerSecond ?? 3;
    const lead = timing.lead ?? 0.8;
    const tail = timing.tail ?? 2;

    // Final item set, for "view": "all".
    const finalItems = new Map();
    spec.beats.forEach((b, i) => {
      (b.add || []).forEach((it, j) => finalItems.set(it.id ?? `_${i}_${j}`, it));
      for (const [id, patch] of Object.entries(b.set || {})) finalItems.set(id, { ...finalItems.get(id), ...patch });
    });

    let items = new Map();
    let view = null;
    let t = lead;
    const beats = spec.beats.map((b, i) => {
      const prev = items;
      items = new Map(items);
      let added = 0;
      (b.add || []).forEach((it, j) => {
        const id = it.id ?? `_${i}_${j}`;
        items.set(id, { ...it, id });
        added += countWords(it.label);
      });
      for (const [id, patch] of Object.entries(b.set || {})) {
        const old = items.get(id);
        if (patch.label !== undefined && patch.label !== old.label) added += countWords(patch.label);
        items.set(id, { ...old, ...patch });
      }
      for (const id of b.remove || []) items.delete(id);

      const prevView = view;
      view = b.view === "all" ? allView(spec, finalItems) : { scale: 1, ...(prevView || {}), ...(b.view || {}) };
      if (!view.lanes) view.lanes = spec.lanes.map((l) => l.id);
      const m = b.move ?? move;
      const hold = b.hold ?? Math.max(minHold, (countWords(b.caption) + added) / wps);
      const beat = {
        start: t, settle: t + m, end: t + m + hold + (i === spec.beats.length - 1 ? tail : 0),
        prev, items, view, prevView: prevView || view, caption: b.caption || "",
        prevCaption: i > 0 ? spec.beats[i - 1].caption || "" : "",
      };
      t = beat.end;
      return beat;
    });
    return { beats, duration: t };
  }

  function laneLayout(spec, view, W, H) {
    const s = view.scale;
    const top = 168;
    const bottom = H - 150;
    const rowH = 46 * s;
    const maxGap = 190 * s;
    const visible = spec.lanes.filter((l) => view.lanes.includes(l.id));
    const heights = visible.map((l) => (l.rows || 1) * rowH);
    const free = bottom - top - heights.reduce((a, b) => a + b, 0);
    const gap = visible.length > 1 ? Math.max(18 * s, Math.min(maxGap, free / (visible.length - 1))) : 0;
    const out = {};
    let y = top + rowH / 2;
    visible.forEach((l, i) => {
      out[l.id] = { y, alpha: 1 };
      y += heights[i] + gap;
    });
    // Hidden lanes sit where they would land, so they fade in place.
    spec.lanes.forEach((l, i) => {
      if (out[l.id]) return;
      const after = spec.lanes.slice(i + 1).find((n) => out[n.id]);
      out[l.id] = { y: after ? out[after.id].y - rowH : y, alpha: 0 };
    });
    return { lanes: out, rowH };
  }

  function frameState(spec, compiled, W, H, t) {
    const { beats } = compiled;
    let i = beats.findIndex((b) => t < b.end);
    if (i === -1) i = beats.length - 1;
    const b = beats[i];
    const raw = clamp01((t - b.start) / (b.settle - b.start || 1));
    const p = ease(raw);
    const v0 = b.prevView;
    const v1 = b.view;
    const view = { from: lerp(v0.from, v1.from, p), to: lerp(v0.to, v1.to, p), scale: lerp(v0.scale, v1.scale, p) };
    const L0 = laneLayout(spec, v0, W, H);
    const L1 = laneLayout(spec, v1, W, H);
    const lanes = {};
    for (const l of spec.lanes) {
      const a = L0.lanes[l.id];
      const c = L1.lanes[l.id];
      lanes[l.id] = { y: lerp(a.y, c.y, p), alpha: lerp(a.alpha, c.alpha, p) };
    }
    return { beat: b, raw, p, view, lanes, rowH: lerp(L0.rowH, L1.rowH, p) };
  }

  function drawFrame(ctx, spec, compiled, t) {
    const W = ctx.canvas.width;
    const H = ctx.canvas.height;
    const C = typeof spec.theme === "object" ? { ...THEMES.paper, ...spec.theme } : THEMES[spec.theme || "paper"];
    const st = frameState(spec, compiled, W, H, t);
    const { view, lanes, rowH, beat, raw } = st;
    const s = view.scale;
    const gutter = 330;
    const plotX0 = gutter;
    const plotX1 = W - 110;
    const xOf = (v) => plotX0 + ((v - view.from) / (view.to - view.from)) * (plotX1 - plotX0);
    const rowY = (lane, row) => lanes[lane].y + (row || 0) * rowH;
    const barH = 26 * s;

    ctx.fillStyle = C.bg;
    ctx.fillRect(0, 0, W, H);
    ctx.textBaseline = "middle";

    // Title.
    ctx.fillStyle = C.ink;
    ctx.font = `600 30px ${SANS}`;
    ctx.textAlign = "left";
    ctx.fillText(spec.title || "", 56, 62);

    // Axis.
    const span = view.to - view.from;
    let tick = spec.tick || 5;
    while (span / tick > 9) tick *= 2;
    const gridTop = 120;
    const gridBottom = H - 130;
    ctx.save();
    ctx.beginPath();
    ctx.rect(plotX0 - 12, 0, W - plotX0 + 12, H);
    ctx.clip();
    ctx.font = `15px ${MONO}`;
    ctx.textAlign = "center";
    for (let v = Math.ceil(view.from / tick) * tick; v <= view.to; v += tick) {
      const x = xOf(v);
      ctx.strokeStyle = C.faint;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, gridTop);
      ctx.lineTo(x, gridBottom);
      ctx.stroke();
      ctx.fillStyle = C.muted;
      ctx.fillText(v === 0 ? "0" : `${v} ${spec.unit || ""}`.trim(), x, gridTop - 18);
    }
    ctx.restore();

    // Lane labels.
    ctx.textAlign = "left";
    for (const l of spec.lanes) {
      const ln = lanes[l.id];
      if (ln.alpha <= 0.01) continue;
      ctx.globalAlpha = ln.alpha;
      ctx.fillStyle = C.ink;
      ctx.font = `600 ${Math.round(22 * Math.max(s, 0.8))}px ${SANS}`;
      ctx.fillText(l.label, 56, l.sub ? ln.y - 9 : ln.y);
      if (l.sub) {
        ctx.fillStyle = C.muted;
        ctx.font = `${Math.round(15 * Math.max(s, 0.8))}px ${SANS}`;
        ctx.fillText(l.sub, 56, ln.y + 15);
      }
    }
    ctx.globalAlpha = 1;

    // Items, clipped to the plot.
    ctx.save();
    ctx.beginPath();
    ctx.rect(plotX0 - 12, 0, W - plotX0 + 12, H);
    ctx.clip();
    const ids = new Set([...beat.prev.keys(), ...beat.items.keys()]);
    for (const id of ids) {
      const old = beat.prev.get(id);
      const cur = beat.items.get(id);
      const delay = (cur && cur.delay) || 0;
      const p = ease(clamp01((raw - delay) / (1 - delay || 1)));
      let it, grow, alpha, oldLabel;
      if (old && cur) {
        it = { ...cur };
        for (const k of ["from", "to", "at"]) if (typeof cur[k] === "number" && typeof old[k] === "number") it[k] = lerp(old[k], cur[k], p);
        grow = 1;
        alpha = 1;
        if (old.label !== cur.label) oldLabel = { text: old.label, alpha: 1 - p };
      } else if (cur) {
        it = cur;
        grow = p;
        alpha = clamp01(p * 3);
      } else {
        it = old;
        grow = 1;
        alpha = 1 - p;
      }
      const laneAlpha = Math.min(...(it.kind === "arrow" ? [it.from, it.to] : [it.lane]).map((k) => lanes[k].alpha));
      ctx.globalAlpha = alpha * laneAlpha * (it.dim ? 0.35 : 1);
      if (ctx.globalAlpha <= 0.01) continue;
      DRAW[it.kind](ctx, it, { C, s, xOf, rowY, barH, grow, oldLabel, alpha: ctx.globalAlpha });
    }
    ctx.restore();
    ctx.globalAlpha = 1;
    // Items leaving the window fade out at the gutter instead of being cut.
    const fadeL = ctx.createLinearGradient(plotX0 - 12, 0, plotX0 + 36, 0);
    fadeL.addColorStop(0, C.bg);
    fadeL.addColorStop(1, C.bg + "00");
    ctx.fillStyle = fadeL;
    ctx.fillRect(plotX0 - 12, gridTop, 48, gridBottom - gridTop);

    // Caption: old one fades out over the first 35% of the move, new one fades in.
    const fade = clamp01(raw / 0.35);
    ctx.font = `400 30px ${SANS}`;
    ctx.textAlign = "left";
    ctx.fillStyle = C.ink;
    const capY = H - 70;
    if (beat.prevCaption !== beat.caption) {
      ctx.globalAlpha = 1 - fade;
      ctx.fillText(beat.prevCaption, 56, capY);
      ctx.globalAlpha = fade;
    }
    ctx.fillText(beat.caption, 56, capY);
    ctx.globalAlpha = 1;
  }

  function label(ctx, text, x, y, font, color) {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }

  const DRAW = {
    bar(ctx, it, o) {
      const { C, s, xOf, rowY, barH } = o;
      const tone = it.tone || "ink";
      const x0 = xOf(it.from);
      const x1 = xOf(lerp(it.from, it.to, o.grow));
      const y = rowY(it.lane, it.row);
      const w = Math.max(x1 - x0, 2);
      const fill = { ink: C.ink, work: C.work, wait: C.wait, accent: C.accent, outline: null }[tone];
      const inside = { ink: C.onInk, work: C.onInk, wait: C.waitInk, accent: C.onInk, outline: C.ink }[tone];
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fillRect(x0, y - barH / 2, w, barH);
      }
      if (tone === "outline" || tone === "wait") {
        ctx.strokeStyle = tone === "wait" ? C.faint : C.ink;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x0 + 0.75, y - barH / 2 + 0.75, w - 1.5, barH - 1.5);
      }
      const font = `${Math.round(19 * s)}px ${it.mono ? MONO : SANS}`;
      const texts = [];
      if (o.oldLabel && o.oldLabel.text) texts.push({ text: o.oldLabel.text, a: o.oldLabel.alpha });
      if (it.label) texts.push({ text: it.label, a: o.oldLabel ? 1 - o.oldLabel.alpha : 1 });
      const base = ctx.globalAlpha;
      for (const { text, a } of texts) {
        ctx.globalAlpha = base * a;
        if (it.labelAt === "after") {
          label(ctx, text, x1 + 12 * s, y, font, C.muted);
          continue;
        }
        const tx = x0 + 10 * s;
        // Two-tone: outside color everywhere, inside color clipped to the bar.
        label(ctx, text, tx, y, font, tone === "outline" || tone === "wait" ? inside : C.ink);
        ctx.save();
        ctx.beginPath();
        ctx.rect(x0, y - barH / 2, w, barH);
        ctx.clip();
        label(ctx, text, tx, y, font, inside);
        ctx.restore();
      }
      ctx.globalAlpha = base;
    },

    arrow(ctx, it, o) {
      const { C, s, xOf, rowY, barH } = o;
      const x = xOf(it.at);
      const ya = rowY(it.from, it.fromRow);
      const yb = rowY(it.to, it.toRow);
      const dir = Math.sign(yb - ya) || 1;
      const y0 = ya + dir * (barH / 2 + 4 * s);
      const yEnd = yb - dir * (barH / 2 + 4 * s);
      const y1 = lerp(y0, yEnd, o.grow);
      const color = it.tone === "accent" ? C.accent : it.tone === "muted" ? C.muted : C.ink;
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = (it.tone === "accent" ? 2.5 : 1.6) * Math.max(s, 0.8);
      ctx.beginPath();
      ctx.moveTo(x, y0);
      ctx.lineTo(x, y1 - dir * 6 * s);
      ctx.stroke();
      const hs = 7 * Math.max(s, 0.8);
      ctx.beginPath();
      ctx.moveTo(x, y1);
      ctx.lineTo(x - hs * 0.75, y1 - dir * hs * 1.4);
      ctx.lineTo(x + hs * 0.75, y1 - dir * hs * 1.4);
      ctx.closePath();
      ctx.fill();
      if (it.label) {
        const accent = it.tone === "accent";
        const font = `${accent ? 600 : 400} ${Math.round((accent ? 21 : 18) * s)}px ${SANS}`;
        ctx.textAlign = it.labelSide === "left" ? "right" : "left";
        const lx = x + (it.labelSide === "left" ? -12 : 12) * s;
        ctx.globalAlpha *= clamp01(o.grow * 2 - 0.6);
        label(ctx, it.label, lx, (y0 + yEnd) / 2, font, accent ? C.accent : C.muted);
        ctx.textAlign = "left";
      }
    },

    event(ctx, it, o) {
      const { C, s, xOf, rowY } = o;
      const x = xOf(it.at);
      const y = rowY(it.lane, it.row);
      const r = 7 * Math.max(s, 0.7) * Math.min(1, o.grow * 1.6);
      ctx.fillStyle = C.ink;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      if (it.label) {
        ctx.textAlign = "center";
        label(ctx, it.label, x, y - 30 * Math.max(s, 0.7), `${Math.round(22 * s)}px ${SANS}`, C.ink);
        ctx.textAlign = "left";
      }
    },

    span(ctx, it, o) {
      const { C, s, xOf, rowY } = o;
      const x0 = xOf(it.from);
      const x1 = xOf(lerp(it.from, it.to, o.grow));
      const y = rowY(it.lane, it.row);
      ctx.strokeStyle = C.faint;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x0, y);
      ctx.lineTo(x1, y);
      ctx.stroke();
      if (it.label) {
        ctx.textAlign = "center";
        label(ctx, it.label, (xOf(it.from) + xOf(it.to)) / 2, y - 16 * s, `${Math.round(18 * s)}px ${SANS}`, C.muted);
        ctx.textAlign = "left";
      }
    },

    note(ctx, it, o) {
      const { C, s, xOf, rowY } = o;
      const color = it.tone === "accent" ? C.accent : it.tone === "ink" ? C.ink : C.muted;
      const weight = it.tone === "accent" ? 600 : 400;
      ctx.textAlign = it.align || "left";
      label(ctx, it.label, xOf(it.at), rowY(it.lane, it.row) + (it.dy || 0) * s, `${weight} ${Math.round(19 * s)}px ${SANS}`, color);
      ctx.textAlign = "left";
    },
  };

  root.Swimlane = { compile, drawFrame, KINDS: Object.keys(DRAW), THEMES: Object.keys(THEMES) };
})(typeof window !== "undefined" ? window : globalThis);
