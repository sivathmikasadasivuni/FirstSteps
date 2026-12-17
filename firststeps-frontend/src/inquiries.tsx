import { useState } from "react";
import UploadPanel from "./components/UploadPanel";
import { mediaUrl } from "./api/client";
import { TrashIcon } from "./components/Brand";
import type { Group, Product } from "./types"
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
.shell { display: flex; align-items: flex-start; min-height: calc(100vh - var(--topbar-h, 60px)); }
.shell > .main { flex: 1; min-width: 0; margin: 0 auto; }

/* main sidebar (fixed on every screen) */
.sb { width: 248px; flex-shrink: 0; position: sticky; top: var(--topbar-h, 60px); align-self: flex-start; height: calc(100vh - var(--topbar-h, 60px)); background: var(--card); border-right: 1px solid var(--line); padding: 1rem .85rem; display: flex; flex-direction: column; gap: 1rem; overflow: hidden; transition: width .2s ease, padding .2s ease; }
.sb-top { display: flex; align-items: center; gap: .5rem; }
.sb-new { flex: 1; min-width: 0; justify-content: center; }
.sb-toggle { width: 40px; height: 40px; flex-shrink: 0; display: grid; place-items: center; border: 1px solid var(--line); background: var(--card); color: var(--muted); border-radius: 10px; cursor: pointer; transition: background .15s, color .15s, border-color .15s; }
.sb-toggle:hover { background: var(--orange-soft); color: var(--orange-dark); border-color: var(--orange-line); }
.sb-label { font-size: .68rem; letter-spacing: .14em; text-transform: uppercase; color: var(--faint); font-weight: 700; padding: 0 .6rem; }
.sb-nav { display: grid; gap: .25rem; }
.sb-item { display: flex; align-items: center; gap: .7rem; width: 100%; border: 0; background: transparent; padding: .65rem .7rem; border-radius: 10px; cursor: pointer; font-weight: 600; color: var(--ink-2); text-align: left; transition: background .15s; }
.sb-item:hover { background: var(--orange-soft); }
.sb-item.is-active { background: var(--orange-tint); color: var(--orange-dark); box-shadow: inset 3px 0 0 var(--orange); }
.sb-item svg { flex-shrink: 0; }
.sb-count { margin-left: auto; background: var(--orange); color: #fff; font-size: .72rem; border-radius: 99px; padding: 0 .5rem; line-height: 1.5; }
.sb.is-collapsed { width: 68px; padding-left: .7rem; padding-right: .7rem; }
.sb.is-collapsed .sb-top { flex-direction: column; }
.sb.is-collapsed .sb-new { flex: none; width: 40px; height: 40px; padding: 0; }
.sb.is-collapsed .sb-text, .sb.is-collapsed .sb-label, .sb.is-collapsed .sb-count { display: none; }
.sb.is-collapsed .sb-item { justify-content: center; padding: .65rem 0; }

/* product panel (between the sidebar and the page) */
.pp { width: 272px; flex-shrink: 0; position: sticky; top: var(--topbar-h, 60px); align-self: flex-start; height: calc(100vh - var(--topbar-h, 60px)); overflow-y: auto; background: var(--card); border-right: 1px solid var(--line); padding: 1rem .8rem; display: flex; flex-direction: column; gap: .8rem; }
.sb-prod { display: flex; align-items: center; gap: .75rem; width: 100%; border: 1px solid transparent; background: transparent; padding: .5rem; border-radius: 12px; cursor: pointer; text-align: left; transition: background .15s, border-color .15s; }
.sb-prod:hover { background: var(--orange-tint); }
.sb-prod.is-active { background: var(--orange-soft); border-color: var(--orange-line); box-shadow: inset 3px 0 0 var(--orange); }
.sb-thumb { width: 56px; height: 56px; flex-shrink: 0; border-radius: 10px; background: var(--img-bg); border: 1px solid var(--line); overflow: hidden; display: grid; place-items: center; font-weight: 700; color: var(--orange-dark); }
.sb-thumb img { width: 100%; height: 100%; object-fit: contain; }
.sb-prod-text { min-width: 0; }
.sb-prod-text strong { display: block; font-size: .86rem; color: var(--ink); white-space: normal; }
.sb-prod-text small { color: var(--muted); }
.sb-new { flex: 1; min-width: 0; justify-content: center; }
.btn.sb-new { background: var(--orange-tint); color: var(--orange-dark); border: 0; padding: .7rem 1rem; border-radius: 12px; font-weight: 700; box-shadow: none; transition: background .15s, transform .15s; }
.btn.sb-new:hover:not(:disabled) { background: var(--orange-tint); transform: none; box-shadow: none; }
.btn.sb-new svg { background: var(--orange); color: #fff; border-radius: 50%; padding: 3px; width: 22px; height: 22px; }
.pp { background: transparent !important; border-right: 0 !important; }
body { background: var(--card); }
/* inquiry title bar (above the tech pack details) */
.inq-bar { position: relative; overflow: hidden; margin-bottom: 1.1rem; padding: 1rem 1.3rem 1rem 1.5rem; background: var(--card); border: 1px solid var(--line); border-radius: 16px; box-shadow: var(--shadow); }
.inq-bar::before { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 5px; background: linear-gradient(var(--orange), #FB923C); }
.inq-eyebrow { font-size: .68rem; letter-spacing: .14em; text-transform: uppercase; color: var(--faint); font-weight: 700; }
.inq-bar h1 { font-size: 1.45rem; color: var(--ink); margin-top: .1rem; }
.inq-bar p { color: var(--muted); font-size: .86rem; margin-top: .2rem; }

.iq-head { margin-bottom: 1.2rem; }
.iq-head h1 { font-size: 1.7rem; color: var(--orange-dark); }
.iq-head p { color: var(--muted); margin-top: .25rem; }
.iq-new { max-width: 640px; margin: 1.2rem auto 0; }
.iq-new .upload { margin: 1rem 0 0; max-width: none; }
.iq-new .upload-intro { display: none; }
.iq-new .dropzone { padding: 1rem; border-radius: 14px; gap: .15rem; }
.iq-new .dropzone-icon { width: 38px; height: 38px; margin-bottom: .2rem; }
.iq-new .dropzone-icon svg { width: 20px; height: 20px; }
.iq-new .upload-actions { justify-content: flex-start; margin-top: .9rem; }
.iq-new .upload-actions .btn-lg { padding: .6rem 1.3rem; font-size: .95rem; }
.iq-name { background: var(--card); border: 1px solid var(--line); border-radius: 14px; padding: 1.1rem 1.2rem; }
.iq-name label { display: block; font-weight: 700; margin-bottom: .4rem; }
.iq-name input { width: 100%; border: 1px solid var(--line-strong); border-radius: 10px; padding: .7rem .85rem; font-size: 1rem; }
.iq-name input:focus { outline: 2px solid var(--orange); border-color: var(--orange); }
.iq-name input.bad { border-color: var(--red); background: var(--red-bg); }
.iq-err { color: var(--red); font-size: .83rem; margin-top: .35rem; }

.iq-tools { display: flex; gap: .8rem; margin-bottom: 1rem; }
.iq-tools input { flex: 1; max-width: 360px; border: 1px solid var(--line-strong); border-radius: 10px; padding: .55rem .8rem; }
.iq-tools input:focus { outline: 2px solid var(--orange); border-color: var(--orange); }
.iq-list { background: var(--card); border: 1px solid var(--line); border-radius: 14px; overflow: hidden; }
.iq-row { display: grid; grid-template-columns: 2.2fr 1.6fr .7fr 1fr 110px; gap: 1rem; align-items: center; padding: .85rem 1.1rem; border-bottom: 1px solid var(--line-soft); cursor: pointer; }
.iq-row > * { min-width: 0; text-align: left; }
.iq-actions { display: flex; align-items: center; justify-content: flex-end; gap: .5rem; }.iq-row:last-child { border-bottom: 0; }
.iq-row:hover:not(.iq-th) { background: var(--orange-soft); }
.iq-th { cursor: default; font-size: .7rem; text-transform: uppercase; letter-spacing: .08em; color: var(--faint); font-weight: 700; background: var(--card); }
.iq-name-cell strong { display: block; color: var(--ink); }
.iq-name-cell span, .iq-dim { color: var(--muted); font-size: .84rem; }
.iq-open { color: var(--orange-dark); font-weight: 700; font-size: .85rem; white-space: nowrap; }
.iq-del { border: 0; background: none; cursor: pointer; color: var(--faint); border-radius: 8px; width: 32px; height: 32px; display: grid; place-items: center; }
.iq-del:hover { background: var(--red-bg); color: var(--red); }
.iq-empty { text-align: center; padding: 3rem 1rem; color: var(--muted); display: grid; gap: .8rem; justify-items: center; }
.iq-soon { background: var(--card); border: 1px dashed var(--orange-line); border-radius: 16px; padding: 3rem 1.5rem; text-align: center; color: var(--muted); display: grid; gap: .6rem; justify-items: center; }
.iq-soon h2 { color: var(--orange-dark); }
.pp-file { font-size: .74rem; font-weight: 700; color: var(--orange-dark); padding: .4rem .5rem; border-bottom: 1px solid var(--line); word-break: break-word; }
@media (max-width: 820px) {
  .shell { flex-direction: column; }
  .sb { width: 100%; height: auto; position: static; flex-direction: row; flex-wrap: wrap; align-items: center; border-right: 0; border-bottom: 1px solid var(--line); padding: .6rem .8rem; }
  .sb.is-collapsed { width: 100%; }
  .sb-new { width: auto; flex: none; } .sb-label { display: none; }
  .sb-nav { display: flex; }
  .pp { width: 100%; height: auto; position: static; flex-direction: row; overflow-x: auto; border-right: 0; border-bottom: 1px solid var(--line); }
  .pp .sb-label { display: none; }
  .pp-list { display: flex; }
  .iq-row { grid-template-columns: 1fr auto; } .iq-th, .iq-hide { display: none; }

}
`;
injectCss("fs-inquiries-css", CSS);

/* ---------- inquiry storage (browser only: localStorage) ---------- */
export type Section = "new" | "inquiries" | "costing";

export interface Inquiry {
  id: string; // pack_id
  name: string;
  createdAt: string;
  createdBy: string;
  style?: string | null;
  packType?: string | null;
  productCount: number;
  packs?: { id: string; file: string; products: number }[]; // one entry per uploaded file
}

const KEY = "fs.inquiries";

export function loadInquiries(): Inquiry[] {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Inquiry[]) : [];
  } catch {
    return [];
  }
}
function persist(list: Inquiry[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* storage full / blocked */
  }
}
export function saveInquiry(inq: Inquiry) {
  persist([inq, ...loadInquiries().filter((i) => i.id !== inq.id)]);
}
export function deleteInquiry(id: string) {
  persist(loadInquiries().filter((i) => i.id !== id));
}

/* ---------- Sidebar ---------- */
const Icon = ({ d }: { d: string }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);

const PanelIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <path d="M9 4v16" />
  </svg>
);

export function Sidebar({ active, count, open, onSelect, onToggle }: {
  active: Section; count: number; open: boolean;
  onSelect: (s: Section) => void; onToggle: () => void;
}) {
  return (
    <aside className={`sb ${open ? "" : "is-collapsed"}`} aria-label="Main navigation">
      <div className="sb-top">
        <button className="btn btn-primary sb-new" onClick={() => onSelect("new")} title="New Inquiry">
          <Icon d="M12 5v14M5 12h14" />
          <span className="sb-text">New Inquiry</span>
        </button>
        <button className="sb-toggle" onClick={onToggle} aria-label={open ? "Hide sidebar" : "Show sidebar"} title={open ? "Hide sidebar" : "Show sidebar"}>
          <PanelIcon />
        </button>
      </div>
      <div className="sb-label">Menu</div>
      <nav className="sb-nav">
        <button className={`sb-item ${active === "inquiries" ? "is-active" : ""}`} onClick={() => onSelect("inquiries")} title="All Inquiries">
          <Icon d="M4 6h16M4 12h16M4 18h10" />
          <span className="sb-text">All Inquiries</span>
          {count > 0 && <span className="sb-count">{count}</span>}
        </button>
        {/* <button className={`sb-item ${active === "costing" ? "is-active" : ""}`} onClick={() => onSelect("costing")}>
          <Icon d="M12 2v20M17 6H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
          Costing
        </button> */}
      </nav>
    </aside>
  );
}

export function ProductPanel({ groups, selectedId, onSelect }: {
  groups: Group[]; selectedId: string | null; onSelect: (id: string | null) => void;
}) {
  const total = groups.reduce((n, g) => n + g.products.length, 0);
  const [broken, setBroken] = useState<Record<string, boolean>>({});
  return (
    <aside className="pp" aria-label="Products">
      <button className={`sb-item ${selectedId === null ? "is-active" : ""}`} onClick={() => onSelect(null)}>
        <Icon d="M7 3h7l5 5v13H7zM14 3v5h5" />
        <span className="sb-text">Tech pack overview</span>
      </button>
      <div className="sb-label">Products · {total}</div>
            {groups.map((g) => (
        <div key={g.pack.pack_id}>
          {groups.length > 1 && <div className="pp-file">{g.pack.filenames.join(", ")}</div>}
          <nav className="pp-list">
            {g.products.map((p) => {
              const src = p.product_images?.[0] ? mediaUrl(p.product_images[0].url) : null;
              return (
                <button key={p.product_id} className={`sb-prod ${selectedId === p.product_id ? "is-active" : ""}`} onClick={() => onSelect(p.product_id)}>
                  <span className="sb-thumb">
                    {src && !broken[p.product_id] ? (
                      <img src={src} alt={p.product_name} onError={() => setBroken((b) => ({ ...b, [p.product_id]: true }))} />
                    ) : (
                      p.product_name.slice(0, 1)
                    )}
                  </span>
                  <span className="sb-prod-text">
                    <strong>{p.product_name}</strong>
                    <small>{p.category}</small>
                  </span>
                </button>
              );
            })}
          </nav>
        </div>
      ))}
    </aside>
  );
}

/* ---------- New inquiry (name + upload) ---------- */
export function NewInquiryPage({
  loading,
  error,
  onAnalyze,
}: {
  loading: boolean;
  error: string | null;
  onAnalyze: (name: string, files: File[]) => void;
}) {
  const [name, setName] = useState("");
  const [nameError, setNameError] = useState(false);

  return (
    <div className="iq-new">
      <div className="iq-head">
        <h1>New Inquiry</h1>
        <p>Give the inquiry a name, then upload its tech pack files.</p>
      </div>
      <div className="iq-name">
        <label htmlFor="inq-name">Inquiry name</label>
        <input
          id="inq-name"
          className={nameError ? "bad" : ""}
          value={name}
          disabled={loading}
          placeholder="e.g. Next – SS27 baby bodysuits"
          onChange={(e) => {
            setName(e.target.value);
            setNameError(false);
          }}
          autoFocus
        />
        {nameError && <div className="iq-err">Please enter an inquiry name before analysing.</div>}
      </div>

      <UploadPanel
        loading={loading}
        error={error}
        onAnalyze={(files) => {
          if (!name.trim()) {
            setNameError(true);
            document.getElementById("inq-name")?.focus();
            return;
          }
          onAnalyze(name.trim(), files);
        }}
      />
    </div>
  );
}

/* ---------- All inquiries ---------- */
export function InquiriesPage({ onOpen, onNew }: { onOpen: (id: string) => void; onNew: () => void }) {
  const [list, setList] = useState<Inquiry[]>(() => loadInquiries());
  const [q, setQ] = useState("");
  const shown = list.filter((i) => `${i.name} ${i.style ?? ""} ${i.packType ?? ""}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <div>
      <div className="iq-head">
        <h1>All Inquiries</h1>
        <p>Your previous inquiries. Click one to see its summary.</p>
      </div>

      {list.length === 0 ? (
        <div className="iq-list">
          <div className="iq-empty">
            <strong>No inquiries yet</strong>
            <span>Create your first inquiry by uploading a tech pack.</span>
            <button className="btn btn-primary" onClick={onNew}>
              + New inquiry
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="iq-tools">
            <input placeholder="Search inquiries…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search inquiries" />
          </div>
          <div className="iq-list">
            <div className="iq-row iq-th">
              <span>Inquiry</span>
              <span className="iq-hide">Pack</span>
              <span className="iq-hide">Products</span>
              <span className="iq-hide">Created</span>
              <span />
            </div>
            {shown.map((i) => (
              <div className="iq-row" key={i.id} onClick={() => onOpen(i.id)} role="button" tabIndex={0} onKeyDown={(e) => e.key === "Enter" && onOpen(i.id)}>
                <div className="iq-name-cell">
                  <strong>{i.name}</strong>
                  <span>
                    {i.id} · by {i.createdBy}
                  </span>
                </div>
                <div className="iq-dim iq-hide">{[i.style && `Style ${i.style}`, i.packType].filter(Boolean).join(" · ") || "—"}</div>
                <div className="iq-dim iq-hide">{i.productCount}</div>
                <div className="iq-dim iq-hide">{new Date(i.createdAt).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}</div>
                <div className="iq-actions">
                  <span className="iq-open">Open →</span>
                  <button
                    className="iq-del"
                    aria-label={`Remove ${i.name} from list`}
                    title="Remove from list"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (window.confirm(`Remove “${i.name}” from this list?`)) {
                        deleteInquiry(i.id);
                        setList(loadInquiries());
                      }
                    }}
                  >
                    <TrashIcon />
                  </button>
                </div>
              </div>
            ))}
            {shown.length === 0 && <div className="iq-empty">No inquiries match “{q}”.</div>}
          </div>
        </>
      )}
    </div>
  );
}

/* ---------- Costing (placeholder – no costing API yet) ---------- */
export function CostingPage() {
  return (
    <div>
      <div className="iq-head">
        <h1>Costing</h1>
        <p>Cost sheets for your inquiries.</p>
      </div>
      <div className="iq-soon">
        <h2>Costing is coming soon</h2>
        <span>The backend has no costing endpoint yet. Once it exists, this page will list each inquiry with its cost sheet.</span>
      </div>
    </div>
  );
}