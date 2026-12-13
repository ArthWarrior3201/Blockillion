# ⛏️ Blockillion

**A 3D-ish blocky daily trivia game where the RAREST correct answer wins.**

Name a hostile mob. Everyone says *Zombie* (10 points). Almost nobody says *Bogged*, and that's worth **100**, a true *One in a Blockillion* answer.

## Features

- 🗺️ **Infinite Digs**: every player starts at **Dig 1** and digs deeper forever, through Grassland, Stone Caves, Deepslate, the Nether, the End and the Void. Earn up to ⭐⭐⭐ per dig, replay any dig to improve, and every 10th dig is a ⚡ **Boss Dig** with double rewards.
- 📡 **Live rarity that switches on by itself**: every correct answer is counted on a shared counter. Once a prompt has collected enough real answers (100 by default), it automatically switches to **LIVE** rarity ("📡 40 of 501 players said this"), a LIVE badge appears, and all the wording follows.
- 💎 **Percentile ore tiers**: an answer's tier depends on how many of the other answers were *more popular* than yours: Coal 10 · Iron 15 · Gold 30 · Diamond 60 · Emerald 85 · **Netherite 100**.
- 🎒 **Items and hotbar**: Spyglass (hint for a rare answer), Clock (+10 s in Endless) and Totem of Undying (saves your last heart).
- 📜 **Daily quests**: 3 new quests every day, with emerald rewards and a Totem bonus for finishing all three.
- 🎨 **Modern UI**: charcoal panels, chunky green buttons, a player head and name, plus a bottom HUD with an XP bar and hotbar.
- 🌍 **Real 3D voxel world** (three.js) behind the game. It reacts to every reveal with flashes, screen shake and speed-ups. Each world has its own ambient particles (fireflies, petals, snow, embers, end dust).
- ⛏️ **Mining reveal**: crack the block open to see which ore your answer is: Coal → Iron → Gold → Diamond → Emerald → **Netherite** (One in a Blockillion).
- ♾️ **Endless Mine**: a timer that keeps getting shorter, speed bonuses, combo multipliers, and a heart back every 5 answers.
- 📈 XP and levels, emeralds, loot chests (with a jackpot chance), day streaks, 29 achievements, an ore collection, and a World Shop with 6 unlockable 3D worlds.
- 🔊 Synthesized retro sound effects and procedural pixel textures, so there are no asset files.

## Live rarity settings

See `js/config.js`. It uses the free, no-signup [Abacus](https://abacus.jasoncameron.dev) counter API by default. If the service can't be reached, the game falls back to its built-in estimates without breaking. Settings:

- `minAnswers`: how many answers a prompt needs before it goes live.
- `prior`: how strongly the estimate smooths thin live data.
- `namespace`: change it to reset all live counts.

## Play locally

It's a static site with no build step. Serve the folder with any static server:

```bash
npx serve .
```

## Hosting

`.github/workflows/pages.yml` deploys the site to **GitHub Pages** on every push. In the repository's **Settings → Pages**, set **Source** to **GitHub Actions** if it isn't already.

## Credits

Fan-made game inspired by rarity-trivia daily games. Not affiliated with Mojang, Microsoft or any other trivia game. All textures and sounds are generated in code. Uses [three.js](https://threejs.org) (MIT, vendored in `vendor/`).
