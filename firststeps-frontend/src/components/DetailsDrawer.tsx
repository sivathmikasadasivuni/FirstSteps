import { useEffect, type ReactNode } from "react";
import type { Product } from "../types";
import { mediaUrl } from "../api/client";
import { humanizePath, show, statusKind, statusLabel } from "../utils";
import StatusChip from "./StatusChip";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="drawer-section">
      <h4>{title}</h4>
      {children}
    </section>
  );
}

function Rows({ rows }: { rows: [string, unknown][] }) {
  return (
    <dl className="rows">
      {rows.map(([k, v]) => {
        const text = show(v);
        return (
          <div key={k}>
            <dt>{k}</dt>
            <dd className={text === "—" ? "is-empty" : ""}>{text}</dd>
          </div>
        );
      })}
    </dl>
  );
}

interface Props {
  product: Product;
  onClose: () => void;
  onEdit: () => void;
  onConfirm: () => void;
  busy: boolean;
}

export default function DetailsDrawer({ product: p, onClose, onEdit, onConfirm, busy }: Props) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);

  const f = p.fabric;
  const e = p.embellishments;
  const pp = e.placement_print;

  return (
    <div className="drawer-overlay" onClick={onClose}>
      <aside className="drawer" onClick={(ev) => ev.stopPropagation()} role="dialog" aria-label={`${p.product_name} details`}>
        <header className="drawer-head">
          <div>
            <h3>{p.product_name}</h3>
            <p>
              {p.category}
              {p.product_subtype ? ` · ${p.product_subtype}` : ""}
            </p>
          </div>
          <button className="icon-btn light" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </header>

        <div className="drawer-body">
          <div className="drawer-top">
            {p.product_images[0] && <img src={mediaUrl(p.product_images[0].url)} alt={p.product_name} />}
            <div className="drawer-chips">
              <StatusChip kind={statusKind(p.review_status)}>{statusLabel(p.review_status)}</StatusChip>
              {p.missing_fields.length > 0 && <StatusChip kind="missing">{p.missing_fields.length} missing</StatusChip>}
              {p.confirmed_by && <span className="muted">by {p.confirmed_by}</span>}
            </div>
          </div>

          {/* {p.missing_fields.length > 0 && (
            <div className="alert alert-warn">
              <strong>Missing:</strong> {p.missing_fields.map(humanizePath).join(" · ")}
            </div>
          )} */}

          <Section title="Fabric">
            <Rows
              rows={[
                ["Composition", f.composition],
                ["Construction", f.construction],
                ["GSM", f.gsm],
                ["Classification", f.classification],
                ["Shade", f.solid_shade_assessment],
                ["Special finishes", f.special_finishes],
              ]}
            />
          </Section>

          <Section title="Print and yarn-dyed">
            <Rows
              rows={[
                ["Print colours", f.aop.number_of_print_colours],
                ["Repeat size", f.aop.repeat_size],
                ["Coverage %", f.aop.print_coverage_percent],
                ["Ground colour", f.aop.ground_colour],
                ["Print technique", f.aop.printing_technique],
                ["Yarn colours (count)", f.yarn_dyed.number_of_yarn_colours],
                ["Yarn colours", f.yarn_dyed.yarn_colours],
                ["Stripe width", f.yarn_dyed.stripe_width],
                ["Stripe repeat", f.yarn_dyed.stripe_repeat_size],
              ]}
            />
          </Section>

          <Section title="Construction">
            <Rows
              rows={[
                ["Neck", p.construction.neck_construction],
                ["Opening", p.construction.opening_construction],
                ["Features", p.construction.additional_features],
              ]}
            />
          </Section>

          <Section title="Embellishments">
            <Rows
              rows={[
                ["Types", e.types],
                ["Print technique", pp.technique],
                ["Print size", pp.width || pp.height ? `${show(pp.width)} × ${show(pp.height)}` : pp.width_height],
                ["Print colours", pp.number_of_colours],
                ["Position", pp.position],
                ["Coverage area", pp.coverage_area],
                ["Embroidery type", e.embroidery.type],
                ["Stitch count", e.embroidery.stitch_count],
                ["Embroidery size", e.embroidery.size],
                ["Embroidery colours", e.embroidery.number_of_colours],
              ]}
            />
          </Section>

          <Section title={`Trims (${p.trims.length})`}>
            {p.trims.length === 0 ? (
              <p className="muted">No trims identified.</p>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Code</th>
                      <th>Specification</th>
                      <th>Size</th>
                      <th>Qty</th>
                    </tr>
                  </thead>
                  <tbody>
                    {p.trims.map((t, i) => (
                      <tr key={i}>
                        <td>{show(t.name)}</td>
                        <td>{show(t.code)}</td>
                        <td>{show(t.specification)}</td>
                        <td>{show(t.size)}</td>
                        <td>{show(t.quantity)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Section>

          <Section title="Evidence">
            <Rows rows={[["Source pages", p.source_pages.length ? p.source_pages.join(", ") : null]]} />
            {p.product_images.length > 0 && (
              <ul className="evidence-list">
                {p.product_images.map((im) => (
                  <li key={im.image_id}>
                    <a href={mediaUrl(im.url)} target="_blank" rel="noreferrer">
                      <img src={mediaUrl(im.url)} alt="" />
                    </a>
                    <span>
                      {im.description || "Garment crop"}
                      <br />
                      <span className="muted">
                        {im.source_label || "source"}
                        {im.page_number ? ` · page ${im.page_number}` : ""}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>

        <footer className="drawer-foot">
          <button className="btn btn-outline" onClick={onEdit}>
            Edit
          </button>
          <button className="btn btn-primary" onClick={onConfirm} disabled={busy || p.review_status === "CONFIRMED"}>
            {p.review_status === "CONFIRMED" ? "Confirmed ✓" : "Confirm product"}
          </button>
        </footer>
      </aside>
    </div>
  );
}
