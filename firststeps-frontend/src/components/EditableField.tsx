import { useState } from "react";
import AutoTextarea from "./AutoTextarea";
export type FieldKind = "text" | "number" | "list" | "select" | "bool" | "textarea";

interface Props {
  label: string;
  kind: FieldKind;
  value: unknown;
  options?: string[];
  missing?: boolean;
  changed?: boolean;
  hint?: string;
  onChange: (value: unknown) => void;
}

const flat = (v: unknown): unknown =>
  Array.isArray(v) ? v.map(flat) : v && typeof v === "object" ? ((v as { value?: unknown }).value ?? "") : v;

const toText = (v: unknown) => {
  const f = flat(v);
  return Array.isArray(f) ? f.filter(Boolean).join(", ") : f === null || f === undefined ? "" : String(f);
};

export default function EditableField({ label, kind, value, options = [], missing, changed, hint, onChange }: Props) {
  const [text, setText] = useState(toText(value));
  const cls = `field ${missing ? "is-missing" : ""} ${changed ? "is-changed" : ""}`;

  let control;
  if (kind === "select") {
    const cur = toText(value);
    const opts = cur && !options.includes(cur) ? [cur, ...options] : options;
    control = (
      <select value={cur} onChange={(e) => onChange(e.target.value || null)}>
        <option value="">— Select —</option>
        {opts.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    );
  } else if (kind === "bool") {
    const cur = value === true ? "yes" : value === false ? "no" : "";
    control = (
      <select value={cur} onChange={(e) => onChange(e.target.value === "yes" ? true : e.target.value === "no" ? false : null)}>
        <option value="">— Unknown —</option>
        <option value="yes">Yes</option>
        <option value="no">No</option>
      </select>
    );
  } else if (kind === "list") {
    control = (
      <AutoTextarea
        single
        value={text}
        placeholder="comma, separated, values"
        onChange={(e) => {
          setText(e.target.value);
          onChange(
            e.target.value
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean)
          );
        }}
      />
    );
  } else if (kind === "number") {
    control = (
      <input
        type="number"
        min={0}
        value={toText(value)}
        onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))}
      />
    );
  } else if (kind === "textarea") {
    control = <AutoTextarea value={toText(value)} onChange={(e) => onChange(e.target.value || null)} />;
  } else {
    control = <AutoTextarea single value={toText(value)} onChange={(e) => onChange(e.target.value || null)} />;
  }

  return (
    <label className={cls}>
      <span className="field-label">
        {label}
        {missing && <em className="tag-missing">missing</em>}
        {changed && <em className="tag-changed">edited</em>}
      </span>
      {control}
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}
