import { useEffect } from "react";

interface Props {
  title: string;
  message: string;
  items?: string[];
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({ title, message, items, confirmLabel, onConfirm, onCancel }: Props) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === "Escape" && onCancel();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onCancel]);

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div className="modal" role="alertdialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <h3>⚠ {title}</h3>
        <p>{message}</p>
        {items && items.length > 0 && (
          <ul className="modal-list">
            {items.map((i) => (
              <li key={i}>{i}</li>
            ))}
          </ul>
        )}
        <div className="modal-actions">
          <button className="btn btn-ghost" onClick={onCancel}>
            Go back
          </button>
          <button className="btn btn-primary" onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
