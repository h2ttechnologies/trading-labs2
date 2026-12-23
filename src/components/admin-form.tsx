"use client";

import Image from "next/image";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, ImageUp, Plus, Save, Trash2, X } from "lucide-react";
import { findProblem, text, toLocalInput, toPayload, type Field, type Row } from "@/lib/admin-schema";

export type UploadImage = (file: File) => Promise<{ url?: string; error?: string }>;

type Setter = (value: unknown) => void;

function RowsEditor({ value, onChange, long }: { value: Row[]; onChange: Setter; long?: boolean }) {
  const [first, second] = long ? ["heading", "body"] : ["name", "prize"];
  const update = (index: number, key: string, next: string) => onChange(value.map((row, position) => position === index ? { ...row, [key]: next } : row));
  return (
    <div className="adm-rows">
      {value.map((row, index) => (
        <div className={long ? "adm-row adm-row-long" : "adm-row"} key={index}>
          <input value={text(row[first])} onChange={(event) => update(index, first, event.target.value)} placeholder={long ? "Heading" : "Name or @username"} aria-label={`${long ? "Heading" : "Winner"} ${index + 1}`} />
          {long
            ? <textarea rows={5} value={text(row[second])} onChange={(event) => update(index, second, event.target.value)} placeholder="Text" aria-label={`Text ${index + 1}`} />
            : <input value={text(row[second])} onChange={(event) => update(index, second, event.target.value)} placeholder="Prize (optional)" aria-label={`Prize for winner ${index + 1}`} />}
          <button type="button" className="adm-icon" onClick={() => onChange(value.filter((_, position) => position !== index))} aria-label={`Remove ${long ? "part" : "winner"} ${index + 1}`}><X size={18} /></button>
        </div>
      ))}
      <button type="button" className="adm-button" onClick={() => onChange([...value, { [first]: "", [second]: "" }])}><Plus size={17} /> {long ? "Add a part" : "Add a winner"}</button>
    </div>
  );
}

function ImageField({ field, value, onChange, upload }: { field: Field & { type: "image" }; value: string; onChange: Setter; upload: UploadImage }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const previewable = /^(https?:\/\/\S+\.\S+|\/[^/])/i.test(value);

  async function choose(file?: File) {
    if (!file) return;
    setBusy(true); setMessage("");
    const result = await upload(file);
    if (result.url) onChange(result.url);
    else setMessage(result.error ?? "The image could not be uploaded.");
    setBusy(false);
  }

  return (
    <div className="adm-image">
      <div className="adm-image-preview">{previewable ? <Image src={value} alt="Current image" fill sizes="320px" unoptimized /> : <span>No image yet</span>}</div>
      <div className="adm-image-controls">
        <div className="adm-actions">
          <label className="adm-button"><ImageUp size={17} /> {busy ? "Uploading…" : value ? "Change image" : "Upload image"}<input type="file" accept="image/*" disabled={busy} onChange={(event) => { void choose(event.target.files?.[0]); event.target.value = ""; }} /></label>
          {value && <button type="button" className="adm-button" onClick={() => onChange("")}>Remove</button>}
        </div>
        {field.presets && <div className="adm-presets" role="group" aria-label="Use a saved logo">{field.presets.map((preset) => <button type="button" key={preset.value} aria-pressed={value === preset.value} onClick={() => onChange(preset.value)}>{preset.label}</button>)}</div>}
        <input id={`adm-${field.name}`} value={value} onChange={(event) => onChange(event.target.value)} placeholder="or paste an image link" />
        {message && <p className="adm-problem" role="alert">{message}</p>}
      </div>
    </div>
  );
}

