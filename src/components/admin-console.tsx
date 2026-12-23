"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { ArrowUpRight, AtSign, BookOpen, Check, Eye, EyeOff, FileText, Gift, Handshake, Inbox, LogOut, Pencil, Plus, RefreshCw, Trophy, UserRound, Users } from "lucide-react";
import { AdminEntries } from "@/components/admin-entries";
import { AdminForm, type UploadImage } from "@/components/admin-form";
import { contentSections, explainError, formatWhen, giveawaySection, giveawayStatuses, hasPassed, settingsSections, slugify, text, type Row, type Section, type SettingsSection } from "@/lib/admin-schema";
import { getSupabasePublicConfig } from "@/lib/supabase-config";

const PAGE = 1000;

const navigation = [
  { group: "Giveaways", items: [{ id: "giveaways", label: "Giveaways", icon: Gift }, { id: "entries", label: "Entries", icon: Users }] },
  { group: "Inbox", items: [{ id: "messages", label: "Messages", icon: Inbox }] },
  { group: "Website", items: [{ id: "mentor", label: "Mentor profile", icon: UserRound }, { id: "links", label: "Community links", icon: AtSign }, { id: "courses", label: "Courses", icon: BookOpen }, { id: "articles", label: "Articles", icon: FileText }] },
  { group: "Records only", items: [{ id: "partners", label: "Partner records", icon: Handshake }, { id: "results", label: "Result records", icon: Trophy }] },
];

/** Reads every row, in pages, because the database returns at most 1,000 at a time. */
async function fetchAll(supabase: SupabaseClient, table: string, column: string, ascending: boolean) {
  const rows: Row[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase.from(table).select("*").order(column, { ascending }).order("id").range(from, from + PAGE - 1);
    if (error) return { rows, error };
    rows.push(...(data as Row[]));
    if (data.length < PAGE) return { rows, error: null };
  }
}

function useRows(supabase: SupabaseClient, table: string, column: string, ascending: boolean) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState("");
  const reload = useCallback(async () => {
    const result = await fetchAll(supabase, table, column, ascending);
    setError(result.error ? explainError(result.error) : "");
    setRows(result.rows);
  }, [supabase, table, column, ascending]);
  useEffect(() => {
    let active = true;
    void fetchAll(supabase, table, column, ascending).then((result) => {
      if (!active) return;
      setError(result.error ? explainError(result.error) : "");
      setRows(result.rows);
    });
    return () => { active = false; };
  }, [supabase, table, column, ascending]);
  return { rows, error, reload };
}

function PageHead({ title, summary, children }: { title: string; summary: string; children?: React.ReactNode }) {
  return <div className="adm-head"><div><h1>{title}</h1><p>{summary}</p></div>{children && <div className="adm-actions">{children}</div>}</div>;
}

const Loading = () => <div className="adm-empty" role="status"><RefreshCw className="adm-spin" size={18} /> Loading…</div>;

