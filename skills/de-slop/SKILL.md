---
name: de-slop
description: "Audit a code change for slop and tighten it. Analyze the surface (lines +/-), map what the diff actually adds and why, cut what shouldn't exist, and rewrite the rest as tight idiomatic code that lowers the additive diff. Use when a change (branch, PR, staged/unstaged edits, or a pasted diff) feels bloated, over-engineered, verbose, or padded with fluff — or the user says 'de-slop', 'trim this', 'why is this diff so big'. For quality/bloat only; use /code-review for bug hunting."
---

# De-slop

Take a code change from bloated to tight. This is a **subtraction** skill: the win is fewer added lines doing the same or more, in the codebase's own idiom. Not a bug hunt — see `/code-review` for correctness.

## The metric: code-to-functionality density

Optimize one number — **functionality per line**. Every line must earn its place by doing real work; lines that restate, re-guard, or re-implement drag the index down. Two laws hold the line:

- **DRY** — one source of truth. If it exists (schema, util, type, constant), import it. Duplication isn't just longer, it's a second thing to keep in sync and a future bug.
- **KISS** — the simplest form that works. No layer for a single caller, no abstraction for a case that doesn't exist yet, no clever where plain reads better.

Slop is low density: many lines, little functionality, often leaky. De-slopping raises the index.

## Scope the diff first

Get the actual surface. In priority order, use what exists:
- `git diff` / `git diff --staged` — uncommitted work
- `git diff <base>...HEAD` — a branch/PR (base = merge-base, usually `main`)
- a diff the user pasted

Always run `git diff --stat <range>` first — the per-file +/- counts are the map. Big adds with tiny deletes are the prime slop suspects.

## The three passes

### 1. Map the surface — what exists and why

Before touching anything, give the user a **higher-level distribution** of the change. Group the added lines into meaningful *components* — not files, but reasons-code-exists:

> e.g. "of +420 lines: ~180 is a new retry wrapper, ~120 is duplicated validation already in `schema.ts`, ~80 is defensive null-checks on values that can't be null, ~40 is the actual feature."

Name each component, its rough line weight, and *why it's there*. This is the honest audit — surface the fluff by making its size visible.

### 2. Decide — keep vs cut

For each component, call it:
- **Keep** — load-bearing, does real work, no simpler form.
- **Cut** — reinvents something that exists, guards impossible states, abstracts a single caller, comments that restate code, dead config, speculative generality (YAGNI).

State the verdict per component with a one-line reason. When a cut is judgment-dependent (behavior might matter), flag it rather than deleting silently.

### 3. Tighten — lower the additive diff

Rewrite what stays into efficient, tight, maintainable code that **reads like the surrounding codebase** — match its idiom, naming, comment density, and existing helpers. Prefer:
- reuse over reinvention (call the existing util, don't inline a copy)
- stdlib/language features over hand-rolled loops
- one clear expression over a scaffold of intermediates
- deleting a layer over renaming it

Goal: the net `+` count drops while behavior holds. Never trade real clarity for raw line-golf — tight ≠ cryptic.

## Trash patterns → maintainable counterparts

Recognize these on sight. Each is low density; each has a tighter, non-leaky form.

**1. Hand-rolled validation** — reads basic, behaves worse (misses `NaN`, empty strings, extra keys, nested shapes; the `&&`/`||` precedence leaks).
```ts
// trash
if (val && typeof val === 'string' || typeof val === 'number') { ... }
```
```ts
// good — reuse the existing schema, never redeclare it
import { userSchema } from '@/schemas/user'
const parsed = userSchema.safeParse(input)
if (!parsed.success) return err(parsed.error)
```
Only author a new `z` schema when none exists — and put it where it's shared, not inline at the call site. Duplicating a schema is a DRY violation, same as duplicating the type.

**2. Copied logic** — the same transform/check inlined in two places.
```ts
// trash: the util already exists, this is a second copy to drift
const slug = name.toLowerCase().replace(/\s+/g, '-').replace(/[^\w-]/g, '')
```
```ts
// good
import { slugify } from '@/lib/strings'
const slug = slugify(name)
```

**3. Defensive guards on impossible states** — null-checks on values the types say can't be null.
```ts
// trash
if (user && user.id && typeof user.id === 'string') { ... }
```
```ts
// good — trust the type; if it lies, fix the type
if (user.id) { ... }
```

**4. Abstraction for a single caller** — a wrapper/config/factory used once.
```ts
// trash: a "flexible" helper with one call site
function makeFetcher(opts) { return (url) => fetch(url, { ...defaults, ...opts }) }
const getUser = makeFetcher({ headers })
```
```ts
// good — inline it until a second caller actually appears (YAGNI)
const getUser = (url) => fetch(url, { headers })
```

**5. Intermediate scaffolding** — a ladder of temp vars for a one-liner.
```ts
// trash
const items = data.items
const filtered = items.filter(i => i.active)
const mapped = filtered.map(i => i.id)
return mapped
```
```ts
// good
return data.items.filter(i => i.active).map(i => i.id)
```

**6. Comments that restate code** — narration, not information.
```ts
// trash
// increment the counter by one
counter += 1
```
Delete it. Comment *why*, never *what*.

**7. Manual work stdlib already does** — hand-looping over a built-in.
```ts
// trash
const seen = {}; const out = []
for (const x of arr) if (!seen[x]) { seen[x] = true; out.push(x) }
```
```ts
// good
const out = [...new Set(arr)]
```

## Report

End with the before/after surface: lines added originally vs after de-slop, and the components cut. Make the subtraction legible.

## Guardrails
- Don't change behavior while trimming unless the user oks it; if a "cut" alters semantics, flag it, don't do it.
- Don't invent new abstractions — that's re-slopping. The output should be *less* code, not different clever code.
- If the diff is already tight, say so. Don't manufacture cuts.
