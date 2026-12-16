---
name: technical-glossary
description: Explain something in depth to a technical person, in shared engineering and product vocabulary.
disable-model-invocation: true
---

# Technical glossary

Explain in **shorthand**. The reader is technical and knows every term in [`glossary.csv`](glossary.csv), so one term does the work of a sentence. Read the file first.

Explain what the user names. If they name nothing, re-explain your last answer.

- **Spend the saved words on depth**: the mechanism, why it is built this way, the trade-offs, where it fails. Done when the reader could argue with the design, not just repeat it.
- **Pair each term with its fact.** The term says what kind of thing it is; the fact says what it is here. "Blast radius: 3 callers, all in billing", "one-way door: the migration drops `plan`".
- **Use a term only where its glossary definition fits exactly.** Everywhere else, plain words.
- **Leave glossary terms undefined.** Define project names and anything outside the glossary on first use.

## Example

Plain:

> We add the new column but keep writing the old one too, so if something goes wrong we can go back. We are not changing how invoices look. The risky part is the last step, because once the old column is deleted we can't recover it.

Shorthand:

> Write both `plan` (old) and `plan_id` (new), so rollback is a flag flip. `plan` stays the source of truth until both match on every row. Non-goal: invoice layout. The one-way door is step 4, dropping `plan`; its blast radius is the 2 cron jobs that still read it.
