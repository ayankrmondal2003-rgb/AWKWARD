# AWKWARD: Survive the family function

A single-player browser game made for LARPATHON. You are at a big Indian family function: a wedding, Diwali, a birthday, a family reunion, an engagement or a housewarming. You have six obligations, five minutes and a social battery. Twenty relatives and vendors have their own plans, and some of those plans are you.

It needs no account, no API key and no real personal information to play.

**Play it now: https://awkward-zeta.vercel.app/**

## Play it locally

Needs Node 22.12 or newer.

```
npm install
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm test` | Rules, autonomy and full simulated evenings |
| `npm run typecheck` | TypeScript check |
| `npm run build` | Type check and production build into `dist/` |
| `npm run preview` | Serve the production build |

## Six worlds

Choose where to play on the first page. Each world is its own place with its own floor plan, furniture, gate and main tasks. The light, music, conversations, guests' clothes and your own wardrobe change too.

| World | Place | Main tasks (then say goodbye) | Side quest | Music |
| --- | --- | --- | --- | --- |
| Wedding | Palace hall with stage, mandap and baraat | Shagun gift, elders' blessing, congratulate, family photo, dinner | Steal the groom's shoes | Shehnai and dhol |
| Diwali | Haveli courtyard at night with a temple, lamp towers and a round rangoli | Light the diyas, share mithai, elders' blessing, last-minute safai, a sparkler for Ish | Find the kaju katli | Santoor and tabla |
| Birthday | Backyard with a side gate, bouncy castle, slide and a big cake | Blow up balloons, bring the cake knife, wish Anika, family photo, return gifts | Find the candles | Party pop |
| Family reunion | Park with a banyan tree, cricket pitch, pond, tents and bonfire | Collect tiffins, score four runs, take the roll call, hear the elders' stories, eat | Find the old album | Guitar and whistle |
| Engagement | Formal garden with a floral ring stage, pergola, fountain and piano | Make a bouquet, switch on the fairy lights, family photo, rose water welcome, play the couple's song | Find the ring box | Strings and santoor |
| Housewarming | A real house with six rooms and a front yard | Unpack boxes, boil the milk till it spills, survive the tile opinions, hang the toran, water the plants | Find the keys | Bansuri and temple bell |

Optional AI lines are used only at the wedding; the other worlds use written lines. The rules, timings and scoring are the same in all six, and tests check that every spot can be reached and every evening can be won. All music is original and made in the browser. Best scores and your look are saved separately for each world.

## How to play

Pick a world and a mode on the first page, then dress your character before walking in: outfit, colours, skin, hair, pagdi, accessories, height, build and an optional nickname. It is saved in your browser only. You can also change it from **Mera look** on the first page, or during a game with the clothes button, C or the pause menu. The clock stops while you change.

Finish all six obligations with enough reputation, then leave through the gate.

| Difficulty | Time | Reputation to leave | Relatives |
| --- | --- | --- | --- |
| Easy | 6:30 | 30 | Patient, cheaper chats |
| Medium | 5:00 | 40 | Normal |
| Hard | 3:30 | 60 | Nosy, fast, costly chats, score x1.2 |

Best scores are kept separately for each difficulty. The daily run is always Medium.

