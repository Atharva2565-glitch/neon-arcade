# 🕹️ Neon Arcade — Playable Browser Games

**Pick a cabinet. Beat your best.** Forty-eight fully playable games running entirely in your browser — no downloads, no accounts, no backend. Built in the same dark-premium style as [CodeKhazana](https://atharva2565-glitch.github.io/codekhazana/).

![Neon Arcade lobby: dark premium theme with six game cards](docs/screenshot.png)

**Live site:** https://atharva2565-glitch.github.io/neon-arcade/ *(after first deploy)*

## 🎮 Games

| Game | How to play |
|---|---|
| 🐍 Snake | Arrows / WASD / on-screen D-pad. Eat apples, grow, don't bite yourself — it speeds up as you grow. |
| 🏓 Pong | Mouse or touch drag. First to 7 against the AI. |
| 🧱 Brick Breaker | Mouse to move, click/Space to launch. 3 lives, levels rebuild faster. |
| 🐦 Flappy | Click / tap / Space to flap through the pipes. |
| 🃏 Memory Match | Flip cards to find all 8 pairs in the fewest moves. |
| 🔢 2048 | Arrow keys / WASD / swipe to slide and merge tiles into 2048. |
| 🧩 Tetris | ←→ move · ↑ rotate · ↓ soft drop · Space hard drop. Next-piece preview and levels. |
| 👾 Space Invaders | ←→ / mouse move · Space or click to fire. Waves get faster and lower. |
| 💣 Minesweeper | Click reveals (first click always safe), right-click flags. Beat the clock. |
| ❌ Tic-Tac-Toe | Click a square — the AI plays near-perfect minimax. Wins are tallied. |
| 🔤 Hangman | Click letter tiles to guess the tech word before 6 mistakes. |
| 🔴 Simon | Watch the light sequence, repeat it back — every round adds one. |
| 🎯 Aim Trainer | 30 seconds of mouse/touch target-clicking. Smaller target, bigger points. |
| ⚡ Reaction Time | Wait for green, then tap — your reaction time in milliseconds. |
| 🍉 Fruit Ninja | Drag/swipe to slice flying fruit — bombs and dropped fruit cost lives. |
| 🟦 Neon Dash | One-button auto-runner: click/Space/↑ to jump the spikes. |
| 🎯 Cannon Strike | ↑↓ aim, ←→ power, Space fire — demolish the towers in 10 shells. |
| 🏗️ Stack Tower | Click/Space to drop the sliding block dead-center and build up. |
| 🏎️ Highway Dodge | Steer through traffic (←→/A/D), Space for nitro. Near misses pay. |
| 🟩 Wordle | Guess the 5-letter word in 6 tries — green/yellow/grey feedback. |
| 🔢 Sudoku | Tap a cell, tap a number. Mistakes count; fastest solve is your record. |
| 🔨 Whack-a-Mole | Bop the moles for 30 seconds — streaks add bonus points. |
| 🎨 Color Clash | The Stroop test: click the INK color, ignore the word. 30 seconds. |
| 🧠 Brain Quiz | 10 rapid-fire maths/capital questions against a 10-second clock. |
| 🦘 Doodle Jump | Bounce upward forever — steer to platforms, edges wrap around. |
| 🐔 Crossy Road | Hop lanes of traffic (arrows/WASD/tap) — how far can you get? |
| 💎 Gem Survivors | Auto-fire arena survival: waves, gems, level-up upgrades. |
| 🏰 Tower Defense | Build/upgrade towers (50g) and stop the waves reaching your base. |
| ☄️ Asteroid Dodge | Steer through rock rain, grab stars, survive the storm. |
| 🔴 Connect Four | Drop discs against a depth-4 minimax AI. |
| 🎨 Mastermind | Crack the 4-color code in 10 guesses (black = exact, white = close). |
| 💡 Lights Out | Toggle lights and their neighbours — all dark in fewest moves. |
| 🐵 Chimp Test | Click 1→2→3… from memory after the numbers hide. Beat level 12. |
| 🔀 Word Scramble | Unscramble words against a 60-second total clock. |
| 🃏 Blackjack | 1,000-chip bankroll vs the dealer. Blackjack pays 3:2. |
| 🎰 Slot Machine | 50-chip spins, pair pays 75, three diamonds pay 1,000. |
| 🟡 Pac Rush | Gobble pellets, grab power pellets to flip the hunt on 4 ghosts. |
| 🚁 Chopper | Hold to climb through the cave, release to sink — don't touch rock. |
| 🚀 Star Strike | Vertical shmup with auto-fire, twin/triple guns and hull lives. |
| ⛏️ Gem Digger | Dig tunnels for gems — boulders fall when undermined. |
| ⌨️ Type Strike | Type falling words to slice them down before they breach. |
| 📦 Delivery Dash | Race packages across the city blocks against the clock. |
| ⚫ Reversi | Outflank the greedy AI on the 8×8 board — corners win games. |
| 💎 Gem Match | Swap neighbours, chain cascades, 90-second score chase. |
| 🖼️ Picross | Nonogram clues reveal the hidden picture — beat the clock. |
| 🔎 Word Search | Tap first-then-last letter to bag 5 hidden words. |
| 🍪 Cookie Clicker | Click, buy buildings, idle-bake your way to a record hoard. |
| 🃏 Higher or Lower | Call the next card — streaks pay, one miss ends the run. |

## ✨ Features

- **Best scores saved locally** — per-game records (fewest moves for Memory) in `localStorage`, shown on every lobby card and in the HUD. Nothing leaves your browser.
- **WebAudio bleeps** — tiny synthesized sounds for hits, points and game over, with a mute toggle persisted across visits.
- **Dark premium design** — near-black glass, violet→cyan gradient accent, floating glass top bar — fully responsive, touch controls included.
- **A real hub** — 48 cabinets with live search and category filters (Classic, Puzzle, Arcade, Reflex, Versus AI, Word), NEW badges on fresh games, and per-game play counts on every card.
- **Instant play** — one shared canvas/DOM engine, each game starts the moment you click its card. The Lobby button exits cleanly and Restart re-deals any cabinet (listeners are aborted, timers guarded).

## 🚀 Run locally

No build step, no dependencies:

```bash
git clone https://github.com/Atharva2565-glitch/neon-arcade.git
cd neon-arcade
python -m http.server 8000
# visit http://localhost:8000
```

## 📁 Project structure

```
index.html   # lobby hero + game stage shell
style.css    # dark premium theme (glass, violet→cyan accent)
script.js    # lobby (search/filters), stage plumbing, and all forty-eight games
```

## Author

**Atharva Suryawanshi** — BCA student & developer
Portfolio: https://atharva2565-glitch.github.io/code-with-atharva-portfolio/

## License

MIT — see [LICENSE](LICENSE).