function RefreshButton({ onRefresh }: { onRefresh: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  return <button type="button" className="adm-button" disabled={busy} onClick={async () => { setBusy(true); await onRefresh(); setBusy(false); }}><RefreshCw size={17} className={busy ? "adm-spin" : ""} /> Refresh</button>;
}

function recordStatus(section: Section, row: Row) {
  if (section.id === "giveaways") {
    const closed = row.status === "live" && hasPassed(row.ends_at);
    const status = closed ? "ended" : text(row.status);
    return { key: status, label: giveawayStatuses.find((option) => option.value === status)?.label ?? status };
  }
  if (section.id === "results") return row.published && row.verified ? { key: "live", label: "Published" } : { key: "draft", label: "Not published" };
  const status = text(row.status);
  return status === "published" || status === "active" ? { key: "live", label: status === "active" ? "Active" : "Published" } : { key: "draft", label: status === "paused" ? "Paused" : status === "draft" ? "Hidden" : status };
}

function RecordSection({ supabase, section, upload, notify, onEntries }: { supabase: SupabaseClient; section: Section; upload: UploadImage; notify: (message: string) => void; onEntries: (slug: string) => void }) {
  const { rows, error, reload } = useRows(supabase, section.table, section.order.column, section.order.ascending);
  const isGiveaway = section.id === "giveaways";
  const [editing, setEditing] = useState<Row | "new" | null>(null);
  const [counts, setCounts] = useState<Record<string, number | null>>({});
  const [closing, setClosing] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!isGiveaway || !rows) return;
    let active = true;
    void Promise.all(rows.map(async (row) => {
      const { count, error: failure } = await supabase.from("giveaway_entries").select("id", { count: "exact", head: true }).eq("giveaway_slug", text(row.slug));
      return [text(row.slug), failure ? null : count] as const;
    })).then((pairs) => { if (active) setCounts(Object.fromEntries(pairs)); });
    return () => { active = false; };
  }, [supabase, rows, isGiveaway]);

  const open = (next: Row | "new" | null) => { setEditing(next); window.scrollTo({ top: 0, behavior: "instant" }); };

  async function save(payload: Row) {
    const existing = editing !== "new" && editing ? editing : null;
    const record: Row = { ...payload };
    if (section.id === "courses" && (!existing || existing.position !== payload.position)) record.number = String(payload.position).padStart(2, "0");
    if (section.id === "articles" && payload.status === "published" && !existing?.published_at) record.published_at = new Date().toISOString();
    if (existing) {
      if (section.touch) record.updated_at = new Date().toISOString();
      const { data, error: failure } = await supabase.from(section.table).update(record).eq("id", existing.id).select("id");
      if (failure) return explainError(failure);
      if (!data.length) return "Nothing was saved. This may have been deleted, or your sign-in has expired.";
    } else {
      if (section.slug) {
        record.slug = slugify(text(payload[section.title]));
        if (text(record.slug).length < 2) return "Use a name with at least two English letters or numbers.";
      }
      const { error: failure } = await supabase.from(section.table).insert(record);
      if (failure) return explainError(failure);
    }
    await reload();
    open(null);
    notify("Saved. The website can take a few minutes to update.");
  }

  async function remove(row: Row) {
    const { data, error: failure } = await supabase.from(section.table).delete().eq("id", row.id).select("id");
    if (failure) return explainError(failure);
    if (!data.length) return "Nothing was deleted. Your sign-in may have expired.";
    await reload();
    open(null);
    notify("Deleted.");
  }

  async function setStatus(row: Row, status: string) {
    if (status === "live" && hasPassed(row.ends_at)) { open(row); notify("The closing date has passed. Change or clear it, then set the giveaway to Open."); return; }
    setBusy(true);
    const { data, error: failure } = await supabase.from("giveaways").update({ status, updated_at: new Date().toISOString() }).eq("id", row.id).select("id");
    setBusy(false); setClosing("");
    if (failure || !data?.length) { notify(failure ? explainError(failure) : "Nothing was changed. Your sign-in may have expired."); return; }
    notify(status === "live" ? `${text(row.title)} is open. The website can take a few minutes to update.` : `${text(row.title)} is closed. No new entries are accepted.`);
    await reload();
  }

  if (editing) {
    const existing = editing === "new" ? null : editing;
    const nextPosition = Math.max(0, ...(rows ?? []).map((row) => Number(row.position) || 0)) + 1;
    const initial = existing ?? { ...section.starter, ...(section.id === "courses" ? { position: nextPosition } : {}) };
    const entered = existing ? counts[text(existing.slug)] ?? 0 : 0;
    return <AdminForm key={text(existing?.id) || "new"} heading={existing ? `Edit ${text(existing[section.title])}` : `Add a ${section.noun}`.replace("a a", "an a")} fields={section.fields} initial={initial} upload={upload} onSave={save} onBack={() => open(null)}
      onDelete={existing ? () => remove(existing) : undefined}
      deleteWarning={isGiveaway ? `Delete this giveaway permanently? ${entered ? `Its ${entered} ${entered === 1 ? "entry stays" : "entries stay"} in the Entries list. ` : ""}To just take it off the website, set it to Hidden instead.` : undefined} />;
  }

  return (
    <>
      <PageHead title={section.label} summary={section.summary}><RefreshButton onRefresh={reload} /><button type="button" className="adm-button adm-primary" onClick={() => open("new")}><Plus size={17} /> Add {section.noun}</button></PageHead>
      {section.notice && <p className="adm-notice">{section.notice}</p>}
      {error && <p className="adm-problem" role="alert">{error}</p>}
      {!rows ? <Loading /> : rows.length === 0 ? !error && <div className="adm-empty">Nothing here yet.</div> : (
        <ul className="adm-cards">{rows.map((row) => {
          const status = recordStatus(section, row);
          const id = text(row.id);
          const count = counts[text(row.slug)];
          return (
            <li key={id} className="adm-card">
              <div className="adm-card-image">{text(row[section.image]) ? <Image src={text(row[section.image])} alt="" fill sizes="180px" unoptimized /> : <span aria-hidden="true">{text(row[section.title]).slice(0, 1).toUpperCase()}</span>}</div>
              <div className="adm-card-body">
                <span className={`adm-status is-${status.key}`}>{status.label}</span>
                <h2>{text(row[section.title]) || "Untitled"}</h2>
                {text(row[section.subtitle]) && <p>{text(row[section.subtitle])}</p>}
                {isGiveaway && status.key === "live" && <p className="adm-muted">{row.ends_at ? `Closes ${formatWhen(row.ends_at)}` : "No closing date set"}</p>}
                {isGiveaway && status.key === "upcoming" && Boolean(row.starts_at) && <p className="adm-muted">Opening date shown: {formatWhen(row.starts_at)}</p>}
              </div>
              <div className="adm-actions adm-card-actions">
                {closing === id ? <><span className="adm-ask">Stop taking entries?</span><button type="button" className="adm-button adm-danger" disabled={busy} onClick={() => void setStatus(row, "ended")}>Yes, close it</button><button type="button" className="adm-button" onClick={() => setClosing("")}>Keep it open</button></> : <>
                  {isGiveaway && status.key === "live" && <button type="button" className="adm-button" onClick={() => setClosing(id)}>Close entries</button>}
                  {isGiveaway && (status.key === "upcoming" || status.key === "draft") && <button type="button" className="adm-button adm-primary" disabled={busy} onClick={() => void setStatus(row, "live")}>Open entries</button>}
                  {isGiveaway && <button type="button" className="adm-button" onClick={() => onEntries(text(row.slug))}><Users size={17} /> Entries{typeof count === "number" ? ` (${count})` : ""}</button>}
                  <button type="button" className="adm-button" onClick={() => open(row)}><Pencil size={16} /> Edit</button>
                </>}
              </div>
            </li>
          );
        })}</ul>
      )}
    </>
  );
}

