# flint-cx-debug

A standalone **CanvasXpress ↔ flint-chart parity debugger**.

## ⭐ Quick start (how to run it)

```sh
cd ~/git/flint-cx-debug
npm run dev          # → open http://localhost:5274/
```

That's it. If `npm run dev` complains about missing modules, run `npm install` once first.

This repo is wired to your **local flint checkout** at `~/git/flint-chart` (not the npm
release), via `"flint-chart": "file:../flint-chart/packages/flint-js"` in `package.json`.
So it tests whatever is on your checked-out flint branch.

**⚠️ After you change flint source, rebuild the flint package** or this app keeps showing
the old build:

```sh
cd ~/git/flint-chart/packages/flint-js
NODE_OPTIONS=--max-old-space-size=8192 npx tsup     # JS-only rebuild of dist/
```

(Use `npx tsup`, not `npm run build` — the full build also generates `.d.ts` types, which
runs out of memory and isn't needed here.) Then restart `npm run dev`.

---


For a chosen chart type it renders **every** flint gallery test case at once, each as
CanvasXpress **beside** a chosen comparison library (Vega-Lite / ECharts / Chart.js /
Plotly) — the same semantic spec compiled through both backends via the real flint
pipeline (`testCaseToAssemblyInput` → `FlintView`). Each row also shows the underlying
data table, the assembled CanvasXpress config, and the flint semantic input, so the two
failure classes are obvious:

- **CanvasXpress blank / wrong while the other library is right** → CanvasXpress template bug
- **both look the same but "off"** → the generator's input data

Charts the other backends can't render (the CanvasXpress-exclusive scientific set —
Oncoprint, Volcano, Venn, Circos, Genome Browser, …) show an **"n/a"** column plus a
"CanvasXpress-exclusive" badge. That's expected: the comparison dropdown still works, it
just has no template to compare against for those types. To see the dropdown visibly swap
the right column, pick a **shared** type first (Scatter, Bar, Line, Area, Boxplot, Histogram).

## Why this repo exists

This is a decoupled copy of a diagnostic page that lived inside the flint monorepo
(`site/src/cx-debug.tsx`, marked "delete before PR"). It depends **only on the published
`flint-chart` npm package** — not the monorepo source — so it survives independently and
tests whatever `flint-chart` + `canvasxpress` versions you install.

## Switching what you test

Edit the `flint-chart` line in `package.json`, then re-run `npm install`:

- **Local checkout (current setting):** `"flint-chart": "file:../flint-chart/packages/flint-js"`
  — tests your working flint branch. Remember to rebuild flint's `dist/` after source
  changes (see Quick start above). The local package is consumed as its **build output**,
  not its TypeScript source, so an un-rebuilt change won't show up.
- **Published release:** `"flint-chart": "^1.1.1"` — tests the npm release instead; no
  flint checkout or rebuild needed.

`canvasxpress` (the engine, flint peer-depends `>=74.6.0`) is pinned separately in
`package.json`. flint-chart bundles its own vega / echarts / plotly / chart.js, so you
don't pin those.

> When pointed at the local checkout, flint's bundled chart libs (vega, echarts, …) resolve
> through the symlink from the flint monorepo's own `node_modules`, so flint must have had
> its deps installed (`npm install` at `~/git/flint-chart`).

## Keeping the chart catalog current

The CanvasXpress chart list is inlined at the top of [`src/main.tsx`](src/main.tsx) as
`TILES`. When flint adds CanvasXpress chart types, refresh it from flint's source:

```sh
grep "createChart('canvasxpress'" <flint>/site/src/shared/chart-categories.ts
```

## Layout

```
index.html                         vite entry → src/main.tsx
src/main.tsx                        the debugger page (TILES catalog inlined)
src/components/FlintView.tsx        FlintChart wrapper with in-place error/warnings
src/shared/supported-backends.ts    backend adapters + getSupportedBackends()
src/shared/test-case-utils.ts       TestCase → ChartAssemblyInput
src/shared/theme.ts                 shared design tokens (siteTheme)
src/shared/theme-color.ts           theme continuous-color helper
```

The four `src/shared/*` files and `FlintView.tsx` are copied verbatim from the flint site
and import only from the `flint-chart` package, so they stay in sync by re-copying if they
ever change upstream.
