import { useCallback, useEffect, useState } from "react";
import type { Pack, Product } from "./types";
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
  const [pack, setPack] = useState<Pack | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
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
        const [p, prods] = await Promise.all([api.getPack(id), api.getPackProducts(id)]);
        setPack(p);
        setProducts(prods);
        setView("summary");
      } catch (e) {
        setPack(null);
        setProducts([]);
        setView("upload");
        setUploadError(`Could not open ${id}. ${friendlyError(e)}`);
        history.replaceState(null, "", window.location.pathname);
      } finally {
        setLoadingPack(false);
      }
    },
    []
  );

  useEffect(() => {
    const sync = () => {
      const id = hashId();
      if (!id) {
        setView("upload");
        setPack(null);
        setProducts([]);
        return;
      }
      setPack((cur) => {
        if (!cur || cur.pack_id !== id) void loadPack(id);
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
      saveInquiry({
        id: res.pack_configuration.pack_id,
        name,
        createdAt: new Date().toISOString(),
        createdBy: by,
        style: res.pack_configuration.style_number,
        packType: res.pack_configuration.pack_type,
        productCount: res.product_identifications.length,
      });
      setInqCount(loadInquiries().length);
      setPack(res.pack_configuration);
      setProducts(res.product_identifications);
      setView("summary");
      window.location.hash = res.pack_configuration.pack_id;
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

  const replaceProduct = (np: Product) => setProducts((ps) => ps.map((x) => (x.product_id === np.product_id ? np : x)));

  async function savePack(values: Record<string, unknown>) {
    if (!pack) return false;
    const r = await run(() => api.patchPack(pack.pack_id, values, by), "Pack saved");
    if (r) setPack(r);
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
    if (!pack) return;
    const r = await run(() => api.confirmPack(pack.pack_id, by), "Pack confirmed");
    if (r) setPack(r);
  };
  const doConfirmAll = async () => {
    if (!pack) return;
    setBusy(true);
    try {
      const updated = await Promise.all(products.map((p) => api.confirmProduct(p.product_id, by)));
      setProducts(updated);
      setPack(await api.confirmPack(pack.pack_id, by));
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
    const items = [
      ...pack.missing_fields.map((f) => `Pack · ${humanizePath(f)}`),
      ...products.flatMap((p) => p.missing_fields.map((f) => `${p.product_name} · ${humanizePath(f)}`)),
    ];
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
    setPack(null);
    setProducts([]);
    setView("upload");
    setUploadError(null);
    setSection(s);
    setInqCount(loadInquiries().length);
  }

  function newAnalysis() {
    setOpenProductId(null);
    setSection("new");
    history.pushState(null, "", window.location.pathname);
    setPack(null);
    setProducts([]);
    setView("upload");
    setUploadError(null);
  }

  const openProduct = products.find((p) => p.product_id === openProductId) || null;
  const inquiryName = pack ? loadInquiries().find((i) => i.id === pack.pack_id)?.name || pack.style_number || pack.pack_id : "";
  const goBack: (() => void) | null =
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
            products={products}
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
              <p>{[pack.pack_id, pack.style_number && `Style ${pack.style_number}`, pack.pack_type].filter(Boolean).join(" · ")}</p>
            </div>
          )}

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
            <PackSummary
              pack={pack}
              products={products}
              busy={busy}
              onEdit={(id) => { setFocusProductId(id ?? null); setView("edit"); }}
              onConfirmAll={askConfirmAll}
              onOpenProduct={(id) => setOpenProductId(id)}
            />
          )}

          {!loadingPack && pack && view === "summary" && openProduct && (
            <ProductPage
              pack={pack}
              product={openProduct}
              busy={busy}
              categories={categories}
              onBack={() => setOpenProductId(null)}
              onSave={(v) => saveProduct(openProduct.product_id, v)}
              onConfirm={() => askConfirmProduct(openProduct)}
            />
          )}

          {!loadingPack && pack && view === "edit" && (
            <EditPanel
              pack={pack}
              products={products}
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