# Fireboy & Watergirl – Multiplayer Edition

A complete, polished 2D cooperative puzzle-platformer inspired by **Fireboy and Watergirl**, built with **HTML5, CSS3, JavaScript, Canvas API, LocalStorage**, and **serverless WebRTC Peer-to-Peer multiplayer via PeerJS**.

---

## Play Online (Free GitHub Pages Hosting)

Live hosted URL: **https://darkuzam.github.io/fireboy-watergirl-multiplayer/**

Share a room with friends either by sending the **6-character room code** or clicking **Copy Invite Link** in the lobby — opening `?room=ABC234` automatically joins your game!

---

## Features

- **Two Elemental Heroes**
  - **Fireboy**: Walks through lava, collects fire gems, defeated by water and green toxic pools.
  - **Watergirl**: Walks through water, collects water gems, defeated by lava and green toxic pools.
- **No Dedicated Game Server (WebRTC P2P via PeerJS)**
  - Host creates a room and receives a unique **6-character room code**.
  - Guest joins directly with that code using WebRTC DataChannels.
  - **Host-authoritative simulation**: the host runs all physics, collisions, switches, doors, elevators, gem pickups, and win/loss checks.
  - **Anti-cheat / Safe validation**: the guest only sends sanitized boolean input flags (`left`, `right`, `jump`, `seq`). Forged positions, velocities, gems, or win packets are ignored by the host.
  - **Smooth interpolation** prevents jitter or teleporting between snapshots.
  - **Automatic & manual reconnection**, live connection status (`Connecting` / `Connected` / `Disconnected`), RTT ping readout, **Copy Room Code**, and **Leave Room** buttons.
- **5 Playable Temples**
  1. **Forest Temple** — Elemental pools, gems, pressure plates & linked doors.
  2. **Light Temple** — Toggleable levers & radiant elevators.
  3. **Ice Temple** — Slippery frozen floors & continuously moving platforms.
  4. **Crystal Temple** — Split starts & multi-switch crystal gates (require both switches!).
  5. **Ancient Temple** — Grand finale combining levers, plates, ice bridge, moving ferries, elevators & toxic pits.
- **Full Puzzle Mechanics**
  - Pressure plates, levers, doors & multi-lock gates, moving platforms, elevators, lava/water/toxic pools, collectible gems, and color-coded conduit lines showing switch links.
- **Polished Presentation**
  - Cartoon-style Canvas 2D visuals with 5 unique temple themes, parallax pillars/arches, light shafts, animated wave pools with glow, expressive animated character rigs, particles, screen shake, and procedural Web Audio SFX & temple ambience.
  - Full menus: Play Solo, Create Multiplayer Room, Join Multiplayer Room, Level Selection, Settings, How to Play, Pause, Win, Lose, and Disconnect overlays.
  - Progress (stars, best times, gem records), settings, and **customizable keybinds** persisted in `localStorage`.
  - Responsive 16:9 stage with touch controls on mobile devices.

---

## Controls

Default controls (customizable in **Settings**):

| Character | Move Left | Move Right | Jump |
| --- | --- | --- | --- |
| **Fireboy** | `A` | `D` | `W` |
| **Watergirl** | `←` | `→` | `↑` |

- `Esc`: Pause / Resume
- `R`: Quick Restart (Solo / Host)

In **multiplayer**, strict role isolation prevents players from accidentally controlling each other's characters:
- **Host** controls **Fireboy** only.
- **Guest** controls **Watergirl** only.
- **Solo** lets one player control both characters simultaneously (or two players share one keyboard).

---

## How to Run Locally

### Option 1: Offline Solo Mode (Zero Setup)
Double-click `index.html` to open it directly in any modern browser (Chrome, Edge, Firefox, Safari). Solo mode works **100% offline** with no build step or server.

### Option 2: Recommended Local HTTP Server (for Solo + Multiplayer)
Serving over `http://localhost` ensures Clipboard API (`Copy Room Code`) and WebRTC work smoothly across browsers:

```bash
# Using Python 3
cd fireboy-watergirl-multiplayer
python -m http.server 8080
```

Or with Node.js:

```bash
npx serve .
```

Then open `http://localhost:8080` in your browser. To test multiplayer on one computer, open **two separate browser windows** (or one regular + one incognito): click **Create Multiplayer Room** in Window 1, copy the 6-character code, and click **Join Multiplayer Room** in Window 2.

---

## How Serverless Multiplayer Works (Signaling, STUN & TURN)

This game uses **no dedicated game server**, **no database**, and **no paid networking services**:

1. **PeerJS Public Signaling (`0.peerjs.com`)**
   - Used *only* to exchange initial WebRTC connection offers/answers using the 6-character room code.
   - Once connected, all gameplay data flows **directly peer-to-peer** between the two browsers.
2. **STUN Servers (Enabled by Default)**
   - Public Google & Cloudflare STUN servers discover each player's public IP/port so WebRTC can traverse typical home routers/NATs.
3. **Optional TURN Relay (Strict NAT / Corporate Firewalls)**
   - Some symmetric NATs or strict firewalls block direct P2P traffic.
   - If you ever experience connection failures across different networks, you can optionally enter your own TURN server URL, username, and credential in **Settings → Optional TURN Fallback**.
   - **Offline note**: Solo mode works offline. Multiplayer requires an active internet connection for PeerJS signaling and STUN.

---

## Project Structure

```
fireboy-watergirl-multiplayer/
  index.html          # Main HTML shell, menus, lobby, HUD & modals
  css/styles.css      # Responsive 16:9 layout, temple UI theme & animations
  js/
    storage.js        # LocalStorage save data, custom keybinds & TURN config
    audio.js          # Procedural Web Audio API SFX & temple ambience
    levels.js         # 5 handcrafted temple levels with puzzle definitions
    physics.js        # Authoritative simulation, collisions & snapshot sync
    network.js        # PeerJS WebRTC P2P manager & strict packet validation
    renderer.js       # Canvas 2D cartoon renderer, themes, glow & particles
    input.js          # Keyboard/touch input with role isolation & rebinding
    ui.js             # Screens, lobby, level select, settings & HUD updates
    main.js           # Fixed-timestep game loop & mode orchestration
  README.md
```
