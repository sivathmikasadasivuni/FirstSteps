import { useEffect, createContext, useContext, useState, type ReactNode } from "react";
import type { Pack, Product } from "./types";
import { mediaUrl } from "./api/client";
import { colourway, getPath } from "./utils";
import AutoTextarea from "./components/AutoTextarea";

/* ---------- styles (injected once) ---------- */
function injectCss(id: string, css: string) {
    if (typeof document === "undefined") return;
    let el = document.getElementById(id) as HTMLStyleElement | null;
    if (!el) {
        el = document.createElement("style");
        el.id = id;
        document.head.appendChild(el);
    }
    el.textContent = css;
}

const CSS = `
.sx { display: grid; gap: 1rem; }
.sx-panel { background: var(--card); border: 1px solid var(--line); border-radius: 12px; padding: 1.1rem 1.3rem 1.3rem; }
.sx-top { display: flex; justify-content: space-between; align-items: center; gap: 1rem; flex-wrap: wrap; margin-bottom: .9rem; }
.sx-title { font-size: 1.05rem; font-weight: 800; color: var(--ink); }
.sx-actions { display: flex; gap: .6rem; align-items: center; flex-wrap: wrap; }
.sx-h { position: relative; display: block; font-size: 1.05rem; font-weight: 800; letter-spacing: -.01em; color: var(--ink); margin: 1.8rem 0 .9rem; padding-bottom: .55rem; border-bottom: 1px solid var(--line); }
.sx-h::after { content: ""; position: absolute; left: 0; bottom: -1px; width: 44px; height: 3px; border-radius: 3px; background: var(--orange); }
.sx-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: .7rem 1rem; }
.sx-f label { display: block; font-size: .74rem; color: var(--muted); margin-bottom: .2rem; }
.sx-f .v { border: 1px solid var(--line-strong); border-radius: 6px; padding: .42rem .6rem; min-height: 34px; font-size: .88rem; background: var(--card); display: flex; align-items: center; word-break: break-word; }
.sx-f .v.empty { color: var(--faint); }
.sx-f.miss .v { border-color: var(--red-line); background: var(--red-bg); color: var(--red); }
.sx-meta { display: flex; gap: 1.4rem; align-items: center; flex-wrap: wrap; margin-top: 1rem; }
.sx-meter { width: 230px; }
.sx-warn { font-size: .84rem; color: var(--red); font-weight: 600; }

.sx-tablewrap { overflow-x: auto; }
.sx-table { width: 100%; border-collapse: collapse; font-size: .86rem; }
.sx-table th { text-align: left; font-weight: 600; color: var(--muted); padding: .5rem .6rem; border-bottom: 1px solid var(--line); background: transparent; }
.sx-table td { padding: .55rem .6rem; border-bottom: 1px solid var(--line-soft); }
.sx-table tbody tr { cursor: default; }
.sx-table .dim { color: var(--faint); }

.sx-tabs { display: flex; gap: .5rem; flex-wrap: wrap; margin-top: .9rem; }
.sx-tab { border: 1px solid var(--line-strong); background: var(--card); border-radius: 6px; padding: .45rem .8rem; font-size: .86rem; cursor: pointer; color: var(--ink); }
.sx-tab:hover { border-color: var(--orange); }
.sx-tab.on { background: var(--orange); border-color: var(--orange); color: #fff; font-weight: 700; }

.sx-gh { display: flex; gap: 1rem; align-items: flex-start; }
.sx-img { width: 120px; height: 150px; flex-shrink: 0; object-fit: contain; background: var(--img-bg); border-radius: 10px; }
.sx-noimg { width: 120px; height: 150px; flex-shrink: 0; background: var(--img-bg); border-radius: 10px; display: grid; place-items: center; color: var(--orange-line); font-size: .72rem; text-align: center; }
.sx-gh > div:last-child { flex: 1; min-width: 0; }

.sx-chips { display: flex; flex-wrap: wrap; gap: .45rem; }
.sx-chip { border: 1px solid var(--line-strong); border-radius: 999px; padding: .25rem .8rem; font-size: .82rem; background: var(--card); color: var(--ink-2); }
.sx-chip.on { background: var(--orange-tint); border-color: var(--orange-hover); color: var(--orange-dark); font-weight: 700; }
.sx-note { font-size: .82rem; color: var(--ink-2); margin-top: .5rem; }

.sx-notes summary { cursor: pointer; font-weight: 700; color: var(--orange-dark); }
.sx-notes p { margin-top: .6rem; color: var(--ink-2); line-height: 1.6; font-size: .92rem; }
.sx-notes ul { color: var(--muted); font-size: .84rem; }

.sx-back { justify-self: start; border: 1px solid var(--orange-line); background: var(--orange-soft); color: var(--orange-dark); font-weight: 700; padding: .5rem .9rem; border-radius: 10px; cursor: pointer; }
.sx-back:hover { background: var(--orange-tint); }

.sx-h.sx-sub { margin: 1rem 0 .5rem; color: var(--muted); font-weight: 700; }

.sx-panel { border-radius: 16px; box-shadow: var(--shadow); }
.sx-f .v { border-radius: 8px; }
.sx-title { font-size: 1.12rem; letter-spacing: -.01em; }

.sx-tags { display: flex; flex-wrap: wrap; gap: .45rem; }
.sx-tag { border: 1px solid var(--line-strong); border-radius: 999px; padding: .25rem .8rem; font-size: .84rem; background: var(--card); color: var(--ink-2); }
.sx-l { display: block; font-size: .78rem; font-weight: 800; letter-spacing: .1em; text-transform: uppercase; color: var(--ink); margin: 1.2rem 0 .5rem; }.sx-f .v.tagbox { height: auto; min-height: 34px; padding: .3rem .5rem; }
.sx-dpill { border-radius: 16px; line-height: 1.35; max-width: 100%; }
.sx-f .v .sx-tags { gap: .4rem; }
.sx-f .v .sx-tag { border-radius: 16px; padding: .28rem .85rem; line-height: 1.35; max-width: none; white-space: nowrap; }
.sx-f .v.tagbox { border: none; background: transparent; box-shadow: none; padding: 0; min-height: 0; height: auto; }
.sx-f .v .sx-tags { flex-direction: row; flex-wrap: wrap; gap: .5rem; }
.sx-f.sx-span { grid-column: 1 / -1; }/* Additional features: no outer box, tags side by side */
.sx-f .v.tagbox { border: none; background: transparent; box-shadow: none; padding: 0; min-height: 0; height: auto; }
.sx-f .v .sx-tags { flex-direction: row; flex-wrap: wrap; gap: .5rem; }
.sx-f .v .sx-tag { max-width: none; white-space: nowrap; }
.sx-grid.sx-wide { grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); }
.sx-none { color: var(--faint); }
.sx-list { margin: 0; padding-left: 1.2rem; color: var(--ink-2); font-size: .9rem; line-height: 1.7; }
.sx-text { color: var(--ink-2); line-height: 1.65; font-size: .92rem; margin: 0; }
.sx-gallery { display: flex; gap: 1rem; flex-wrap: wrap; }
.sx-fig { width: 150px; margin: 0; }
.sx-fig img { width: 100%; height: 180px; object-fit: contain; background: var(--img-bg); border-radius: 10px; display: block; }
.sx-fig figcaption { font-size: .76rem; color: var(--muted); margin-top: .3rem; line-height: 1.35; }
.sx-f.sx-span { grid-column: 1 / -1; }
.sx-in { width: 100%; border: 1px solid var(--line-strong); border-radius: 8px; padding: .42rem .6rem; min-height: 34px; font-size: .88rem; background: var(--card); color: var(--ink); font-family: inherit; }
.sx-in:focus { outline: none; border-color: var(--orange); box-shadow: 0 0 0 3px rgba(249,115,22,.22); }
.sx-f.is-changed .sx-in { background: var(--orange-soft); }
.sx-table .sx-in { min-width: 90px; }
.sx-cfg-t { font-size: .78rem; font-weight: 800; letter-spacing: .06em; text-transform: uppercase; color: var(--ink); margin: 1.3rem 0 .5rem; }
.sx-cfg-pt { font-size: .9rem; color: var(--ink-2); }
.sx-cfg-pt .dim { color: var(--muted); }
.sx-ns { background: var(--amber-bg); color: var(--amber); border-radius: 5px; padding: .08rem .45rem; font-size: .8rem; }
.sx-gn { color: var(--orange-dark); }
.sx-strong { font-weight: 700; color: var(--ink); }
.sx-table th, .sx-table td { text-align: left; vertical-align: middle; }
.sx-table th.num, .sx-table td.num { text-align: left; }
.sx-fixed { table-layout: fixed; width: 100%; }
.sx-fixed th, .sx-fixed td { padding: .65rem .75rem; text-align: left; vertical-align: top; overflow-wrap: break-word; }
.sx-fixed th { white-space: normal; line-height: 1.25; }
.sx-fixed td.sx-gn { font-weight: 600; }
.sx-cfg-t { font-size: .78rem; font-weight: 800; letter-spacing: .06em; text-transform: uppercase; color: var(--ink); margin: 1.3rem 0 .5rem; }
.sx-cfg-pt { font-size: .9rem; color: var(--ink-2); }
.sx-cfg-pt .dim { color: var(--muted); }
.sx-ns { background: var(--amber-bg); color: var(--amber); border-radius: 5px; padding: .08rem .45rem; font-size: .8rem; }
.sx-gn { color: var(--orange-dark); }
.sx-strong { font-weight: 700; color: var(--ink); }
.sx-table tbody tr.sx-click { cursor: pointer; }
.sx-table tbody tr.sx-click:hover { background: var(--orange-soft); }
.sx-asset { display: flex; gap: 1rem; align-items: flex-start; padding: .8rem 0; border-bottom: 1px solid var(--line-soft); }
.sx-asset > div { flex: 1; min-width: 0; }
.sx-asset .sx-text { margin: .3rem 0 .7rem; }
.sx-asset .sx-tag { white-space: normal; }
.sx-table.sx-auto th { white-space: nowrap; }
.sx-table.sx-auto td { vertical-align: top; line-height: 1.5; min-width: 90px; }
.sx-table.sx-auto td:nth-child(3),
.sx-table.sx-auto td:nth-child(5) { min-width: 240px; }
.sx-table.sx-auto td:nth-child(6) { min-width: 180px; }
.sx-ns { white-space: nowrap; }
@media (max-width: 640px) { .sx-asset { flex-direction: column; } }
.sx-table tr.sx-click .sx-gn { font-weight: 600; text-decoration: underline; text-underline-offset: 3px; }
@media (max-width: 640px) { .sx-gh { flex-direction: column; } }
`;

