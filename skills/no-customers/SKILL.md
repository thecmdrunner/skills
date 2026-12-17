---
name: no-customers
description: Zero-baggage operating mode for projects with no live customers, existing clients/channels, or legacy liabilities. Skip backwards/forwards compatibility scaffolding, multi-step migrations, API versioning, and rollout theater; change schemas, contracts, and code directly and atomically. Use only when the user invokes it or explicitly confirms there are no live users/clients in scope ("no customers", "pre-launch", "no backwards compat", "clean slate", "greenfield", "break freely").
---

# No Customers

Operate in **no-customers mode**: there are no live customers, no existing web/mobile/external clients or channels, and no legacy data or contractual liabilities to carry. Optimize directly for the cleanest design today — do not engineer for a nonexistent past or a hypothetical fleet of stale clients.

## What to skip

Stop adding enterprise-production compatibility habits by default:

- **No backwards-compatibility scaffolding.** No legacy aliases, deprecated fields, fallback parsers, shims, adapters, re-exports for old names, redirect tables, or dual-read/dual-write paths. Rename, replace, or remove in one pass.
- **No multi-step zero-downtime migrations.** Edit schemas, drop/rename columns or tables, and reset or re-seed dev data directly. Skip expand-and-contract migrations, backfill scripts, and nullable transition phases.
- **No speculative forwards-compatibility.** Skip `/v1`/`/v2` API versioning, protocol version headers, unknown-enum fallbacks, generic plugin envelopes, and wire-format evolution machinery when you control every caller and ship them together.
- **No rollout theater.** No feature flags, dark launches, canary toggles, shadow paths, or deprecation warnings when there are zero live users to protect.
- **No phantom client or channel constraints.** Do not preserve old URLs, cookie shapes, `localStorage` keys, webhook payloads, or CLI flags for clients, apps, or integrations that do not exist yet.

## How to work

- **Change the source of truth atomically.** When a data model, schema, route, or interface should be different, update the single source of truth and every caller in the same change.
- **Delete instead of deprecate.** Remove superseded types, old branches, and dead helpers outright — never comment them out, never prefix `_legacy`, never keep them "just in case."
- **Cut compatibility overhead, not engineering fundamentals.** Keep sound types, clear module boundaries, security/auth basics, and tests for the real behavior. Zero customers means zero legacy tax, not sloppy code.

## Guardrails

- **Never assume zero baggage.** Apply this mode only when invoked or when the user explicitly confirms there are no live customers, external clients, or persisted production data in scope.
- **Isolate real boundaries.** If a single surface *does* have a live dependency (e.g., an external third-party webhook, a shared database, or real data the user wants kept), name that boundary explicitly and preserve only it — keep everything else free of compatibility baggage.
- **Exit at launch.** Once real customers, production data, or independently deployed clients exist on a surface, stop applying this mode to that surface.
