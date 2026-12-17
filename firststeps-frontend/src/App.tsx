import { useCallback, useEffect, useState } from "react";
import type { Group, Pack, Product } from "./types";
import * as api from "./api/client";
import { friendlyError } from "./api/client";
import { humanizePath } from "./utils";
import EditPanel from "./components/EditPanel";
import ConfirmDialog from "./components/ConfirmDialog";
import { LoginPage, clearSession, getSession, saveSession } from "./auth";
import Logo, { ThemeToggle } from "./components/Brand";
import { PackSummary, ProductPage } from "./summary";
import { Sidebar, ProductPanel, NewInquiryPage, InquiriesPage, CostingPage, loadInquiries, saveInquiry, type Section } from "./inquiries";

type View = "upload" | "summary" | "edit";

const FALLBACK_PACK_TYPES = ["Single Garment Pack", "3pk Bodysuit", "2pk Bodysuit", "5pk Sleepsuit", "2-Piece Set", "3-Piece Set", "Gift Set", "Multipack", "Layette Set", "Nightwear Set"];
const FALLBACK_CATEGORIES = ["Bodysuit", "Sleepsuit", "Romper", "T-Shirt", "Polo Shirt", "Legging", "Jogger", "Short", "Dress", "Sweatshirt", "Hoodie", "Bib", "Hat", "Mittens", "Other"];

