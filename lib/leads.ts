export interface LeadMagnet {
  slug: string;
  title: string;
  vertical: "fashion";
  pitch: string;
  file: string;
  nurture: { subject: string; body: string }[];
}

/** Lead magnets (doc §3.2). PDFs live in /public/guides; nurture emails go out on days 0, 2 and 5. */
export const LEAD_MAGNETS: LeadMagnet[] = [
  {
    slug: "scent-wardrobe-field-guide",
    title: "Scent Wardrobe Field Guide",
    vertical: "fashion",
    pitch: "Two pages: how to build a 4-bottle rotation by season and occasion, plus the note families that actually last on skin.",
    file: "/guides/scent-wardrobe-field-guide.pdf",
    nurture: [
      { subject: "Your Scent Wardrobe Field Guide", body: "Here's your guide: {{download}}\n\nStart with page one: pick one fresh, one woody, one warm and one wild card. Don't buy anything new yet. Wear what you own for a week and note which one people mention." },
      { subject: "Why your fragrance disappears by lunch", body: "Top notes are built to leave. Citrus and aldehydes evaporate within 30 minutes. If a scent 'vanishes', you're usually smelling the base notes now, and noses adapt to those fast.\n\nTry this: spray once on the chest under a shirt, once on the back of the neck. Skip the wrist-rub." },
      { subject: "The 4-bottle rotation, in practice", body: "A week with a rotation: Monday fresh for the office, Wednesday woody, Friday warm for the evening, weekend wild card.\n\nNew field notes are on UltimatumRoom's fashion lab whenever you want them." },
    ],
  },
  {
    slug: "daily-wear-log-journal",
    title: "Daily Wear-Log Journal",
    vertical: "fashion",
    pitch: "A printable 2-page log for tracking outfits, scent, weather and compliments, so you learn what works for you in 30 days.",
    file: "/guides/daily-wear-log-journal.pdf",
    nurture: [
      { subject: "Your Daily Wear-Log Journal", body: "Here's your journal: {{download}}\n\nPrint two copies. Fill one line a day; it takes thirty seconds." },
      { subject: "Week one: what to look for", body: "After seven entries, circle any outfit you wore twice without thinking. Those are your real staples. Build around them before buying anything new." },
      { subject: "Turning 30 days of notes into a wardrobe", body: "Count compliments by item, not by outfit. The pieces that show up most are your signature. The pieces that never show up are candidates to sell or donate." },
    ],
  },
];
