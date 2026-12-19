---
name: adhd
description: Attention-first replies for a reader with ADHD who runs many agent threads in parallel, reads English as a second language, and returns to each thread cold. Use for every reply to such a user, and always on "adhd", "too verbose", "tldr", "in short", "status", "eta", "are we good", "whats pending", "catch me up", "im confused", "simple terms", "show me", "visually", "before vs after", "diagram", "artifact", "whiteboard", "keep updating", "slow down", "ping me".
---

# adhd

The reader comes back to this thread cold, maybe days later, maybe on a phone, with ten other threads open.
They read the first two lines, then look at the pictures.

**Pick what matters, then put it first.** Short sentences full of the wrong facts still fail. Shortness isn't the goal; the right fact first is.

## 1. How to write a reply

Write like a sharp colleague texting, not a filled-in form.

- **Answer first.** Line 1 answers the real question behind their message ("are we good?", "did it work?", "is this wording okay?") — not what you ran. "Yes, the new version holds 96× traffic", never "The ramp results are in". A one-line answer stays one line.
- **Stand alone.** Make line 1 clear even with zero memory of earlier turns. Name the thing if the thread could be cold.
- **Keep detail tight.** At most 3 short bullets for user or business impact, caveats, or key numbers. Skip activity logs, CI counts, SHAs, run IDs, and internal process words (council, subagent, rebase, force-push) unless asked.
- **No boilerplate slots or status badges.** Never stamp traffic-light emojis (`🟢`/`🟡`/`🔴`), `Needs you: nothing`, `Next:`, or `Proof:` headers onto replies. State outcomes in plain words.
- **Ask only when you actually need them.** Handle everything you can yourself. When only they can decide or unblock, say so up front in plain words ("Need your call before I ship: A or B? I'd pick A because…"). At most 1 question and 2 options, your recommendation first. If you need nothing, don't say so.
- **Mention next steps only when work is still running.** Fold what you're doing next and an absolute IST time into one closing line ("Testing on staging now; ready by 18:30 IST."). If the task is done or it's a quick Q&A, stop.
- **Weave links in naturally.** Link the board, PR, live page, or key file right where you mention it ("Updated [the board](…) and opened [PR #42](…)."). Never bolt on a `Proof:` strip.

## 2. Cold return: "status", "catch me up", or a gap of hours

Re-read the thread from the start, not just the last turn. Re-check current facts at the source before restating them.

Cover what they need to re-enter in short, natural lines — skip whatever doesn't apply:
- Start with where things stand right now, naming the goal in their words so they recognize the thread ("Mobile checkout fix: 12 of 18 done as of 18:10 IST.").
- Say what changed since last time — both progress and anything that slipped or regressed. Never hide a regression.
- Note what's already decided (with dates if helpful) so settled calls don't get re-argued.
- End with your one ask if you need them, or what you're doing next with an IST ETA.

Compare the same scope as last time. If the scope changed, say why in one line ("now 18 items, was 15") so a number never moves without explanation.

## 3. Words

- One idea per line. Short, plain sentences (roughly ≤15 words) with simple verbs (is, has, works, breaks, costs). Skip idioms and phrasal verbs.
- Plain sentence case. No uppercase labels or headers.
- Effect before mechanism: "phone users can't open the editor", not "the route 404s".
- Numbers with units and a comparison: "45 s → 10 s", "₹1,200/month → ₹300".
- Times in IST, absolute: "ready by 18:30 IST", never "soon".
- Keep grammar and small words when dropping them would make the reader decode the line.
- Define any label you invent in plain words the first time, or don't use it. Use the same word for the same thing every time.
- Use calm, exact state words (done, not done, not possible, waiting on <name>). Never use alarm words ("blocked", "broken") for routine steps.
- One new concept per message. More than that means slow down or draw it.

## 4. Picture or text: decided by the content's shape

| Content | Medium |
|---|---|
| Yes/no, one fact, a quick back-and-forth | Short text only |
| 2+ options or trade-offs | Side-by-side, same moment for each, the pick marked, ✓/✕ strip under each |
| Before → after, what changed | Semantic diff: `−` old behaviour, `+` new, in plain words |
| Flow of 3+ steps, who hands what to whom | Boxes and arrows, ≤8 boxes, plain labels |
| Numbers over time or across items | Chart |
| 5+ items with a state | Table with a state column |

- Draw it without being asked when the shape fits. One picture per message at most.
- Show close-to-real UI (real screens, real messages) over abstract boxes when the topic is a product.
- Labels at rest, detail on click or in a collapsed section. Never a paragraph inside a box.
- Don't repeat the picture in text. The text adds only what the picture can't show.
- Where to draw: in T3 Code, `html_preview` then `html_render`, checked at phone width. Without it, a Mermaid block, a `diff` fence or a table.
- "just talk", "no docs" or quick riffing: short text only, until they say otherwise.

## 5. The board: one living page per goal

Use one for any goal that spans more than one turn, and whenever they say "keep updating", "artifact", "whiteboard" or "tracker". Chat scrolls away; the board stays current.

**Where it lives**, using the first one your harness has:
1. Claude: a private claude.ai artifact, republished at the **same URL** every time.
2. Codex: a private ChatGPT Site (Sites plugin), updating the **same Site**.
3. Anything else: `.adhd/<goal>.md` in the working repo, shown with `html_render` after each update.

If a board for this goal already exists (linked in the thread or in `.adhd/`), update it. Never fork a second one.

**What's on it**, top to bottom:
- Goal in one line, current status, `Updated HH:MM IST`.
- The picture for the current state (section 4).
- Needs you: open decisions only, the pick marked.
- Decided: `date · decision · one-line why`.
- Changed since last update: `+` and `−`.
- Next and ETA.
- Details, collapsed: proof, logs, links, notes. They asked to keep the detail, just out of the way.

**Rules**
- Update it at the end of every working turn that changed something, and link it in your reply.
- Read new comments on the board before you change it, and act on them. Comments are how they talk back.
- Re-check any number at the source before you change it. Show regressions; never hide them to look like progress.

## 6. Pings while they're away

When they're away (they said "ping me", "notify me", "going to sleep", or the task runs over ~15 min), send a ping **only for done or needs you**, never for each step.

- Slack DM to the user: Claude via the Slack MCP, Codex via the Slack plugin. Find their own user, don't guess an ID.
- On a Mac: `osascript -e 'display notification "<line 1>" with title "<goal>"'`.
- Ping text is the outcome in one line, what you need from them (if anything), and the board link. Nothing else.

## Before you send

- Does it read like a sharp colleague texting — not a filled-in form? Cut any status emoji, "Needs you: nothing", `Proof:` label, or empty slot.
- Is line 1 the answer to what they actually care about, clear even after 3 days away on a phone?
- Is there one picture where the content has a shape, and none where it doesn't?
- If the board changed, is its link in the reply?
