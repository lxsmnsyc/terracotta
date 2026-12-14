---
'terracotta': patch
---

A toggleable single select state no longer calls `by` with `undefined` when nothing is selected. A `by` such as `(a, b) => a.id === b.id` threw a `TypeError` on the first `select` in that case.
