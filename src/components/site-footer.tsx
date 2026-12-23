import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { siteConfig } from "@/lib/content";
import { CopyrightNotice } from "@/components/copyright-notice";
import { BackToTop, FooterMotion } from "@/components/footer-motion";

const mottoWords = ["DISCIPLINE", "STRATEGY", "GROWTH", "RISK FIRST", "PROCESS OVER PROFIT"];
const wordmark = Array.from("KNIGHTFX");

function externalHref(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
}

function FooterLink({ label, href }: { label: string; href: string }) {
  if (!href) return <span className="footer-link-unavailable">{label}<small>Coming soon</small></span>;
  if (href.startsWith("/")) return <Link className="footer-link" href={href}><span>{label}</span><ArrowUpRight size={12} aria-hidden="true" /></Link>;
  const safeHref = externalHref(href);
  if (!safeHref) return <span className="footer-link-unavailable">{label}<small>Link not connected</small></span>;
  return <a className="footer-link" href={safeHref} target="_blank" rel="noreferrer"><span>{label}</span><ArrowUpRight size={12} aria-hidden="true" /></a>;
}

export function SiteFooter({ links = {} }: { links?: Record<string, string> }) {
  const communityLinks = {
    ...siteConfig.links,
    ...Object.fromEntries(Object.entries(links).filter(([, value]) => Boolean(value?.trim()))),
  };
  const linkColumns = [
    { title: "Explore", links: [["Home", "/"], ["About", "/about"], ["Mentorship", "/mentorship"], ["Partnerships", "/partnerships"], ["Community", "/community"], ["Giveaway", "/giveaway"], ["Academy", "/academy"], ["Market room", "/market-room"]] },
    { title: "Community", links: [["Discord", communityLinks.discord], ["Telegram", communityLinks.telegram]] },
    { title: "Partners", links: [["Prop firms", "/#partners"], ["Brokers", "/#partners"], ["Affiliate disclosure", "/affiliate-disclosure"]] },
    { title: "Mentorship", links: [["Contact for mentorship", "https://t.me/knightfx16"]] },
  ];
  return (
    <FooterMotion>
      <div className="footer-ticker" aria-hidden="true">
        <div className="footer-ticker-track">
          {[0, 1].map((copy) => (
            <span className="footer-ticker-group" key={copy}>
              {mottoWords.map((word) => <span key={word}>{word}<i>✦</i></span>)}
            </span>
          ))}
        </div>
      </div>
      <div className="footer-main page-width">
        <div className="footer-brand">
          <Link href="/#home" className="footer-logo">
            <Image src="/brand/logo.png" alt="KnightFX Trading Labs logo" width={96} height={96} />
            <span><strong>KNIGHTFX</strong><small>TRADING LABS</small></span>
          </Link>
          <p>A trading education brand focused on market understanding, strategic development, risk management and disciplined trading.</p>
          <span className="footer-motto">DISCIPLINE <i>•</i> STRATEGY <i>•</i> GROWTH</span>
        </div>
        <div className="footer-links-grid">
          {linkColumns.map((column, index) => (
            <div className="footer-column" key={column.title} style={{ "--stagger": index } as React.CSSProperties}>
              <h3>{column.title}</h3>
              {column.links.map(([label, href]) => <FooterLink key={label} label={label} href={href} />)}
            </div>
          ))}
        </div>
      </div>
      <div className="footer-wordmark page-width" aria-hidden="true">
        {wordmark.map((letter, index) => <span key={index} style={{ "--i": index } as React.CSSProperties}>{letter}</span>)}
      </div>
      <div className="footer-disclaimers page-width">
        <div>
          <span>RISK DISCLOSURE</span>
          <p>Trading financial instruments involves significant risk and may not be suitable for every individual. Content is for educational and informational purposes only, not financial or investment advice. Past performance does not guarantee future results.</p>
        </div>
        <div>
          <span>AFFILIATE DISCLOSURE</span>
          <p>Some links may be affiliate links. KnightFX Trading Labs may receive compensation when users register or purchase through them. Partner relationships do not guarantee trading performance.</p>
        </div>
      </div>
      <div className="footer-bottom page-width">
        <CopyrightNotice />
        <div>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms &amp; Conditions</Link>
          <Link href="/risk-disclosure">Disclaimer</Link>
          <Link href="/affiliate-disclosure">Affiliate disclosure</Link>
        </div>
        <BackToTop />
      </div>
    </FooterMotion>
  );
}
