export type Row = Record<string, unknown>;

export type Option = { value: string; label: string; hint?: string };

export type Field = {
  name: string;
  label: string;
  hint?: string;
  required?: boolean;
  /** Save an empty value as null instead of an empty string. */
  nullable?: boolean;
} & (
  | { type: "text" | "url" | "longtext" | "datetime" | "date" | "number" | "toggle" | "lines" | "winners" | "sections" }
  | { type: "choice"; options: Option[] }
  | { type: "image"; presets?: Option[] }
);

export type Section = {
  id: string;
  label: string;
  /** Singular, used in "Add a giveaway". */
  noun: string;
  summary: string;
  notice?: string;
  table: "courses" | "market_posts" | "evidence" | "partners" | "giveaways";
  title: string;
  subtitle: string;
  image: string;
  order: { column: string; ascending: boolean };
  /** The record is given a web address made from its title when it is created. */
  slug?: boolean;
  touch?: boolean;
  fields: Field[];
  starter: Row;
};

export const giveawayStatuses: Option[] = [
  { value: "draft", label: "Hidden", hint: "Only you can see it" },
  { value: "upcoming", label: "Upcoming", hint: "Shown as coming soon" },
  { value: "live", label: "Open", hint: "People can enter now" },
  { value: "ended", label: "Ended", hint: "Entries closed, winners shown" },
];

const publishStatuses: Option[] = [
  { value: "draft", label: "Hidden", hint: "Only you can see it" },
  { value: "published", label: "Published", hint: "Shown on the website" },
];

const giveawayLogos: Option[] = [
  { value: "/partners/fundingpips.webp", label: "FundingPips" },
  { value: "/partners/legion-funding-banner.webp", label: "Legion Funding" },
  { value: "/partners/sure-leverage-funding.webp", label: "SLF" },
  { value: "/partners/fundedsquad-banner.webp", label: "FundedSquad" },
];

export const giveawaySection: Section = {
  id: "giveaways", label: "Giveaways", noun: "giveaway", table: "giveaways",
  summary: "Open, close and edit giveaways, and announce winners.",
  title: "title", subtitle: "prize", image: "logo_url", order: { column: "created_at", ascending: false }, slug: true, touch: true,
  starter: { title: "", sponsor: "", prize: "", description: "", logo_url: null, status: "draft", starts_at: null, ends_at: null, winners: [] },
  fields: [
    { name: "status", label: "Status", type: "choice", options: giveawayStatuses },
    { name: "title", label: "Name", type: "text", required: true, hint: "For example: FundingPips giveaway" },
    { name: "prize", label: "Prize", type: "text", required: true, hint: "For example: 3 × $5K Pro accounts" },
    { name: "sponsor", label: "Sponsor", type: "text" },
    { name: "description", label: "Short description", type: "longtext" },
    { name: "logo_url", label: "Sponsor logo", type: "image", nullable: true, presets: giveawayLogos, hint: "A wide banner works best." },
    { name: "starts_at", label: "Opening date and time", type: "datetime", nullable: true, hint: "Visitors see this date. The giveaway only opens when you set it to Open." },
    { name: "ends_at", label: "Closing date and time", type: "datetime", nullable: true, hint: "Entries stop by themselves at this time. Leave empty to close it yourself." },
    { name: "winners", label: "Winners", type: "winners", hint: "Shown publicly once the giveaway has ended." },
  ],
};

