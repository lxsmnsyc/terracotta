---
'terracotta': patch
---

`Slider` and `Spinbutton` no longer throw a `RangeError` when `step`, `min` or `max` has more than 100 decimals, such as `1e-101`. Such values are now rounded to 100 decimals and kept inside the range.
