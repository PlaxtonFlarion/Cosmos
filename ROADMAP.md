# Cosmos long-term roadmap

## North star
Beyond the Scale. Horizon is an artistic prologue, macrocosm tells six independent stories, microcosm teaches verified engineering and usage. AppServer / gravity is the overarching narrative law, not a claim of technical dependency. Never integrate any internal workspace.

## Iteration contract (mandatory)
Each iteration reads latest main, ARCHITECTURE.md, QUALITY.md, this file, AGENTS.md and CI/recent changes. In order: (1) identify the highest-value architecture risk, fix dependency boundaries and lifecycle issues; (2) simplify code, remove duplication/dead paths, improve tests and naming; (3) only then implement one bounded feature or visual improvement if safe. Avoid forced refactoring when no evidence supports it. Keep cohesive, reversible changes, do not rewrite working subsystems for aesthetics. Review conflicts and active runs before editing; never force-push. Prefer a short-lived branch and checked PR when a change spans multiple files; never merge failing or unverified risky work. Record evidence, remaining debt, next step and commit/PR links. If CI is broken, repair it before new features. No artificial commits or claims of tests not run.

## Target architecture (incremental, not empty directories)
- Astro static routes and layouts; strict TypeScript. HTML navigation and reading work without JS.
- Typed registry separates editorial identity, macrocosm narrative and versioned microcosm sources. Validated schemas at build time; URLs stable.
- Design tokens -> primitives -> components -> page compositions. CSS custom properties, responsive and accessible native HTML; use client islands only for justified interaction.
- Engine core owns lifecycle, render scheduling, pixel budgets, resource disposal, visibility and fallback. Adapters own browser / Three.js details. Scenes own visuals, not app navigation or docs. Extract shaders and pure math; add a scene contract after a second real scene demonstrates commonality. One renderer per active scene, lazy loading and no global effects.
- Narrative timeline is data-driven with pure progress mapping; optional animation library only when necessary. A semantic chapter reader and reduced-motion alternative always available.
- Microcosm uses approved public snapshots with revision, source URL, version and publication manifest; keep technical facts in origin projects. Starlight or equivalent Astro documentation shell + Pagefind only after migration prototype validates current URLs and anchors. No duplicate manually maintained source facts.
- Cloudflare Pages directly builds public Cosmos. SoftwareCenter remains the releases and public content source. No SSR/database/backend until proven necessary. No production domain changes or deletion of old sites without separate migration approval.

## Technology choices
Astro + strict TypeScript + Three.js + GLSL (WebGL2); CSS + SVG for lightweight/static alternatives. Node.js 22 baseline currently; pin dependency lock and CI with npm ci. Use built-in node:test for pure logic, Playwright for browser/interaction regression, axe-core for automated accessibility, Pagefind for public documentation search when needed. Introduce GSAP or other dependencies only via documented ADR and concrete value. No mandatory React runtime or WebGPU; progressive enhancement and static fallback first. Do not chase latest major versions without migration checks.

## Phases (exit criteria before promotion)
P0 Foundation: reproducible lock, green CI, typed contracts, explicit boundaries, browser smoke tests, static links and no-JS fallback.
P1 Horizon: cinematic sky and horizon, restrained optical depth, coherent typography, motion preferences and reduced-motion; verify desktop and mobile.
P2 Gravity reference chapter: story beats chaos / gravity / order / disruption / recovery, genuinely interactive progression, deterministic reduced-motion, shared runtime proven by two scenes.
P3 Remaining five chapters: Memrix / light, Framix / time, Fabric / space, ProxyMind / mind, Aether / connection. Reuse engine contracts but distinct aesthetics. Interactive atlas and scale shift; maintain direct navigation.
P4 Microcosm: approved public documentation ingestion, provenance, version-aware search, examples and safe interactive experiments. Preserve existing Mind links and anchors.
P5 Polish and release: performance budgets, keyboard/mobile/low-GPU accessibility, cross-browser and visual review, preview deployment; production cutover only after approval and verified migration.
P6 Maintenance: dependency/security review, design and code debt, content freshness; only meaningful changes when targets already met.

## Current baseline
Initial site exists with 17 static routes, typed registry, basic symbols and Horizon shader; CI at 78ce32c passed static checks. Browser visual validation and lockfile not yet evidenced. Start with engine boundaries and reproducibility, not six new shaders. Update evidence when actual tests complete.
