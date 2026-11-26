// CanvasXpress ↔ flint parity debugger — standalone edition.
//
// For a chosen chart type it renders ALL of that type's gallery cases at once,
// each as CanvasXpress BESIDE a chosen comparison library (Vega-Lite / ECharts /
// Chart.js / Plotly) — same semantic spec, both backends, through the real
// flint pipeline (testCaseToAssemblyInput → FlintView). A compact shape line
// under each CanvasXpress render (graphType, vars×smps, data keys) plus the
// side-by-side makes the two failure classes obvious:
//   • CanvasXpress blank / wrong while the other library is right → CX template bug
//   • both look the same but "off" → the generator's input data
// Charts the other backends can't render (the CanvasXpress-exclusive scientific
// set) show a badge instead of a second column — that IS the differentiator.
//
// This is a decoupled copy of the flint site's in-repo diagnostic page. It
// depends only on the PUBLISHED `flint-chart` npm package (not the monorepo
// source), so it tests whatever `flint-chart` + `canvasxpress` versions are
// installed here. Served by vite at /.

import React, { useEffect, useMemo, useState } from 'react';
import ReactDOM from 'react-dom/client';
import { TEST_GENERATORS, type TestCase } from 'flint-chart/test-data';
import { assembleCanvasXpress } from 'flint-chart';
import { testCaseToAssemblyInput } from './shared/test-case-utils';
import { getSupportedBackends, BACKEND_LABELS, type PreviewBackend } from './shared/supported-backends';
import { FlintView } from './components/FlintView';

const CELL_W = 620;
const CELL_H = 430;
// CanvasXpress fits its whole chart (axes, titles, legend) INSIDE the canvas,
// while the comparison libraries grow outward around the plot — so at the same
// requested size CanvasXpress's total footprint is smaller. Render the
// CanvasXpress column a bit larger so the two columns line up visually.
const CX_W = 720;
const CX_H = 520;
const COMPARE_BACKENDS: PreviewBackend[] = ['vegalite', 'echarts', 'chartjs', 'plotly'];

// The CanvasXpress chart catalog, inlined from the flint site's chart-categories
// (its `canvasxpress` category). Each `generator` is a key into TEST_GENERATORS.
// To refresh after flint adds CanvasXpress chart types, re-run:
//   grep "createChart('canvasxpress'" <flint>/site/src/shared/chart-categories.ts
const TILES: { label: string; generator: string }[] = [
    { label: 'Scatter Plot', generator: 'Scatter Plot' },
    { label: 'Scatter 3D', generator: 'Scatter 3D' },
    { label: 'Bubble Chart', generator: 'Bubble Chart' },
    { label: 'Tag Cloud', generator: 'Tag Cloud' },
    { label: 'Tree', generator: 'Tree' },
    { label: 'Bar Chart', generator: 'Bar Chart' },
    { label: 'Line Chart', generator: 'Line Chart' },
    { label: 'Area Chart', generator: 'Area Chart' },
    { label: 'Streamgraph', generator: 'Streamgraph' },
    { label: 'Boxplot', generator: 'Boxplot' },
    { label: 'Violin Plot', generator: 'Violin Plot' },
    { label: 'Histogram', generator: 'Histogram' },
    { label: 'Density Plot', generator: 'Density Plot' },
    { label: 'Density Contour', generator: 'Density Contour' },
    { label: 'Regression', generator: 'Regression' },
    { label: 'Kaplan-Meier', generator: 'Kaplan-Meier' },
    { label: 'Volcano Plot', generator: 'Volcano Plot' },
    { label: 'Venn Diagram', generator: 'Venn Diagram' },
    { label: 'UpSet Plot', generator: 'UpSet Plot' },
    { label: 'Oncoprint', generator: 'Oncoprint' },
    { label: 'Network Graph', generator: 'Network Graph' },
    { label: 'Clustered Heatmap', generator: 'Clustered Heatmap' },
    { label: 'Correlation Matrix', generator: 'Correlation Matrix' },
    { label: 'Sankey Diagram', generator: 'Sankey Diagram' },
    { label: 'Chord Diagram', generator: 'Chord Diagram' },
    { label: 'Circos Plot', generator: 'Circos Plot' },
    { label: 'Loess Fit', generator: 'Loess Fit' },
    { label: 'SPLOM', generator: 'SPLOM' },
    { label: 'Genome Browser', generator: 'Genome Browser' },
];

