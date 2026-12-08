# ⛏️ Blockillion

**A 3D-ish blocky daily trivia game where the RAREST correct answer wins.**

Name a hostile mob. Everyone says *Zombie* (10 points). Almost nobody says *Bogged*, and that's worth **100**, a true *One in a Blockillion* answer.

## Features

- 🌍 **Real 3D voxel world** behind the game (three.js), slowly orbiting like a title-screen panorama. It flashes, shakes and speeds up when you find rare answers.
- ⛏️ **Daily Dig**: the same 7 prompts for everyone each day, 3 hearts, shareable emoji results, daily streaks.
- ♾️ **Endless Mine**: a timer that keeps getting shorter, speed bonuses, combo multipliers, and a heart back every 5 answers.
- 💎 **Ore rarity tiers**: Coal → Iron → Gold → Diamond → Emerald → **Netherite** (One in a Blockillion).
- 🧱 **Mining reveal**: every answer is a block you crack open to see which ore is inside.
- 📈 **Progression**: XP and levels, emeralds, loot chests (with a jackpot chance), 23 achievements and an ore collection.
- 🛒 **World Shop**: unlock Golden Hour, Cherry Grove, Frozen Peaks, The Nether and The End as your 3D background.
- 🔊 Synthesized retro sound effects (no audio files), plus procedural pixel textures (no image files).
- 📱 Works on mobile and desktop. Progress is saved in your browser.

## Play locally

It's a static site with no build step. Serve the folder with any static server:

```bash
npx serve .
```

## Hosting

`.github/workflows/pages.yml` deploys the site to **GitHub Pages** on every push. In the repository's **Settings → Pages**, set **Source** to **GitHub Actions** if it isn't already.

## Credits

Fan-made game inspired by rarity-trivia daily games. Not affiliated with Mojang, Microsoft or any other trivia game. All textures and sounds are generated in code. Uses [three.js](https://threejs.org) (MIT, vendored in `vendor/`).