function EntriesSection({ supabase, slug, onSlug }: { supabase: SupabaseClient; slug: string; onSlug: (slug: string) => void }) {
  const entries = useRows(supabase, "giveaway_entries", "created_at", false);
  const giveaways = useRows(supabase, "giveaways", "created_at", false);
  const titles = Object.fromEntries((giveaways.rows ?? []).map((row) => [text(row.slug), text(row.title)]));
  return (
    <>
      <PageHead title="Entries" summary="Everyone who has entered a giveaway. Only admins can see this."><RefreshButton onRefresh={entries.reload} /></PageHead>
      {entries.error && <p className="adm-problem" role="alert">{entries.error}</p>}
      {entries.error ? null : entries.rows ? <AdminEntries entries={entries.rows} titles={titles} slug={slug} onSlug={onSlug} /> : <Loading />}
    </>
  );
}

function MessagesSection({ supabase, notify }: { supabase: SupabaseClient; notify: (message: string) => void }) {
  const { rows, error, reload } = useRows(supabase, "contact_submissions", "created_at", false);
  async function mark(row: Row) {
    const { error: failure } = await supabase.from("contact_submissions").update({ read_at: row.read_at ? null : new Date().toISOString() }).eq("id", row.id);
    if (failure) notify(explainError(failure));
    else await reload();
  }
  const unread = rows?.filter((row) => !row.read_at).length ?? 0;
  return (
    <>
      <PageHead title="Messages" summary={unread ? `${unread} unread` : "Messages people have sent you through the website."}><RefreshButton onRefresh={reload} /></PageHead>
      {error && <p className="adm-problem" role="alert">{error}</p>}
      {!rows ? <Loading /> : rows.length === 0 ? !error && <div className="adm-empty">No messages yet.</div> : <ul className="adm-messages">{rows.map((row) => (
        <li key={text(row.id)} data-unread={!row.read_at}>
          <div className="adm-message-head"><h2>{text(row.subject)}</h2><time>{formatWhen(row.created_at)}</time></div>
          <p className="adm-muted">{text(row.name)} · {text(row.email)}</p>
          <p className="adm-message-text">{text(row.message)}</p>
          <div className="adm-actions"><a className="adm-button" href={`mailto:${encodeURIComponent(text(row.email))}?subject=${encodeURIComponent(`Re: ${text(row.subject)}`)}`}>Reply by email</a><button type="button" className="adm-button" onClick={() => void mark(row)}><Check size={17} /> {row.read_at ? "Mark as unread" : "Mark as read"}</button></div>
        </li>
      ))}</ul>}
    </>
  );
}

