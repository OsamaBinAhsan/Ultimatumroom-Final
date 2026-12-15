/* Starter editorial content. Reviews are marked as samples (fictional products) and
   should be replaced before launch; recipes, fashion, blogs and platform news are real, evergreen copy. */

export interface SamplePost {
  vertical: "reviews" | "fashion" | "recipes" | "news" | "blogs";
  slug: string; title: string; excerpt: string; bluf: [string, string, string];
  body: string; meta: Record<string, unknown>; ageHours: number;
}

const SAMPLE_NOTE = "> **Sample review.** This product is fictional and ships with the site as an example of the review layout. Replace it from Admin → Content before launch.\n\n";

export const SAMPLE_POSTS: SamplePost[] = [
  /* ------------------------------------------------------------------ REVIEWS */
  {
    vertical: "reviews", slug: "halcyon-k75-wireless-keyboard-review", ageHours: 30,
    title: "Halcyon K75 Wireless Keyboard Review: Quiet, Dense, Slightly Overpriced",
    excerpt: "A gasket-mounted 75% board with a 2.4 GHz dongle that held 1 ms polling for a month. Great typing feel, mediocre software.",
    bluf: ["Best-in-class typing sound for the size; the gasket mount actually works.", "Battery lasted 31 days with the backlight off, 6 days with it on.", "Buy it on sale. At full price the companion app is the weak link."],
    meta: {
      productName: "Halcyon K75", category: "Peripherals", rating: 4.2, testedDays: 30,
      verdict: "The nicest-sounding 75% board we've tested this year, held back by clumsy remapping software.",
      pros: ["Deep, even keystroke sound out of the box", "Stable 1 ms wireless polling", "Hot-swap sockets accept 3- and 5-pin switches", "Month-long battery with lighting off"],
      cons: ["Companion app needs an account to remap", "Knob only controls volume without the app", "Heavier than it looks at 1.6 kg"],
      baselineName: "Typical 75% wireless board",
      specs: [
        { label: "Battery (backlight off)", ours: 31, theirs: 18, unit: "days", higherIsBetter: true },
        { label: "Wireless latency", ours: 1.1, theirs: 2.4, unit: "ms", higherIsBetter: false },
        { label: "Weight", ours: 1.6, theirs: 1.1, unit: "kg", higherIsBetter: false },
        { label: "Sound level", ours: 41, theirs: 48, unit: "dB", higherIsBetter: false },
      ],
      buyBox: { retailer: "Example Store", priceLabel: "$169", affiliateUrl: "https://example.com/halcyon-k75", promoCode: "ROOM10", sponsored: false },
    },
    body: SAMPLE_NOTE + `## How we tested

We used the K75 as the only keyboard on two desks for 30 days: one for writing, one for the arcade. Latency was measured with a photodiode rig against a wired reference, 500 presses per mode. Battery was run down twice, once with lighting off and once at 50% brightness.

## Typing feel and sound

The K75 uses a gasket mount: the plate floats on silicone strips instead of being screwed to the case. In practice that means a softer bottom-out and a lower, rounder sound. Our sound meter read **41 dB** at 30 cm during a typing test, against 48 dB for the average board in its class. If you share a room, that difference is real.

## Wireless performance

On the 2.4 GHz dongle the K75 held a **1.1 ms** average with no dropped inputs over 500 presses. Bluetooth is fine for a tablet but too slow for games, as usual.

## Software

This is the weak spot. Remapping and macro layers live in a desktop app that asks you to create an account first. Once set, layouts are stored on the board, so you can uninstall the app afterwards.

## Who should buy it

Writers and gamers who want a quiet, solid board and will set it up once. If you remap often, pick something with web-based configuration instead.`,
  },
  {
    vertical: "reviews", slug: "orbit-air-fryer-xl-review", ageHours: 80,
    title: "Orbit Air Fryer XL Review: Fast, Even, and Easy to Clean",
    excerpt: "Thirty days of fries, wings and reheated pizza. The dual-fan Orbit browns more evenly than most 6-litre baskets.",
    bluf: ["Most even browning we've measured in a basket air fryer.", "Basket and crisper plate survive the dishwasher without flaking.", "Loud on max fan; skip it if your kitchen is open-plan and quiet matters."],
    meta: {
      productName: "Orbit Air Fryer XL", category: "Kitchen", rating: 4.5, testedDays: 30,
      verdict: "Our pick for families: big basket, even heat, and a non-stick coating that held up.",
      pros: ["Two fans give even colour edge to centre", "Preheats in under 3 minutes", "Dishwasher-safe basket held up for a month"],
      cons: ["62 dB on the max fan setting", "Touch panel is hard to read in bright light"],
      baselineName: "Typical 6 L basket fryer",
      specs: [
        { label: "Preheat to 200°C", ours: 2.6, theirs: 4.1, unit: "min", higherIsBetter: false },
        { label: "Browning variance", ours: 8, theirs: 21, unit: "%", higherIsBetter: false },
        { label: "Basket capacity", ours: 7.2, theirs: 6, unit: "L", higherIsBetter: true },
        { label: "Noise (max fan)", ours: 62, theirs: 57, unit: "dB", higherIsBetter: false },
      ],
      buyBox: { retailer: "Example Store", priceLabel: "$129", affiliateUrl: "https://example.com/orbit-xl", sponsored: true },
    },
    body: SAMPLE_NOTE + `## How we tested

Every test cooked the same frozen fries, chicken wings and a slice of day-old pizza. We photographed each batch under fixed light and measured colour variance across the basket, centre to edge.

## Results

The two-fan design pays off. Browning variance was **8%** against 21% for a typical single-fan basket, which means fewer pale fries in the middle. Preheating to 200°C took 2 minutes 36 seconds.

## Living with it

The 7.2-litre basket fits a whole chicken thigh tray for four. The basket and crisper plate went through the dishwasher daily without flaking. The downside is noise: at max fan it reached 62 dB, which you'll notice in an open-plan room.

## Verdict

If you cook for more than two, the Orbit XL is an easy recommendation. Couples with small kitchens can save money with a smaller single-fan model.`,
  },

  /* ------------------------------------------------------------------ FASHION */
  {
    vertical: "fashion", slug: "how-fragrance-notes-evaporate", ageHours: 20,
    title: "Top, Heart, Base: How a Fragrance Actually Evaporates on Skin",
    excerpt: "The scent pyramid is chemistry, not marketing. Here's what evaporates when, which molecules do the work, and how to wear it.",
    bluf: ["Top notes are small, volatile molecules and are mostly gone within 30 minutes.", "Heart notes carry the character for 1–4 hours; base notes anchor it for 4–12.", "Judge a fragrance after an hour on skin, never from the first spray on paper."],
    meta: {
      category: "Fragrance Chemistry", season: "All season", pillar: true, leadMagnet: "scent-wardrobe-field-guide",
      styleGrid: [
        { name: "Bergamot fresh", brand: "Citrus family", note: "Bright opener; pairs with linen and white tees.", priceLabel: "Entry", url: "", swatch: "#e5c158" },
        { name: "Iris and violet", brand: "Powdery floral", note: "Soft heart notes that read clean, not sweet.", priceLabel: "Mid", url: "", swatch: "#9d8ec4" },
        { name: "Vetiver and cedar", brand: "Woody family", note: "Dry, grounded base for wool and denim.", priceLabel: "Mid", url: "", swatch: "#6b5a3e" },
        { name: "Amber and vanilla", brand: "Warm family", note: "Evening weight. One spray is plenty.", priceLabel: "Premium", url: "", swatch: "#b37d4e" },
      ],
      scentPyramid: {
        top: [
          { note: "Bergamot", molecule: "Limonene, linalyl acetate", descriptor: "Sparkling citrus. Gone first." },
          { note: "Pink pepper", molecule: "Pinene", descriptor: "A dry, peppery fizz." },
        ],
        heart: [
          { note: "Iris", molecule: "Irones", descriptor: "Cool, powdery, slightly earthy." },
          { note: "Jasmine", molecule: "Hedione", descriptor: "Airy floral glow that diffuses." },
        ],
        base: [
          { note: "Vetiver", molecule: "Vetiverol", descriptor: "Smoky, rooty, long-lasting." },
          { note: "Musk", molecule: "Galaxolide", descriptor: "Clean skin scent that lingers for hours." },
        ],
      },
    },
    body: `## Why the pyramid exists

Perfume is a mixture of molecules with very different sizes. Small, light molecules evaporate fast; large, heavy ones evaporate slowly. Perfumers arrange a formula so these phases hand off to each other over a day. That hand-off is what the pyramid describes.

## Top notes: 0–30 minutes

Citrus oils, light herbs and aldehydes are the most volatile ingredients. Limonene, the main molecule in bergamot and lemon, is largely gone from skin within half an hour. Top notes exist to make a strong first impression, which is exactly why you shouldn't buy a fragrance from one sniff of a paper strip.

## Heart notes: 1–4 hours

Florals, spices and green notes make up the heart. This is the character of the scent, the part people around you will actually notice through the day. Hedione, a jasmine molecule, is a common workhorse: it diffuses well and makes the whole formula feel airier.

## Base notes: 4–12 hours

Woods, resins, musks and vanilla anchor the composition. Their molecules are big enough to cling to skin and fabric for most of a day. Vetiver and cedar read dry and grounded; amber and vanilla read warm.

## How to use this when you shop

1. Spray on skin, not paper. Skin oils change evaporation.
2. Walk away for an hour. You'll then be smelling the heart.
3. Check again in the evening. If you still like the base, that's your bottle.

## Wearing it well

Apply to warm spots with fabric over them: chest and the back of the neck. Don't rub your wrists together; friction warms the skin and burns off the top notes faster.`,
  },
  {
    vertical: "fashion", slug: "five-piece-capsule-wardrobe", ageHours: 100,
    title: "The Five-Piece Capsule: A Wardrobe That Works Every Weekday",
    excerpt: "Five pieces, fifteen outfits. A practical starting capsule built around fit, fabric and colour, not trends.",
    bluf: ["Start with five versatile pieces in two neutrals and one accent colour.", "Fit beats brand: tailor what you keep before buying anything new.", "Track what you actually wear for 30 days before you add a sixth piece."],
    meta: {
      category: "Wardrobe Essentials", season: "Autumn / Winter", leadMagnet: "daily-wear-log-journal",
      styleGrid: [
        { name: "Heavyweight white tee", brand: "Base layer", note: "240+ gsm cotton holds its shape under a jacket.", priceLabel: "$", url: "", swatch: "#f4f1ea" },
        { name: "Navy merino crewneck", brand: "Knitwear", note: "Warm, breathable, doesn't hold odour.", priceLabel: "$$", url: "", swatch: "#1f2a44" },
        { name: "Mid-wash straight denim", brand: "Bottoms", note: "Straight leg works with sneakers and boots.", priceLabel: "$$", url: "", swatch: "#4a6a8a" },
        { name: "Charcoal wool trousers", brand: "Bottoms", note: "The dress-up option that still fits weekdays.", priceLabel: "$$", url: "", swatch: "#3b3b3f" },
        { name: "Cognac suede chore jacket", brand: "Outerwear", note: "The accent piece that ties it together.", priceLabel: "$$$", url: "", swatch: "#b37d4e" },
      ],
    },
    body: `## The rule of two neutrals and one accent

Pick two neutrals that suit you (navy and charcoal are forgiving) and one accent colour. Every piece in the capsule should go with every other piece. That's how five items become fifteen outfits.

## The five pieces

- **A heavyweight white tee.** Thicker cotton drapes better and survives more washes.
- **A merino crewneck.** Wool regulates temperature and resists odour, so you can wear it more often between washes.
- **Straight-leg denim** in a mid wash.
- **Wool trousers** for days that need a little more polish.
- **One accent jacket.** Ours is cognac suede; yours might be olive canvas.

## Fit first

Before buying anything, take what you already own to a tailor. Hemming trousers and taking in a waist costs far less than replacing them, and fit is what people actually notice.

## Fabric care

Wash wool cold and lay it flat to dry. Turn denim inside out. Hang outerwear on wide hangers so the shoulders keep their shape.

## Grow it slowly

Log what you wear for a month (our free journal makes it quick). Anything you reached for constantly is a candidate for a second colour. Anything you never wore is telling you something.`,
  },

  /* ------------------------------------------------------------------ RECIPES */
  {
    vertical: "recipes", slug: "crispy-gochujang-chicken-thighs", ageHours: 12,
    title: "Crispy Gochujang Chicken Thighs (Sheet Pan, 40 Minutes)",
    excerpt: "Skin-on thighs roasted hot, then glazed with a sweet-spicy gochujang sauce. One pan, weeknight-friendly.",
    bluf: ["Dry the skin and roast at 220°C for properly crisp thighs.", "Glaze only for the last 8 minutes so the sugar doesn't burn.", "Serves 4 at about 520 kcal per portion with rice."],
    meta: {
      prepMinutes: 10, cookMinutes: 30, servings: 4, calories: 520, difficulty: "Easy", mealType: "Dinner",
      ingredients: [
        { qty: 8, unit: "", item: "bone-in, skin-on chicken thighs" },
        { qty: 1, unit: "tsp", item: "fine salt" },
        { qty: 1, unit: "tbsp", item: "neutral oil" },
        { qty: 3, unit: "tbsp", item: "gochujang" },
        { qty: 2, unit: "tbsp", item: "honey" },
        { qty: 1, unit: "tbsp", item: "soy sauce" },
        { qty: 1, unit: "tbsp", item: "rice vinegar" },
        { qty: 2, unit: "cloves", item: "garlic, grated" },
        { qty: 1, unit: "tsp", item: "toasted sesame oil" },
        { qty: 2, unit: "", item: "spring onions, sliced" },
        { qty: 1, unit: "tbsp", item: "sesame seeds" },
      ],
      steps: [
        "Heat the oven to 220°C (200°C fan). Pat the thighs very dry with paper towel.",
        "Rub with oil and salt, then arrange skin-side up on a sheet pan with space between pieces.",
        "Roast for 22 minutes, until the skin is golden and starting to crisp.",
        "Meanwhile whisk the gochujang, honey, soy sauce, rice vinegar, garlic and sesame oil.",
        "Brush the glaze over the thighs and roast 8 more minutes, until sticky and the meat reaches 75°C.",
        "Rest for 5 minutes. Finish with spring onions and sesame seeds; serve with rice.",
      ],
      nutrition: { protein: 38, carbs: 22, fat: 30 },
    },
    body: `## Why this works

Thighs are forgiving: they stay juicy even if you overshoot by a few minutes. The trick is to treat the skin and the sauce separately. Roast the thighs plain and hot so the fat renders and the skin crisps, then add the glaze late so the honey caramelises without burning.

## About gochujang

Gochujang is a fermented Korean chilli paste: savoury, sweet and gently hot. Brands vary in heat. If yours is labelled "very hot", start with two tablespoons.

## Make ahead

Mix the glaze up to three days ahead and keep it in the fridge. Leftover thighs reheat well in a hot oven or air fryer for 6–8 minutes.

## Swaps

- **No honey:** use brown sugar or maple syrup.
- **Boneless thighs:** cut the first roast to 15 minutes.
- **Milder:** replace one tablespoon of gochujang with tomato paste.`,
  },
  {
    vertical: "recipes", slug: "one-pot-lemon-orzo-with-peas", ageHours: 60,
    title: "One-Pot Lemon Orzo with Peas and Parmesan",
    excerpt: "Creamy without cream: orzo cooked risotto-style in stock, finished with lemon, peas and parmesan. 25 minutes.",
    bluf: ["Toast the orzo first for a nuttier flavour.", "Add stock gradually and stir; the starch makes it creamy without cream.", "Vegetarian with vegetable stock; about 430 kcal per serving."],
    meta: {
      prepMinutes: 5, cookMinutes: 20, servings: 2, calories: 430, difficulty: "Easy", mealType: "Lunch",
      ingredients: [
        { qty: 1, unit: "tbsp", item: "olive oil" },
        { qty: 1, unit: "", item: "small onion, finely diced" },
        { qty: 160, unit: "g", item: "orzo" },
        { qty: 600, unit: "ml", item: "hot vegetable stock" },
        { qty: 120, unit: "g", item: "frozen peas" },
        { qty: 1, unit: "", item: "lemon, zest and juice" },
        { qty: 30, unit: "g", item: "parmesan, finely grated" },
        { qty: 10, unit: "g", item: "butter" },
        { qty: 0.5, unit: "tsp", item: "black pepper" },
      ],
      steps: [
        "Warm the oil in a wide pan over medium heat and soften the onion for 4 minutes.",
        "Add the orzo and stir for 2 minutes until it smells toasty.",
        "Pour in a third of the hot stock and stir until mostly absorbed. Repeat with the rest, about 12 minutes total.",
        "Stir in the peas for the last 2 minutes.",
        "Off the heat, beat in butter, parmesan, lemon zest and half the juice. Season, then add more lemon to taste.",
      ],
      nutrition: { protein: 17, carbs: 68, fat: 11 },
    },
    body: `## Risotto technique, pasta speed

Orzo is pasta shaped like rice, and it releases starch the same way. Cooking it with gradual additions of hot stock gives you a creamy, risotto-like result in half the time, with no cream needed.

## Tips

- Keep the stock hot in a kettle or small pan; cold stock stalls the cooking.
- Take it off the heat while it's still slightly loose. It thickens as it sits.
- Lemon goes in at the end. Heat dulls its brightness.

## Leftovers

Loosen with a splash of water when reheating. Cold leftovers make a good salad base with rocket and feta.`,
  },

  /* ------------------------------------------------------------------ NEWS (platform news: true statements about this site) */
  {
    vertical: "news", slug: "sunday-top-10-tournament-payouts-live", ageHours: 4,
    title: "Sunday Top-10 Tournament Payouts Are Live Across All Seven Games",
    excerpt: "Every arcade title now has a weekly Top-10 board. Boards close Sunday 23:59:59 UTC and coins land in winners' wallets automatically.",
    bluf: ["Each game has its own weekly Top-10; your best single score counts.", "Payouts run automatically after Sunday 23:59:59 UTC: 1,000 coins for first down to 25 for tenth.", "Every payout is written to a public audit history on the leaderboards page."],
    meta: { breaking: true, sourceName: "UltimatumRoom", sourceUrl: "https://ultimatumroom.com/leaderboards", dateline: "ULTIMATUMROOM", pollQuestion: "Should the weekly prize pool grow as more players join?" },
    body: `## What changed

All seven arcade titles now feed a weekly tournament. Each game keeps its own Top-10 board, ranked by each player's single best verified score of the week. Ties go to whoever reached the score first.

## When the week ends

Boards close at **Sunday 23:59:59 UTC**. Shortly after, the payout engine credits winners' wallets. A countdown on the leaderboards page shows the exact time left in your timezone.

## Prize table

| Rank | Coins |
| --- | --- |
| 1 | 1,000 |
| 2 | 600 |
| 3 | 400 |
| 4 | 250 |
| 5 | 200 |
| 6–10 | 150 down to 25 |

## Fair play

Scores are computed on our servers, not reported by your browser, so modified clients can't post fake scores. Each week can only be paid once, and every payout appears in the audit history.

## Spending coins

Coins can be spent in the shop on loadout cosmetics, game gear, audio themes and, when partners are live, limited sponsor vouchers.`,
  },
  {
    vertical: "news", slug: "how-server-verified-scores-work", ageHours: 52,
    title: "Why Your Score Is Calculated on Our Server, Not in Your Browser",
    excerpt: "Solo games now send a compact replay of your inputs. Our server replays the run from the same seed and computes the score itself.",
    bluf: ["Your browser sends inputs, not a score; the server replays the run and scores it.", "Runs that finish faster than real time or exceed a game's limits are rejected.", "Multiplayer matches are refereed by our game server, so no player's browser decides the result."],
    meta: { breaking: false, sourceName: "UltimatumRoom", sourceUrl: "https://ultimatumroom.com/arcade", dateline: "ULTIMATUMROOM", pollQuestion: "Is replay-verified scoring worth a slightly slower results screen?" },
    body: `## The problem

In most browser games, the page that runs the game also reports your score. Anyone who opens developer tools can change that number. On a site where coins buy real partner vouchers, that isn't acceptable.

## What we do instead

When you start a solo run, our server hands your browser a random **seed** and starts a clock. The game is fully deterministic: the same seed and the same inputs always produce the same result. While you play, your browser records which buttons were held on each frame, compressed into a small list.

When the run ends, that list goes to the server. The server replays your exact run and calculates the score itself.

## Extra checks

- A run can't finish faster than the time it represents.
- Each game has a ceiling on points per second.
- Each run can be submitted once.
- Coins earned from games are capped per day.

## Multiplayer

Pixel Kitchen Rush, The Architect & The Rat, Sabotage Circuit and Hyper-Chess run on our authoritative game server. Players send intentions ("move here", "chop this"), and the server decides what happens and who wins.`,
  },

  /* ------------------------------------------------------------------ BLOGS */
  {
    vertical: "blogs", slug: "the-case-for-three-minute-games", ageHours: 40,
    title: "The Case for Three-Minute Games",
    excerpt: "Short, complete sessions respect players' time and still produce stories worth telling. Here's why we design around them.",
    bluf: ["A good short session has a beginning, a crisis and an ending, just like a long one.", "Replacing 'game over' with a review screen keeps groups playing another round.", "Short sessions make weekly leaderboards fairer to people with less free time."],
    meta: { category: "Design" },
    body: `## Time is the real cost

Most people don't have an evening to give a game. They have the gap between a meeting and dinner, or the ten minutes while a friend finishes getting ready. A game that respects that gap gets played; one that needs an hour gets postponed forever.

## Short doesn't mean shallow

A three-minute restaurant shift in Pixel Kitchen Rush still has an arc. The first minute is calm, the second is a scramble, and the last thirty seconds are a desperate push for one more five-star plate. That's the same shape as a long campaign, compressed.

## Replace "game over" with a review

Failure screens end evenings. A shift that ends with a page of customer reviews, some kind, some brutal, invites another round instead. Groups laugh at the one-star "the chef set the toast on fire" review and immediately hit restart.

## Fairer competition

Weekly boards rank your best single run. Someone with twenty minutes a week can compete with someone who plays for hours, because the best run matters, not the total time.

## What we'll keep doing

Every title in the arcade aims for a complete session in under five minutes, a clear result, and a reason to go again. If you think we've missed, tell us on the contact page.`,
  },
  {
    vertical: "blogs", slug: "what-makes-a-recipe-easy-to-follow", ageHours: 120,
    title: "What Makes a Recipe Easy to Follow in a Real Kitchen",
    excerpt: "Ingredient order, honest timings and a checklist you can't lose your place in. The small details that make recipes cookable.",
    bluf: ["List ingredients in the order you use them.", "State honest times, including the boring parts like preheating.", "Let cooks tick off steps; losing your place causes most kitchen mistakes."],
    meta: { category: "Food" },
    body: `## Start with the recipe, not the story

People arrive at a recipe page hungry and in a hurry. That's why every recipe here has a **Jump to recipe** button at the top. The background is still there for anyone who wants it, but nobody has to scroll past it.

## Order matters

Ingredients should be listed in the order they're used. It sounds trivial, but it lets you prep in sequence and spot a missing item before you've started.

## Honest timings

"Ready in 20 minutes" that ignores preheating the oven isn't ready in 20 minutes. We count prep and cooking separately and publish both.

## Don't lose your place

Hands get messy and phones lock. Tapping an ingredient or step on our recipe cards strikes it through and remembers it, even if you reload the page.

## Scale without maths

The 1x / 2x / 4x toggle recalculates every quantity instantly, so doubling a recipe for guests doesn't need a calculator.`,
  },
];
