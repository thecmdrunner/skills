# skills

Agent skills I wrote and use daily. Works with Claude Code, Codex, Cursor and anything else [skills](https://skills.sh) supports.

```bash
npx skills add thecmdrunner/skills          # pick some
npx skills add thecmdrunner/skills -g -y    # all of them, user-level
```

| Skill | What it does |
| --- | --- |
| `adhd` | Attention-first replies: verdict-first cards, a picture when the content has a shape, one living board per goal, pings only for done or needs-you |
| `agent-prose-audit` | Turns a repo's agent-facing docs into lints, types and tests, then keeps only the prose that wins a blinded ablation eval |
| `cleanup-machine` | Frees disk on a dev machine: caches, node_modules, build output, stale worktrees, finished branches. Repos under `$DEV_ROOT` (default `~/Developer`) |
| `de-slop` | Cuts a code change down to fewer lines doing the same work, in the codebase's own idiom |
| `explain-proposed-levels` | Lays out fixes for open items by how invasive each change is, from prompt tweak to server change |
| `high-agency` | High-agency, outcome-driven operating mode: business outcomes over tasks, anticipate next moves, `getOrCreate` observable KPI systems, outcome-driven delegation |
| `layer-diff` | Explains a PR as a semantic diff grouped by layer, with old and new behaviour lines |
| `no-users` | Zero-baggage operating mode when there are no live users, clients, or legacy liabilities: skip backwards/forwards compat scaffolding, multi-step migrations, and rollout theater |
| `product-engineer` | Full-ownership product-engineer mode for a business owner: invisible dev lifecycle, market/revenue grounding, complete GA or instrumented beta loops |
| [`ship-mode`](skills/ship-mode/SKILL.md) | Combines `product-engineer` and `high-agency` for a thread. Requires cross-provider delegation. Claude Opus 5.6 does the work. A separate Opus reviews code, Gemini Neon reviews copy and docs, and GPT-6.3 Astra reviews agent instructions. Claude Fable 5.2 joins all three for product, UX and architecture decisions |
| `swimlane-explainer` | Renders an animated swimlane timeline (mp4) of how a run went: one lane per actor, bars from real timings |
| `technical-glossary` | Explains something in depth to a technical person, using a shared glossary (`glossary.csv`). Runs only when you invoke it |
| `visual-brief` | Opt-in visual decision-brief etiquette: close-to-reality UI stripped to the signal, ordered for fast owner approvals. Runs only when you invoke it |