function SettingsForm({ supabase, section, upload, notify }: { supabase: SupabaseClient; section: SettingsSection; upload: UploadImage; notify: (message: string) => void }) {
  const [value, setValue] = useState<Row | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    void supabase.from("site_settings").select("value").eq("key", section.key).maybeSingle().then(({ data, error: failure }) => {
      if (!active) return;
      if (failure) setError(explainError(failure));
      else setValue((data?.value ?? {}) as Row);
    });
    return () => { active = false; };
  }, [supabase, section.key]);

  async function save(payload: Row) {
    const merged = { ...value, ...payload };
    const { error: failure } = await supabase.from("site_settings").upsert({ key: section.key, value: merged, public: true, updated_at: new Date().toISOString() });
    if (failure) return explainError(failure);
    setValue(merged);
    notify("Saved. The website can take a few minutes to update.");
  }

  return (
    <>
      <PageHead title={section.label} summary={section.summary} />
      {error ? <p className="adm-problem" role="alert">{error}</p> : value ? <AdminForm heading={section.label} fields={section.fields} initial={value} onSave={save} upload={upload} /> : <Loading />}
    </>
  );
}

function SignIn({ supabase, message, onSignedIn }: { supabase: SupabaseClient; message: string; onSignedIn: (email: string) => void }) {
  const [problem, setProblem] = useState(message);
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    setBusy(true); setProblem("");
    const { data, error } = await supabase.auth.signInWithPassword({ email: String(values.get("email")).trim(), password: String(values.get("password")) });
    if (error) {
      setProblem(error.code === "email_not_confirmed" ? "This account’s email is not confirmed. In Supabase, open Authentication > Users and confirm it."
        : error.code === "invalid_credentials" ? "The email or password is wrong. Use the website’s own admin account. Your Supabase or Gmail password does not work here."
          : error.status === 429 ? "Too many attempts. Wait a few minutes and try again."
            : explainError(error));
    } else if (data.user?.app_metadata?.role !== "admin") {
      await supabase.auth.signOut();
      setProblem("The password is right, but this account is not an admin.");
    } else onSignedIn(data.user.email ?? "Administrator");
    setBusy(false);
  }

  return (
    <div className="adm-signin">
      <Image src="/brand/logo.png" alt="KnightFX" width={72} height={72} />
      <h1>Admin sign in</h1>
      <form onSubmit={submit}>
        <div className="adm-field"><label className="adm-label" htmlFor="adm-email">Email</label><input id="adm-email" name="email" type="email" autoComplete="username" required /></div>
        <div className="adm-field"><label className="adm-label" htmlFor="adm-password">Password</label>
          <div className="adm-password"><input id="adm-password" name="password" type={visible ? "text" : "password"} autoComplete="current-password" required /><button type="button" className="adm-icon" onClick={() => setVisible(!visible)} aria-label={visible ? "Hide password" : "Show password"}>{visible ? <EyeOff size={19} /> : <Eye size={19} />}</button></div>
        </div>
        {problem && <p className="adm-problem" role="alert">{problem}</p>}
        <button className="adm-button adm-primary" type="submit" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
      </form>
      <Link href="/">Back to website</Link>
    </div>
  );
}