injectCss("fs-summary-css", CSS);

/* ---------- helpers: read what the API sent, show only what has a value ---------- */
// some fields arrive as [{ value, status }]; use the value
const flat = (v: unknown): unknown =>
    Array.isArray(v) ? v.map(flat) : v && typeof v === "object" ? ((v as { value?: unknown }).value ?? "") : v;

const text = (v: unknown): string => {
    const f = flat(v);
    if (f === null || f === undefined) return "";
    if (Array.isArray(f)) return f.map(text).filter(Boolean).join(", ");
    if (typeof f === "boolean") return f ? "Yes" : "No";
    return String(f).trim();
};
const has = (v: unknown) => text(v) !== "";
const list = (v: unknown): string[] => (Array.isArray(v) ? v : v == null ? [] : [v]).map(text).filter(Boolean);
const sameList = (a: string[], b: string[]) => {
    const n = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
    const x = [...new Set(a.map(n))].sort();
    const y = [...new Set(b.map(n))].sort();
    return x.length > 0 && x.length === y.length && x.every((v, i) => v === y[i]);
};
type Row = [string, unknown, string?, string?]; // [label, value, editPath?, kind?]

type TagValue = { tags: string[] };
const isTags = (v: unknown): v is TagValue => !!v && typeof v === "object" && !Array.isArray(v) && "tags" in (v as object);
const tag = (label: string, items: string[], path?: string): Row => [label, { tags: items }, path, "list"];