/** Compact shape summary from the CanvasXpress-assembled spec. */
function shapeLine(tc: TestCase): string {
    let spec: any;
    try {
        spec = assembleCanvasXpress(testCaseToAssemblyInput(tc, { width: CELL_W, height: CELL_H }));
    } catch (e: any) {
        return 'assemble threw: ' + e.message;
    }
    const d = spec.data || {};
    const parts: string[] = [`graphType ${spec.graphType}`, `data {${Object.keys(d).join(',')}}`];
    if (d.y) {
        parts.push(`${(d.y.vars || []).length}×${(d.y.smps || []).length}`);
        const extra = Object.keys(d.y).filter((k) => k.startsWith('data') && k !== 'data');
        if (extra.length) parts.push('+' + extra.join(','));
    }
    if (d.nodes) parts.push(`${d.nodes.length} nodes/${(d.edges || []).length} edges`);
    if (d.venn) parts.push(`${Object.keys(d.venn.data || {}).length} regions`);
    if (d.tracks) parts.push(`${d.tracks.length} tracks`);
    return parts.join(' · ');
}

/** Format a cell value compactly: round long floats, stringify objects. */
function fmtCell(v: any): string {
    if (v == null) return '';
    if (typeof v === 'number') return Number.isInteger(v) ? String(v) : String(Math.round(v * 1000) / 1000);
    if (typeof v === 'object') return JSON.stringify(v);
    return String(v);
}

