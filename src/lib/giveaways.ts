export type GiveawayWinner = { name: string; prize: string };

export type Giveaway = {
  slug: string;
  title: string;
  sponsor: string;
  prize: string;
  description: string;
  logoUrl: string;
  status: "upcoming" | "live" | "ended";
  startsAt: string | null;
  endsAt: string | null;
  winners: GiveawayWinner[];
};

/** Shown only until supabase/migrations/202612230002_giveaways.sql has been run. */
export const starterGiveaways: Giveaway[] = [{
  slug: "fundingpips",
  title: "FundingPips giveaway",
  sponsor: "FundingPips",
  prize: "3 × $5K Pro accounts",
  description: "A chance to win with FundingPips and KnightFX. One entry per person.",
  logoUrl: "/partners/fundingpips.webp",
  status: "upcoming",
  startsAt: null,
  endsAt: null,
  winners: [],
}, {
  slug: "legion-funding",
  title: "Legion Funding giveaway",
  sponsor: "Legion Funding",
  prize: "5 × $2.5K 2-Step accounts",
  description: "A chance to win with Legion Funding and KnightFX. One entry per person.",
  logoUrl: "/partners/legion-funding-banner.webp",
  status: "upcoming",
  startsAt: null,
  endsAt: null,
  winners: [],
}, {
  slug: "slf",
  title: "Sure Leverage Funding giveaway",
  sponsor: "Sure Leverage Funding",
  prize: "5 × $5K 2-Step accounts",
  description: "A chance to win with Sure Leverage Funding and KnightFX. One entry per person.",
  logoUrl: "/partners/sure-leverage-funding.webp",
  status: "upcoming",
  startsAt: null,
  endsAt: null,
  winners: [],
}, {
  slug: "fundedsquad",
  title: "FundedSquad giveaway",
  sponsor: "FundedSquad",
  prize: "3 × $5K 2-Step accounts",
  description: "",
  logoUrl: "/partners/fundedsquad-banner.webp",
  status: "ended",
  startsAt: null,
  endsAt: null,
  winners: [{ name: "@poovedii", prize: "" }, { name: "@it_me_shinchan_19", prize: "" }, { name: "@_elbin___", prize: "" }],
}];

const text = (value: unknown) => typeof value === "string" ? value.trim() : "";

export function parseGiveaway(row: Record<string, unknown>, now: number): Giveaway {
  const endsAt = text(row.ends_at) || null;
  const finished = row.status === "ended" || (row.status === "live" && endsAt !== null && Date.parse(endsAt) <= now);
  return {
    slug: text(row.slug),
    title: text(row.title),
    sponsor: text(row.sponsor),
    prize: text(row.prize),
    description: text(row.description),
    logoUrl: text(row.logo_url),
    status: finished ? "ended" : row.status === "live" ? "live" : "upcoming",
    startsAt: text(row.starts_at) || null,
    endsAt,
    winners: (Array.isArray(row.winners) ? row.winners as Record<string, unknown>[] : [])
      .map((winner) => ({ name: text(winner?.name), prize: text(winner?.prize) }))
      .filter((winner) => winner.name),
  };
}

export const OPEN_GIVEAWAY_EVENT = "knightfx:open-giveaway";
