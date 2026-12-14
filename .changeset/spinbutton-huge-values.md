---
'terracotta': patch
---

`Slider` and `Spinbutton` no longer jump to `Infinity` or to `max` when the step arithmetic overflows. That happened for a typed value near the largest float, such as `1.797693134862316e+307` with a `step` of `0.1`, and for a `step` below about `1e-300`. The value is kept as given, clamped to `min` and `max`.
