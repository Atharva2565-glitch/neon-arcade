# 🕹️ Neon Arcade — Playable Browser Games

**Pick a cabinet. Beat your best.** Six fully playable games running entirely in your browser — no downloads, no accounts, no backend. Built in the same dark-premium style as [CodeKhazana](https://atharva2565-glitch.github.io/codekhazana/).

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

## ✨ Features

- **Best scores saved locally** — per-game records (fewest moves for Memory) in `localStorage`, shown on every lobby card and in the HUD. Nothing leaves your browser.
- **WebAudio bleeps** — tiny synthesized sounds for hits, points and game over, with a mute toggle persisted across visits.
- **Dark premium design** — near-black glass, violet→cyan gradient accent, floating glass top bar — fully responsive, touch controls included.
- **Instant play** — one shared canvas engine, each game starts the moment you click its card. `Esc`-free navigation via the Lobby button; Restart re-deals any cabinet.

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
script.js    # lobby, stage plumbing, and all six games
```

## Author

**Atharva Suryawanshi** — BCA student & developer
Portfolio: https://atharva2565-glitch.github.io/code-with-atharva-portfolio/

## License

MIT — see [LICENSE](LICENSE).