/** Third column: the test case's underlying data table (the rows the chart is built from). */
function DataTable({ tc }: { tc: TestCase }) {
    const rows = (tc.data as Record<string, any>[]) || [];
    const cols = useMemo(() => {
        const s = new Set<string>();
        for (const r of rows) if (r && typeof r === 'object') Object.keys(r).forEach((k) => s.add(k));
        return Array.from(s);
    }, [tc]);
    if (!rows.length || !cols.length) {
        return <div style={{ width: 320, height: CELL_H, border: '1px dashed #cfcfcf', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#aaa', fontSize: 13 }}>no tabular data</div>;
    }
    return (
        <div style={{ maxWidth: 420, maxHeight: CELL_H + 16, overflow: 'auto', border: '1px solid #e3e3e3', borderRadius: 8, background: '#fff' }}>
            <table style={{ borderCollapse: 'collapse', fontSize: 11, fontFamily: 'SF Mono, Menlo, monospace', width: '100%' }}>
                <thead>
                    <tr>{cols.map((c) => <th key={c} style={thCell}>{c}</th>)}</tr>
                </thead>
                <tbody>
                    {rows.map((r, i) => (
                        <tr key={i} style={i % 2 ? { background: '#fafafa' } : undefined}>
                            {cols.map((c) => <td key={c} style={tdCell}>{fmtCell(r[c])}</td>)}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

/** Fifth column: the semantic input flint receives (what the templates read to
 * choose parameters) — chartType, encodings, semantic types and chart properties.
 * The bulky data.values array is omitted (it is already the Data column). */
function FlintInputView({ tc }: { tc: TestCase }) {
    const text = useMemo(() => {
        let input: any;
        try {
            input = testCaseToAssemblyInput(tc, { width: CX_W, height: CX_H });
        } catch (e: any) {
            return 'input build threw: ' + e.message;
        }
        const { data, ...rest } = input;
        return JSON.stringify(rest, null, 2);
    }, [tc]);
    return (
        <pre style={{
            margin: 0, maxWidth: 460, maxHeight: CELL_H + 16, overflow: 'auto',
            border: '1px solid #e3e3e3', borderRadius: 8, background: '#14241e', color: '#cfe8dc',
            fontFamily: 'SF Mono, Menlo, monospace', fontSize: 11, lineHeight: 1.45, padding: '8px 10px',
            whiteSpace: 'pre', tabSize: 2,
        }}>{text}</pre>
    );
}

/** Fourth column: the assembled CanvasXpress spec (graphType + config + data) as JSON. */
function ConfigView({ tc }: { tc: TestCase }) {
    const text = useMemo(() => {
        let spec: any;
        try {
            spec = assembleCanvasXpress(testCaseToAssemblyInput(tc, { width: CX_W, height: CX_H }));
        } catch (e: any) {
            return 'assemble threw: ' + e.message;
        }
        // Show the config the engine actually receives, plus graphType and the
        // data shape, in the `new CanvasXpress(id, data, config)` order.
        const out = {
            graphType: spec.graphType,
            config: spec.config,
            data: spec.data,
        };
        return JSON.stringify(out, null, 2);
    }, [tc]);
    return (
        <pre style={{
            margin: 0, maxWidth: 460, maxHeight: CELL_H + 16, overflow: 'auto',
            border: '1px solid #e3e3e3', borderRadius: 8, background: '#1e1e1e', color: '#d4d4d4',
            fontFamily: 'SF Mono, Menlo, monospace', fontSize: 11, lineHeight: 1.45, padding: '8px 10px',
            whiteSpace: 'pre', tabSize: 2,
        }}>{text}</pre>
    );
}

function Cell({ tc, backend }: { tc: TestCase; backend: PreviewBackend }) {
    const isCx = backend === 'canvasxpress';
    const w = isCx ? CX_W : CELL_W;
    const h = isCx ? CX_H : CELL_H;
    const input = useMemo(() => testCaseToAssemblyInput(tc, { width: w, height: h }), [tc, w, h]);
    return (
        // Size to the chart's natural content so legends/axes are never clipped;
        // min box keeps small charts visually consistent. overflow visible = no truncation.
        <div style={{ minWidth: w, minHeight: h, border: '1px solid #e3e3e3', borderRadius: 8, overflow: 'visible', background: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', padding: 8, boxSizing: 'content-box' }}>
            <FlintView spec={input} backend={backend} compact showWarnings errorPrefix={`[${backend}]`} />
        </div>
    );
}

function App() {
    const [idx, setIdx] = useState(0);
    const [compare, setCompare] = useState<PreviewBackend>('vegalite');

    const tile = TILES[idx];
    const cases = useMemo(() => {
        const gen = TEST_GENERATORS[tile.generator];
        try { return gen ? gen() : []; } catch { return []; }
    }, [tile.generator]);

    const chartType = cases[0]?.chartType ?? tile.generator;
    const supported = getSupportedBackends(chartType);
    const compareSupported = supported.includes(compare);

    // CanvasXpress reparents each chart's holder to <body> (CanvasXpress-ParentNode-*).
    // When we switch chart type / comparison backend, sweep any that FlintView's
    // unmount left behind, so the previous type's graphs can't linger on screen.
    useEffect(() => {
        return () => {
            document
                .querySelectorAll('body > [id^="CanvasXpress-ParentNode-"], body > .CanvasXpress')
                .forEach((n) => n.remove());
        };
    }, [idx, compare]);

    const go = (delta: number) => setIdx((i) => (i + delta + TILES.length) % TILES.length);

    return (
        <div style={{ fontFamily: '-apple-system, BlinkMacSystemFont, Segoe UI, sans-serif', color: '#1a1a1a' }}>
            <header style={{ position: 'sticky', top: 0, zIndex: 10, background: '#fff', borderBottom: '1px solid #e3e3e3', padding: '10px 16px', display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                <strong style={{ fontSize: 14 }}>CanvasXpress vs</strong>
                <select value={compare} onChange={(e) => setCompare(e.target.value as PreviewBackend)} style={sel}>
                    {COMPARE_BACKENDS.map((b) => <option key={b} value={b}>{BACKEND_LABELS[b]}</option>)}
                </select>
                <span style={{ width: 16 }} />
                <button style={btn} onClick={() => go(-1)}>◀ Prev</button>
                <select value={idx} onChange={(e) => setIdx(Number(e.target.value))} style={sel}>
                    {TILES.map((t, i) => <option key={t.label} value={i}>{t.label}</option>)}
                </select>
                <button style={btn} onClick={() => go(1)}>Next ▶</button>
                <span style={{ fontSize: 12, color: '#666' }}>{idx + 1} / {TILES.length}</span>
                <span style={{ marginLeft: 'auto', fontSize: 12, color: '#666' }}>
                    {cases.length} case{cases.length === 1 ? '' : 's'} · supported: {supported.join(', ') || '—'}
                </span>
            </header>

            <div style={{ padding: 16 }}>
                <h2 style={{ fontSize: 16, margin: '0 0 4px' }}>{tile.label} <span style={{ color: '#999', fontWeight: 400 }}>· {chartType}</span></h2>
                {!compareSupported && (
                    <div style={{ margin: '8px 0 14px', padding: '6px 10px', background: '#eef4ff', border: '1px solid #cfe0ff', borderRadius: 8, fontSize: 12, color: '#20508c', display: 'inline-block' }}>
                        No <b>{BACKEND_LABELS[compare]}</b> template for <b>{chartType}</b> — CanvasXpress-exclusive. Pick another library or treat the right column as “n/a”.
                    </div>
                )}
                {/* Key the whole list on chart type + comparison backend so React
                    tears down every previous FlintView (and its CanvasXpress
                    instance) before mounting the new set — no stale graphs. */}
                <div key={tile.generator + '::' + compare}>
                {cases.map((tc, i) => (
                    <div key={i} style={{ marginBottom: 22 }}>
                        <div style={{ fontSize: 13, fontWeight: 600, margin: '0 0 6px' }}>{tc.title || `case ${i}`}</div>
                        <div style={{ fontFamily: 'SF Mono, Menlo, monospace', fontSize: 11, color: '#666', margin: '0 0 8px' }}>{shapeLine(tc)}</div>
                        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'flex-start' }}>
                            <div>
                                <div style={label}>CanvasXpress</div>
                                <Cell tc={tc} backend="canvasxpress" />
                            </div>
                            <div>
                                <div style={label}>{BACKEND_LABELS[compare]}</div>
                                {compareSupported
                                    ? <Cell tc={tc} backend={compare} />
                                    : <div style={{ width: CELL_W, height: CELL_H, border: '1px dashed #cfcfcf', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#aaa', fontSize: 13 }}>n/a</div>}
                            </div>
                            <div>
                                <div style={label}>Data</div>
                                <DataTable tc={tc} />
                            </div>
                            <div>
                                <div style={label}>CanvasXpress config</div>
                                <ConfigView tc={tc} />
                            </div>
                            <div>
                                <div style={label}>Flint input</div>
                                <FlintInputView tc={tc} />
                            </div>
                        </div>
                    </div>
                ))}
                </div>
            </div>
        </div>
    );
}

const sel: React.CSSProperties = { fontSize: 13, padding: '5px 9px', border: '1px solid #ccc', borderRadius: 6, background: '#fff' };
const btn: React.CSSProperties = { ...sel, cursor: 'pointer' };
const label: React.CSSProperties = { fontSize: 11, textTransform: 'uppercase', letterSpacing: '.04em', color: '#888', margin: '0 0 4px' };
const thCell: React.CSSProperties = { position: 'sticky', top: 0, background: '#f3f3f3', borderBottom: '1px solid #ddd', padding: '4px 8px', textAlign: 'left', whiteSpace: 'nowrap', fontWeight: 600 };
const tdCell: React.CSSProperties = { borderBottom: '1px solid #eee', padding: '3px 8px', whiteSpace: 'nowrap', textAlign: 'left' };

// No StrictMode: its dev double-mount makes CanvasXpress leak duplicate
// body-level holders (the stale-graph problem), so render App once.
ReactDOM.createRoot(document.getElementById('root')!).render(<App />);
