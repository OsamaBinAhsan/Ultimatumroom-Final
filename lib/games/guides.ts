/**
 * Long-form guide content for each game page (doc §8: 500+ word guide,
 * controls matrix, patch log and FAQ). Plain text paragraphs; rendered as-is.
 */
export interface GameGuide {
  intro: string[];
  sections: { heading: string; body: string[] }[];
  faq: { q: string; a: string }[];
  patches: { version: string; date: string; notes: string[] }[];
}

const COINS_FAQ = { q: "How are coins calculated?", a: "Our server works out your score, then turns it into coins. Every account can earn up to 600 coins a day from games. After that, your scores still count for the weekly board, but they don't pay extra coins until the next UTC day." };
const BOARD_FAQ = { q: "When does the weekly board reset?", a: "Boards close every Sunday at 23:59:59 UTC. The top ten players in each game are paid coins after that, and every payout is listed in the public audit log on the Leaderboards page. Old boards are kept, so nothing is wiped." };

export const GUIDES: Record<string, GameGuide> = {
  "neon-asteroid-blitz": {
    intro: [
      "Neon Asteroid Blitz is a score chaser built on inertia. Your ship keeps drifting after you let go of thrust, so every burn you make is a promise you'll have to deal with a second later. The rocks don't care how fast you're going. Large ones split into two medium rocks, mediums split into two small ones, and small ones pop for the most points. Clear a wave and a bigger one arrives. Reach wave ten and the arena itself expands, the camera pulls back, and the game turns into a different animal.",
      "Every run uses a seed picked by our server, and your inputs are replayed on the server to check your score. Nothing you type in the browser console can change what lands on the board.",
    ],
    sections: [
      { heading: "How to play", body: [
        "Rotate with A and D (or the arrow keys), thrust with W, and fire with Space. Missiles leave from the nose of the ship and inherit your current velocity, which means shooting while drifting forward sends missiles faster and further. Shooting while drifting backwards does the opposite: your shots crawl. Learn to use that on purpose.",
        "You start with three ships. Losing one gives you a short invulnerability window at the centre of the arena. Use it to reposition rather than to shoot, because the rocks that killed you are usually still nearby.",
      ] },
      { heading: "Strategy that actually works", body: [
        "Stay near the middle and let the rocks come to you for the first few waves. Splitting a large rock creates two faster pieces, so don't break everything at once. Pick off one large rock, clean up its children, then move to the next. Players who spray at everything end up surrounded by small, quick rocks and lose ships in the crossfire.",
        "Small rocks are worth 100 points, five times a large one, so the scoring rewards controlled cleanup. A clean wave also pays a clear bonus that grows with the wave number. From wave ten onwards the arena expands to 1600 by 900, which gives you more room but also more space for rocks to sneak up from the edge of the screen. Keep your thrust short and frequent rather than long.",
        "The Hair Trigger gear item raises fire rate by 10 percent in this game only. It's useful but not required. Skill beats gear here.",
      ] },
      { heading: "Scoring and coins", body: [
        "Large rocks score 20, mediums 50, smalls 100, and clearing a wave pays 250 times the wave you just finished. Coins are roughly one per 250 points, up to 60 coins per run, inside the daily cap.",
      ] },
    ],
    faq: [
      { q: "Why does my ship keep sliding?", a: "That's the inertia. Thrust adds speed in the direction you're facing and there's only a little drag, so you have to turn around and thrust the other way to slow down." },
      COINS_FAQ,
      { q: "Can I play on my phone?", a: "Yes. A joystick appears on the left (left and right rotate, up thrusts) and an A button on the right fires." },
      BOARD_FAQ,
    ],
    patches: [
      { version: "1.0.0", date: "2026-12-14", notes: ["Launch build with server-verified replays.", "Wave 10 arena expansion.", "Touch controls for phones and tablets."] },
    ],
  },
  "cyber-slicer-2099": {
    intro: [
      "Cyber Slicer 2099 is a rhythm game on a neon highway. Notes race toward a strike line at 128 beats per minute, and you slice them by pressing the lane they're in at the right moment. Hit cleanly and your combo builds a multiplier up to x4. Miss, or mash keys that have nothing to hit, and your combo resets while your energy bar drains. Run out of energy and the song ends early.",
      "Each run's note chart is generated from a server seed, so every attempt is a new song layout, and your inputs are replayed on our server to check the score.",
    ],
    sections: [
      { heading: "How to play", body: [
        "The four lanes map to D, F, J and K on a keyboard, with the arrow keys as a backup. On a phone or tablet, four large lane pads appear along the bottom of the screen. Notes are judged on timing: Perfect, Great and Good all keep your combo alive, but Perfect scores three times as much as Good.",
        "There's a short lead-in before the first note, and a quiet click on every beat to help you lock onto the tempo. Wear headphones if you can. The clicks are easier to feel than to see.",
      ] },
      { heading: "Getting better", body: [
        "Most players lose combos by pressing early, not late. Notes look closer than they are on the far part of the highway, so watch the strike line rather than the note. Rest two fingers of each hand on the home keys and don't lift them between notes.",
        "Chords, two notes at the same moment, start appearing in the second half. Practise pressing both keys together. Pressing them a few frames apart is fine; the timing window is generous enough for that.",
        "Energy refills a little with every hit. The Overclocked Cells gear increases that refill by 10 percent, which helps on long runs. It doesn't change your score directly.",
      ] },
      { heading: "Scoring and coins", body: [
        "Perfect hits score 300, Great 200 and Good 100, all multiplied by your combo multiplier (x1 for the first ten hits, rising by one every ten hits up to x4). Finishing the song pays a clear bonus plus 20 points for each note in your best combo. Coins are roughly one per 2,500 points, up to 60 per run.",
      ] },
    ],
    faq: [
      { q: "There's no music, just a click?", a: "The game uses a procedural metronome so it runs well on any device and stays perfectly in sync with the chart. Your audio theme item changes how the clicks and hits sound." },
      { q: "Is there input lag calibration?", a: "Not yet. The timing windows are wide enough for most setups. If notes feel consistently late, try a wired keyboard and turn off any Bluetooth audio." },
      COINS_FAQ,
      BOARD_FAQ,
    ],
    patches: [
      { version: "1.0.0", date: "2026-12-14", notes: ["Launch build: 128 BPM seeded charts, chords in the second half.", "Energy system and x4 combo multiplier.", "Lane pads for touch screens."] },
    ],
  },
  "dungeon-loot-dash": {
    intro: [
      "Dungeon Loot Dash is an endless runner through a collapsing dungeon. You run automatically, and the pace keeps climbing. Your only jobs are to jump and slide at the right moments, and to grab as many coins as you can on the way. Spikes and stone blocks have to be jumped. Bats fly at head height, so you slide under them. Pits have to be cleared with a full jump.",
      "Like all our solo games, the dungeon layout comes from a server seed and the server replays your inputs to check your score.",
    ],
    sections: [
      { heading: "How to play", body: [
        "Press Space, W or the up arrow to jump. Hold the button for a higher jump and tap it for a short hop. Press S or the down arrow to slide. On touch screens, A jumps and B slides. You also get a few frames of grace after running off a ledge, so a jump pressed slightly late still works.",
        "Coins sit in arcs above obstacles and in rows on the ground. Two power-ups appear now and then: the magnet pulls nearby coins toward you, and the x2 doubles the value of every coin for ten seconds.",
      ] },
      { heading: "Staying alive longer", body: [
        "Speed increases with distance. The gaps between obstacles grow with your speed so everything stays clearable, but your reaction window gets tighter. Look at the next obstacle, not your runner. By the time something reaches the runner it's already too late to react.",
        "Short hops are underrated. A full jump keeps you in the air for a long time, which can land you on the next spike. Over single spikes, a tap is usually enough. Save the full jump for pits and stone blocks.",
        "The Lodestone gear makes magnets last 20 percent longer in this game only. A long magnet across a coin-heavy section can be worth more than the distance points.",
      ] },
      { heading: "Scoring and coins", body: [
        "Every 10 units of distance is a point, and each coin adds 25 (50 with x2 active). Coins are roughly one per 120 points, up to 60 per run.",
      ] },
    ],
    faq: [
      { q: "I died on something I definitely jumped over.", a: "Hitboxes are slightly smaller than the art, but the landing matters too. If you land on a spike after a long jump, that counts. Try a shorter hop." },
      COINS_FAQ,
      { q: "Does it get harder forever?", a: "Speed rises until it hits a cap, and obstacle variety increases with distance. After that, the challenge is consistency." },
      BOARD_FAQ,
    ],
    patches: [
      { version: "1.0.0", date: "2026-12-14", notes: ["Launch build with variable jump height and coyote time.", "Magnet and x2 power-ups.", "Touch controls."] },
    ],
  },
  "pixel-kitchen-rush": {
    intro: [
      "Pixel Kitchen Rush is a co-op cooking game for one to four players. You get a three-minute shift in a small kitchen, a queue of hungry customers and a handful of stations. Grab ingredients, chop them, cook the meat, put everything on a plate and serve it at the window before the customer gives up. Leave meat on the stove too long and it catches fire.",
      "The whole kitchen runs on our game server. Every player sees the same state, and the result comes from the server, not from anyone's browser.",
    ],
    sections: [
      { heading: "How to play", body: [
        "Move with WASD or the arrow keys. Face a station and press Space to pick up or put down. Hold E to chop at a chopping board or to put out a fire. On touch screens, the joystick moves, A picks up and B is the hold-to-use button.",
        "There are three recipes. A Garden Salad is chopped tomato and chopped lettuce. A Classic Burger is a bun, cooked meat and chopped lettuce. A Tomato Smash is a bun, cooked meat and chopped tomato. Grab a plate from the plate counter, drop ingredients onto it (or carry the plate to the ingredients), then take it to the serving window.",
      ] },
      { heading: "Running a good shift", body: [
        "Split the jobs. In a two-player kitchen, one person keeps the stoves going while the other chops and plates. With four, give someone the job of runner: they only carry plates and serve. Talk in the room chat or on a call.",
        "Meat takes six seconds to cook and then has eight more seconds before it burns. A fire costs points and blocks the stove until someone holds E on it. Watch the bar above each stove: when it turns red, someone needs to grab that patty.",
        "Customers tip more when they're served quickly. An order that runs out costs 30 points, so if the queue is long, serve the oldest order first. The Turbo Burner gear speeds up the cooking and chopping you do by 15 percent.",
      ] },
      { heading: "Scoring and coins", body: [
        "Each served dish is worth 100 points plus a tip of up to 50. Expired orders cost 30 and fires cost 20. At the end of the shift your team gets one to three stars from the customer reviews: 100 points for one star, 300 for two, 600 for three. Everyone in the kitchen shares the team score.",
      ] },
    ],
    faq: [
      { q: "Can I play alone?", a: "Yes. Create a room and start it with just you. It's harder, but every station is reachable." },
      { q: "Someone dropped out mid-shift. What happens?", a: "Their chef stops where they stand. If they reconnect within 30 seconds from the same account, they pick up where they left off." },
      { q: "Why didn't we get coins?", a: "A shift has to run its full length to pay coins, and each player can earn coins from a limited number of matches per game each day. The score still counts for the board." },
      BOARD_FAQ,
    ],
    patches: [
      { version: "1.0.0", date: "2026-12-14", notes: ["Launch build on the authoritative game server.", "Three recipes, stove fires, customer patience and tips.", "Reconnect within 30 seconds."] },
    ],
  },
  "the-architect-and-the-rat": {
    intro: [
      "The Architect & The Rat is an asymmetric heist for two to five players. One player is the Architect. They get a $1,500 budget and thirty seconds to build a maze of walls, spikes, decoy exits and mines. Everyone else is a Rat. When the build phase ends, the Rats race through fog to find the Gold Exit hidden somewhere on the far side of the arena. The first Rat to escape wears the crown and becomes the Architect next round.",
    ],
    sections: [
      { heading: "How to play", body: [
        "As the Architect, pick a trap with keys 1 to 4 or the trap bar, click a tile to place it, and right-click to remove it and get your money back. You can't build in the Rats' starting zone or on the exit, and you can't place a wall that seals the exit off completely. There must always be a way out.",
        "As a Rat, move with WASD, the arrow keys or the touch joystick. You can only see a short distance around you. Decoy exits look exactly like the real one until you step on them, and then they send you back to the start. Spikes knock you back too. Mines are invisible to Rats and stun you for three seconds.",
      ] },
      { heading: "Tips for both sides", body: [
        "Architects: walls are cheap, so use them to build long corridors, then put a decoy at the end of the obvious route. Put mines in narrow gaps where Rats have to pass. Don't spend everything in the first few seconds; watch where the exit is and build around it.",
        "Rats: split up. With fog, the team that explores more of the map finds the exit faster, and the Architect can't trap every corridor. If you hit a decoy, tell the others in the chat where it was.",
      ] },
      { heading: "Scoring and coins", body: [
        "An escaping Rat scores 500 plus 5 points for every second left on the clock. The Architect scores 150 for every Rat that doesn't escape and 40 for every trap that goes off. Points add up across all rounds, and each player's total is saved to the board when the match ends.",
      ] },
    ],
    faq: [
      { q: "How many rounds are there?", a: "Up to three, depending on player count, so most players get a turn as the Architect." },
      { q: "Can the Architect see the Rats?", a: "Yes. The Architect sees the whole map. Rats only see what's near them." },
      { q: "Why didn't we get coins?", a: "Matches have to last long enough to pay coins, and each player can earn coins from a limited number of matches per game each day. Scores still count for the board." },
      BOARD_FAQ,
    ],
    patches: [
      { version: "1.0.0", date: "2026-12-14", notes: ["Launch build: four trap types, fog, crown rotation.", "Path check so a maze can never be sealed."] },
    ],
  },
  "sabotage-circuit": {
    intro: [
      "Sabotage Circuit is a social deduction game for three to eight players. The reactor is losing power, and the only way to keep it alive is to enter override codes into six panels. Each code is shown to exactly one player, so the crew has to talk. The problem: one or two of you are secret Saboteurs. They see codes too, and they can lie about them, type wrong codes on purpose, or quietly surge a panel.",
    ],
    sections: [
      { heading: "How to play", body: [
        "Click a panel to open its keypad and type a three-digit code. If you can see a panel's code, it's shown on the panel and nobody else can see it. Share it in the room chat. A correct code stabilises the reactor and gives that panel a new code, shown to someone else. A wrong code drains the reactor and puts the panel into a fault state that everyone can see.",
        "Anyone can call one vote per game with the V key or the vote button. Everyone left in the game then votes for a suspect or skips. If one player gets the most votes, they're ejected and the game reveals whether they were crew or a Saboteur.",
      ] },
      { heading: "Playing the crew and playing the Saboteur", body: [
        "Crew: pay attention to who gives you codes that turn out wrong. Faults are public, but who caused them isn't shown until the end. Ask two people to confirm a code before you type it.",
        "Saboteur: you don't need to lie every time. Giving correct codes builds trust, so one well-timed lie can do more damage than five obvious ones. Your secret surge drains the reactor without typing anything, but it has a cooldown.",
      ] },
      { heading: "Winning and scoring", body: [
        "The crew wins if the reactor survives the four-minute shift or every Saboteur is ejected. The Saboteurs win if the reactor hits zero or they end up equal in number to the crew. Winners score 800 and losers 200. Crew add 40 for each correct code they entered, and Saboteurs add 30 per surge. When the game ends, everyone gets the full telemetry log showing who typed what, and where.",
      ] },
    ],
    faq: [
      { q: "Do we need voice chat?", a: "No. There's a room chat under the game, but a voice call makes it more fun." },
      { q: "What happens if I'm ejected?", a: "You keep watching, but you can't touch panels or vote. Your role is revealed to everyone." },
      { q: "Why didn't we get coins?", a: "Matches have to last long enough to pay coins, and each player can earn coins from a limited number of matches per game each day." },
      BOARD_FAQ,
    ],
    patches: [
      { version: "1.0.0", date: "2026-12-14", notes: ["Launch build: six panels, asymmetric codes, one vote per player.", "Telemetry log revealed after the match."] },
    ],
  },
  "hyper-chess": {
    intro: [
      "Hyper-Chess is chess with mana and three ability cards. All the normal rules apply: castling, en passant, promotion, check, checkmate and stalemate. On top of that, both players build up mana every turn and can spend it on abilities that bend the rules for a single move. Each player has a five-minute clock.",
    ],
    sections: [
      { heading: "Mana and the Center Core", body: [
        "At the start of each of your turns you gain one mana, up to a maximum of ten. The four centre squares (d4, e4, d5 and e5) are the Center Core: if you have more pieces on them than your opponent, you gain one extra mana that turn. Controlling the centre was always good chess. Here it also fuels your abilities.",
      ] },
      { heading: "The ability cards", body: [
        "You hold two cards at a time, drawn from a rotating deck of three. Casting a card doesn't use up your move.",
        "Phantom Pierce (4 mana): for this turn, one of your bishops, rooks or queen can slide through a single piece that would normally block it. Great for surprise attacks along a closed file.",
        "Gravity Well (3 mana): pick an enemy piece other than the king. It can't move on your opponent's next turn. Use it to freeze a defender before an attack, or to stop a dangerous piece from escaping.",
        "Royal Aegis (5 mana): pick one of your own pieces other than the king. It can't be captured on your opponent's next turn. It's the perfect way to keep an advanced piece alive.",
      ] },
      { heading: "Scoring and coins", body: [
        "A win scores 1,000 plus ten points for each point of material you have left and a point for every second on your clock. A draw scores 400, and a loss scores 100 for showing up. Coins from games against the same opponent are limited to three a day, so the board reflects real games rather than two friends trading wins.",
      ] },
    ],
    faq: [
      { q: "Can I play standard chess?", a: "Yes. Just don't cast any cards. Everything else is normal chess." },
      { q: "What if a Gravity Well leaves my opponent with no legal moves?", a: "If they're not in check, it's a stalemate and the game is drawn. Use it carefully." },
      { q: "What happens if I disconnect?", a: "You have 30 seconds to come back before the game counts it as abandoned. Your clock keeps running." },
      BOARD_FAQ,
    ],
    patches: [
      { version: "1.0.0", date: "2026-12-14", notes: ["Launch build with full chess rules, mana and the three-card ability deck.", "Five-minute clocks."] },
    ],
  },
};
