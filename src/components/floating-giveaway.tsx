"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Gift } from "lucide-react";

export function FloatingGiveaway({ isOpen }: { isOpen: boolean }) {
  if (usePathname() === "/giveaway") return null;
  return (
    <Link className="giveaway-trigger" href="/giveaway">
      <Gift size={16} aria-hidden="true" /><span>{isOpen ? "Enter giveaway" : "Upcoming giveaway"}</span><ArrowUpRight size={13} aria-hidden="true" />
    </Link>
  );
}