| Key | Action |
| --- | --- |
| W A S D or arrows | Move |
| Shift | Run (costs battery, and relatives notice) |
| E | Talk, pick up, use |
| 1 to 4 | Choose a reply, or use an item |
| Esc | Politely excuse yourself, or pause |
| M, P, I | Map, phone, items |
| C | Change your look |
| N, or the speaker button | All sound on or off |
| ` (backquote) | Show what each guest is thinking |

On a phone there is a thumb stick, a run button and one action button.

- **Social battery** drains through chats and crowds. At zero the night is over. The garden, chai, golgappe and ladoos restore it, within limits.
- **Reputation** (Izzat) comes from kindness and finished tasks.
- **Attention** (Nazar) rises when people see you run or ignore them. Walking past costs nothing, and saying a polite no lowers it.

**The venue** is about 40 x 33 m, and different in each world. At the wedding it has a stage, dance floor, baithak, buffet, garden, shagun counter, mandap, mehndi corner, chaat gali and a baraat lane.

**The phone** (P) has a family WhatsApp-style group. Ignore someone and the chugli starts there; one sorry per complaint helps. A quick look is free, but if you keep staring, people notice and Izzat drops.

**The family photo** has a 3-2-1 countdown, then a real picture of the stage with your character in it.

**Side favours** include joota chupai (steal the groom's shoes), getting mehndi done and showering petals at the mandap.

**Language:** the game speaks Hinglish. English is in Settings under Language / Bhasha.

**Modes:** Shaadi (5 minutes), Speedrun (3 minutes), Aaj ka Function (one seed per date), Rishtedaar Survival (endless requests).

## Where the AI is

**The guests are autonomous agents.** This is the core of the game and it runs entirely in the browser.

- *Goals.* Each guest scores possible activities (eat, dance, socialise, rest, look for you) from personality, mood, place and events, then acts through a state machine.
- *Movement.* A* paths on a grid. When you invite Papa and Riya to the photo, they really walk to the stage.
- *Perception.* Range, field of view and line of sight. Furniture and walls block it. The cones on the floor are the same test the guest uses.
- *Memory.* Guests remember being ignored, a boundary, a long chat or a sprint. It changes what they say and do, and some of it spreads as gossip.
- *Director.* Schedules dinner and dancing, and spaces out interruptions.

Press backquote during a game to watch each guest's current state, goal and attention.

**A language model can optionally rewrite the wording.** With a provider key on the server, some opening lines and reactions are written live and marked `AI`. The model gets only fixed categories, never free text from the player. It cannot change costs, choices or outcomes. If it is off, slow or returns something invalid, the built-in script is used.

### Turning on live dialogue

Copy `.env.example` to `.env`, fill in one or more keys and restart. On a host, set the same names as server environment variables. Never prefix them with `VITE_`, which would put them in the browser bundle. `.env` is ignored by git.

## Code map

| Path | Contents |
| --- | --- |
| `src/game/config` | Balance numbers, venue, guests, script |
| `src/game/core` | World state, fixed-step tick, seeded random |
| `src/game/ai` | Goals, state machine, pathfinding, perception, memory, director |
| `src/game/systems` | Missions, conversations, scoring, saves |
| `src/render` | Three.js venue, characters, camera |
| `src/ui` | Menus, HUD, touch controls |
| `src/services` | Synthesised audio, dialogue client |
| `api/dialogue.js` | Server route for optional AI wording |
| `tests` | Unit tests, a bot that plays whole evenings, a browser pilot |

The game rules never touch the DOM, so the tests play complete evenings without a browser.

## Deploying

On Vercel, import the GitHub repository and accept the detected Vite settings (build `npm run build`, output `dist`). `api/dialogue.js` becomes a server function. A static host also works; dialogue then uses the built-in script.

## Acceptance tests

Run on 22 December 2026, on Windows 11 with Intel Iris Xe graphics, in Chromium. "Pilot" is a script that plays the real browser game. "Bot" is a script that plays the rules without a browser.

| ID | Result | Evidence |
| --- | --- | --- |
| A01 Fresh load, no account or key | Pass | Local production build and https://awkward-zeta.vercel.app/ (22 Dec 2026): loads signed out, scripted full run won, no game errors. The hosted run was done before the Hinglish, bigger-map, phone and character updates |
| A02 Movement and collision | Pass | 6,000 random moves stay inside the venue and out of furniture; every spot is reachable |
| A03 Timer | Pass | Runs with the map open, stops on pause and lost focus, resets to 5:00 |
| A04 Six missions, photo guests walk | Pass | Pilot and bot runs; rewards cannot repeat |
| A05 Exit gate | Pass | Unit test for the missing-requirement message; pilot win |
| A06 Recovery caps, both losses, retry | Pass | Unit tests; both losses and retry triggered in the browser |
| A07 Autonomous guests, occlusion | Pass | Autonomy test and perception tests |
| A08 Ignoring, walking, boundaries | Pass | Unit tests |
| A09 Costs once, no farming | Pass | Unit tests |
| A10 Winnable seeds, photo fallback | Pass | Bot wins 12 of 12 seeds in each active play style tested |
| A11 Clean restart, saves persist | Pass | Restart state checked in the browser. Best score and settings survive refresh |
| A12 AI off or failing | Pass, with a mock | Disabled, HTTP error, bad JSON and unknown action tested. **No real provider has been called yet**, because no key was available |
| A13 Mobile and touch | **Partly run** | Emulated at 375x812 and 812x375: stick, action button and replies. Not tested on a real phone, and no full game was played by keyboard alone |
| A14 Production build, FPS, licences | Pass | No console errors. About 60 fps at high quality, and at low quality in a small window |
| A15 Daily seed, scores per mode, bad save | Pass | Unit tests; a corrupted save was also tried in the browser |

## Differences from the product spec

- The interface is plain TypeScript and DOM instead of React and Zustand, to keep the build small.
- Balance was tuned with the bot: stronger battery drain while busy, a 4 second window to answer a greeting, faster approaching guests, and dinner opening about a minute in.
- After Kabir asks for the photo, one other relative can offer to send a missing guest to the stage.
- The spec's extra attention penalty for accepting an invitation and then vanishing is not implemented.
- AI wording is fetched ahead of time with a longer timeout than the spec, but the game never waits for it.

**Not built:** campaign venues, cosmetics, online leaderboard, multiplayer.

## Credits

Characters, venue, music and sound effects are generated by code in this repository. Built with AI coding assistance.

| Used | Licence |
| --- | --- |
| [Three.js](https://threejs.org) | MIT |
| Rozha One, Hind and Lilita One, via Fontsource | SIL OFL 1.1 |
| Vite, Vitest, TypeScript (development only) | MIT, MIT, Apache 2.0 |
