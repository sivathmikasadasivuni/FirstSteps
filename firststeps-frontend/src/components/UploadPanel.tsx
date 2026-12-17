import { useEffect, useRef, useState } from "react";
import { fmtBytes } from "../utils";
import { TrashIcon } from "./Brand";

// Keep in sync with the backend: SUPPORTED_EXTENSIONS, MAX_REQUEST_FILES, MAX_FILE_BYTES
const ACCEPT = [
  ".pdf", ".png", ".jpg", ".jpeg", ".jfif", ".webp", ".gif", ".tif", ".tiff", ".bmp", ".svg",
  ".docx", ".odt", ".rtf", ".xlsx", ".xlsm", ".xls", ".ods", ".csv",
  ".txt", ".md", ".html", ".htm",
  ".pptx", ".pptm", ".ppsx", ".ppsm", ".ppt", ".pps", ".odp",
  ".zip", ".ai",
];
const MAX_FILES = 10;
const MAX_BYTES = 268435456; // 160 MB = backend MAX_FILE_BYTES
const MAX_MB = Math.round(MAX_BYTES / (1024 * 1024));

const STAGES = [
  "Reading your documents…",
  "Looking at pages and drawings…",
  "Claude is identifying the pack and products…",
  "Cropping garment images…",
  "Almost there…",
];

interface Props {
  loading: boolean;
  error: string | null;
  onAnalyze: (files: File[]) => void;
}

export default function UploadPanel({ loading, error, onAnalyze }: Props) {
  const [files, setFiles] = useState<File[]>([]);
  const [drag, setDrag] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [seconds, setSeconds] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (files.length) actionsRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [files.length]);

  useEffect(() => {
    if (loading) progressRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [loading]);

  useEffect(() => {
    if (!loading) {
      setSeconds(0);
      return;
    }
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [loading]);

  function add(list: FileList | File[]) {
    const problems: string[] = [];
    const next = [...files];
    for (const f of Array.from(list)) {
      const ext = "." + (f.name.split(".").pop() || "").toLowerCase();
      if (!ACCEPT.includes(ext)) {
        problems.push(`“${f.name}” is not a supported type.`);
      } else if (f.size > MAX_BYTES) {
        problems.push(`“${f.name}” is larger than ${MAX_MB} MB.`);
      } else if (f.size === 0) {
        problems.push(`“${f.name}” is empty.`);
      } else if (next.length >= MAX_FILES) {
        problems.push(`Only ${MAX_FILES} files can be analysed at once.`);
        break;
      } else if (!next.some((x) => x.name === f.name && x.size === f.size)) {
        next.push(f);
      }
    }
    setFiles(next);
    setLocalError(problems.length ? problems.join(" ") : null);
  }

  const stage = STAGES[Math.min(STAGES.length - 1, Math.floor(seconds / 8))];

  return (
    <section className="upload">
      <div className="upload-intro">
        <h1>Upload a tech pack</h1>
        <p>Drop your files and we’ll identify the pack and every product in it, ready for you to review.</p>
      </div>

      <div
        className={`dropzone ${drag ? "is-drag" : ""} ${loading ? "is-disabled" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          if (!loading) setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          if (!loading) add(e.dataTransfer.files);
        }}
        onClick={() => !loading && input.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && !loading && input.current?.click()}
      >
        <div className="dropzone-icon" aria-hidden>
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 16V4M7 9l5-5 5 5" />
            <path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
          </svg>
        </div>
        <strong>Drag &amp; drop files here, or click to browse</strong>
        <span>PDF, images, Word, Excel, PowerPoint, CSV, TXT, HTML, ZIP, AI · up to {MAX_FILES} files · {MAX_MB} MB each</span>        <input
          ref={input}
          type="file"
          multiple
          hidden
          accept={ACCEPT.join(",")}
          onChange={(e) => {
            if (e.target.files) add(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      {(localError || error) && (
        <div className="alert alert-error" role="alert">
          {localError || error}
        </div>
      )}

      {files.length > 0 && (
        <ul className="filelist">
          {files.map((f, i) => (
            <li key={`${f.name}-${i}`}>
              <span className="file-name">{f.name}</span>
              <span className="file-size">{fmtBytes(f.size)}</span>
              <button
                className="icon-btn"
                aria-label={`Remove ${f.name}`}
                disabled={loading}
                onClick={() => setFiles(files.filter((_, j) => j !== i))}
                title="Remove file"
              >
                <TrashIcon />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="upload-actions" ref={actionsRef}>
        <button className="btn btn-primary btn-lg" disabled={!files.length || loading} onClick={() => onAnalyze(files)}>
          {loading ? (
            <>
              <span className="spinner" /> Analysing…
            </>
          ) : (
            `Analyze ${files.length || ""} ${files.length === 1 ? "file" : "files"}`.replace("  ", " ")
          )}
        </button>
        {files.length > 0 && !loading && (
          <button className="btn btn-ghost" onClick={() => setFiles([])}>
            Clear all
          </button>
        )}
      </div>

      {loading && (
        <div className="progress" aria-live="polite" ref={progressRef}>          <div className="progress-bar" />
          <p>
            {stage} <span className="muted">({seconds}s)</span>
          </p>
          <p className="muted">This can take a minute or two for larger packs. Please keep this page open.</p>
        </div>
      )}
    </section>
  );
}