function Workspace({ supabase, email, onSignOut }: { supabase: SupabaseClient; email: string; onSignOut: () => void }) {
  const [view, setView] = useState("giveaways");
  const [visit, setVisit] = useState(0);
  const [entrySlug, setEntrySlug] = useState("");
  const [notice, setNotice] = useState<{ message: string } | null>(null);
  // A new object each time, so repeating the same message restarts its timer.
  const notify = useCallback((message: string) => setNotice({ message }), []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 6000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const go = (next: string, slug = "") => { setView(next); setEntrySlug(slug); setVisit((count) => count + 1); window.scrollTo({ top: 0, behavior: "instant" }); };

  const upload: UploadImage = useCallback(async (file) => {
    if (!file.type.startsWith("image/")) return { error: "Choose an image file." };
    if (file.size > 12 * 1024 * 1024) return { error: "Choose an image under 12 MB." };
    const path = `uploads/${Date.now()}-${file.name.toLowerCase().replace(/[^a-z0-9._-]+/g, "-")}`;
    const { error } = await supabase.storage.from("site-assets").upload(path, file, { upsert: false, contentType: file.type });
    if (error) return { error: `The image could not be uploaded: ${error.message}` };
    return { url: supabase.storage.from("site-assets").getPublicUrl(path).data.publicUrl };
  }, [supabase]);

  const section = view === "giveaways" ? giveawaySection : contentSections.find((item) => item.id === view);
  const settings = settingsSections.find((item) => item.id === view);

  return (
    <div className="adm-layout">
      <aside className="adm-side">
        <div className="adm-brand"><Image src="/brand/logo.png" alt="" width={44} height={44} /><strong>KnightFX Admin</strong></div>
        <nav aria-label="Admin sections">{navigation.map(({ group, items }) => (
          <div key={group}><span>{group}</span>{items.map(({ id, label, icon: Icon }) => <button type="button" key={id} aria-current={view === id ? "page" : undefined} onClick={() => go(id)}><Icon size={18} />{label}</button>)}</div>
        ))}</nav>
        <div className="adm-account"><small>{email}</small><Link href="/" target="_blank">View website <ArrowUpRight size={15} /></Link><button type="button" onClick={onSignOut}><LogOut size={16} /> Sign out</button></div>
      </aside>
      <section className="adm-main" key={`${view}-${visit}`}>
        {section && <RecordSection supabase={supabase} section={section} upload={upload} notify={notify} onEntries={(slug) => go("entries", slug)} />}
        {settings && <SettingsForm supabase={supabase} section={settings} upload={upload} notify={notify} />}
        {view === "entries" && <EntriesSection supabase={supabase} slug={entrySlug} onSlug={setEntrySlug} />}
        {view === "messages" && <MessagesSection supabase={supabase} notify={notify} />}
      </section>
      <div className="adm-toast" role="status" data-show={Boolean(notice)}>{notice?.message}</div>
    </div>
  );
}

export function AdminConsole() {
  const config = getSupabasePublicConfig();
  const url = config?.url;
  const key = config?.key;
  const supabase = useMemo(() => url && key ? createBrowserClient(url, key) as SupabaseClient : null, [url, key]);
  const [email, setEmail] = useState("");
  const [checking, setChecking] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    void supabase.auth.getSession().then(async ({ data }) => {
      const user = data.session?.user;
      const isAdmin = user?.app_metadata?.role === "admin";
      if (user && !isAdmin) await supabase.auth.signOut();
      if (!active) return;
      if (isAdmin) setEmail(user?.email ?? "Administrator");
      else if (user) setMessage("This account is not an admin.");
      setChecking(false);
    });
    return () => { active = false; };
  }, [supabase]);

  return (
    <main id="main-content" className="admin-page">
      {!supabase ? <div className="adm-signin"><h1>Admin is not connected</h1><p>Add the Supabase project URL and public key to the site’s environment settings.</p><Link href="/">Back to website</Link></div>
        : checking ? <Loading />
          : email ? <Workspace supabase={supabase} email={email} onSignOut={async () => { await supabase.auth.signOut(); setMessage(""); setEmail(""); }} />
            : <SignIn supabase={supabase} message={message} onSignedIn={setEmail} />}
    </main>
  );
}
