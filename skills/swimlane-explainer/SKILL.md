---
name: swimlane-explainer
description: Make a short animated swimlane-timeline video (mp4) that explains how something ran over time. One lane per actor (you, sessions, agents, services, workers), bars that grow as work happens, arrows for hand-offs, a camera that pans and zooms along the time axis, one caption per beat, and a final zoom-out to the whole picture. Use when Pranav asks for an explainer video, a video like the Ryan Vogel agent-layers one, an animated timeline or sequence diagram, or when a finished development (an agent workflow, a pipeline, a migration, an incident, a race condition) is worth showing as a video.
---

# Swimlane explainer

The format: an editorial animated swimlane timeline. Paper background, black ink, one red accent. Lanes are labelled on the left, time runs left to right with a minute axis on top. Each beat changes one thing on the same picture and adds one plain-sentence caption at the bottom. The camera follows the action, and the last beat zooms out to the whole run with a one-line summary such as "20 minutes, 8 workers, 1 wake-up."

You write a JSON spec. `scripts/render.ts` draws every frame from it, deterministically, and encodes the mp4. Never hand-animate or screen-record.

Reference: `examples/agent-layers.json` (a main session, an orchestrator, and 8 workers building a calculator). Copy its structure.

## Steps

1. **Collect real timings.** Read the source: session transcripts, logs, git history, CI runs, the PR, the user's description. Every bar's start and end comes from a fact. If times are approximate, round them consistently and say so in the delivery message. Never invent a number in a caption.
2. **Write the takeaway and the beats** before any JSON. One sentence the viewer should leave with, then one caption per beat. 8 to 14 beats. Each caption is one plain sentence, at most about 12 words, present tense, saying what the picture means ("Results go back to the orchestrator and stop there."), never reading out labels. A beat that changes nothing on the picture gets cut.
3. **Write the spec** in the work dir (below). Start with the lanes needed at the first beat visible and reveal the rest when they enter. Keep labels short lowercase phrases ("waiting, turn stays open"). Use `mono` for filenames and commands.
4. **Render stills and look at every one:**
   ```sh
   bun ~/.claude/skills/swimlane-explainer/scripts/render.ts <spec.json> --stills
   ```
   It writes `<spec>-stills/beat-NN.png` (each beat's settled frame) and `contact.jpg`. Read the contact sheet, then each still at full size. Fix overlapping labels (move `at` values apart or narrow the view), labels cut by the gutter, empty space, and any beat whose change is hard to spot. Repeat until clean. The validator rejects bad lanes, ids, rows and kinds with every error listed.
5. **Render the video:**
   ```sh
   bun ~/.claude/skills/swimlane-explainer/scripts/render.ts <spec.json> [--audio music.mp3] [--preview <spec>.preview.html]
   ```
   Writes `<spec>.mp4` (1920×1080, 30 fps, H.264) next to the spec. A 70 s video renders in about 30 s. `--audio` mixes a track the user supplies, with fades, cut to length; the default is silent. `--preview` writes a self-contained page that plays and scrubs the animation in a browser.
6. **Check the mp4.** `ffprobe` the duration, grab 3 or 4 frames mid-transition with `ffmpeg -ss <t> -frames:v 1`, and look at them.
7. **Deliver.** Embed the mp4 by absolute path, link the spec, and state the takeaway and the duration in one line each. Nothing gets posted anywhere.

**Work dir:** `<videos dir>/<YYYY-MM-DD>-<slug>/` when the user's instructions name a videos dir (commit the spec there; keep mp4 and stills out of git), else the session scratchpad. First run installs `playwright-core` into `scripts/node_modules` and uses the cached Playwright Chromium. If none is found, run `bunx playwright install chromium-headless-shell` or set `SWIMLANE_CHROMIUM`.

## Spec

```jsonc
{
  "title": "How the layers ran during the calculator build",
  "unit": "min", "tick": 5,             // axis label and tick spacing, in your time unit
  "theme": "paper",                      // or "night", or an object overriding bg/ink/work/wait/waitInk/muted/faint/accent/onInk
  "timing": { "move": 1.2, "minHold": 2, "wordsPerSecond": 3, "lead": 0.8, "tail": 2 },  // all optional
  "lanes": [
    { "id": "main", "label": "Main session", "sub": "Fable 5.2" },
    { "id": "workers", "label": "Workers", "sub": "DeepSeek V4.1 Flash", "rows": 4 }
  ],
  "beats": [
    {
      "caption": "Four builders start, one file each.",
      "view": { "from": -1, "to": 11, "lanes": ["main", "workers"], "scale": 1 },  // or "all"
      "add": [ /* items */ ],
      "set": { "contract": { "to": 6.2 } },  // change items added earlier, by id; numbers animate
      "remove": ["old-id"],
      "move": 1.2, "hold": 3                 // optional per-beat overrides
    }
  ]
}
```

`view` carries over from the previous beat; give only what changes. The first beat needs `from` and `to`. `"all"` fits every item and lane at `scale` 0.72, for the finale. Hold time is automatic: at least one second per three new words (caption plus new labels).

Items, all on a time axis in `unit`s. Give an `id` to any item a later beat changes.

| kind | fields | draws |
| --- | --- | --- |
| `bar` | `lane`, `row`, `from`, `to`, `label`, `tone`, `mono`, `labelAt: "after"` | work in progress; grows left to right; label sits inside, two-tone where it overflows, or after the bar |
| `arrow` | `from` lane, `to` lane, `fromRow`, `toRow`, `at`, `label`, `labelSide: "left"`, `tone` | a hand-off, drawn from one lane to the other |
| `event` | `lane`, `at`, `label` | a dot with its label above, for a person's moment ("asks for the build") |
| `span` | `lane`, `from`, `to`, `label` | a hairline for silence or absence ("nothing arrives from the build") |
| `note` | `lane`, `at`, `label`, `tone`, `align`, `dy` | free text |

Every item also takes `delay` (0 to 0.99, the fraction of the move to wait before appearing, for staggering) and `dim`.

Bar tones: `ink` (active, default), `work` (delegated work), `wait` (blocked or idle, light), `outline` (review or a second pass), `accent`. Arrow tones: `ink`, `muted` (returns), `accent`.

## Design rules

- One picture for the whole video. Every beat adds to it or moves the camera; nothing cuts away.
- A tone means the same thing in every beat. Use `accent` once, for the point of the video.
- At most 5 lanes. Group many parallel actors into one lane with `rows`.
- Zoom in on the beat's action (a narrow `view`), and zoom out only for the finale.
- Stagger parallel starts with `delay` so each one reads.
- The finale caption is the result in numbers from step 1.