export const contentSections: Section[] = [
  {
    id: "courses", label: "Courses", noun: "course", table: "courses",
    summary: "Learning paths on the Academy page.",
    notice: "The Academy page shows its built-in courses until you publish one here. After that it shows only the courses you publish.",
    title: "title", subtitle: "description", image: "image_url", order: { column: "position", ascending: true }, slug: true, touch: true,
    starter: { title: "", description: "", level: "All levels", topics: [], image_url: null, status: "draft", featured: false, position: 1 },
    fields: [
      { name: "status", label: "Status", type: "choice", options: publishStatuses },
      { name: "title", label: "Title", type: "text", required: true },
      { name: "description", label: "Description", type: "longtext" },
      { name: "level", label: "Level", type: "text", hint: "For example: Beginner" },
      { name: "topics", label: "Topics", type: "lines", hint: "One topic per line." },
      { name: "image_url", label: "Image", type: "image", nullable: true },
      { name: "position", label: "Order on the page", type: "number" },
      { name: "featured", label: "Highlight this course", type: "toggle" },
    ],
  },
  {
    id: "articles", label: "Articles", noun: "article", table: "market_posts",
    summary: "Educational articles on the Market room page.",
    notice: "The Market room shows its built-in articles until you publish one here. After that it shows only the articles you publish.",
    title: "title", subtitle: "excerpt", image: "featured_image_url", order: { column: "created_at", ascending: false }, slug: true, touch: true,
    starter: { title: "", category: "Trading education", excerpt: "", content: [], featured_image_url: null, reading_time: "4 min read", status: "draft", featured: false },
    fields: [
      { name: "status", label: "Status", type: "choice", options: publishStatuses },
      { name: "title", label: "Title", type: "text", required: true },
      { name: "category", label: "Category", type: "text", required: true },
      { name: "excerpt", label: "Short summary", type: "longtext" },
      { name: "content", label: "Article", type: "sections" },
      { name: "featured_image_url", label: "Image", type: "image", nullable: true },
      { name: "reading_time", label: "Reading time", type: "text" },
      { name: "featured", label: "Highlight this article", type: "toggle" },
    ],
  },
  {
    id: "partners", label: "Partner records", noun: "partner", table: "partners",
    summary: "Partner names, codes and links kept for reference.",
    notice: "These records do not change the partner cards on the website. The cards, logos and links are built into the site.",
    title: "name", subtitle: "affiliate_url", image: "logo_url", order: { column: "created_at", ascending: false }, touch: true,
    starter: { name: "", category: "prop_firm", description: "", logo_url: null, affiliate_code: null, discount: null, affiliate_url: null, status: "draft", featured: false },
    fields: [
      { name: "status", label: "Status", type: "choice", options: [{ value: "draft", label: "Draft" }, { value: "active", label: "Active" }, { value: "paused", label: "Paused" }] },
      { name: "name", label: "Name", type: "text", required: true },
      { name: "category", label: "Type", type: "choice", options: [{ value: "prop_firm", label: "Prop firm" }, { value: "broker", label: "Broker" }] },
      { name: "description", label: "Description", type: "longtext" },
      { name: "affiliate_url", label: "Referral link", type: "url", nullable: true },
      { name: "affiliate_code", label: "Referral code", type: "text", nullable: true },
      { name: "discount", label: "Discount", type: "text", nullable: true },
      { name: "logo_url", label: "Logo", type: "image", nullable: true },
    ],
  },
  {
    id: "results", label: "Result records", noun: "result", table: "evidence",
    summary: "Certificates and payouts kept for reference.",
    notice: "These records do not change the “Proof, not promises” section. The certificates there are built into the site.",
    title: "title", subtitle: "category", image: "evidence_url", order: { column: "created_at", ascending: false },
    starter: { title: "", description: "", category: "Trader milestones", result_owner: "student", evidence_url: "", verification_reference: null, verified: false, published: false, achieved_at: null },
    fields: [
      { name: "title", label: "Title", type: "text", required: true },
      { name: "evidence_url", label: "Certificate image", type: "image", required: true },
      { name: "result_owner", label: "Whose result is it?", type: "choice", options: [{ value: "founder", label: "Founder" }, { value: "student", label: "Student" }, { value: "community", label: "Community" }] },
      { name: "category", label: "Category", type: "text", required: true },
      { name: "description", label: "Description", type: "longtext" },
      { name: "achieved_at", label: "Date achieved", type: "date", nullable: true },
      { name: "verification_reference", label: "Verification reference", type: "text", nullable: true },
      { name: "verified", label: "I have checked this is genuine", type: "toggle" },
      { name: "published", label: "Publish", type: "toggle" },
    ],
  },
];

