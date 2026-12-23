"use client";

import { useMemo, useState } from "react";
import { Check, Copy, Download, Search } from "lucide-react";
import { formatWhen, text, type Row } from "@/lib/admin-schema";

// Entry text comes from the public, so never let a spreadsheet run it as a formula.
const cell = (value: string) => `"${(/^[=+\-@\t\r]/.test(value) ? `'${value}` : value).replace(/"/g, '""')}"`;

const phoneText = (row: Row) => {
  const code = text(row.country_code);
  const phone = text(row.phone);
  return code && phone.startsWith(code) ? `${code} ${phone.slice(code.length)}` : phone;
};

export function AdminEntries({ entries, titles, slug, onSlug }: { entries: Row[]; titles: Record<string, string>; slug: string; onSlug: (slug: string) => void }) {
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState("");
  const title = (value: unknown) => titles[text(value)] ?? (value === "community" || !value ? "Earlier giveaway" : text(value));
  const slugs = useMemo(() => [...new Set([...entries.map((row) => text(row.giveaway_slug) || "community"), ...(slug ? [slug] : [])])], [entries, slug]);
  const shown = useMemo(() => {
    const needle = query.trim().toLowerCase().replace(/^@/, "");
    const digits = /^[+\d\s()-]+$/.test(needle) ? needle.replace(/\D/g, "") : "";
    return entries.filter((row) => (!slug || (text(row.giveaway_slug) || "community") === slug)
      && (!needle || [row.name, row.email, row.instagram_handle].some((value) => text(value).toLowerCase().includes(needle)) || (digits && text(row.phone).includes(digits))));
  }, [entries, query, slug]);

  function download() {
    const header = ["Giveaway", "Name", "Email", "Phone", "Country", "Instagram", "Entered", "Consent"];
    const lines = shown.map((row) => [title(row.giveaway_slug), text(row.name), text(row.email), phoneText(row).replace(/^(\+\d+)/, "($1)"), text(row.country_iso), text(row.instagram_handle), formatWhen(row.created_at), row.consent_given ? "Yes" : "No"]);
    // The byte order mark makes Excel read names in every language correctly.
    const blob = new Blob(["\uFEFF" + [header, ...lines].map((line) => line.map(cell).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `${slug || "all-giveaways"}-entries-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  async function copy(id: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(id);
      window.setTimeout(() => setCopied((current) => current === id ? "" : current), 1500);
    } catch {
      // The text can still be selected by hand.
    }
  }

  return (
    <>
      <div className="adm-toolbar">
        <label className="adm-search"><Search size={18} aria-hidden="true" /><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name, email, phone or Instagram" aria-label="Search entries" /></label>
        <select value={slug} onChange={(event) => onSlug(event.target.value)} aria-label="Show entries for">
          <option value="">All giveaways</option>
          {slugs.map((value) => <option key={value} value={value}>{title(value)}</option>)}
        </select>
        <button type="button" className="adm-button" onClick={download} disabled={!shown.length}><Download size={17} /> Download for Excel</button>
      </div>
      <p className="adm-count" role="status">{shown.length} {shown.length === 1 ? "entry" : "entries"}{shown.length !== entries.length && ` of ${entries.length}`}</p>
      {shown.length === 0 ? <div className="adm-empty">{entries.length ? "No entries match your search." : "No entries yet. They appear here as soon as someone enters."}</div> : (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead><tr><th scope="col">Name</th><th scope="col">Email</th><th scope="col">Phone</th><th scope="col">Instagram</th><th scope="col">Giveaway</th><th scope="col">Entered</th></tr></thead>
            <tbody>{shown.map((row) => {
              const id = text(row.id);
              return (
                <tr key={id}>
                  <td data-label="Name"><strong>{text(row.name)}</strong></td>
                  <td data-label="Email"><button type="button" className="adm-copy" onClick={() => void copy(`${id}e`, text(row.email))} aria-label={`Copy ${text(row.email)}`}>{text(row.email)}{copied === `${id}e` ? <Check size={15} /> : <Copy size={15} />}</button></td>
                  <td data-label="Phone"><button type="button" className="adm-copy" onClick={() => void copy(`${id}p`, text(row.phone))} aria-label={`Copy ${text(row.phone)}`}>{phoneText(row)}{copied === `${id}p` ? <Check size={15} /> : <Copy size={15} />}</button></td>
                  <td data-label="Instagram"><a href={`https://www.instagram.com/${encodeURIComponent(text(row.instagram_handle))}/`} target="_blank" rel="noopener noreferrer">@{text(row.instagram_handle)}</a></td>
                  <td data-label="Giveaway">{title(row.giveaway_slug)}</td>
                  <td data-label="Entered">{formatWhen(row.created_at)}</td>
                </tr>
              );
            })}</tbody>
          </table>
        </div>
      )}
    </>
  );
}
