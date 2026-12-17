# Sunstone Sprint

A three-lane browser endless runner with Android portrait controls and six locally bundled rigged 3D characters.

## Run locally

Use Node.js 20 or newer. Run `npm install`, then `npm run dev` and open the local URL printed by Vite. `npm run lint` type-checks the project; `npm run build` creates `dist/` including the six GLB assets. No Gemini API key is needed for the game.

## Character assets

The game loads six textured GLBs from `public/assets/`, each with embedded Idle, Walk and Run clips. Jump, slide, stumble, fall and character-select gestures use code-driven pose adjustments on those skeletons. If a file fails to load, the original procedural model remains visible and the browser console reports the missing asset. Attribution and exact model mapping are in `ASSETS.md` and in the How to Play screen.

The current models are mobile-friendly casual characters. They improve on the code-generated block characters, but they do not reproduce the high-detail CGTrader reference images. For that specific art direction, replace these licensed GLBs with equivalent purchased or commissioned rigged assets and adapt the animation clips.

To package for Android, see `ANDROID_BUILD.md`. This project archive does not contain an APK.