function FieldControl({ field, value, onChange, upload }: { field: Field; value: unknown; onChange: Setter; upload: UploadImage }) {
  const id = `adm-${field.name}`;
  switch (field.type) {
    case "choice":
      return <div className="adm-choices" role="radiogroup" aria-label={field.label}>{field.options.map((option) => (
        <label key={option.value} className="adm-choice"><input type="radio" name={field.name} value={option.value} checked={value === option.value} onChange={() => onChange(option.value)} /><span><strong>{option.label}</strong>{option.hint && <small>{option.hint}</small>}</span></label>
      ))}</div>;
    case "toggle":
      return <label className="adm-toggle"><input type="checkbox" checked={Boolean(value)} onChange={(event) => onChange(event.target.checked)} /><span>{field.label}</span></label>;
    case "longtext":
      return <textarea id={id} rows={4} value={text(value)} onChange={(event) => onChange(event.target.value)} />;
    case "lines":
      return <textarea id={id} rows={5} value={(value as string[]).join("\n")} onChange={(event) => onChange(event.target.value.split("\n"))} />;
    case "datetime":
      return <div className="adm-actions"><input id={id} type="datetime-local" value={toLocalInput(value)} onChange={(event) => onChange(event.target.value ? new Date(event.target.value).toISOString() : null)} />{Boolean(value) && <button type="button" className="adm-button" onClick={() => onChange(null)}>Clear</button>}</div>;
    case "date":
      return <input id={id} type="date" value={text(value)} onChange={(event) => onChange(event.target.value)} />;
    case "number":
      return <input id={id} type="number" min={0} step={1} value={text(value)} onChange={(event) => onChange(event.target.value === "" ? "" : Number(event.target.value))} />;
    case "winners":
    case "sections":
      return <RowsEditor value={(Array.isArray(value) ? value : []) as Row[]} onChange={onChange} long={field.type === "sections"} />;
    case "image":
      return <ImageField field={field} value={text(value)} onChange={onChange} upload={upload} />;
    default:
      return <input id={id} type={field.type === "url" ? "url" : "text"} value={text(value)} onChange={(event) => onChange(event.target.value)} placeholder={field.type === "url" ? "https://" : undefined} />;
  }
}

const grouped = new Set(["choice", "winners", "sections"]);

export function AdminForm({ heading, fields, initial, onSave, onBack, onDelete, deleteWarning, upload }: {
  heading: string;
  fields: Field[];
  initial: Row;
  /** Returns a message when saving failed. */
  onSave: (payload: Row) => Promise<string | void>;
  onBack?: () => void;
  onDelete?: () => Promise<string | void>;
  deleteWarning?: string;
  upload: UploadImage;
}) {
  const [values, setValues] = useState<Row>(initial);
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [changed, setChanged] = useState(false);

  useEffect(() => {
    if (!changed) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [changed]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const found = findProblem(fields, values);
    setProblem(found);
    if (found) return;
    setBusy(true);
    const failed = await onSave(toPayload(fields, values));
    setBusy(false);
    if (failed) setProblem(failed);
    else setChanged(false);
  }

  async function remove() {
    if (!onDelete) return;
    setBusy(true);
    const failed = await onDelete();
    setBusy(false);
    setConfirming(false);
    if (failed) setProblem(failed);
  }

  return (
    <form className="adm-form" onSubmit={submit} noValidate>
      {onBack && <button type="button" className="adm-back" onClick={() => { if (!changed || window.confirm("Leave without saving your changes?")) onBack(); }}><ArrowLeft size={18} /> Back to list</button>}
      {onBack && <h2>{heading}</h2>}
      {fields.map((field) => (
        <div className="adm-field" key={field.name}>
          {field.type !== "toggle" && (grouped.has(field.type)
            ? <span className="adm-label">{field.label}</span>
            : <label className="adm-label" htmlFor={`adm-${field.name}`}>{field.label}{field.required && <em> required</em>}</label>)}
          <FieldControl field={field} value={values[field.name]} upload={upload} onChange={(value) => { setChanged(true); setValues((current) => ({ ...current, [field.name]: value })); }} />
          {field.hint && <p className="adm-hint">{field.hint}</p>}
        </div>
      ))}
      <div className="adm-save">
        {problem && <p className="adm-problem" role="alert">{problem}</p>}
        <div className="adm-actions">
          <button className="adm-button adm-primary" type="submit" disabled={busy}><Save size={17} /> {busy ? "Saving…" : "Save"}</button>
          {onDelete && !confirming && <button type="button" className="adm-button adm-danger" onClick={() => setConfirming(true)} disabled={busy}><Trash2 size={17} /> Delete</button>}
        </div>
        {confirming && <div className="adm-confirm" role="alertdialog" aria-label="Confirm delete">
          <p>{deleteWarning ?? "Delete this permanently? This cannot be undone."}</p>
          <div className="adm-actions"><button type="button" className="adm-button adm-danger" onClick={() => void remove()} disabled={busy}>Yes, delete it</button><button type="button" className="adm-button" onClick={() => setConfirming(false)}>Keep it</button></div>
        </div>}
      </div>
    </form>
  );
}