const hashId = () => decodeURIComponent(window.location.hash.replace(/^#/, "")).trim();

interface Pending {
  title: string;
  message: string;
  items: string[];
  confirmLabel: string;
  run: () => void;
}

function Workspace({ user, onLogout }: { user: string; onLogout: () => void }) {
  const [view, setView] = useState<View>("upload");
  const [section, setSection] = useState<Section>("new");
  const [inqCount, setInqCount] = useState(() => loadInquiries().length);
  const [groups, setGroups] = useState<Group[]>([]);
  const [editPackId, setEditPackId] = useState<string | null>(null);
  const pack = groups[0]?.pack ?? null;
  const products = groups.flatMap((g) => g.products);
  const editGroup = groups.find((g) => g.pack.pack_id === editPackId) ?? groups[0];
  const [packTypes, setPackTypes] = useState<string[]>(FALLBACK_PACK_TYPES);
  const [categories, setCategories] = useState<string[]>(FALLBACK_CATEGORIES);
  const reviewer = user;
  const [analysing, setAnalysing] = useState(false);
  const [loadingPack, setLoadingPack] = useState(false);
  const [busy, setBusy] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [openProductId, setOpenProductId] = useState<string | null>(null);
  const [focusProductId, setFocusProductId] = useState<string | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const by = reviewer.trim() || "maker.demo";

  const notify = useCallback((kind: "ok" | "error", text: string) => {
    setToast({ kind, text });
    window.setTimeout(() => setToast((t) => (t && t.text === text ? null : t)), 4500);
  }, []);

  useEffect(() => {
    api.getPackTypes().then(setPackTypes).catch(() => { });
    api.getCategories().then(setCategories).catch(() => { });
  }, []);

  /* Load pack from #PACK-xxxx (on first load and whenever the hash changes) */
  const loadPack = useCallback(
    async (id: string) => {
      setLoadingPack(true);
      try {
        const inq = loadInquiries().find((i) => i.id === id || i.packs?.some((p) => p.id === id));
        const ids = inq?.packs?.map((p) => p.id) ?? [id];
        const res = await Promise.allSettled(ids.map(async (pid) => {
          const [p, prods] = await Promise.all([api.getPack(pid), api.getPackProducts(pid)]);
          return { pack: p, products: prods };
        }));
        const ok = res.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
        if (!ok.length) throw (res[0] as PromiseRejectedResult).reason;
        if (ok.length < ids.length) notify("error", "Some files in this inquiry could not be loaded.");
        setGroups(ok);
        setView("summary");
      } catch (e) {
        setGroups([]);
        setView("upload");
        setUploadError(`Could not open ${id}. ${friendlyError(e)}`);
        history.replaceState(null, "", window.location.pathname);
      } finally {
        setLoadingPack(false);
      }
    },
    [notify]
  );

  useEffect(() => {
    const sync = () => {
      const id = hashId();
      if (!id) {
        setView("upload");
        setGroups([]);
        return;
      }
      setGroups((cur) => {
        if (!cur.some((g) => g.pack.pack_id === id)) void loadPack(id);
        return cur;
      });
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, [loadPack]);

  /* ---------- Actions ---------- */

  async function analyze(name: string, files: File[]) {
    setUploadError(null);
    setAnalysing(true);
    try {
      const res = await api.analyze(files);
      const results: { pack: Pack; products: Product[] }[] = res.analyses?.length
        ? res.analyses.map((a) => ({ pack: a.pack_configuration, products: a.product_identifications }))
        : res.pack_configuration
          ? [{ pack: res.pack_configuration, products: res.product_identifications }]
          : [];
      if (!results.length) throw new Error("The server returned no results for these files.");
      const first = results.find((g) => g.products.length > 0) ?? results[0];
      const multi = results.length > 1;
      saveInquiry({
        id: first.pack.pack_id,
        name,
        createdAt: new Date().toISOString(),
        createdBy: by,
        style: multi ? null : first.pack.style_number,
        packType: multi ? `${results.length} files` : first.pack.pack_type,
        productCount: results.reduce((n, g) => n + g.products.length, 0),
        packs: results.map((g) => ({ id: g.pack.pack_id, file: g.pack.filenames.join(", "), products: g.products.length })),
      });
      setInqCount(loadInquiries().length);
      setGroups(results);
      setView("summary");
      window.location.hash = first.pack.pack_id;
    } catch (e) {
      setUploadError(friendlyError(e));
    } finally {
      setAnalysing(false);
    }
  }

  async function run<T>(fn: () => Promise<T>, okText: string): Promise<T | null> {
    setBusy(true);
    try {
      const r = await fn();
      notify("ok", okText);
      return r;
    } catch (e) {
      notify("error", friendlyError(e));
      return null;
    } finally {
      setBusy(false);
    }
  }

  const replaceProduct = (np: Product) => setGroups((gs) => gs.map((g) => ({
    ...g, products: g.products.map((x) => (x.product_id === np.product_id ? np : x)),
  })));
  const replacePack = (np: Pack) =>
    setGroups((gs) => gs.map((g) => (g.pack.pack_id === np.pack_id ? { ...g, pack: np } : g)));
  async function savePack(values: Record<string, unknown>) {
    const pack = editGroup?.pack;
    if (!pack) return false;
    const r = await run(() => api.patchPack(pack.pack_id, values, by), "Pack saved");
    if (r) replacePack(r);
    return !!r;
  }

  async function saveProduct(id: string, values: Record<string, unknown>) {
    const r = await run(() => api.patchProduct(id, values, by), "Product saved");
    if (r) replaceProduct(r);
    return !!r;
  }

  const doConfirmProduct = async (id: string) => {
    const r = await run(() => api.confirmProduct(id, by), "Product confirmed");
    if (r) replaceProduct(r);
  };
  const doConfirmPack = async () => {
    const pack = editGroup?.pack;
    if (!pack) return;
    const r = await run(() => api.confirmPack(pack.pack_id, by), "Pack confirmed");
    if (r) replacePack(r);
  };
  const doConfirmAll = async () => {
    if (!groups.length) return;
    setBusy(true);
    try {
      const updated = await Promise.all(groups.map(async (g) => {
        const prods = await Promise.all(g.products.map((p) => api.confirmProduct(p.product_id, by)));
        return { pack: await api.confirmPack(g.pack.pack_id, by), products: prods };
      }));
      setGroups(updated);
      notify("ok", "Pack and all products confirmed");
    } catch (e) {
      notify("error", friendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  /* Confirm with a warning when fields are missing (the backend allows it). */
  function askConfirmProduct(p: Product) {
    if (p.missing_fields.length === 0) return void doConfirmProduct(p.product_id);
    setPending({
      title: "Some fields are still missing",
      message: `“${p.product_name}” has missing details. You can still confirm it, but they will stay empty.`,
      items: p.missing_fields.map(humanizePath),
      confirmLabel: "Confirm anyway",
      run: () => void doConfirmProduct(p.product_id),
    });
  }
  function askConfirmPack() {
    const pack = editGroup?.pack;
    if (!pack) return;
    if (pack.missing_fields.length === 0) return void doConfirmPack();
    setPending({
      title: "Some pack fields are missing",
      message: "You can still confirm the pack, but these details will stay empty.",
      items: pack.missing_fields.map(humanizePath),
      confirmLabel: "Confirm anyway",
      run: () => void doConfirmPack(),
    });
  }
  function askConfirmAll() {
    if (!pack) return;
    const items = groups.flatMap((g) => {
      const file = groups.length > 1 ? `${g.pack.filenames.join(", ")} · ` : "";
      return [
        ...g.pack.missing_fields.map((f) => `${file}Pack · ${humanizePath(f)}`),
        ...g.products.flatMap((p) => p.missing_fields.map((f) => `${file}${p.product_name} · ${humanizePath(f)}`)),
      ];
    });
    if (items.length === 0) return void doConfirmAll();
    setPending({
      title: "Missing fields found",
      message: `${items.length} detail${items.length > 1 ? "s are" : " is"} still missing. You can confirm everything anyway.`,
      items,
      confirmLabel: "Confirm all anyway",
      run: () => void doConfirmAll(),
    });
  }

  function goTo(s: Section) {
    setOpenProductId(null);
    history.pushState(null, "", window.location.pathname);
    setGroups([]);
    setView("upload");
    setUploadError(null);
    setSection(s);
    setInqCount(loadInquiries().length);
  }

  function newAnalysis() {
    setOpenProductId(null);
    setSection("new");
    history.pushState(null, "", window.location.pathname);
    setGroups([]);
    setView("upload");
    setUploadError(null);
  }

  const openProduct = products.find((p) => p.product_id === openProductId) || null;
  const openGroup = groups.find((g) => g.products.some((p) => p.product_id === openProductId));
  const inquiry = pack ? loadInquiries().find((i) => i.id === pack.pack_id || i.packs?.some((p) => p.id === pack.pack_id)) : undefined;
  // const siblings = inquiry?.packs ?? [];
  const inquiryName = pack ? inquiry?.name || pack.style_number || pack.pack_id : ""; const goBack: (() => void) | null =
    view === "edit"
      ? () => setView("summary")
      : pack && view === "summary"
        ? openProduct
          ? () => setOpenProductId(null)
          : () => goTo("inquiries")
        : view === "upload" && section !== "new"
          ? () => goTo("new")
          : null;
  return (
    <div className="app">
      <header className="topbar">
        <div className="brand" onClick={pack ? () => { setOpenProductId(null); setView("summary"); } : undefined}>
          <Logo size={48} />
        </div>

        <div className="topbar-right">
          <ThemeToggle />
          <div className="reviewer">
            <span className="avatar">{user.slice(0, 1).toUpperCase()}</span>
            <button className="btn btn-light btn-sm" onClick={onLogout}>
              Sign out
            </button>
          </div>
        </div>
      </header>

      <div className="shell">
        <Sidebar active={pack && view !== "upload" ? "inquiries" : section} count={inqCount} open={sidebarOpen} onSelect={goTo} onToggle={() => setSidebarOpen((o) => !o)} />
        {pack && view !== "upload" && (
          <ProductPanel
            groups={groups}
            selectedId={openProductId}
            onSelect={(id) => { setOpenProductId(id); setView("summary"); }}
          />
        )}
        <main className="main">
          {!loadingPack && goBack && (
            <button className="back-btn" onClick={goBack}>
              <span aria-hidden>←</span> Back
            </button>
          )}
          {!loadingPack && pack && view !== "upload" && (
            <div className="inq-bar">
              <span className="inq-eyebrow">Inquiry</span>
              <h1>{inquiryName}</h1>
              <p>{groups.length > 1
                ? `${groups.length} files · ${groups.map((g) => g.pack.filenames.join(", ")).join(" · ")}`
                : [pack.pack_id, pack.style_number && `Style ${pack.style_number}`, pack.pack_type, pack.filenames?.join(", ")].filter(Boolean).join(" · ")}</p>            </div>
          )}

          {/* {!loadingPack && pack && view !== "upload" && siblings.length > 1 && (
            <div className="pack-tabs">
              {siblings.map((s) => (
                <button
                  key={s.id}
                  className={`pack-tab ${s.id === pack.pack_id ? "is-active" : ""}`}
                  title={s.file}
                  onClick={() => { setOpenProductId(null); setView("summary"); window.location.hash = s.id; }}
                >
                  <span className="pack-tab-file">{s.file}</span>
                  <span className="pack-tab-n">{s.products} product{s.products === 1 ? "" : "s"}</span>
                </button>
              ))}
            </div>
          )} */}

          {loadingPack && (
            <div className="center-note">
              <span className="spinner dark" /> Loading pack…
            </div>
          )}

          {!loadingPack && view === "upload" && section === "new" && (
            <NewInquiryPage loading={analysing} error={uploadError} onAnalyze={analyze} />
          )}
          {!loadingPack && view === "upload" && section === "inquiries" && (
            <InquiriesPage onOpen={(id) => { window.location.hash = id; }} onNew={() => goTo("new")} />
          )}
          {!loadingPack && view === "upload" && section === "costing" && <CostingPage />}

          {!loadingPack && pack && view === "summary" && !openProduct && (
            <div className="sx">
              {groups.map((g, i) => (
                <PackSummary
                  key={g.pack.pack_id}
                  title={groups.length > 1 ? g.pack.filenames.join(", ") : undefined}
                  pack={g.pack}
                  products={g.products}
                  busy={busy}
                  onEdit={(id) => { setEditPackId(g.pack.pack_id); setFocusProductId(id ?? null); setView("edit"); }}
                  onConfirmAll={i === 0 ? askConfirmAll : undefined}
                  onOpenProduct={setOpenProductId}
                />
              ))}
            </div>
          )}

          {!loadingPack && pack && view === "summary" && openProduct && (
            <ProductPage
              pack={openGroup?.pack ?? pack}
              product={openProduct}
              busy={busy}
              categories={categories}
              onBack={() => setOpenProductId(null)}
              onSave={(v) => saveProduct(openProduct.product_id, v)}
              onConfirm={() => askConfirmProduct(openProduct)}
              showSource={groups.length > 1}
            />
          )}

          {!loadingPack && pack && view === "edit" && (
            <EditPanel
              key={editGroup.pack.pack_id}
              pack={editGroup.pack}
              products={editGroup.products}
              packTypes={packTypes}
              categories={categories}
              busy={busy}
              focusProductId={focusProductId}
              onSavePack={savePack}
              onSaveProduct={saveProduct}
              onConfirmPack={askConfirmPack}
              onConfirmProduct={(id) => {
                const p = products.find((x) => x.product_id === id);
                if (p) askConfirmProduct(p);
              }}
              onConfirmAll={askConfirmAll}
              onBack={() => setView("summary")}
            />
          )}
        </main>
      </div>

      {pending && (
        <ConfirmDialog
          title={pending.title}
          message={pending.message}
          items={pending.items}
          confirmLabel={pending.confirmLabel}
          onCancel={() => setPending(null)}
          onConfirm={() => {
            const r = pending.run;
            setPending(null);
            r();
          }}
        />
      )}

      {toast && (
        <div className={`toast toast-${toast.kind}`} role="status">
          {toast.text}
        </div>
      )}
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState<string | null>(() => getSession());
  if (!user) {
    return (
      <LoginPage
        onLogin={(u) => {
          history.replaceState(null, "", window.location.pathname);
          saveSession(u);
          setUser(u);
        }}
      />
    );
  }
  return (
    <Workspace
      user={user}
      onLogout={() => {
        clearSession();
        setUser(null);
      }}
    />
  );
}