/**
 * The home page as plain HTML, built with the taste-skill kit in /public/assets (system.css, layout.css,
 * motion, diagrams, moments). It is served by app/route.ts as a static document, not a React page, so the
 * kit's scripts own the DOM and React never hydrates over them. Every other page keeps app/(site).
 */
export const HOME_HTML = String.raw`<!doctype html>
<html lang="en" data-type="software" data-radius="soft" data-ground="sand" data-buttons="solid" data-motion>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>UltimatumRoom: a browser arcade with weekly coin prizes</title>
<meta name="description" content="Seven games that start in the browser with no download. The Top 10 in every game are paid in coins each Sunday.">
<meta property="og:type" content="website">
<meta property="og:site_name" content="UltimatumRoom">
<meta property="og:title" content="UltimatumRoom: a browser arcade with weekly coin prizes">
<meta property="og:description" content="Seven browser games, weekly boards, coins for the Top 10.">
<meta property="og:image" content="/assets/img/share.jpg">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/assets/img/favicon.svg" type="image/svg+xml">
<meta name="theme-color" content="#0c0a08">
<!-- <link rel="canonical" href="https://[the live domain]/"> once the domain is set -->
<meta name="site-kind" content="gaming">
<meta name="page-type" content="software">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Sora:wght@400..700&family=Figtree:wght@400..600&family=Martian+Mono:wght@400..500&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/system.css">
<link rel="stylesheet" href="/assets/ui/cards.css">
<link rel="stylesheet" href="/assets/motion/motion.css">
<link rel="stylesheet" href="/assets/backgrounds/backgrounds.css">
<link rel="stylesheet" href="/assets/layout/layout.css">
<link rel="stylesheet" href="/assets/icons/icon.css">
<style>
:root {
  --p-bg: #0c0a08; --p-surface: #181512; --p-ink: #ffffff; --p-muted: #8f8a84;
  --p-accent: #c9a45a; --p-accent-ink: #0c0a08; --p-action: #c9a45a; --p-action-ink: #0c0a08;
  --p-inv-bg: #ffffff; --p-inv-surface: #ebebeb; --p-inv-ink: #0c0a08; --p-inv-muted: #5c5b59;
  --p-inv-accent: #0c0a08; --p-inv-accent-ink: #ffffff; --p-inv-action: #0c0a08; --p-inv-action-ink: #ffffff;
  --font-display: "Sora", system-ui, sans-serif;
  --font-text: "Figtree", system-ui, sans-serif;
  --font-mono: "Martian Mono", ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace;
  --display-weight: 400;
  --display-tracking: -0.035em;
  --display-tracking-xl: -0.045em;
  --ly-scale: 0.9;
}
</style>
<link rel="stylesheet" href="/assets/diagrams/diagram.css">
<link rel="stylesheet" href="/assets/moments/giant-type-pass/moment.css">
<script>document.documentElement.classList.add('m-enter');setTimeout(()=>document.documentElement.classList.add('m-enter-done'),700)</script>
<script src="/assets/backgrounds/backgrounds.js"></script>
<script>document.documentElement.classList.add('mo-js');setTimeout(()=>document.documentElement.classList.add('mo-safe'),2500)</script>
<link rel="modulepreload" href="/assets/moments/moments.js">
<link rel="modulepreload" href="/assets/moments/lib.js">
<link rel="modulepreload" href="/assets/moments/giant-type-pass/moment.js">
<style>
  .menu-card .panel { --p-h: 200px; }
  #solo .panel { --p-h: 280px; }
  #rooms .rows > li > p { grid-column: 1 / -1; }
  @media (min-width: 1024px) and (max-width: 1279px) { #rooms .rows > li { padding-block: 10px; } #rooms .rows > li:first-child { padding-top: 0; } }
  @media (min-width: 1024px) and (max-width: 1279px) { #solo .grid > .card.span-4 { grid-column: span 4; } #solo .panel { --p-h: 230px; } }
  @media (max-width: 639px) { #solo .panel { --p-h: 310px; } }
  /* the name is 13 letters: set so it spans the .wrap and never past it */
  .close__word { font-size: min(9.6vw, 138px); line-height: 1.04; }
  .faq__photo { aspect-ratio: 5 / 4; }
  .faq__photo .frame__img { object-position: 50% 20%; }
  @media (max-width: 1023px) { .faq__photo { aspect-ratio: 21 / 9; } }
  @media (max-width: 639px) { .faq__photo { aspect-ratio: 3 / 1; } }
  @media (max-width: 639px) { .close__word { font-size: 9vw; } }
  @media (min-width: 640px) and (max-width: 1023px) { #solo { --h: 2 } #solo .panel { --p-h: max(280px, calc((200svh - 900px) / 3)); } }
  /* a phone: two screens in two parts; the second part starts --padt under the second screen top and fills it */
  @media (max-width: 639px) {
    :is(#rooms, #fair) > .wrap { display: grid; grid-template-columns: minmax(0, 1fr); grid-template-rows: auto 1fr auto; row-gap: 0; }
    :is(#rooms, #fair) > .wrap > .grid { display: contents; }
    :is(#rooms, #fair) > .wrap > .grid > .rows { align-self: start; margin-top: var(--head-gap, 32px); }
    :is(#rooms, #fair) > .wrap > .grid > .panel { margin-top: calc(var(--padt) + var(--padb) + var(--bar, 0px)); height: calc(100lvh - var(--padt) - var(--padb) - var(--bar, 0px)); min-height: 0; }
  }
  @media (max-width: 359px) { .nav:not(.is-open) .nav__actions { display: none; } .nav:not(.is-open) .nav__toggle { margin-left: auto; } }
  .panel > .dg[data-tier="c"] .dg-node > .dg-cap:not(.dg-cap--in), .panel > .dg[data-tier="c"] .dg-cap__s { color: var(--p-bg); }
</style>
</head>
<body>
<!-- type: gaming (page type software, site-kind gaming)
     deal: hero photo (data-calm left, the words in the box), nav nav-cards, close close-word, footer footer-dark,
           rhythm dark-band (#fair), buttons solid, mark ring, grounds none, effect none
     palette warm-black-gold: a near-black room lit by the games, with gold for the coins and the weekly prizes
     moments: giant-type-pass in #weekly
     pictures: every picture is a real in-game capture of UltimatumRoom's own solo games -->
<header class="nav">
  <div class="wrap nav__bar">
    <a class="skip-link" href="#top">Skip to content</a>
    <a class="nav__logo" href="#top"><span class="mark" data-mark="ring" aria-hidden="true"></span>UltimatumRoom</a>
    <nav class="nav__links" aria-label="Main">
      <div class="nav__item">
        <a class="nav__link" href="/arcade">Arcade <svg class="chev" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5l3 3 3-3" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></a>
        <div class="nav__menu">
          <div class="wrap grid">
            <a class="menu-card span-4" href="/arcade/neon-asteroid-blitz"><div class="panel"><img class="frame__img" src="/assets/img/asteroids-640.jpg" alt="" width="640" height="360" loading="lazy"></div><span class="t-card">Neon Asteroid Blitz</span><span class="t-small muted">A vector shooter with real momentum</span></a>
            <a class="menu-card span-4" href="/arcade/cyber-slicer-2099"><div class="panel"><img class="frame__img" src="/assets/img/slicer-lanes-640.jpg" alt="" width="640" height="360" loading="lazy"></div><span class="t-card">Cyber Slicer 2099</span><span class="t-small muted">A four-lane rhythm game at 128 BPM</span></a>
            <a class="menu-card span-4" href="/arcade/dungeon-loot-dash"><div class="panel"><img class="frame__img" src="/assets/img/dungeon-640.jpg" alt="" width="640" height="360" loading="lazy"></div><span class="t-card">Dungeon Loot Dash</span><span class="t-small muted">An endless runner that keeps speeding up</span></a>
          </div>
        </div>
      </div>
      <div class="nav__item"><a class="nav__link" href="/leaderboards">Leaderboards</a></div>
      <div class="nav__item"><a class="nav__link" href="/shop">Shop</a></div>
      <div class="nav__item"><a class="nav__link" href="/reviews">Reviews</a></div>
      <div class="nav__item"><a class="nav__link" href="/fashion">Style Lab</a></div>
      <div class="nav__item"><a class="nav__link" href="/recipes">Recipes</a></div>
      <div class="nav__item"><a class="nav__link" href="/news">News</a></div>
      <div class="nav__item"><a class="nav__link" href="/blogs">Blogs</a></div>
    </nav>
    <div class="nav__actions">
      <a class="nav__link" href="/account">Sign in</a>
      <a class="btn btn--primary" href="/arcade">Play a game</a>
    </div>
    <button class="nav__toggle" type="button" aria-expanded="false" aria-label="Menu">
      <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
    </button>
  </div>
</header>

<main id="top">
  <!-- CLIENT FILE key art: an in-game capture of Cyber Slicer 2099 (assets/img/slicer-1920.jpg, slicer-phone.jpg); swap for key art when there is some -->
  <section class="hero hero--photo" data-enter data-calm="left" aria-labelledby="hero-h">
    <img class="hero__bg" src="/assets/img/slicer-1920.jpg" srcset="/assets/img/slicer-960.jpg 960w, /assets/img/slicer-1920.jpg 1920w" sizes="(max-width: 639px) 180vw, 100vw" alt="Cyber Slicer 2099: four neon lanes running toward a pink sun on the horizon" width="1920" height="1080" style="--ly-pos: 50% 50%; --ly-pos-phone: 50% 40%" fetchpriority="high" data-source="client" data-subject="in-game capture">
    <div class="wrap"><div class="hero-text">
      <div class="hero__text">
        <h1 id="hero-h">UltimatumRoom, a browser arcade</h1>
        <p class="hero__lead">Seven games that start in your browser, with no download and no sign-up. The Top 10 in every game are paid in coins each Sunday at 23:59 UTC.</p>
        <div class="btn-row">
          <a class="btn btn--primary" href="/arcade">Play a game<svg class="m-arrow" viewBox="0 0 12 12" aria-hidden="true"><path class="m-arrow__stem" d="M1 6h8"/><path class="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5"/></svg></a>
          <a class="btn btn--secondary" href="/leaderboards">See this week’s Top 10</a>
        </div>
      </div>
    </div></div>
  </section>

  <!-- CLIENT FILE screenshot strip: in-game captures of the three solo games (assets/img/asteroids-*, slicer-lanes-*, dungeon-*) -->
  <section class="section" id="solo" aria-labelledby="solo-h" style="--hm: 2">
    <div class="wrap">
      <div class="section-head">
        <h2 id="solo-h">Three solo games with weekly boards. <span class="muted">Each run is replayed on our server before the score counts.</span></h2>
      </div>
      <div class="grid">
        <a class="card card--row card--open span-4" href="/arcade/neon-asteroid-blitz">
          <h3>Reach wave 10 to grow the arena</h3>
          <p>Neon Asteroid Blitz: a vector shooter where your ship keeps its momentum.</p>
          <div class="panel"><img class="frame__img" style="object-position: 50% 80%" src="/assets/img/asteroids-1280.jpg" srcset="/assets/img/asteroids-640.jpg 640w, /assets/img/asteroids-1280.jpg 1280w, /assets/img/asteroids-1920.jpg 1920w" sizes="(max-width: 639px) 170vw, (max-width: 1279px) 100vw, 410px" alt="Neon Asteroid Blitz: a cyan ship firing pink shots between outlined asteroids" width="1280" height="720" loading="lazy" data-source="client" data-subject="in-game capture"></div>
        </a>
        <a class="card card--row card--open span-4" href="/arcade/cyber-slicer-2099">
          <h3>Hold the beat at 128 BPM</h3>
          <p>Cyber Slicer 2099: slice notes on four lanes while your multiplier climbs to x4.</p>
          <div class="panel"><img class="frame__img" src="/assets/img/slicer-lanes-1280.jpg" srcset="/assets/img/slicer-lanes-640.jpg 640w, /assets/img/slicer-lanes-1280.jpg 1280w, /assets/img/slicer-lanes-1440.jpg 1440w" sizes="(max-width: 639px) 170vw, (max-width: 1279px) 100vw, 410px" alt="Cyber Slicer 2099: notes sliding down four neon lanes toward the strike line" width="1280" height="720" loading="lazy" data-source="client" data-subject="in-game capture"></div>
        </a>
        <a class="card card--row card--open span-4" href="/arcade/dungeon-loot-dash">
          <h3>Grab coins as the pace climbs</h3>
          <p>Dungeon Loot Dash: an endless runner where you jump spikes and slide under bats.</p>
          <div class="panel"><img class="frame__img" src="/assets/img/dungeon-1280.jpg" srcset="/assets/img/dungeon-640.jpg 640w, /assets/img/dungeon-1280.jpg 1280w, /assets/img/dungeon-1920.jpg 1920w" sizes="(max-width: 639px) 170vw, (max-width: 1279px) 100vw, 410px" alt="Dungeon Loot Dash: the runner jumping spikes under stone arches lined with coins" width="1280" height="720" loading="lazy" data-source="client" data-subject="in-game capture"></div>
        </a>
      </div>
    </div>
  </section>

  <section class="section" id="rooms" aria-labelledby="rooms-h" style="--hm: 2">
    <div class="wrap">
      <div class="section-head">
        <h2 id="rooms-h">Four multiplayer rooms. <span class="muted">Friends join from their own browser with a 4-letter code.</span></h2>
      </div>
      <div class="grid grid--top">
        <ul class="rows span-5">
          <li><span class="rows__name">Hyper-Chess</span><span class="rows__value">2 players</span><p>Chess rules plus mana and a two-card ability deck.</p></li>
          <li><span class="rows__name">Pixel Kitchen Rush</span><span class="rows__value">1 to 4 players</span><p>Cook, plate and put out fires in three-minute shifts.</p></li>
          <li><span class="rows__name">The Architect &amp; The Rat</span><span class="rows__value">2 to 5 players</span><p>One player builds the maze, four race to the exit.</p></li>
          <li><span class="rows__name">Sabotage Circuit</span><span class="rows__value">3 to 8 players</span><p>Keep the reactor alive and vote off the saboteurs.</p></li>
        </ul>
        <div class="panel span-7 start-6"><div class="dg" data-diagram data-dg-still><script type="application/json">{"layout": "lanes", "curve": "curve", "alt": "Players join with a room code; the game server runs the lobby, the ready-up and reconnects, then starts the match.", "input": {"label": "Code", "icon": "ui:gamepad-2", "meta": "4 letters"}, "core": {"label": "Server", "icon": "ui:server"}, "lanes": [{"label": "Lobby", "icon": "ui:messages-square", "done": true}, {"label": "Ready", "icon": "ui:circle-check", "done": true}, {"label": "Rejoin", "icon": "ui:refresh-cw", "done": true}], "output": {"label": "Start", "icon": "ui:play", "done": true}}</script></div></div>
      </div>
    </div>
  </section>

  <section class="section statement" id="weekly" data-moment="giant-type-pass" data-moment-opts='{"image": "/assets/img/dungeon-run-1600.jpg", "travel": 60, "focusY": 60}' aria-labelledby="weekly-h" style="--h: 1">
    <div class="wrap">
      <h2 id="weekly-h" class="mo-gt__type">Weekly coin<br>prizes</h2>
      <div class="mo-gt__row">
        <p>Boards close each Sunday at 23:59:59 UTC. The Top 10 in every game are paid in coins, and every payout goes in a public log.</p>
        <a class="link" href="/leaderboards">See the payout log</a>
      </div>
    </div>
  </section>

  <section class="section ground-inverse" id="fair" aria-labelledby="fair-h" style="--hm: 2">
    <div class="wrap">
      <div class="section-head">
        <h2 id="fair-h">Every arcade score is checked on our server. <span class="muted">Your browser sends inputs, never a score.</span></h2>
      </div>
      <div class="grid grid--top">
        <ul class="rows span-5">
          <li><span class="rows__name">Replayed from our seed</span><p>The server picks each run’s seed and plays your inputs again at 60 Hz.</p></li>
          <li><span class="rows__name">Limits for every game</span><p>A run faster than real time, or past the game’s score ceiling, is turned down.</p></li>
          <li><span class="rows__name">Up to 600 coins a day</span><p>Games pay each account at most 600 coins a day, and a run is paid once.</p></li>
        </ul>
        <div class="panel span-7 start-6"><div class="dg" data-diagram data-dg-still><script type="application/json">{"layout": "lanes", "curve": "curve", "alt": "Your inputs go to the server, which replays the run and checks its speed, its score ceiling and duplicates before the score is saved.", "input": {"label": "Inputs", "icon": "ui:gamepad-2", "meta": "60 Hz"}, "core": {"label": "Replay", "icon": "ui:server"}, "lanes": [{"label": "Speed", "icon": "ui:timer", "done": true}, {"label": "Ceiling", "icon": "ui:gauge", "done": true}, {"label": "Once", "icon": "ui:copy-check", "done": true}], "output": {"label": "Saved", "icon": "ui:trophy", "done": true}}</script></div></div>
      </div>
    </div>
  </section>

  <section class="section" id="faq" aria-labelledby="faq-h">
    <div class="wrap">
      <div class="grid grid--top">
        <div class="span-5 stack-6">
          <div class="section-head"><h2 id="faq-h">Questions about coins and prizes</h2></div>
          <div class="frame frame--photo faq__photo"><img class="frame__img" src="/assets/img/slicer-sun-800.jpg" srcset="/assets/img/slicer-sun-480.jpg 480w, /assets/img/slicer-sun-800.jpg 800w" sizes="(max-width: 1023px) 100vw, 500px" alt="Cyber Slicer 2099: two notes on the lanes under a pink sun" width="800" height="640" loading="lazy" data-source="client" data-subject="in-game capture"></div>
        </div>
        <div class="faq span-7 start-6">
          <div class="faq__item"><h3>Do I need an account to play the arcade?</h3><p>No. You play as a guest straight away. Make an account later and your coins come with you.</p></div>
          <div class="faq__item"><h3>What do coins buy?</h3><p>Skins, effects, game gear and audio themes in the shop, plus a limited stock of sponsor vouchers.</p></div>
          <div class="faq__item"><h3>When are coin prizes paid?</h3><p>After the boards close on Sunday. Your best score in each game counts once.</p></div>
          <div class="faq__item"><h3>Can I play the arcade on a phone?</h3><p>Yes. Each game shows touch controls: a joystick, buttons or lane pads.</p></div>
        </div>
      </div>
    </div>
  </section>
</main>

<footer class="footer closing footer--dark ground-inverse g2m" id="contact" aria-labelledby="close-h">
  <div class="wrap">
    <div class="closing__cta close--word">
      <div class="section-head--split">
        <div><h2 id="close-h">Start a run in the arcade</h2><p class="t-lead">No download and no sign-up. This week’s boards close Sunday at 23:59 UTC.</p></div>
        <a class="btn btn--primary" href="/arcade">Play a game<svg class="m-arrow" viewBox="0 0 12 12" aria-hidden="true"><path class="m-arrow__stem" d="M1 6h8"/><path class="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5"/></svg></a>
      </div>
      <p class="close__word" aria-hidden="true">UltimatumRoom</p>
    </div>
    <div class="closing__links">
      <div class="grid">
        <div class="span-4 stack-4">
          <a class="nav__logo" href="#top"><span class="mark" data-mark="ring" aria-hidden="true"></span>UltimatumRoom</a>
          <p class="footer__lede">Browser games, weekly boards and five editorial desks.</p>
        </div>
        <div class="span-2 footer__col"><h3>Play</h3><ul><li><a href="/arcade">Arcade</a></li><li><a href="/leaderboards">Leaderboards</a></li><li><a href="/shop">Shop</a></li><li><a href="/account">Account</a></li></ul></div>
        <div class="span-2 footer__col"><h3>Read</h3><ul><li><a href="/reviews">Reviews</a></li><li><a href="/fashion">Style Lab</a></li><li><a href="/recipes">Recipes</a></li><li><a href="/news">News</a></li><li><a href="/blogs">Blogs</a></li></ul></div>
        <div class="span-2 footer__col"><h3>Company</h3><ul><li><a href="/about">About</a></li><li><a href="/press">Press</a></li><li><a href="/contact">Contact</a></li></ul></div>
        <div class="span-2 footer__col"><h3>Legal</h3><ul><li><a href="/privacy">Privacy</a></li><li><a href="/terms">Terms</a></li></ul></div>
      </div>
      <div class="footer__legal">
        <span>&copy; 2026 UltimatumRoom</span>
        <div class="socials"></div>
      </div>
    </div>
  </div>
</footer>

<script type="module" src="/assets/system.js"></script>
<script type="module" src="/assets/motion/motion.js"></script>
<script type="module" src="/assets/layout/layout.js"></script>
<script type="module" src="/assets/diagrams/mount.js"></script>
</body>
</html>
`;
