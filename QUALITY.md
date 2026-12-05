# Cosmos quality gates
Targets are acceptance criteria, not measured results. Report evidence separately per commit.

| Gate | Target |
| --- | --- |
| Reproducible builds | committed lockfile; npm ci, astro check and build green |
| Architecture | route composition only; content independent of renderer; engine core independent of story text; no cyclic dependencies; no duplicated renderer lifecycle |
| Static content | 100% internal routes and anchors valid; 17 current baseline routes preserved |
| Browser behavior | Playwright smoke tests at 390 and 1440 CSS px; keyboard navigation; no uncaught errors; WebGL disabled and reduced-motion paths readable |
| Accessibility | WCAG 2.2 AA target, zero known serious/critical automated findings; manual focus/contrast checks; no forced animation or audio |
| Performance | initial HTML/CSS/JS budget measured separately; target <=150 KiB compressed non-renderer JS, defer 3D; LCP <=2.5s, CLS <=0.1, INP <=200ms at p75 when field data exists |
| Rendering | target 60 fps on representative desktop, 30 fps fallback on representative mobile; report device, settings and measurements; adaptive pixel cap; stop in background/offscreen; dispose GPU objects |
| Content | six narratives distinct; technical facts cite approved public source/version; never disclose private information; Horizon is fictional framing only |
| Release | preview before migration; old links and anchors verified; no production DNS or deletion without explicit authorization |

Do not mark a target passed without actual measurement. Synthetic tests are not field p75. When a browser, deployment or external dependency is unavailable, state that and prioritize verified work. A static build is not visual acceptance.
