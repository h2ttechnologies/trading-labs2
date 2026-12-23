import type { Metadata } from "next";
import { GiveawaySection } from "@/components/giveaway-section";
import { getPublicSiteContent } from "@/lib/public-content";

export const metadata: Metadata = {
  title: "Giveaway",
  description: "Enter the open KnightFX giveaway, see upcoming giveaways and meet previous winners.",
};

export default async function GiveawayPage() {
  const content = await getPublicSiteContent();
  return (
    <main id="main-content" className="home-page">
      <GiveawaySection giveaways={content?.giveaways ?? []} />
    </main>
  );
}