/* ---------- inline edit: same layout, fields become inputs ---------- */
interface EditApi {
    categories: string[];
    value: (path: string) => unknown;
    set: (path: string, v: unknown) => void;
    changed: (path: string) => boolean;
}
const EditCtx = createContext<EditApi | null>(null);
const LIST_PATHS = ["fabric.classification", "fabric.solid_shade_assessment", "fabric.special_finishes", "fabric.yarn_dyed.yarn_colours", "construction.additional_features", "embellishments.types"];
const LINE_PATHS = ["construction.details"];

function EditCell({ path, kind }: { path: string; kind?: string }) {
    const ed = useContext(EditCtx)!;
    const cur = ed.value(path);
    const v = typeof cur === "string" ? cur : text(cur);
    if (kind === "select") {
        const opts = v && !ed.categories.includes(v) ? [v, ...ed.categories] : ed.categories;
        return (
            <select className="sx-in" value={v} onChange={(e) => ed.set(path, e.target.value)}>
                <option value="">— Select —</option>
                {opts.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
        );
    }
    return <AutoTextarea single className="sx-in" value={v} placeholder={kind === "list" ? "comma, separated, values" : ""} onChange={(e) => ed.set(path, e.target.value)} />;
}

function Grid({ rows, wide }: { rows: Row[]; wide?: boolean }) {
    const ed = useContext(EditCtx);
    return (
        <div className={`sx-grid ${wide ? "sx-wide" : ""}`}>
            {rows.map(([label, v, path, kind]) => {
                if (ed && path) {
                    return (
                        <div className={`sx-f ${kind === "list" ? "sx-span" : ""} ${ed.changed(path) ? "is-changed" : ""}`} key={label}>
                            <label>{label}</label>
                            <EditCell path={path} kind={kind} />
                        </div>
                    );
                }
                return isTags(v) ? (
                    <div className="sx-f sx-span" key={label}>
                        <label>{label}</label>
                        <div className={`v tagbox ${v.tags.length ? "" : "empty"}`}>
                            {v.tags.length ? (
                                <div className="sx-tags">
                                    {v.tags.map((t, i) => <span className="sx-tag" key={`${t}-${i}`}>{t}</span>)}
                                </div>
                            ) : "—"}
                        </div>
                    </div>
                ) : (
                    <div className="sx-f" key={label}>
                        <label>{label}</label>
                        <div className={`v ${has(v) ? "" : "empty"}`}>{text(v) || "—"}</div>
                    </div>
                );
            })}
        </div>
    );
}

function Tags({ items }: { items: string[] }) {
    if (!items.length) return <span className="sx-none">—</span>;
    return (
        <div className="sx-tags">
            {items.map((t, i) => (
                <span className="sx-tag" key={`${t}-${i}`}>{t}</span>
            ))}
        </div>
    );
}
function DetailList({ items }: { items: string[] }) {
    const ed = useContext(EditCtx);
    if (ed) {
        const cur = ed.value("construction.details");
        return (
            <AutoTextarea className="sx-in" placeholder="One detail per line"
                value={typeof cur === "string" ? cur : list(cur).join("\n")}
                onChange={(e) => ed.set("construction.details", e.target.value)} />
        );
    }
    const parts = items
        .flatMap((d) => text(d).split(/;\s*|\.\s+(?=[A-Z])/))
        .map((s) => s.trim().replace(/\.$/, ""))
        .filter(Boolean);
    if (!parts.length) return <span className="sx-none">—</span>;
    return (
        <div className="sx-tags">
            {parts.map((p, i) => (
                <span className="sx-tag sx-dpill" key={`${p}-${i}`}>{p}</span>
            ))}
        </div>
    );
}
function Block({ title, children }: { title: string; children: ReactNode }) {
    return (
        <>
            <div className="sx-h">{title}</div>
            {children}
        </>
    );
}

/* ---------- Single product detail: everything the API returned for this product ---------- */
export function GarmentCard({ cur, title, busy, categories, source, onSave, onConfirm }: {
    cur: Product;
    title?: string;
    filename?: string;
    source?: string;
    busy: boolean;
    categories: string[];
    onSave: (values: Record<string, unknown>) => Promise<boolean>;
    onConfirm: () => void;
}) {
    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState<Record<string, unknown>>({});
    useEffect(() => { setEditing(false); setDraft({}); }, [cur.product_id]);

    const g = (path: string) => getPath(cur, path);
    const edit: EditApi = {
        categories,
        value: (p) => (p in draft ? draft[p] : getPath(cur, p)),
        set: (p, v) => setDraft((d) => ({ ...d, [p]: v })),
        changed: (p) => p in draft,
    };
    const changes = Object.keys(draft).length;

    async function save() {
        const values: Record<string, unknown> = {};
        for (const [p, v] of Object.entries(draft)) {
            if (typeof v !== "string") values[p] = v;
            else if (LIST_PATHS.includes(p)) values[p] = v.split(",").map((s) => s.trim()).filter(Boolean);
            else if (LINE_PATHS.includes(p)) values[p] = v.split("\n").map((s) => s.trim()).filter(Boolean);
            else if (p === "product_name" && !v.trim()) continue;
            else values[p] = v.trim() === "" ? null : v;
        }
        if (await onSave(values)) { setEditing(false); setDraft({}); }
    }

    const images = ((g("product_images") as unknown[]) || []) as Record<string, unknown>[];

    const identity: Row[] = [
        ["Subtype", g("product_subtype"), "product_subtype"],
        ["Category", g("category"), "category", "select"],
        ["Component label", g("component_label"), "component_label"],
        ["Quantity in pack", g("quantity_in_pack"), "quantity_in_pack"],
        ...(source ? ([["Source", source]] as Row[]) : []),

    ];
    const fabric: Row[] = [
        ["Composition", g("fabric.composition"), "fabric.composition"],
        ["Construction", g("fabric.construction"), "fabric.construction"],
        ["GSM", g("fabric.gsm"), "fabric.gsm"],
        ["Classification", g("fabric.classification"), "fabric.classification", "list"],
        ["Solid shade", g("fabric.solid_shade_assessment"), "fabric.solid_shade_assessment", "list"],
    ];
    const finishes = list(g("fabric.special_finishes"));
    const aop: Row[] = [
        ["Print colours", g("fabric.aop.number_of_print_colours"), "fabric.aop.number_of_print_colours"],
        ["Repeat size", g("fabric.aop.repeat_size"), "fabric.aop.repeat_size"],
        ["Coverage %", g("fabric.aop.print_coverage_percent"), "fabric.aop.print_coverage_percent"],
        ["Ground colour", g("fabric.aop.ground_colour"), "fabric.aop.ground_colour"],
        ["Print technique", g("fabric.aop.printing_technique"), "fabric.aop.printing_technique"],
    ];
    const yarn: Row[] = [
        ["Yarn colours (count)", g("fabric.yarn_dyed.number_of_yarn_colours"), "fabric.yarn_dyed.number_of_yarn_colours"],
        ["Yarn colours", g("fabric.yarn_dyed.yarn_colours"), "fabric.yarn_dyed.yarn_colours", "list"],
        ["Stripe width", g("fabric.yarn_dyed.stripe_width"), "fabric.yarn_dyed.stripe_width"],
        ["Stripe repeat", g("fabric.yarn_dyed.stripe_repeat_size"), "fabric.yarn_dyed.stripe_repeat_size"],
    ];
    const cons: Row[] = [
        ["Neck", g("construction.neck_construction"), "construction.neck_construction"],
        ["Opening", g("construction.opening_construction"), "construction.opening_construction"],
    ];
    const features = list(g("construction.additional_features"));
    const details = list(g("construction.details"));
    const embTypes = list(g("embellishments.types"));
    const pp: Row[] = [
        ["Technique", g("embellishments.placement_print.technique"), "embellishments.placement_print.technique"],
        ["Width", g("embellishments.placement_print.width"), "embellishments.placement_print.width"],
        ["Height", g("embellishments.placement_print.height"), "embellishments.placement_print.height"],
        ["Width × height", g("embellishments.placement_print.width_height")],
        ["Colours", g("embellishments.placement_print.number_of_colours"), "embellishments.placement_print.number_of_colours"],
        ["Position", g("embellishments.placement_print.position"), "embellishments.placement_print.position"],
        ["Coverage area", g("embellishments.placement_print.coverage_area"), "embellishments.placement_print.coverage_area"],
    ];
    const emb: Row[] = [
        ["Type", g("embellishments.embroidery.type"), "embellishments.embroidery.type"],
        ["Stitch count", g("embellishments.embroidery.stitch_count"), "embellishments.embroidery.stitch_count"],
        ["Size", g("embellishments.embroidery.size"), "embellishments.embroidery.size"],
        ["Colours", g("embellishments.embroidery.number_of_colours"), "embellishments.embroidery.number_of_colours"],
    ];
    const trims = ((g("trims") as unknown[]) || []) as Record<string, unknown>[];
    const trimRows = ((edit.value("trims") as Record<string, unknown>[] | undefined) || []);
    const setTrims = (t: Record<string, unknown>[]) => edit.set("trims", t);
    const trimCols: [string, string][] = [["name", "Trim"], ["code", "Code"], ["specification", "Specification"], ["size", "Size"], ["quantity", "Qty"]];
    const pn = edit.value("product_name");

    return (
        <EditCtx.Provider value={editing ? edit : null}>
            <section className="sx-panel">
                <div className="sx-top">
                    <div className="sx-title">
                        {editing
                            ? <AutoTextarea single className="sx-in" value={typeof pn === "string" ? pn : text(pn)} onChange={(e) => edit.set("product_name", e.target.value)} />
                            : (title ?? text(g("product_name")))}
                    </div>
                    <div className="sx-actions">
                        {editing ? (
                            <>
                                <button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => { setEditing(false); setDraft({}); }}>Cancel</button>
                                <button className="btn btn-primary btn-sm" disabled={busy || !changes} onClick={save}>
                                    Save changes{changes ? ` (${changes})` : ""}
                                </button>
                            </>
                        ) : (
                            <>
                                <button className="btn btn-outline btn-sm" onClick={() => setEditing(true)}>Edit garment</button>
                                <button className="btn btn-primary btn-sm" disabled={busy} onClick={onConfirm}>
                                    {cur.review_status === "CONFIRMED" ? "Confirmed ✓" : "Confirm garment"}
                                </button>
                            </>
                        )}
                    </div>
                </div>

                <div className="sx-gh">
                    {images.length > 0 && (
                        <div className="sx-gallery">
                            {images.map((im, i) => (
                                <figure className="sx-fig" key={String(im.image_id ?? i)}>
                                    <img src={mediaUrl(String(im.url))} alt={text(im.description) || text(g("product_name"))} />
                                    <figcaption>
                                        {text(im.source_label)}
                                        {has(im.description) && <><br />{text(im.description)}</>}
                                    </figcaption>
                                </figure>
                            ))}
                        </div>
                    )}
                    <div>
                        <Grid rows={identity} />
                    </div>
                </div>

                <Block title="Fabric">
                    <Grid rows={[...fabric, tag("Special finishes", finishes, "fabric.special_finishes")]} />
                </Block>

                <Block title="Print (all-over)">
                    <Grid rows={aop} />
                </Block>

                <Block title="Yarn-dyed">
                    <Grid rows={yarn} />
                </Block>

                <Block title="Construction">
                    <Grid rows={[...cons, tag("Additional features", features, "construction.additional_features")]} wide />
                    {(editing || !sameList(features, details)) && (
                        <>
                            <div className="sx-l">Details</div>
                            <DetailList items={details} />
                        </>
                    )}
                </Block>

                <Block title="Embellishments">
                    <Grid rows={[tag("Types", embTypes, "embellishments.types")]} />
                    <div className="sx-l">Placement print</div>
                    <Grid rows={pp} />
                    <div className="sx-l">Embroidery</div>
                    <Grid rows={emb} />
                </Block>

                <Block title="Trims and accessories">
                    {editing ? (
                        <div className="sx-tablewrap">
                            <table className="sx-table">
                                <thead>
                                    <tr>{trimCols.map(([k, label]) => <th key={k}>{label}</th>)}<th /></tr>
                                </thead>
                                <tbody>
                                    {trimRows.map((t, i) => (
                                        <tr key={i}>
                                            {trimCols.map(([k]) => (
                                                <td key={k}>
                                                    <AutoTextarea single className="sx-in" value={t[k] == null ? "" : String(t[k])}
                                                        onChange={(e) => setTrims(trimRows.map((x, j) => (j === i ? { ...x, [k]: e.target.value || null } : x)))} />
                                                </td>
                                            ))}
                                            <td><button className="icon-btn" aria-label="Remove trim" onClick={() => setTrims(trimRows.filter((_, j) => j !== i))}>✕</button></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            <button className="btn btn-ghost btn-sm" onClick={() => setTrims([...trimRows, { name: "" }])}>+ Add trim</button>
                        </div>
                    ) : trims.length === 0 ? (
                        <span className="sx-none">—</span>
                    ) : (
                        <div className="sx-tablewrap">
                            <table className="sx-table">
                                <thead>
                                    <tr>{trimCols.map(([k, label]) => <th key={k}>{label}</th>)}</tr>
                                </thead>
                                <tbody>
                                    {trims.map((t, i) => (
                                        <tr key={i}>{trimCols.map(([k]) => <td key={k}>{text(t[k]) || <span className="dim">—</span>}</td>)}</tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </Block>
                {!!cur.design_assets?.length && (
                    <Block title="Design assets">
                        {cur.design_assets.map((a) => (
                            <div className="sx-asset" key={a.asset_id}>
                                <figure className="sx-fig">
                                    <img src={mediaUrl(a.url)} alt={a.name} />
                                    <figcaption>{a.source_label}</figcaption>
                                </figure>
                                <div>
                                    <div className="sx-strong">{a.name}</div>
                                    <p className="sx-text">{a.description}</p>
                                    <Grid rows={[
                                        ["Type", a.asset_type],
                                        ["Artwork code", a.artwork_code],
                                        ["Placement", a.placement],
                                        ["Dimensions", a.dimensions],
                                        tag("Colours", list(a.colours)),
                                    ]} />
                                </div>
                            </div>
                        ))}
                    </Block>
                )}

                {Object.values(cur.design_details ?? {}).some((v) => v.length) && (
                    <Block title="Design details">
                        {Object.entries(cur.design_details ?? {}).filter(([, v]) => v.length).map(([k, v]) => (
                            <div key={k}>
                                <div className="sx-l">{k.replace(/_/g, " ")}</div>
                                <Tags items={list(v)} />
                            </div>
                        ))}
                    </Block>
                )}
            </section>
        </EditCtx.Provider>
    );
}

/* ---------- Full product page (shown beside the sidebar when a product is picked) ---------- */
export function ProductPage({ pack, product, busy, categories, showSource, onBack, onSave, onConfirm }: {
    pack: Pack;
    product: Product;
    busy: boolean;
    categories: string[];
    showSource?: boolean;
    onBack: () => void;
    onSave: (values: Record<string, unknown>) => Promise<boolean>;
    onConfirm: () => void;
}) {
    useEffect(() => {
        window.scrollTo({ top: 0 });
    }, [product.product_id]);
    const pages = (product.source_pages || []).join(", ");
    const source = showSource ? [pack.filenames.join(", "), pages ? `pages ${pages}` : null].filter(Boolean).join(" · ") : undefined;
    return (
        <div className="sx">
            <button className="sx-back" onClick={onBack}>← Back</button>
            <GarmentCard cur={product} title={product.product_name} source={source} filename={pack.filenames[0]} busy={busy} categories={categories} onSave={onSave} onConfirm={onConfirm} />        </div>
    );
}

/* ---------- Summary screen ---------- */
interface Props {
    pack: Pack;
    products: Product[];
    busy: boolean;
    onEdit: (productId?: string) => void;
    onConfirmAll?: () => void;
    onOpenProduct: (id: string) => void;
    title?: string;
}
const ns = (v: unknown) => text(v) || <span className="sx-ns">Not stated</span>;
const lines = (v: unknown) =>
    text(v)
        ? text(v).split(/;\s*/).map((s, i) => <div key={i}>{s}</div>)
        : <span className="sx-ns">Not stated</span>;
function ConfigSummary({ pack, products, onOpen }: { pack: Pack; products: Product[]; onOpen: (id: string) => void }) {
    const f = (p: Product, path: string) => getPath(p, path);
    const dash = (v: unknown) => text(v) || <span className="dim">–</span>;
    if (!products.length) return <span className="sx-none">—</span>;

    return (
        <div>
            <div className="sx-cfg-t">A. Pack type</div>
            <div className="sx-cfg-pt">{ns(getPath(pack, "pack_type"))} <span className="dim">· {products.length} garment{products.length > 1 ? "s" : ""} in the pack</span></div>

            <div className="sx-cfg-t">B. Product identification and Fabric analysis</div>
            <div className="sx-tablewrap"><table className="sx-table sx-auto">
                <thead>
                    <tr>
                        <th>Garment</th><th>Product category</th><th>Fabric composition</th><th>Fabric classification</th><th>Construction</th><th>GSM</th><th>Print</th>
                    </tr>
                </thead>
                <tbody>{products.map((p) => (
                    <tr key={p.product_id} className="sx-click" tabIndex={0} title="Open this product"
                        onClick={() => onOpen(p.product_id)}
                        onKeyDown={(e) => e.key === "Enter" && onOpen(p.product_id)}>
                        <td className="sx-gn">{p.product_name}</td>
                        <td className="sx-strong">{ns(f(p, "category"))}</td>
                        <td>{lines(f(p, "fabric.composition"))}</td>
                        <td className="sx-strong">{dash(f(p, "fabric.classification"))}</td>
                        <td>{lines(f(p, "fabric.construction"))}</td>
                        <td>{lines(f(p, "fabric.gsm"))}</td>
                        <td>{dash(text(f(p, "fabric.aop.printing_technique")) || text(f(p, "embellishments.placement_print.technique")))}</td>
                    </tr>
                ))}</tbody>
            </table></div>
        </div >
    );
}
function FabricLines({ products, onOpen }: { products: Product[]; onOpen: (id: string) => void }) {
    const d = (v: unknown) => text(v) || <span className="dim">—</span>;
    if (products.length === 0) {
        return <div className="alert alert-warn">No distinct products could be identified from the uploaded files.</div>;
    }
    return (
        <div className="sx-tablewrap">
            <table className="sx-table sx-fixed">
                <thead>
                    <tr>
                        <th>Garment</th><th>Part</th><th>Composition</th><th>Construction</th><th>GSM</th><th>Colour</th><th>Print</th>
                    </tr>
                </thead>
                <tbody>
                    {products.map((p) => {
                        const print = p.fabric.aop.printing_technique || p.embellishments.placement_print.technique;
                        return (
                            <tr key={p.product_id} className="sx-click" tabIndex={0} title="Open this product"
                                onClick={() => onOpen(p.product_id)}
                                onKeyDown={(e) => e.key === "Enter" && onOpen(p.product_id)}>
                                <td className="sx-gn">{p.product_name}</td>
                                <td>{d(p.component_label)}</td>
                                <td>{d(p.fabric.composition)}</td>
                                <td>{d(p.fabric.construction)}</td>
                                <td>{d(p.fabric.gsm)}</td>
                                <td>{d(colourway(p))}</td>
                                <td>{d(print)}</td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}
export function PackSummary({ pack, products, busy, title, onEdit, onConfirmAll, onOpenProduct }: Props) {
    const g = (path: string) => getPath(pack, path);
    const rows: Row[] = [
        ["Pack type", g("pack_type")],
        ["Customer style no.", g("style_number")],
        ["Customer", g("customer")],
        ["Customer season", g("season")],
        ["Phase", g("phase")],
        ["Pack quantity", g("pack_quantity")],
        ["Products", g("product_count")],
        ["Sold as set", g("sold_as_set")],
    ];

    return (
        <div className="sx">
            <section className="sx-panel">
                <div className="sx-top">
                    <div>
                        <div className="sx-title">Tech pack details</div>
                        {title && <div className="sx-note">{title}</div>}
                    </div>
                    <div className="sx-actions">
                        <button className="btn btn-outline btn-sm" onClick={() => onEdit()}>
                            Review &amp; edit
                        </button>
                        <button className="btn btn-primary btn-sm" disabled={busy} onClick={onConfirmAll}>
                            Confirm all
                        </button>
                    </div>
                </div>

                <Grid rows={rows} />
                <Block title="Package configuration"><ConfigSummary pack={pack} products={products} onOpen={onOpenProduct} /></Block>
            </section>
        </div>
    );
}