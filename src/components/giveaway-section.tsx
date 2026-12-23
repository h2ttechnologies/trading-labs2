import Image from "next/image";
import { CalendarClock, Trophy } from "lucide-react";
import { EnterGiveawayButton, GiveawayCountdown } from "@/components/giveaway-controls";
import { Reveal } from "@/components/reveal";
import { WinnersStage } from "@/components/winners-stage";
import type { Giveaway } from "@/lib/giveaways";
import "./giveaway-section.css";

const formatDate = (value: string) => new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

function GiveawayTicket({ giveaway }: { giveaway: Giveaway }) {
  const isOpen = giveaway.status === "live";
  return (
    <article className="gw-ticket-frame"><div className="gw-ticket">
      <div className="gw-ticket-art">
        {giveaway.logoUrl
          ? <>
            <Image className="gw-art-fill" src={giveaway.logoUrl} alt="" fill sizes="50vw" unoptimized />
            <Image src={giveaway.logoUrl} alt={giveaway.sponsor} fill sizes="(max-width: 860px) 100vw, 50vw" unoptimized />
          </>
          : <span>{giveaway.sponsor || giveaway.title}</span>}
      </div>
      <div className="gw-ticket-body">
        <span className={isOpen ? "gw-live" : "gw-live is-upcoming"}><i aria-hidden="true" />{isOpen ? "Open now" : "Upcoming"}</span>
        <h4>{giveaway.title}</h4>
        <p className="gw-prize">{giveaway.prize || "Prize to be announced"}</p>
        {giveaway.description && <p>{giveaway.description}</p>}
        {isOpen && giveaway.endsAt && <GiveawayCountdown endsAt={giveaway.endsAt} />}
        {isOpen
          ? <div className="gw-ticket-action"><EnterGiveawayButton slug={giveaway.slug} /><small>One entry per person</small></div>
          : <p className="gw-opens">{giveaway.startsAt ? `Entries open ${formatDate(giveaway.startsAt)}` : "Opening date to be announced"}</p>}
      </div>
    </div></article>
  );
}

export function GiveawaySection({ giveaways }: { giveaways: Giveaway[] }) {
  const open = giveaways.filter((item) => item.status === "live");
  const upcoming = giveaways.filter((item) => item.status === "upcoming")
    .sort((a, b) => (a.startsAt ?? "9999").localeCompare(b.startsAt ?? "9999"));
  const winners = giveaways.filter((item) => item.status === "ended" && item.winners.length > 0)
    .sort((a, b) => (b.endsAt ?? "").localeCompare(a.endsAt ?? ""));

  return (
    <section className="section gw-section" id="giveaway">
      <div className="page-width">
        <Reveal className="gw-heading" blur>
          <h2>One entry. <em>One fair shot.</em></h2>
          <p>See what is open, what is coming next and which traders have won before.</p>
        </Reveal>

        {open.length > 0 && <Reveal className="gw-tickets" delay={0.08}>{open.map((giveaway) => <GiveawayTicket giveaway={giveaway} key={giveaway.slug} />)}</Reveal>}

        <div className="gw-group">
          <h3 className="gw-group-title"><CalendarClock size={22} aria-hidden="true" />Upcoming giveaways</h3>
          {upcoming.length > 0
            ? <Reveal className="gw-tickets" delay={0.08}>{upcoming.map((giveaway) => <GiveawayTicket giveaway={giveaway} key={giveaway.slug} />)}</Reveal>
            : <p className="gw-empty">The next giveaway will be announced here.</p>}
        </div>

        <div className="gw-group">
          <Reveal className="gw-panel" delay={0.08}>
            <h3 className="gw-group-title"><Trophy size={22} aria-hidden="true" />Previous winners</h3>
            {winners.length > 0 ? <div className="gw-results">{winners.map((giveaway) => (
              <article className="gw-result" key={giveaway.slug}>
                <div className="gw-past">
                  {giveaway.logoUrl && <Image src={giveaway.logoUrl} alt="" width={176} height={88} unoptimized />}
                  <h4>{giveaway.title}</h4>
                  <p>{giveaway.prize}</p>
                  {giveaway.endsAt && <time dateTime={giveaway.endsAt}>{formatDate(giveaway.endsAt)}</time>}
                </div>
                <WinnersStage winners={giveaway.winners} label={`Winners of the ${giveaway.title}`} />
              </article>
            ))}</div> : <p className="gw-empty">Winners will be listed here after each draw.</p>}
          </Reveal>
        </div>
      </div>
    </section>
  );
}
