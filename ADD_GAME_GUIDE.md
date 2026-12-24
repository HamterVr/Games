# Adding a New HTML Game to Game Vault

Local hub folder: `C:\Users\etayl\.gemini\antigravity\scratch\game-hub\`  
GitHub repository: **https://github.com/HamterVr/Games**  
Live GitHub Page: **https://hamtervr.github.io/Games/**

## Option 1: Let Antigravity Add & Publish It Automatically
Paste this into any Antigravity conversation after creating an HTML game:

> Add this HTML game to my Game Vault hub at `C:\Users\etayl\.gemini\antigravity\scratch\game-hub\` (inside `games/<slug>/index.html` and `window.ARCADE_GAMES` in `games.js`) and publish the updated files to my GitHub Pages repo `HamterVr/Games` on `main`.

## Option 2: Upload Directly on GitHub (No Tools Needed)
1. Go to **https://github.com/HamterVr/Games** → **Add file → Upload files**.
2. Place your HTML game at `games/<your-game-slug>/index.html` (plus any relative JS/CSS/image assets).
3. Edit `games.js` and add an entry to `window.ARCADE_GAMES`:
   ```js
   {
     id: "my-game",
     title: "My Game",
     category: "Arcade",
     icon: "🚀",
     accent: "#38bdf8",
     description: "Short description of the game.",
     tags: ["HTML5", "Arcade"],
     path: "games/my-game/index.html",
   }
   ```
4. Commit to `main` — GitHub Pages automatically deploys the update in ~30 seconds!
