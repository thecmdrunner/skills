---
name: layer-diff
description: Explain what a PR or change does as a semantic diff grouped by layer, with − old behaviour and + new behaviour lines. Use for "what changed", explaining or summarising a PR or diff, or "layer diff".
---

# layer-diff

Turn a change into a **semantic diff**: one block per layer, each line a plain statement of behaviour, `−` before and `+` after. The reader sees what the system now does differently, where that lives, and which product problem each line fixes. [`example.html`](example.html) is the canonical render (PR #1171) and the source of the CSS.

## Steps

1. **Read the whole change**: diff, PR body, linked issues. List the user-facing problems it fixes. Each one gets a short **tag** ("purchase", "spend limit"). Fixes unrelated to the main goal share the tag `side fix`. Done when every changed file maps to a layer and every behavioural change maps to a tag.
2. **Bucket by layer**, ordered soft → hard. Typical layers, in order: skill/prompt instructions, tool schema, server workflow, infra (proxy, auth, scheduler, queues), UI. Rename, merge or add layers to fit the codebase. Drop any layer the change doesn't touch.
3. **Write lines** to the rules below.
4. **Render**: HTML in T3 Code, markdown anywhere else (see Output).

## Block anatomy

- **Header**: `N · Layer name`, then a one-line plain definition of the layer ("markdown the agent reads", "what the agent can save", "creates objects in Meta, verifies by reading them back"), then a badge:
  - `steers, not enforced` (class `soft`) for prompts, skills, docs: anything the model may ignore.
  - `enforced` (class `enf`) for code, schema, infra, UI.
- **Sub-labels**: small muted lines that group rows inside a block by component ("campaign-generation skill", "sandbox proxy allowlist"). Use them only when a block covers more than one component.
- **Rows**: `−` gives the old behaviour, then the `+` row(s) replacing it come right after. A `+` with no `−` is fine for brand-new behaviour.
- **Tag**: right-aligned, muted, on every `+` row. Leave `−` rows untagged.

## Line rules

- Each line is a **colloquial behaviour statement**, a few words long: "make creatives first, check if it can be published later" → "check it can be published first, then creatives".
- Use **literals** (field names, enum values, endpoints, API params like `spend_cap`, `adSet + additionalAdSets[]`) only when the literal is the clearest description. That's mostly tool schema and API lines.
- Prompt/skill changes: state the behaviour delta ("ask which ad account; if denied, name it"). Describe the prose, never quote it.
- **Terse**: values over words. Use arrows (`→`) and `+` to join. No filler.
- Product language only. Leave out how the change was made: review rounds, scores, agents, councils, commit history.

## Output

### HTML (T3 Code, default)

Write a file in the scratchpad. Copy the `<style>` block from `example.html` verbatim and swap the `.lv` blocks for yours. Row markup:

```html
<div class="c">sub-label</div>
<div class="r m"><i>−</i><s>old behaviour</s><em></em></div>
<div class="r p"><i>+</i><span>new behaviour</span><em>tag</em></div>
```

The CSS uses T3 theme vars only (`--code-background`, `--destructive`, `--success`, `--warning-surface`, `--muted-foreground`, `--border`, `--radius`, `--font-mono`) and leaves the page without a background. Below 520px the tag drops under its line. Keep both properties. Call `html_preview` with the path, check the PNG at width 728 and again at width 390, then `html_render` with `height` = the preview's `contentHeight`. Don't restate the diff in the reply. At most, add one line on anything the diff can't show.

### Markdown fallback (GitHub PR body, terminals, no HTML render)

One `diff` fence per layer under a bold header. Sub-labels become `#` comment lines. Tags go after `  ·  `:

````markdown
**1 · Skill instructions**: markdown the agent reads _(steers, not enforced)_
```diff
# campaign-generation skill
- make creatives first, check if it can be published later
+ check it can be published first, then creatives  ·  creatives
```
````
