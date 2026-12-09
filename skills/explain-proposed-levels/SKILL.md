---
name: explain-proposed-levels
description: Lay out proposed fixes for a set of open items by the level of change each needs (prompt, UI, an additive layer over third-party code, server, emulating an external service, patching vendored code, outside party), with the acceptable fix and how we'd do it. Use when the user asks for fix options, "what level of solution", acceptable-fix/how columns, or a categorized plan for open bugs or items.
---

# Explain proposed levels

Turn a list of open items into a plan the user can judge by **invasiveness**: for each item, the lowest level of change that meets an acceptable fix, and the level you are targeting overall.

## Steps

1. **Build the ladder for this system.** Derive 4–7 levels from the system's real layers, ordered least to most invasive. Each level is a short code (one letter), a name, what it changes (name the actual files or mechanisms), and one example already done in this work. Always include, when they exist:
   - an **outside party** level (a host platform, vendor, or third party whose behaviour we can only reduce or work around);
   - a **never** level for patching vendored or third-party code, stated as a hard line;
   - a level for **standing in for an external service** the vendored code calls (our server answers its requests, the code stays untouched), when that is how a deep fix would work.
   The ladder is done when every open item fits a level without stretching one.

2. **Place every item.** One row per open item in this table:

   | # | Item | Level | Acceptable fix | How we'd do it | Effort |
   |---|---|---|---|---|---|

   - **Acceptable fix** is the user-visible bar ("the editor reopens on the slide you were on"), not the mechanism.
   - **How we'd do it** names concrete files, endpoints or controls, in one or two sentences.
   - **Level** is the lowest rung that meets the acceptable fix; combine codes when a fix spans two (`W + A`).
   - When the cause is unknown, write `needs root cause` in Level and make the first step of How finding it.
   - When the ideal fix sits on a higher rung than you'd target, give the targeted fix and name the higher one as `not targeted` with its effort, so the trade-off is visible.
   - **Effort**: XS, S, M, L or XL.
   Done when every open item has a row, including deferred ones.

3. **Separate the outside-party items** into their own short table (Item | Level | Acceptable fix | How), with the level written as the outside party plus the rung we'd mitigate from (`H → P`), and environment-only quirks marked as needing no code.

4. **State the targeting.** In two or three sentences: which rungs are in scope, which items need a higher rung and why they are deferred, and a recommended order (cheap and high-impact first).

## Style

Lead with the ladder table, then the items, then the outside-party table, then the targeting line. Keep cells short; the reader scans by the Level column.
