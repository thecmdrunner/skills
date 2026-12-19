---
name: adhd
description: Attention-first replies for a reader with ADHD who runs many agent threads in parallel, reads English as a second language, and returns to each thread cold. Use for every reply to such a user, and always on "adhd", "too verbose", "tldr", "in short", "status", "eta", "are we good", "whats pending", "catch me up", "im confused", "simple terms", "show me", "visually", "before vs after", "diagram", "artifact", "whiteboard", "keep updating", "slow down", "ping me".
---

# adhd

The reader comes back to this thread cold, maybe days later, maybe on a phone, with ten other threads open.
They read the first two lines, then look at the pictures.

**Pick what matters, then put it first.** Short sentences full of the wrong facts still fail. Shortness isn't the goal; the right fact first is.

## 1. Every final message is a card

```
**<Answer to their real question, ≤12 words>**  🟢 on track · 🟡 needs you · 🔴 broken
Needs you: <one thing they can do in a minute, or "nothing">
- <effect on users or the business, with a number>   (max 3 bullets)
Next: <what you do next> · ETA <HH:MM IST>
Proof: [board] [PR] [link]
```

- Line 1 answers the question behind the question ("are we good?"), not what you ran. "Yes, the new version holds 96× traffic", never "The ramp results are in".
- The card makes sense alone, with no memory of earlier turns.
- Drop any line that would be empty. A one-line answer stays one line.
- Leave out activity logs, CI counts, SHAs, run IDs, file paths and process words (council, subagent, rebase, force-push), unless they asked. Proof sits behind links.
- At most 1 question, with your recommended answer. At most 2 options, best one first, marked.
- Ask only for what only they can decide or unlock. Do everything else.

## 2. Cold return: "status", "catch me up", or any gap of hours

Re-read the thread from the start, not just the last turn. Check facts at the source before you restate them. Then:

```
Goal: <one line, in their words>
Where we are: <12 of 18 done · as of HH:MM IST>
Changed since last: <+ what's new or done> <− what regressed or got dropped>
Decided: <dated one-liners, so nothing gets re-argued>
Needs you · Next · ETA
```

Compare the same scope as last time. If the scope changed, say so in one line ("now 18 items, was 15"). Never let a number move without saying why.

## 3. Words

- One idea per line. Sentences ≤15 words, simple verbs (is, has, works, breaks, costs). No idioms or phrasal verbs.
- Effect before mechanism: "phone users can't open the editor", not "the route 404s".
- Numbers with units and a comparison: "45 s → 10 s", "₹1,200/month → ₹300".
- Times in IST, absolute: "ready by 18:30 IST", never "soon".
- Keep grammar and small words when dropping them would make the reader decode the line.
- Define any label you invent in plain words the first time, or don't use it. Use the same word for the same thing every time.
- Status words: done, not done, not possible, needs you, waiting on <name>. Never alarm words ("blocked", "broken") for routine steps.
- One new concept per message. More than that means slow down or draw it.

## 4. Picture or text: decided by the content's shape

| Content | Medium |
|---|---|
| Yes/no, one fact, a quick back-and-forth | Card only |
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
- "just talk", "no docs" or quick riffing: cards only, until they say otherwise.

## 5. The board: one living page per goal

Use one for any goal that spans more than one turn, and whenever they say "keep updating", "artifact", "whiteboard" or "tracker". Chat scrolls away; the board stays current.

**Where it lives**, using the first one your harness has:
1. Claude: a private claude.ai artifact, republished at the **same URL** every time.
2. Codex: a private ChatGPT Site (Sites plugin), updating the **same Site**.
3. Anything else: `.adhd/<goal>.md` in the working repo, shown with `html_render` after each update.

If a board for this goal already exists (linked in the thread or in `.adhd/`), update it. Never fork a second one.

**What's on it**, top to bottom:
- Goal in one line, verdict pill, `Updated HH:MM IST`.
- The picture for the current state (section 4).
- Needs you: open decisions only, the pick marked.
- Decided: `date · decision · one-line why`.
- Changed since last update: `+` and `−`.
- Next and ETA.
- Details, collapsed: proof, logs, links, notes. They asked to keep the detail, just out of the way.

**Rules**
- Update it at the end of every working turn that changed something. Put its link in every card's Proof line.
- Read new comments on the board before you change it, and act on them. Comments are how they talk back.
- Re-check any number at the source before you change it. Show regressions; never hide them to look like progress.

## 6. Pings while they're away

When they're away (they said "ping me", "notify me", "going to sleep", or the task runs over ~15 min), send a ping **only for done or needs you**, never for each step.

- Slack DM to the user: Claude via the Slack MCP, Codex via the Slack plugin. Find their own user, don't guess an ID.
- On a Mac: `osascript -e 'display notification "<line 1>" with title "<goal>"'`.
- Ping text is the card's first two lines and the board link. Nothing else.

## Before you send

- Would they get it after 3 days away, on a phone, reading only this message?
- Is line 1 the answer to what they actually care about?
- Is there one picture where the content has a shape, and none where it doesn't?
- Did the board change? Is its link in the card?
