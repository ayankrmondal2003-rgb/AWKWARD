# AWKWARD: Survive the Family Function

> Everybody wants to talk. You just want to get home.

A single-player 3D browser game made for **LARPATHON**. You are at a big Indian family function with six obligations, about five minutes and one **social battery**. Twenty relatives and vendors have their own plans, and some of those plans are you.

**▶ Play it now: https://awkward-zeta.vercel.app/**

No account, no download, no API key and no real personal information needed.

![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white) ![Three.js](https://img.shields.io/badge/Three.js-000000?logo=threedotjs&logoColor=white) ![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white) ![Vercel](https://img.shields.io/badge/Vercel-000000?logo=vercel&logoColor=white)

## Contents

- [Screenshots](#screenshots)
- [Features](#features)
- [Six worlds](#six-worlds)
- [How to play](#how-to-play)
- [System flow](#system-flow)
- [Architecture](#architecture)
- [The game loop](#the-game-loop)
- [How the relatives think](#how-the-relatives-think)
- [Optional AI dialogue](#optional-ai-dialogue)
- [Run it locally](#run-it-locally)
- [Project structure](#project-structure)
- [Testing](#testing)
- [Deployment](#deployment)
- [Known limits](#known-limits)
- [Credits](#credits)

## Screenshots

**Pick your function on the first page**

![First page with the six worlds](screenshots/first-page.jpg)

| Diwali: light the courtyard diyas | Birthday: every reply costs battery |
| --- | --- |
| ![Diwali courtyard at night](screenshots/diwali.jpg) | ![Choosing a reply at the birthday party](screenshots/birthday-replies.jpg) |
| **The family photo, with you in it** | **Housewarming: boil the milk till it spills** |
| ![Family photo at the birthday party](screenshots/family-photo.jpg) | ![Kitchen in the housewarming world](screenshots/housewarming.jpg) |

**Choose another world and the whole page changes**

![First page in the family reunion world](screenshots/family-reunion.jpg)

## Features

- **Six worlds**, each with its own floor plan, tasks, decorations, clothes, conversations and music
- **Autonomous relatives** with goals, eyesight, memory and gossip
- **Social battery, reputation (Izzat) and attention (Nazar)** to balance
- **A family photo** with a 3-2-1 countdown and your own character in the picture
- **A family group on the phone.** Ignore someone and the chugli starts there
- **Character creator:** outfit, colours, skin, hair, pagdi, accessories, height and build
- **Four modes and three difficulty levels**
- **Hinglish or English**, keyboard or touch
- **Original music and sound effects**, generated in the browser with the Web Audio API

## Six worlds

| World | Place | Main tasks (then say goodbye) | Side quest | Music |
| --- | --- | --- | --- | --- |
| Wedding | Palace hall with stage, mandap and baraat | Shagun gift, elders' blessing, congratulate, family photo, dinner | Steal the groom's shoes | Shehnai and dhol |
| Diwali | Haveli courtyard at night with a round rangoli | Light the diyas, share mithai, elders' blessing, last-minute safai, a sparkler for Ish | Find the kaju katli | Santoor and tabla |
| Birthday | Backyard with a bouncy castle and a big cake | Blow up balloons, bring the cake knife, wish Anika, family photo, return gifts | Find the candles | Party pop |
| Family reunion | Park with a banyan tree, cricket pitch and bonfire | Collect tiffins, score four runs, take the roll call, hear the elders' stories, eat | Find the old album | Guitar and whistle |
| Engagement | Formal garden with a ring stage, fountain and piano | Make a bouquet, switch on the fairy lights, family photo, rose water welcome, play the couple's song | Find the ring box | Strings and santoor |
| Housewarming | A house with six rooms and a front yard | Unpack boxes, boil the milk till it spills, survive the tile opinions, hang the toran, water the plants | Find the keys | Bansuri and temple bell |

## How to play

Pick a world and a mode, dress your character and walk in. Finish all six obligations with enough reputation, then leave through the gate.

| Meter | What it means |
| --- | --- |
| **Social battery** | Drains through chats, crowds and running. At zero the night is over. The garden, chai, golgappe and ladoos restore it, within limits. |
| **Reputation (Izzat)** | Comes from kindness and finished tasks. You need enough of it to leave. |
| **Attention (Nazar)** | Rises when people see you run or ignore them. A polite no lowers it. |

| Difficulty | Time | Reputation to leave | Relatives |
| --- | --- | --- | --- |
| Easy | 6:30 | 30 | Patient, cheaper chats |
| Medium | 5:00 | 40 | Normal |
| Hard | 3:30 | 60 | Nosy, fast, costly chats, score x1.2 |

**Modes:** the full function, Speedrun (3 minutes on Medium), Aaj ka Function (one seed per date, the same for everyone) and Rishtedaar Survival (endless requests).

| Key | Action |
| --- | --- |
| W A S D or arrows | Move |
| Shift | Run (costs battery, and relatives notice) |
| E | Talk, pick up, use |
| 1 to 4 | Choose a reply, or use an item |
| Esc | Politely excuse yourself, or pause |
| M, P, I | Map, phone, items |
| C | Change your look |
| N | All sound on or off |
| ` (backquote) | Show what each guest is thinking |

On a phone there is a thumb stick, a run button and one action button.

## System flow

What happens from opening the page to the result screen.

```mermaid
flowchart TD
    A([Open the game]) --> B[Load the save from localStorage]
    B --> C[First page: pick a world, difficulty and mode]
    C --> D[Dress your character]
    D --> E[Create the world: layout, 20 guests, six obligations, seeded schedule]
    E --> F[Play]
    F --> G{What do you do?}
    G -->|Do a task| H[Obligation moves forward]
    G -->|Talk to a guest| I[Pick one of the replies]
    G -->|Ignore or run| J[Attention rises and guests remember]
    G -->|Rest, chai or snacks| K[Battery recovers]
    I --> L[Battery, reputation and memory change]
    J --> M[Chugli in the family group]
    H --> N{Battery or time at zero?}
    K --> N
    L --> N
    M --> N
    N -->|Yes| X[The night is over]
    N -->|No| O{All six done and enough reputation?}
    O -->|Not yet| G
    O -->|Yes| P[Leave through the gate]
    P --> Q[Score, tier and awards]
    X --> Q
    Q --> R[Save the best score]
    R --> C
```

Rishtedaar Survival is the exception: it has no exit, and it runs until the battery is empty.

## Architecture

The game rules are plain TypeScript and never touch the page. The interface sends inputs to the rules, the rules update one `World` object, and the renderer draws it. That separation lets the tests play complete evenings without a browser.

```mermaid
flowchart TB
    subgraph Browser
        UI["Interface: src/ui<br/>menus, HUD, phone, creator, touch"]
        subgraph Rules["Game rules: src/game"]
            CORE["core<br/>World state, fixed-step tick, seeded random"]
            AI["ai<br/>goals, states, paths, perception, memory, director"]
            SYS["systems<br/>missions, conversations, family chat, scoring, saves"]
            CFG["config<br/>balance, worlds, layouts, tasks, guests, script"]
        end
        R3D["Renderer: src/render<br/>Three.js venue, characters, camera"]
        AUD["Audio: src/services<br/>synthesised music and effects"]
        DC["Dialogue client: src/services/dialogue.ts"]
        LS[("localStorage<br/>settings, looks, best scores")]
    end
    subgraph Vercel
        ST["Static files: dist"]
        API["Server function: api/dialogue.js"]
    end
    LLM["Language model providers<br/>optional"]

    ST --> UI
    UI -->|inputs| CORE
    CORE --> AI
    CORE --> SYS
    CFG --> CORE
    CFG --> AI
    CFG --> SYS
    CORE -->|events| UI
    UI -->|draws the World| R3D
    UI --> AUD
    UI --> DC
    SYS <--> LS
    DC -.->|only if enabled| API
    API -.-> LLM
```

| Layer | Folder | Responsibility |
| --- | --- | --- |
| Interface | `src/ui` | Screens, HUD, input, touch controls, phone, character creator |
| Rules | `src/game` | Everything that decides an outcome |
| Renderer | `src/render` | Draws the current `World`. It decides nothing |
| Services | `src/services` | Audio, music and the optional dialogue client |
| Server | `api/dialogue.js` | Keeps provider keys off the browser and checks every request and reply |

## The game loop

The rules always advance in fixed steps of 1/30 second, whatever the screen's frame rate. The renderer blends between two steps to keep movement smooth. World setup, schedules and guest choices use a seeded random generator, which is what makes the daily function the same for everyone.

```mermaid
sequenceDiagram
    participant B as Browser frame
    participant UI as Interface
    participant T as tick (1/30 s)
    participant G as Guests
    participant R as Renderer
    B->>UI: requestAnimationFrame
    loop While a full step is due
        UI->>T: Player input
        T->>T: Clock, battery, failure check
        T->>T: Player action, movement, exit
        T->>G: Perceive (5 times a second) and act
        G-->>T: New positions, states and memories
        T->>T: Director: dinner, dancing, photo, quests
        T-->>UI: Events for sounds, messages and results
    end
    UI->>R: Draw the World, blended between steps
```

## How the relatives think

This is the core of the game, and it runs entirely in the browser without a language model.

1. **Goals.** Each guest scores activities such as eating, dancing, socialising, resting or looking for you. The scores use personality, needs, events and what they last saw. The highest score wins.
2. **Movement.** A* finds the path on a grid. When you invite Papa and Riya to the photo, they really walk to the stage.
3. **Perception.** A guest sees you only within range, inside a 110 degree field of view and with a clear line of sight. Walls and furniture block it. The cones on the floor show the same test.
4. **Memory.** Guests remember being ignored, a boundary, a long chat or a sprint. It changes what they say and do, and some of it spreads as gossip.
5. **Director.** It schedules dinner, dancing, the photo call and side quests, and leaves room between big moments.

```mermaid
flowchart LR
    A[Score possible goals] --> B[Walk there with A*]
    B --> C[Do it: eat, dance, chat, rest]
    C --> A
    P{Can they see you?<br/>Range, direction, line of sight} -->|Yes, and curious| D[Approach and call out]
    A --> P
    D -->|You answer| E[Conversation]
    D -->|You walk away| F[Remember being ignored]
    E --> G[Remember the choice]
    F --> H[Gossip and family group]
    G --> A
    H --> A
```

Press the backquote key during a game to see each guest's current state, goal and attention.

## Optional AI dialogue

A language model can rewrite the **wording** of some wedding lines. It is off unless a key is set on the server. These lines are marked `AI` in the game.

```mermaid
sequenceDiagram
    participant G as Game
    participant S as api/dialogue.js
    participant M as Model provider
    G->>S: Fixed categories only (guest, mood, place)
    S->>S: Rate limit, size limit, schema check
    S->>M: Prompt, with the key kept on the server
    alt Valid reply in time
        M-->>S: One line and short reactions
        S->>S: Check length and format
        S-->>G: Wording only
    else Off, slow or invalid
        S-->>G: Error
        G->>G: Use the built-in script
    end
```

- Player text is never sent. The model only gets fixed categories.
- The model cannot change costs, choices or outcomes.
- Lines are fetched ahead of time, so the game never waits for one.

To turn it on, copy `.env.example` to `.env`, fill in one or more keys and restart. On a host, set the same names as server environment variables. **Never prefix them with `VITE_`**, which would put them in the browser bundle. `.env` is ignored by git.

## Run it locally

Needs Node 22.12 or newer.

```bash
git clone https://github.com/ayankrmondal2003-rgb/AWKWARD.git
cd AWKWARD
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

## Project structure

```text
AWKWARD/
├── api/
│   └── dialogue.js        Optional AI wording (server function)
├── public/                Icon
├── screenshots/           Images used in this README
├── src/
│   ├── main.ts            Entry point
│   ├── game/
│   │   ├── core/          World state, tick, collision, seeded random
│   │   ├── ai/            Goals, states, pathfinding, perception, memory, director
│   │   ├── systems/       Missions, conversations, family chat, scoring, saves
│   │   └── config/        Balance, worlds, layouts, tasks, guests, wardrobe, script
│   ├── render/            Three.js scene, characters, venues, props
│   ├── services/          Audio, music, dialogue client
│   └── ui/                Screens, HUD, phone, creator, styles
├── tests/                 Unit tests, evening bot, browser pilot
├── .env.example           Names of the optional keys
└── vite.config.ts
```

## Testing

`npm test` runs without a browser and covers:

- Rules: costs, cooldowns, recovery limits, exit conditions, scoring and saves
- Perception and autonomy: line of sight, field of view, guests acting on their own
- Layouts: every task spot can be reached in every world
- Full evenings: a bot plays complete games and wins in all six worlds
- The dialogue route: disabled, failing and invalid replies

`tests/pilot.js` steers the real game in a browser with the same inputs as a player.

## Deployment

On Vercel, import the repository and accept the detected Vite settings (build `npm run build`, output `dist`). `api/dialogue.js` becomes a server function. Any static host also works, and dialogue then uses the built-in script.

## Known limits

- Touch controls were tested at phone sizes in a desktop browser, not on a real phone.
- The AI dialogue route was tested with mock replies. No real provider has been called yet.
- AI wording is used only in the wedding world.
- There is no online leaderboard or multiplayer. Scores stay in your browser.

## Credits

Characters, venues, music and sound effects are generated by code in this repository. Built with AI coding assistance.

| Used | Licence |
| --- | --- |
| [Three.js](https://threejs.org) | MIT |
| Rozha One, Hind and Lilita One, via Fontsource | SIL OFL 1.1 |
| Vite, Vitest, TypeScript (development only) | MIT, MIT, Apache 2.0 |
