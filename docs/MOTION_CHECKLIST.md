# DenseLayers motion checklist

Use when implementing or reviewing page interactions. Motion should feel calm,
precise, and appropriate for a scholarly site while preserving its resting styles.

The values below are proposed DenseLayers defaults, informed by published UX
guidance. They are not scientifically established optima; validate them with users.
Unchecked items are review criteria, not claims that the current clone passes.

- [ ] **Purpose:** Each animation explains an action, guides attention, or
  introduces a section. Reading and controls never wait for motion to finish.
- [ ] **Feedback:** Begin feedback within **100ms** of an action. Use
  **100–180ms** hover/press transitions. [1][2]
- [ ] **Entrance timing:** Use **200–300ms** for small reveals. Keep the complete
  hero sequence under **450ms**, including stagger. The sequence budget is a
  brand default, not a research threshold. [1]
- [ ] **Character:** Use gentle ease-out and **4–8px** travel for reveals.
  Avoid bounce, overshoot, spinning, and parallax. These are brand choices.
- [ ] **Reading stability:** Reveal sections once per page load. Keep long-form
  paragraphs static. Avoid layout shifts and replay when scrolling back.
- [ ] **Reduced motion:** Disable nonessential translation, scaling, and smooth
  scrolling when requested. Check hover, held press, and preference changes while
  the page is open. WCAG 2.3.3 is a **Level AAA** criterion. [3]
- [ ] **Interaction integrity:** Verify mouse, keyboard focus, browser history,
  modified clicks, repeated input, and interrupted transitions. Animation must
  preserve native navigation behavior.
- [ ] **Runtime quality:** Check desktop/mobile, fast scrolling, and a slower
  device. Confirm no visible stutter, unchanged resting layout and styles, and
  readable content and usable navigation with JavaScript disabled.

## Implemented defaults in the clone

The clone uses **280ms** reveals and a **50ms** hero stagger (**380ms** total).
Long-form paragraphs remain static. Validate comprehension, perceived speed,
and reading comfort with representative users, and motion smoothness on a slower
physical device, before treating these defaults as settled.

## Sources

1. [NN/g: Animation duration and motion characteristics](https://www.nngroup.com/articles/animation-duration/)
   — practical guidance: roughly 100ms for simple feedback and 200–300ms for
   larger transitions; duration depends on distance and complexity.
2. [NN/g: Animation for attention and comprehension](https://www.nngroup.com/articles/animation-usability/)
   — begin effects within 100ms to communicate cause and effect.
3. [W3C: Understanding WCAG 2.3.3, Animation from Interactions](https://www.w3.org/WAI/WCAG21/Understanding/animation-from-interactions)
   — allow users to disable nonessential interaction-triggered motion.