export type SettingsSection = { id: string; key: string; label: string; summary: string; fields: Field[] };

export const settingsSections: SettingsSection[] = [
  {
    id: "mentor", key: "mentor_profile", label: "Mentor profile",
    summary: "The mentor section on the Home and About pages. Anything left empty uses the built-in text.",
    fields: [
      { name: "name", label: "Name", type: "text" },
      { name: "role", label: "Role", type: "text" },
      { name: "experience", label: "Experience", type: "text", hint: "For example: 4+ years" },
      { name: "portrait_url", label: "Photo", type: "image" },
      { name: "introduction", label: "Introduction", type: "longtext" },
      { name: "story", label: "Why KnightFX", type: "longtext" },
      { name: "philosophy", label: "Quote", type: "longtext" },
    ],
  },
  {
    id: "links", key: "social_links", label: "Community links",
    summary: "Where the Discord and Telegram buttons go. Anything left empty uses the built-in link.",
    fields: [
      { name: "discord", label: "Discord invite link", type: "url" },
      { name: "telegram", label: "Telegram link", type: "url" },
    ],
  },
];

export const text = (value: unknown) => (typeof value === "string" ? value : typeof value === "number" ? String(value) : "");

export const slugify = (value: string) =>
  value.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/-+$/, "");

export const hasPassed = (value: unknown) => Boolean(text(value)) && Date.parse(text(value)) <= Date.now();

/** Browser date inputs use local time without a zone; the database stores UTC. */
export function toLocalInput(value: unknown) {
  const date = new Date(text(value));
  if (!text(value) || Number.isNaN(date.getTime())) return "";
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

export function formatWhen(value: unknown) {
  const date = new Date(text(value));
  if (!text(value) || Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true });
}

/** The first problem in the form, or an empty string when it can be saved. */
export function findProblem(fields: Field[], values: Row) {
  for (const field of fields) {
    const value = values[field.name];
    if (field.required && !text(value).trim()) return `Fill in “${field.label}”.`;
    if ((field.type === "url" || field.type === "image") && text(value)) {
      const isPath = field.type === "image" && /^\/(?!\/)/.test(text(value));
      if (!isPath && !/^https?:\/\/\S+\.\S+$/i.test(text(value))) return `“${field.label}” must be a full link starting with https://`;
    }
    if (field.type === "number" && !Number.isInteger(value)) return `“${field.label}” must be a whole number.`;
  }
  const { status, starts_at: startsAt, ends_at: endsAt } = values;
  if (startsAt && endsAt && Date.parse(text(endsAt)) <= Date.parse(text(startsAt))) return "The closing date must be after the opening date.";
  if (status === "live" && hasPassed(endsAt)) return "The closing date has already passed. Change or clear it to open this giveaway.";
  return "";
}

/** Keep only the form's own fields, tidied for the database. */
export function toPayload(fields: Field[], values: Row): Row {
  return Object.fromEntries(fields.map((field) => {
    const value = values[field.name];
    if (field.type === "lines") return [field.name, (value as string[]).map((line) => line.trim()).filter(Boolean)];
    if (field.type === "winners") {
      return [field.name, (value as Row[]).map((winner) => ({ ...winner, name: text(winner.name).trim(), prize: text(winner.prize).trim() })).filter((winner) => winner.name)];
    }
    if (field.type === "sections") {
      return [field.name, (value as Row[]).map((part) => ({ ...part, heading: text(part.heading).trim(), body: text(part.body).trim() })).filter((part) => part.heading || part.body)];
    }
    if (field.type === "toggle" || field.type === "number") return [field.name, value];
    const trimmed = text(value).trim();
    return [field.name, trimmed || (field.nullable ? null : "")];
  }));
}

export function explainError(error: { code?: string; message: string }) {
  if (error.code === "23505") return "Something with this name already exists. Use a different name.";
  if (error.code === "42501" || error.code === "PGRST301") return "Your sign-in has expired or is not an admin account. Sign out and sign in again.";
  if (/fetch/i.test(error.message)) return "Could not reach the database. Check your internet connection and try again.";
  return error.message;
}
