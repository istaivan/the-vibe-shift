# PLAYTHROUGH LEARNINGS — The Vibe Shift: Latent Space (v3.50)

- **Genre & Architecture:** Simultaneous four-system Three.js + Tone.js hybrid ("Arkanoid and Klax at the same time with Poker and a Planet"): Top 5-lane Conveyor + Energy Claw (`A`/`D`, `W`/`S`, `SPACE`), Center 5×5 Match Grid (`CLICK` adjacent swap + drop matches), Bottom Arkanoid/Pachinko/100-variant Poker Void Zone (`mouse.x` paddle + 3-bounce Marble Reclamation + Power-Ups + Dealer Boss projectiles), and Right 3D Planetary Strategy Globe (120 nodes, 10 heroes, Kali → Dwāpara → Tretā → Satya Yugas → 100% Omega Post Singularity).
- **Runtime Hooks (Zero Source Edits Needed):**
  - `window.__VIBE_GAME` becomes live immediately upon pressing `Space` to start (`startGame()`).
  - `window.musicManager` (`VibeMusicManager`) builds `#vibe-music-panel` (`z-index: 99999`) at bottom of viewport with bobbing `♪`, `#vmp-track-name` (4-tier intensity chromatic glow), Roman numeral `RELEASE #` (with white glowing Greek `α` suffix), `ALBUM`, volume sliders, and streaming buttons.
  - `window.LATENT_DOCTRINE` & `window.VIBE_KERNEL` expose Yuga metadata and mastery formulas.
- **Deterministic 60 Hz Simulation / 30 fps Capture:**
  - `Conveyor`, `VoidZone`, and `StrategyMap` step per-frame at 60 Hz; launching CDP with `rafPump: true, fps: 60, syncDateNow: true, stubHeadlessAudioDecode: true` and pumping `window.__pump(2)` per 30 fps captured frame runs authentic 1:1 60 Hz physics with zero dropped frames and low headless RAM.
- **Headless Multi-MP3 Optimization (`stubHeadlessAudioDecode` folded into `lib/cdp.mjs` v0.18):**
  - Stubbing `AudioContext.prototype.decodeAudioData` during silent headless capture avoids allocating hundreds of MB of PCM buffers while keeping Tone.js + `#vibe-music-panel` UI updates 100% live and synced 1:1 with the offline ffmpeg `-16 LUFS` 12-track soundtrack mix.
- **Recursive Utility Upgrades Folded Back into `D:\DPS Playthrough Utility` (v0.18):**
  1. New reusable multitasking pilot `lib/pilots/dual_zone_hybrid.mjs` (`pickBestConveyorTarget`, `pickBestGridDropCol`, `findBestGridSwap`, `computeVoidPaddleTarget`).
  2. `lib/analyze.mjs`: added `dual_zone_hybrid` genre inference, fixed `Three.js` vs `Phaser` priority detection, added `*MusicManager*.js` `#vibe-music-panel`/`#vmp-track-name` HUD scanning, and added HTML `<div class="title">` extraction to `harvestSplashExplanations()` (13 topics from `live/UI.js`).
  3. `lib/cdp.mjs`: added `moveMouse`/`clickMouse`, `stubHeadlessAudioDecode`, and `#vibe-music-panel`/`#vmp-track-name` default selectors in `verifyMusicHudVisible()`.
