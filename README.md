# flint-cx-debug

A standalone **CanvasXpress ↔ flint-chart parity debugger**.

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

## Run

```sh
npm install
npm run dev      # → http://localhost:5274/
```

## Pinning versions

The whole point is version control over what you're testing. Edit `package.json`:

- `flint-chart` — the flint release under test (CanvasXpress backend lives here)
- `canvasxpress` — the engine version (flint peer-depends `>=74.6.0`)

flint-chart bundles its own vega / echarts / plotly / chart.js dependencies, so you only
pin those two plus React.

### Testing an unpublished / local flint build

Point `flint-chart` at a local checkout instead of npm:

```sh
npm install /path/to/flint-chart/packages/flint-js   # or `npm link`
```

Note that the local package must be **built** (`dist/`), since this repo consumes the
package's build output, not its TypeScript source.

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
