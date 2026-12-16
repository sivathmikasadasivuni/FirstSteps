import { useEffect, useRef, useState } from "react";
import type { Pack, Product, Trim } from "../types";
import { getPath, humanizePath, sameValue, statusKind, statusLabel } from "../utils";
import EditableField, { type FieldKind } from "./EditableField";
import StatusChip from "./StatusChip";
import AutoTextarea from "./AutoTextarea";
interface FieldDef {
  path: string;
  label: string;
  kind: FieldKind;
  options?: string[];
  hint?: string;
}

function useDraft(original: unknown) {
  const [draft, setDraft] = useState<Record<string, unknown>>({});
  const [version, setVersion] = useState(0);
  const set = (path: string, value: unknown) =>
    setDraft((d) => {
      const n = { ...d };
      if (sameValue(value, getPath(original, path))) delete n[path];
      else n[path] = value;
      return n;
    });
  const reset = () => {
    setDraft({});
    setVersion((v) => v + 1);
  };
  const valueOf = (path: string) => (path in draft ? draft[path] : getPath(original, path));
  return { draft, set, reset, valueOf, version, count: Object.keys(draft).length };
}

function useReportDirty(key: string, dirty: boolean, report: (k: string, d: boolean) => void) {
  useEffect(() => {
    report(key, dirty);
    return () => report(key, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dirty, key]);
}

const SECTIONS = (categories: string[]): { title: string; fields: FieldDef[] }[] => [
  {
    title: "Product",
    fields: [
      { path: "product_name", label: "Product name", kind: "text" },
      { path: "category", label: "Category", kind: "select", options: categories },
      { path: "product_subtype", label: "Subtype", kind: "text" },
      { path: "component_label", label: "Component label", kind: "text" },
      { path: "quantity_in_pack", label: "Quantity in pack", kind: "text" },
    ],
  },
  {
    title: "Fabric",
    fields: [
      { path: "fabric.composition", label: "Composition", kind: "text" },
      { path: "fabric.construction", label: "Fabric construction", kind: "text" },
      { path: "fabric.gsm", label: "GSM", kind: "text" },
      { path: "fabric.classification", label: "Classification", kind: "list", hint: "Comma-separated" },
      { path: "fabric.solid_shade_assessment", label: "Shade", kind: "list", hint: "Comma-separated" },
      { path: "fabric.special_finishes", label: "Special finishes", kind: "list", hint: "Comma-separated" },
    ],
  },
  {
    title: "Print (AOP)",
    fields: [
      { path: "fabric.aop.number_of_print_colours", label: "Print colours", kind: "text" },
      { path: "fabric.aop.repeat_size", label: "Repeat size", kind: "text" },
      { path: "fabric.aop.print_coverage_percent", label: "Coverage %", kind: "text" },
      { path: "fabric.aop.ground_colour", label: "Ground colour", kind: "text" },
      { path: "fabric.aop.printing_technique", label: "Print technique", kind: "text" },
    ],
  },
  {
    title: "Yarn-dyed",
    fields: [
      { path: "fabric.yarn_dyed.number_of_yarn_colours", label: "Yarn colours (count)", kind: "text" },
      { path: "fabric.yarn_dyed.yarn_colours", label: "Yarn colours", kind: "list", hint: "Comma-separated" },
      { path: "fabric.yarn_dyed.stripe_width", label: "Stripe width", kind: "text" },
      { path: "fabric.yarn_dyed.stripe_repeat_size", label: "Stripe repeat", kind: "text" },
    ],
  },
  {
    title: "Construction",
    fields: [
      { path: "construction.neck_construction", label: "Neck construction", kind: "text" },
      { path: "construction.opening_construction", label: "Opening construction", kind: "text" },
      { path: "construction.additional_features", label: "Additional features", kind: "list", hint: "Comma-separated" },
    ],
  },
  {
    title: "Embellishments",
    fields: [
      { path: "embellishments.types", label: "Types", kind: "list", hint: "Comma-separated" },
      { path: "embellishments.placement_print.technique", label: "Placement print technique", kind: "text" },
      { path: "embellishments.placement_print.width", label: "Print width", kind: "text" },
      { path: "embellishments.placement_print.height", label: "Print height", kind: "text" },
      { path: "embellishments.placement_print.number_of_colours", label: "Print colours", kind: "text" },
      { path: "embellishments.placement_print.position", label: "Print position", kind: "text" },
      { path: "embellishments.placement_print.coverage_area", label: "Coverage area", kind: "text" },
      { path: "embellishments.embroidery.type", label: "Embroidery type", kind: "text" },
      { path: "embellishments.embroidery.stitch_count", label: "Stitch count", kind: "text" },
      { path: "embellishments.embroidery.size", label: "Embroidery size", kind: "text" },
      { path: "embellishments.embroidery.number_of_colours", label: "Embroidery colours", kind: "text" },
    ],
  },
];

function EditActions({
  count,
  busy,
  onSave,
  onDiscard,
}: {
  count: number;
  busy: boolean;
  onSave: () => void;
  onDiscard: () => void;
}) {
  return (
    <div className="edit-actions">
      {count > 0 && <span className="muted">{count} unsaved change{count > 1 ? "s" : ""}</span>}
      <button className="btn btn-ghost" disabled={!count || busy} onClick={onDiscard}>
        Discard
      </button>
      <button className="btn btn-primary" disabled={!count || busy} onClick={onSave}>
        Save changes
      </button>
    </div>
  );
}

/* ---------------- Pack ---------------- */

function PackEditor(props: {
  pack: Pack;
  packTypes: string[];
  busy: boolean;
  onSave: (values: Record<string, unknown>) => Promise<boolean>;
  onConfirm: () => void;
  reportDirty: (k: string, d: boolean) => void;
}) {
  const { pack, packTypes, busy, onSave, onConfirm, reportDirty } = props;
  const d = useDraft(pack);
  useReportDirty("pack", d.count > 0, reportDirty);

  const fields: FieldDef[] = [
    { path: "style_number", label: "Style number", kind: "text" },
    { path: "customer", label: "Customer", kind: "text" },
    { path: "season", label: "Season", kind: "text" },
    { path: "phase", label: "Phase", kind: "text" },
    { path: "pack_type", label: "Pack type", kind: "select", options: packTypes },
    { path: "pack_quantity", label: "Pack quantity", kind: "number" },
    { path: "sold_as_set", label: "Sold as set", kind: "bool" },
    { path: "components", label: "Components", kind: "list", hint: "Comma-separated" },
    { path: "description", label: "Description", kind: "textarea" },
  ];

  return (
    <section className="panel">
      <header className="panel-head">
        <div>
          <h2>Pack details</h2>
          <p className="muted">{pack.pack_id}</p>
        </div>
        <div className="panel-head-right">
          <StatusChip kind={statusKind(pack.review_status)}>{statusLabel(pack.review_status)}</StatusChip>
          <button className="btn btn-outline" disabled={busy || d.count > 0} onClick={onConfirm} title={d.count ? "Save your changes first" : ""}>
            Confirm pack
          </button>
        </div>
      </header>
      {/* {pack.missing_fields.length > 0 && (
        <div className="alert alert-warn">
          <strong>Missing:</strong> {pack.missing_fields.map(humanizePath).join(" · ")}
        </div>
      )} */}
      <div className="grid">
        {fields.map((f) => (
          <div key={`${f.path}-${d.version}`} className={f.kind === "textarea" || f.path === "components" ? "span-2" : ""}>
            <EditableField
              label={f.label}
              kind={f.kind}
              options={f.options}
              hint={f.hint}
              value={d.valueOf(f.path)}
              missing={pack.missing_fields.includes(f.path)}
              changed={f.path in d.draft}
              onChange={(v) => d.set(f.path, v)}
            />
          </div>
        ))}
      </div>
      <EditActions
        count={d.count}
        busy={busy}
        onDiscard={d.reset}
        onSave={async () => {
          if (await onSave(d.draft)) d.reset();
        }}
      />
    </section>
  );
}

/* ---------------- Trims ---------------- */

function TrimsEditor({ trims, onChange }: { trims: Trim[]; onChange: (t: Trim[]) => void }) {
  const cols: (keyof Trim)[] = ["name", "code", "specification", "size", "quantity"];
  const update = (i: number, k: keyof Trim, v: string) =>
    onChange(trims.map((t, j) => (j === i ? { ...t, [k]: v === "" ? null : v } : t)));
  return (
    <div className="trims-edit">
      <div className="trims-head">
        <h4>Trims &amp; accessories</h4>
        <button className="btn btn-ghost btn-sm" onClick={() => onChange([...trims, { name: "" }])}>
          + Add trim
        </button>
      </div>
      {trims.length === 0 && <p className="muted">No trims yet.</p>}
      {trims.map((t, i) => (
        <div className="trim-row" key={i}>
          {cols.map((c) => (
            <AutoTextarea
              single
              key={c}
              placeholder={c[0].toUpperCase() + c.slice(1)}
              value={t[c] === null || t[c] === undefined ? "" : String(t[c])}
              onChange={(e) => update(i, c, e.target.value)}
              aria-label={c}
            />
          ))}
          <button className="icon-btn" aria-label="Remove trim" onClick={() => onChange(trims.filter((_, j) => j !== i))}>
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}

/* ---------------- Product ---------------- */

function ProductEditor(props: {
  product: Product;
  categories: string[];
  busy: boolean;
  open: boolean;
  onSave: (values: Record<string, unknown>) => Promise<boolean>;
  onConfirm: () => void;
  reportDirty: (k: string, d: boolean) => void;
}) {
  const { product: p, categories, busy, open, onSave, onConfirm, reportDirty } = props;
  const d = useDraft(p);
  const ref = useRef<HTMLDetailsElement>(null);
  useReportDirty(p.product_id, d.count > 0, reportDirty);

  useEffect(() => {
    if (open && ref.current) {
      ref.current.open = true;
      ref.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [open]);

  return (
    <details className="panel product-edit" ref={ref} open={open}>
      <summary>
        <span className="summary-title">
          {p.product_name} <span className="muted">· {p.category}</span>
        </span>
        <span className="summary-chips">
          {p.missing_fields.length > 0 && <StatusChip kind="missing">{p.missing_fields.length} missing</StatusChip>}
          {d.count > 0 && <StatusChip kind="neutral">{d.count} edited</StatusChip>}
          <StatusChip kind={statusKind(p.review_status)}>{statusLabel(p.review_status)}</StatusChip>
        </span>
      </summary>

      {/* {p.missing_fields.length > 0 && (
        <div className="alert alert-warn">
          <strong>Missing:</strong> {p.missing_fields.map(humanizePath).join(" · ")}
        </div>
      )} */}

      {SECTIONS(categories).map((s) => (
        <div key={s.title} className="edit-section">
          <h4>{s.title}</h4>
          <div className="grid">
            {s.fields.map((f) => (
              <EditableField
                key={`${f.path}-${d.version}`}
                label={f.label}
                kind={f.kind}
                options={f.options}
                hint={f.hint}
                value={d.valueOf(f.path)}
                missing={p.missing_fields.includes(f.path)}
                changed={f.path in d.draft}
                onChange={(v) => d.set(f.path, v)}
              />
            ))}
          </div>
        </div>
      ))}

      <div className="edit-section" key={`trims-${d.version}`}>
        <TrimsEditor trims={(d.valueOf("trims") as Trim[]) || []} onChange={(t) => d.set("trims", t)} />
      </div>

      <div className="edit-footer">
        <button className="btn btn-outline" disabled={busy || d.count > 0} onClick={onConfirm} title={d.count ? "Save your changes first" : ""}>
          {p.review_status === "CONFIRMED" ? "Confirmed ✓" : "Confirm product"}
        </button>
        <EditActions
          count={d.count}
          busy={busy}
          onDiscard={d.reset}
          onSave={async () => {
            if (await onSave(d.draft)) d.reset();
          }}
        />
      </div>
    </details>
  );
}

/* ---------------- Screen ---------------- */

interface Props {
  pack: Pack;
  products: Product[];
  packTypes: string[];
  categories: string[];
  busy: boolean;
  focusProductId: string | null;
  onSavePack: (values: Record<string, unknown>) => Promise<boolean>;
  onSaveProduct: (id: string, values: Record<string, unknown>) => Promise<boolean>;
  onConfirmPack: () => void;
  onConfirmProduct: (id: string) => void;
  onConfirmAll: () => void;
  onBack: () => void;
}

export default function EditPanel(p: Props) {
  const [dirty, setDirty] = useState<Record<string, boolean>>({});
  const report = (k: string, d: boolean) =>
    setDirty((cur) => (cur[k] === d ? cur : { ...cur, [k]: d }));
  const anyDirty = Object.values(dirty).some(Boolean);

  // When opened from a product's "Edit garment", show only that product.
  const focused = p.focusProductId ? p.products.find((x) => x.product_id === p.focusProductId) ?? null : null;
  const visible = focused ? [focused] : p.products;

  return (
    <div className="edit-screen">
      <div className="edit-bar">
        <button className="btn btn-ghost" onClick={p.onBack}>
          {focused ? "← Back" : "← Back to summary"}
        </button>
        {!focused && (
          <button className="btn btn-primary" disabled={p.busy || anyDirty} onClick={p.onConfirmAll} title={anyDirty ? "Save your changes first" : ""}>
            Confirm all
          </button>
        )}
      </div>

      {!focused && (
        <PackEditor
          pack={p.pack}
          packTypes={p.packTypes}
          busy={p.busy}
          onSave={p.onSavePack}
          onConfirm={p.onConfirmPack}
          reportDirty={report}
        />
      )}

      {!focused && <h2 className="section-title">Products ({p.products.length})</h2>}
      {visible.map((prod) => (
        <ProductEditor
          key={prod.product_id}
          product={prod}
          categories={p.categories}
          busy={p.busy}
          open={!!focused || p.focusProductId === prod.product_id}
          onSave={(v) => p.onSaveProduct(prod.product_id, v)}
          onConfirm={() => p.onConfirmProduct(prod.product_id)}
          reportDirty={report}
        />
      ))}
      {visible.length === 0 && <p className="muted">No products were identified in this pack.</p>}
    </div>
  );
}