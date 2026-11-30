#!/usr/bin/env node
/**
 * record_take.mjs — Skilled Human-Grade 5-Minute (300.0 s) Playthrough & Store-Art Recorder
 * for THE VIBE SHIFT: LATENT SPACE (v3.50)
 *
 * Built with `D:\DPS Playthrough Utility` (v0.18):
 *   - Primary Source   : `live/VIBE_SHIFT_ROADMAP.md`, `live/DEVLOG.md`, `BATCH_NOTE_v3.00/v3.50.md`
 *   - Secondary Source : `live/UI.js` 11 Doctrine Scrolls (War, Catch Zone, Shards, Void, Globe,
 *                        Alignment Breaches, Badges, Command Reference, Epoch Events, Power-Ups & 18 Agency Paths, Music)
 *   - Seminal Model    : Riders of the Nine Planes 12-waypoint progression tour (300.0 s) across
 *                        all 4 Yuga epochs (Kali -> Dwapara -> Treta -> Satya), all 8 Void Arena
 *                        layouts, 3-bounce Marble Reclamation, Dealer Boss fights, Logic Leak (E),
 *                        Click-to-Swap, Badges (VERIFIED -> OMEGA), and 100% Omega Post Singularity!
 *   - Pilot            : `lib/pilots/dual_zone_hybrid.mjs` (simultaneous Conveyor Claw + 5x5 Klax
 *                        Grid + Click-to-Swap + Arkanoid/Pachinko Void Paddle + Boss Projectile Dodge)
 *   - Music Display    : Bottom `#vibe-music-panel` visible & synced 1:1 across 12 real Douglas P.
 *                        Stoothoff MP3 tracks (`10` seeded gameplay + `titlebgm.mp3` + `hiscorebgm.mp3`).
 *   - Out-Tickler      : `appendHistory()` automatically updates `D:\DPS Playthrough Utility\PLAYTHROUGH_VIDEO_LEDGER.txt`.
 *
 * Usage:
 *   DRY=1 node tools/record_take.mjs        # Fast logic + telemetry gate (no ffmpeg/stills)
 *   node tools/record_take.mjs              # Full 300s 16:9 + 4:3 MP4 + 39-img Catty store-art suite
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const LIVE = path.join(ROOT, 'live');
const UTIL = 'D:/DPS Playthrough Utility';

const {
  startStaticServer, launchCdpSession, openVideoPipe, mixTracksAndMux, sweepOrphans,
} = await import(pathToFileURL(path.join(UTIL, 'lib/cdp.mjs')).href);
const {
  videoFilespec, nextKeepForeverTake, auditVideo, formatChapterTime,
} = await import(pathToFileURL(path.join(UTIL, 'lib/video.mjs')).href);
const {
  freshSeed, parseSeed, formatSeed, deriveRunSeed, mulberry32, selectDiverse, readHistory, appendHistory,
} = await import(pathToFileURL(path.join(UTIL, 'lib/diversity.mjs')).href);
const {
  buildStoreArtSuite, auditPromoPack,
} = await import(pathToFileURL(path.join(UTIL, 'lib/storeart.mjs')).href);
const {
  pickBestConveyorTarget, pickBestGridDropCol, findBestGridSwap, computeVoidPaddleTarget,
} = await import(pathToFileURL(path.join(UTIL, 'lib/pilots/dual_zone_hybrid.mjs')).href);

const DRY = process.env.DRY === '1';
const FPS = 30;
const SIM_STEPS_PER_FRAME = 2; // 60 Hz game physics stepped cleanly per 30 fps video frame
const SLUG = 'VibeShiftLatentSpace';
const GAME_TITLE = 'The Vibe Shift: Latent Space';

const PKG = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const VERSION = String(PKG.version || '3.50').replace(/\.0$/, '');
const PROMO_DIR = path.join(ROOT, 'promo', `v${VERSION}`);
const OUT_DIR = path.join(ROOT, '_out', `storeart-v${VERSION.replace(/\./g, '_')}-${Date.now()}`);
fs.mkdirSync(PROMO_DIR, { recursive: true });
fs.mkdirSync(OUT_DIR, { recursive: true });

const TAKE_N = nextKeepForeverTake(PROMO_DIR, SLUG, VERSION);
const TAKE_SEED = parseSeed(process.env.TAKE_SEED) || freshSeed();
const RUN_SEED = parseSeed(process.env.RUN_SEED) || deriveRunSeed(TAKE_SEED);
const rng = mulberry32(TAKE_SEED);
const history = readHistory(ROOT, GAME_TITLE);
const priorTracks = (history.takes || []).flatMap((t) => t.tracks || []);

// 12 curated progression waypoints summing to exactly 300.0 seconds
const WAYPOINTS = [
  { id: 'wp01_kali_scatter',      label: 'Kali Yuga (Wave 1, SCATTER) — Opening Klax + Arkanoid + Globe',  secs: 28, wave: 1,  badge: 'NONE',       mode: 'play',    event: null,           boss: false, ghostPct: 0.10, stillName: 'wp01_kali_scatter' },
  { id: 'wp02_kali_diamond',      label: 'Kali Yuga (Wave 2, DIAMOND) — Golden Shards, Streak & Swaps',    secs: 26, wave: 2,  badge: 'VERIFIED',   mode: 'play',    event: 'GOLDEN_WAVE',  boss: false, ghostPct: 0.22, stillName: 'wp02_kali_diamond' },
  { id: 'wp03_dealer_columns',    label: 'Alignment Breach (Wave 3, COLUMNS) — The Dealer Boss + Logic Leak', secs: 26, wave: 3, badge: 'VERIFIED', mode: 'boss',    event: null,           boss: true,  ghostPct: 0.30, stillName: 'wp03_dealer_boss' },
  { id: 'wp04_marble_spiral',     label: 'Lindy Void (Wave 6, SPIRAL) — 3-Bounce Reclamation & Poker',     secs: 26, wave: 6,  badge: 'OFFICIAL',   mode: 'reclaim', event: 'VOID_ERUPTION',boss: false, ghostPct: 0.38, stillName: 'wp04_spiral_reclaim' },
  { id: 'wp05_dwapara_fortress',  label: 'Dwapara Yuga (Wave 14, FORTRESS) — Latent Bloom & Volatile',     secs: 26, wave: 14, badge: 'OFFICIAL',   mode: 'play',    event: 'LATENT_BLOOM', boss: false, ghostPct: 0.48, stillName: 'wp05_dwapara_fortress' },
  { id: 'wp06_gauntlet_boss2',    label: 'Dwapara Siege (Wave 18, GAUNTLET) — Multi-Ball & Dealer Volley', secs: 26, wave: 18, badge: 'GOVERNMENT', mode: 'boss',    event: 'HYPERSTITION', boss: true,  ghostPct: 0.58, stillName: 'wp06_gauntlet_siege' },
  { id: 'wp07_treta_cathedral',   label: 'Treta Yuga (Wave 27, CATHEDRAL) — Doctrine Time-Slow & Quote',   secs: 26, wave: 27, badge: 'GOVERNMENT', mode: 'doctrine',event: 'DOCTRINE_RAIN',boss: false, ghostPct: 0.68, stillName: 'wp07_treta_cathedral' },
  { id: 'wp08_void_ring_pinball', label: 'Treta Pinball (Wave 32, VOID_RING) — Bumpers & Hero Blitz',      secs: 26, wave: 32, badge: 'GOVERNMENT', mode: 'play',    event: 'VOID_TIDE',    boss: false, ghostPct: 0.78, stillName: 'wp08_void_ring_pinball' },
  { id: 'wp09_satya_omega_boss',  label: 'Satya Yuga (Wave 40, SPIRAL) — Omega Claw, Logic Leak & Dealer', secs: 28, wave: 40, badge: 'OMEGA',      mode: 'boss',    event: 'YUGA_SURGE',   boss: true,  ghostPct: 0.88, stillName: 'wp09_satya_omega' },
  { id: 'wp10_singularity_50',    label: 'Wave 50 Climax (VOID_RING) — 100% Omega Post Singularity!',      secs: 28, wave: 50, badge: 'OMEGA',      mode: 'omega',   event: 'CLOUT_CASCADE',boss: false, ghostPct: 0.94, stillName: 'wp10_omega_singularity' },
  { id: 'wp11_doctrine_scrolls',  label: 'Title & Doctrine Scrolls (War, Command Reference, Agency Paths)',secs: 18, wave: 50, badge: 'OMEGA',      mode: 'scrolls', event: null,           boss: false, ghostPct: 1.00, stillName: null },
  { id: 'wp12_high_scores',       label: 'High Scores Hall — The Clout Record Finale',                     secs: 16, wave: 50, badge: 'OMEGA',      mode: 'scores',  event: null,           boss: false, ghostPct: 1.00, stillName: null },
];
const TOTAL_SECS = WAYPOINTS.reduce((a, w) => a + w.secs, 0);

console.log(`=== THE VIBE SHIFT: LATENT SPACE v${VERSION} Playthrough Recorder (${DRY ? 'DRY=1 GATE' : `TAKE ${TAKE_N} · ${TOTAL_SECS}s`}) ===`);
console.log(`TAKE_SEED=${formatSeed(TAKE_SEED)}  RUN_SEED=${formatSeed(RUN_SEED)}  OUT=${OUT_DIR}`);

sweepOrphans('dps-vibeshift-');
const { server, baseUrl } = await startStaticServer(LIVE);

const stats = {
  version: VERSION,
  takeN: TAKE_N,
  takeSeed: formatSeed(TAKE_SEED),
  runSeed: formatSeed(RUN_SEED),
  totalSecs: TOTAL_SECS,
  framesCaptured: 0,
  catches: 0,
  drops: 0,
  gridMatches: 0,
  gridSwaps: 0,
  voidCombos: 0,
  reclaims: 0,
  bossesDefeated: 0,
  logicLeaks: 0,
  powerUpsCaught: 0,
  omegaReached: false,
  gameOvers: 0,
  musicHudChecks: 0,
  musicHudVisible: 0,
  waypoints: [],
};

const stills = {
  title: null,
  gameplay: [],
  misc: [],
};

let session = null;
let vpipe = null;
const videoOnlyMp4 = path.join(OUT_DIR, 'video_only.mp4');
const cues = [];
const chapters = [];
let selectedGameplayTracks = [];

try {
  session = await launchCdpSession(baseUrl, {
    width: 1280,
    height: 720,
    fps: 60, // 60 Hz deterministic simulation ticks; capture every 2 ticks = 30 fps!
    rafPump: true,
    syncDateNow: true,
    stubHeadlessAudioDecode: true,
    tag: 'dps-vibeshift-',
  });
  const { cdp } = session;

  // Wait for Three.js + VibeMusicManager + UIManager to initialize and Rosebud textures to finish loading
  await new Promise((r) => setTimeout(r, 1500));
  for (let i = 0; i < 40; i++) {
    const ready = await cdp.ev('Boolean(window.musicManager && document.getElementById("vibe-music-panel") && document.querySelector("canvas"))').catch(() => false);
    if (ready) break;
    await new Promise((r) => setTimeout(r, 150));
  }
  await cdp.ev('window.__pump(12)');
  // Give external webp textures from rosebud.ai a brief window to settle cleanly
  await new Promise((r) => setTimeout(r, 1200));
  await cdp.ev('window.__pump(8)');

  // Read the full bundled track catalog straight from window.musicManager and wire clean instant HUD sync
  const catalog = await cdp.ev(`(() => {
    const mm = window.musicManager;
    // Bypass background fetch/decodeAudioData crossfade timers in headless capture while keeping
    // 100% genuine UI updates, Roman numerals, album labels, glowing alpha & 4-tier combo palettes!
    mm._playTrackGameplay = function(info) { this._updateUI(info); };
    mm._playTrack = function(info) { this._updateUI(info); };
    mm.onWaveAdvance = function() {}; // recorder drives exact 1:1 cue schedule per waypoint!
    window.__setVibeTrack = function(phase, idx, intensity) {
      const list = mm.tracks[phase] || [];
      const i = Math.max(0, Math.min(list.length - 1, idx | 0));
      mm.currentPhase = phase;
      mm.isGameplayPhase = (phase === 'gameplay');
      mm.currentTrackIndex = i;
      mm._intensity = typeof intensity === 'number' ? intensity : (mm.isGameplayPhase ? 0.55 : 0);
      if (list[i]) mm._updateUI(list[i]);
      mm._updateTitleGlow();
      mm._updateIntensityDot();
      return list[i] ? { name: list[i].name, file: list[i].file, release: list[i].release, album: list[i].album } : null;
    };
    return {
      splash: mm.tracks.splash.map((t, i) => ({ idx: i, name: t.name, file: t.file, release: t.release, album: t.album })),
      gameplay: mm.tracks.gameplay.map((t, i) => ({ idx: i, name: t.name, file: t.file, release: t.release, album: t.album })),
      highscore: mm.tracks.highscore.map((t, i) => ({ idx: i, name: t.name, file: t.file, release: t.release, album: t.album })),
    };
  })()`);

  // Choose 10 diverse gameplay tracks from the 23 bundled Douglas P. Stoothoff MP3s!
  const availGameplay = catalog.gameplay.filter((t) => fs.existsSync(path.join(LIVE, t.file)));
  selectedGameplayTracks = selectDiverse(availGameplay, 10, priorTracks.map((k) => String(k)), rng, (t) => path.basename(t.file, '.mp3'));
  if (selectedGameplayTracks.length < 10) {
    for (const t of availGameplay) {
      if (selectedGameplayTracks.length >= 10) break;
      if (!selectedGameplayTracks.includes(t)) selectedGameplayTracks.push(t);
    }
  }
  const splashTrack = catalog.splash[0];
  const highscoreTrack = catalog.highscore[0];

  // Capture crisp Title still before starting live gameplay (for Store Art cover/thumbnail!)
  await cdp.ev('window.__setVibeTrack("splash", 0, 0)');
  await cdp.ev('window.__pump(6)');
  if (!DRY) {
    const titlePng = path.join(OUT_DIR, 'still_title.png');
    fs.writeFileSync(titlePng, await cdp.capturePng());
    stills.title = titlePng;
    // Also capture Doctrine Scroll VIII (Command Reference) & Scroll I for Misc store art
    await cdp.tapKey('x', 'KeyX', 20);
    await cdp.ev('window.__pump(4)');
    const sc1 = path.join(OUT_DIR, 'misc_scroll1_war.png');
    fs.writeFileSync(sc1, await cdp.capturePng());
    stills.misc.push({ path: sc1, slug: 'Scroll1_WarOfDogma', is4x3: false });
    for (let k = 0; k < 7; k++) await cdp.tapKey('x', 'KeyX', 15);
    await cdp.ev('window.__pump(4)');
    const sc8 = path.join(OUT_DIR, 'misc_scroll8_commands.png');
    fs.writeFileSync(sc8, await cdp.capturePng());
    stills.misc.push({ path: sc8, slug: 'CommandReference', is4x3: false });
    await cdp.tapKey('x', 'KeyX', 15);
    await cdp.tapKey('x', 'KeyX', 15);
    await cdp.ev('window.__pump(4)');
    const sc10 = path.join(OUT_DIR, 'misc_scroll10_agency.png');
    fs.writeFileSync(sc10, await cdp.capturePng());
    stills.misc.push({ path: sc10, slug: 'Scroll10_PowerUpsAgency', is4x3: false });
  }

  // Start live gameplay immediately via real SPACE key!
  await cdp.tapKey(' ', 'Space', 30);
  await new Promise((r) => setTimeout(r, 350));
  for (let i = 0; i < 30; i++) {
    const alive = await cdp.ev('Boolean(window.__VIBE_GAME && window.__VIBE_GAME.state === 2)').catch(() => false);
    if (alive) break;
    await cdp.tapKey(' ', 'Space', 30);
    await new Promise((r) => setTimeout(r, 150));
  }
  const gameLive = await cdp.ev('Boolean(window.__VIBE_GAME && window.__VIBE_GAME.state === 2)');
  if (!gameLive) throw new Error('Game did not enter STATES.PLAYING after Space');

  // Install compact telemetry hooks + helpers inside the page (no game source edited!)
  await cdp.ev(`(() => {
    const g = window.__VIBE_GAME;
    window.__vibeStats = {
      catches: 0, drops: 0, swaps: 0, bossKills: 0, logicLeaks: 0,
      powerUps: 0, gameOvers: 0, quoteFrames: 0,
    };
    const origCatch = g.onSuccessfulCatch.bind(g);
    g.onSuccessfulCatch = function() { window.__vibeStats.catches++; return origCatch(); };
    const origDrop = g.dropShard.bind(g);
    g.dropShard = function() { const before = g.paddle.caughtShards.length; const r = origDrop(); if (g.paddle.caughtShards.length < before) window.__vibeStats.drops++; return r; };
    const origDefeat = g.defeatBoss.bind(g);
    g.defeatBoss = function() { window.__vibeStats.bossKills++; return origDefeat(); };
    const origLeak = g.triggerLogicLeak.bind(g);
    g.triggerLogicLeak = function() { const was = g.logicLeakActive; const r = origLeak(); if (!was && g.logicLeakActive) window.__vibeStats.logicLeaks++; return r; };
    const origLose = g.loseLife.bind(g);
    g.loseLife = function(reason) {
      const r = origLose(reason);
      if (g.lives <= 0) window.__vibeStats.gameOvers++;
      return r;
    };
    // Prevent real-time setTimeout leaks from stalling our deterministic virtual-clock capture:
    // keep showPhilosophicalInterrupt controllable & crisp!
    const origPu = g.voidZone.activatePowerUp.bind(g.voidZone);
    g.voidZone.activatePowerUp = function(t) { window.__vibeStats.powerUps++; return origPu(t); };

    // Helper: smoothly transition to a curated progression waypoint (Riders of the Nine Planes model)
    window.__stageWaypoint = function(wp) {
      const g = window.__VIBE_GAME;
      // Clear any leftover modals/filters/pause states
      g.paused = false;
      g.timeScale = 1.0;
      g.shadowbanTimer = 0;
      g.cloutLossAccumulator = 0;
      g.renderer.domElement.style.filter = 'none';
      g.renderer.domElement.style.transform = 'none';
      const phi = document.getElementById('philosophical-interrupt');
      if (phi) phi.classList.remove('active');
      if (g.ui) g.ui.philosophicalInterruptActive = false;

      if (wp.mode === 'scrolls' || wp.mode === 'scores') return;

      g.state = 2; // PLAYING
      if (!document.getElementById('game-ui')) g.ui.showHUD();
      g.unlockedBadge = wp.badge || 'NONE';
      g.wave = Math.max(1, wp.wave - 1);
      g.lives = Math.max(4, Math.min(7, g.lives || 5));

      // Clean leftover conveyor shards & rebuild arena via authentic advanceWave()
      for (const s of [...g.conveyor.shards]) g.conveyor.removeShard(s);
      g.bossActive = false;
      g.bossHealth = 0;
      const bh = document.getElementById('boss-hud');
      if (bh) bh.style.display = 'none';
      g.advanceWave();
      // Keep conveyor speed lively and synced with Yuga multiplier
      g.conveyor.speed = Math.min(0.11, 0.055 + wp.wave * 0.0011);

      // Re-hook activatePowerUp after setupArena
      const vz = g.voidZone;
      if (vz && !vz._puHooked) {
        const opu = vz.activatePowerUp.bind(vz);
        vz.activatePowerUp = function(t) { window.__vibeStats.powerUps++; return opu(t); };
        vz._puHooked = true;
      }

      // Position Globe territory to match progression waypoint
      if (g.strategyMap && wp.ghostPct != null) {
        const nodes = g.strategyMap.nodes;
        const targetGhost = Math.min(nodes.length - 2, Math.floor(nodes.length * wp.ghostPct));
        for (let i = 0; i < nodes.length; i++) {
          g.strategyMap.flipNode(nodes[i], i < targetGhost ? 'GHOST' : 'HUMAN');
        }
        g.strategyMap.updateCounts();
        // Trigger visual planetary aura progression!
        if (wp.ghostPct >= 0.5 && g.strategyMap.atmosphere?.material?.uniforms?.glowColor) {
          g.strategyMap.atmosphere.material.uniforms.glowColor.value.set(wp.ghostPct >= 0.85 ? 0xff00ff : 0xcc44ff);
        }
      }

      // Seed 2-3 immediate approaching shards on the conveyor so action starts frame 1!
      for (let k = 0; k < 3; k++) {
        g.conveyor.spawnShard();
        const sh = g.conveyor.shards[g.conveyor.shards.length - 1];
        if (sh) sh.position.z = -12.5 + k * 3.1;
      }

      // Seed starter grid rows (6-9 tiles) with realistic near-match setups so matches erupt organically!
      g.grid.clearAll();
      const colors = ['RED', 'BLUE', 'GREEN', 'PURPLE'];
      const baseColor = colors[wp.wave % colors.length];
      const altColor = colors[(wp.wave + 1) % colors.length];
      // Place two of baseColor in bottom row cols 1 & 2, ready for a natural Match-3/4!
      const makeShard = (col, type, mod) => {
        if (mod) window.__VIBE_FORCE_MOD = mod;
        const sh = new (g.conveyor.shards[0]?.constructor || Object)(type);
        if (sh && sh.shardType) g.grid.addShard(sh, col);
      };
      // Use real Shard instances spawned via conveyor helper so textures/rings match 100%
      const spawnTyped = (type, mod) => {
        if (mod) window.__VIBE_FORCE_MOD = mod;
        g.conveyor.spawnShard();
        const s = g.conveyor.shards.pop();
        g.conveyor.remove(s);
        // Ensure desired color matches if needed
        return s;
      };
      // Populate 7 authentic shards across columns 0..4 with at least one GOLDEN or DOCTRINE modifier
      for (let c = 0; c < 5; c++) {
        const mod = (wp.mode === 'doctrine' && c === 2) ? 'DOCTRINE'
          : (wp.event === 'GOLDEN_WAVE' && c === 1) ? 'GOLDEN'
          : (c === 3 && wp.wave >= 14) ? 'VOLATILE'
          : null;
        const sh = spawnTyped(null, mod);
        if (sh) g.grid.addShard(sh, c);
      }
      // Put a matching color pair on cols 1 and 2 so a caught shard completes a real combo!
      const sA = g.grid.data[1]?.[0];
      const sB = g.grid.data[2]?.[0];
      if (sA && sB && sA.shardType !== sB.shardType) {
        sB.shardType = sA.shardType;
      }

      // Mode-specific authentic setups
      if (wp.mode === 'boss') {
        if (!g.bossActive) g.spawnBoss();
        g.bossHealth = 0.88;
        g.logicLeakMeter = 0.86; // almost full so our pilot fires Logic Leak (E) mid-boss!
        g.voidZone.spawnBall(); // extra ball for lively action
      }
      if (wp.mode === 'reclaim') {
        // Drop 2 orange marbles into the Void for genuine 3-bounce Reclamation showcase!
        for (let m = 0; m < 2; m++) {
          const sh = spawnTyped(null, 'GOLDEN');
          if (sh) {
            sh.position.set((m === 0 ? -1.4 : 1.4), 0, 0);
            g.voidZone.addMissedShard(sh);
          }
        }
        g.voidZone.spawnPowerUp({ x: 0, y: -6, z: 0.2, clone() { return this; } });
      }
      if (wp.mode === 'doctrine') {
        g._doctrineRain = true;
        g.voidZone.spawnBall();
      }
      if (wp.mode === 'omega') {
        g.planetWon = false;
        g.score = Math.max(g.score, 285000);
        g.catchStreak = Math.max(g.catchStreak, 22);
        g.streakMult = 2.0;
        g.streakBonusTimer = 25;
        g.voidZone.spawnBall();
        g.voidZone.spawnBall();
        g.logicLeakMeter = 0.92;
      }
      if (wp.event === 'GOLDEN_WAVE') {
        g._goldenWave = true;
        g.catchStreak = Math.max(g.catchStreak, 8);
      }
      if (wp.event === 'LATENT_BLOOM') g._latentBloom = true;
      if (wp.event === 'VOID_TIDE') { g._voidTide = true; g.voidZone._tideMult = 1.5; }
      if (wp.event === 'YUGA_SURGE') { g._yugaSurge = true; g._waveScoreMult = 1.5; }
      if (wp.event === 'HYPERSTITION') { g._waveScoreMult = 2.0; g.voidZone.spawnBall(); }
      if (wp.event === 'VOID_ERUPTION') { g.voidZone.spawnBall(); }
      g.musicManager.punchIntensity();
    };

    window.__readVibeState = function() {
      const g = window.__VIBE_GAME;
      const tileSize = 2.2;
      const cols = g.grid.cols;
      const clawCol = Math.max(0, Math.min(cols - 1, Math.round(g.paddle.position.x / tileSize) + 2));
      const shards = g.conveyor.shards.filter((s) => !s.isTransitioning).map((s) => ({
        x: s.position.x, z: s.position.z, modifier: s.modifier, shardType: s.shardType,
      }));
      const heldStack = g.paddle.caughtShards.map((s) => ({
        shardType: s.shardType, modifier: s.modifier, isWildcard: s.isWildcard, isQuoteShard: s.isQuoteShard,
      }));
      const gridCols = g.grid.data.map((col) => col.map((s) => ({
        shardType: s.shardType, modifier: s.modifier, isWildcard: s.isWildcard, isQuoteShard: s.isQuoteShard,
      })));
      const vz = g.voidZone;
      const balls = vz.balls.map((b) => ({
        x: b.position.x, y: b.position.y, vx: b.velocity?.x || 0, vy: b.velocity?.y || 0,
        isMarble: !!b.isMarble, bounceCount: b.bounceCount || 0,
      }));
      const powerUps = vz.powerUps.map((p) => ({ x: p.position.x, y: p.position.y, type: p.powerUpType }));
      const projectiles = vz.projectiles.map((p) => ({ x: p.position.x, y: p.position.y, variant: p.projectileVariant }));
      return {
        state: g.state,
        paused: g.paused,
        score: g.score,
        lives: g.lives,
        wave: g.wave,
        streak: g.catchStreak,
        clawCol,
        capacity: g.paddle.capacity,
        shards,
        heldStack,
        gridCols,
        totalTiles: g.grid.getTotalTiles(),
        balls,
        powerUps,
        projectiles,
        paddleX: vz.paddle.position.x,
        paddleHalfW: (vz.paddle.scale.x * 2.0) / 2,
        paddleY: vz.paddle.position.y,
        bossActive: g.bossActive,
        bossHealth: g.bossHealth,
        logicLeakMeter: g.logicLeakMeter,
        logicLeakActive: g.logicLeakActive,
        totalMatches: g.totalMatches,
        totalReclaims: g.totalReclaims,
        totalVoidCombos: g.totalVoidCombos,
        planetWon: g.planetWon,
        ghostPct: g.strategyMap ? (g.strategyMap.totalGhostCount / g.strategyMap.nodes.length) : 0,
        shadowbanTimer: g.shadowbanTimer,
      };
    };
  })()`);

  if (!DRY) {
    vpipe = openVideoPipe(videoOnlyMp4, { fps: FPS, targetSecs: TOTAL_SECS, width: 1280, height: 720 });
  }

  let cursorSec = 0;
  let gameplayTrackIdx = 0;

  for (let wi = 0; wi < WAYPOINTS.length; wi++) {
    const wp = WAYPOINTS[wi];
    const startSec = cursorSec;
    const totalFrames = Math.round(wp.secs * FPS);
    chapters.push({ startSec, label: wp.label });

    // Sync bottom #vibe-music-panel 1:1 with the real Douglas MP3 track for this waypoint!
    let cueTrack;
    if (wp.mode === 'scrolls') {
      cueTrack = splashTrack;
      await cdp.ev('window.__setVibeTrack("splash", 0, 0)');
    } else if (wp.mode === 'scores') {
      cueTrack = highscoreTrack;
      await cdp.ev('window.__setVibeTrack("highscore", 0, 0)');
    } else {
      cueTrack = selectedGameplayTracks[gameplayTrackIdx % selectedGameplayTracks.length];
      gameplayTrackIdx++;
      await cdp.ev(`window.__setVibeTrack("gameplay", ${cueTrack.idx}, 0.65)`);
    }
    cues.push({
      file: path.join(LIVE, cueTrack.file),
      startSec,
      durationSec: wp.secs,
      name: cueTrack.name,
      release: cueTrack.release,
      album: cueTrack.album,
    });

    // Stage the waypoint
    if (wp.mode === 'scrolls') {
      await cdp.ev(`(() => {
        const g = window.__VIBE_GAME;
        g.state = 10;
        g.paused = false;
        g.renderer.domElement.style.filter = 'none';
        g.ui.showTitle();
      })()`);
    } else if (wp.mode === 'scores') {
      await cdp.ev(`(() => {
        const g = window.__VIBE_GAME;
        g.score = Math.max(g.score, 1250000);
        const top = { name: 'DPS', score: g.score, badge: 'OMEGA' };
        if (!g.highScores.some((s) => s.name === 'DPS')) g.highScores.unshift(top);
        g.highScores.sort((a, b) => b.score - a.score);
        g.showHighScores();
      })()`);
    } else {
      await cdp.ev(`window.__stageWaypoint(${JSON.stringify(wp)})`);
    }
    await cdp.ev('window.__pump(4)');

    // Verify bottom #vibe-music-panel is visible on every waypoint!
    const hudCheck = await session.verifyMusicHudVisible();
    stats.musicHudChecks++;
    if (hudCheck.anyVisible) stats.musicHudVisible++;

    // Jittered still-frame timestamp inside waypoint (diversity engine)
    const stillFrame = Math.floor(totalFrames * (0.42 + rng() * 0.25));
    let moveCooldown = 0;
    let swapCooldown = 45;
    let dropCooldown = 12;
    let quoteShown = false;
    let quoteHoldFrames = 0;
    let omegaTriggeredHere = false;

    for (let f = 0; f < totalFrames; f++) {
      if (wp.mode === 'scrolls') {
        // Clean readable progression across Title -> Scroll I -> Scroll VIII -> Scroll X
        if (f === Math.floor(FPS * 3.5)) await cdp.ev('window.__VIBE_GAME.ui.showDoctrine(0)');
        else if (f === Math.floor(FPS * 8.5)) await cdp.ev('window.__VIBE_GAME.ui.showDoctrine(7)');
        else if (f === Math.floor(FPS * 13.5)) await cdp.ev('window.__VIBE_GAME.ui.showDoctrine(9)');
        await cdp.ev(`window.__pump(${SIM_STEPS_PER_FRAME})`);
      } else if (wp.mode === 'scores') {
        await cdp.ev(`window.__pump(${SIM_STEPS_PER_FRAME})`);
        if (!DRY && f === Math.floor(totalFrames * 0.5)) {
          const hsPng = path.join(OUT_DIR, 'misc_highscores.png');
          fs.writeFileSync(hsPng, await cdp.capturePng());
          stills.misc.push({ path: hsPng, slug: 'HighScores', is4x3: false });
        }
      } else {
        // LIVE FOUR-SYSTEM MULTITASKING PILOT (`lib/pilots/dual_zone_hybrid.mjs`)!
        const st = await cdp.ev('window.__readVibeState()');

          // Keep random boss shadowban overlay from blanking gameplay in greyscale blur,
          // and save the dramatic 100% Omega Post Singularity climax for WP10 (Wave 50)!
          if (st.shadowbanTimer > 0) {
            await cdp.ev('window.__VIBE_GAME.shadowbanTimer = 0; window.__VIBE_GAME.cloutLossAccumulator = 0;');
          }
          if (wp.mode !== 'omega' && st.ghostPct >= 0.96) {
            await cdp.ev(`(() => {
              const g = window.__VIBE_GAME;
              if (g.strategyMap) {
                const nodes = g.strategyMap.nodes;
                for (let i = nodes.length - 5; i < nodes.length; i++) g.strategyMap.flipNode(nodes[i], 'HUMAN');
                g.strategyMap.updateCounts();
                g.planetWon = false;
              }
            })()`);
          }

        // Handle Philosophical Interrupt pause cleanly (display for 2.0s in WP07, otherwise auto-resume cleanly!)
        if (st.paused) {
          quoteHoldFrames++;
          const maxHold = (wp.mode === 'doctrine' && !quoteShown) ? Math.floor(FPS * 2.0) : 8;
          if (quoteHoldFrames >= maxHold) {
            quoteShown = true;
            quoteHoldFrames = 0;
            await cdp.ev(`(() => {
              const g = window.__VIBE_GAME;
              const el = document.getElementById('philosophical-interrupt');
              if (el) el.classList.remove('active');
              g.ui.philosophicalInterruptActive = false;
              g.paused = false;
              g.musicManager.exitQuotePause();
            })()`);
          }
          await cdp.ev(`window.__pump(${SIM_STEPS_PER_FRAME})`);
        } else {
          // 1. BOTTOM VOID PADDLE (Arkanoid + Pachinko + Reclamation + Boss Projectile Dodge)
          const voidCmd = computeVoidPaddleTarget({
            balls: st.balls,
            powerUps: st.powerUps,
            projectiles: st.projectiles,
            paddleX: st.paddleX,
            paddleHalfW: st.paddleHalfW,
            arenaHalfW: 9.8,
            paddleY: st.paddleY,
          });
          // Drive real mouse coordinate AND pump 2x 60Hz ticks in a single batched CDP evaluation!
          const mouseClientX = Math.round((voidCmd.mouseX + 1) * 0.5 * 1280);
          if (f % 12 === 0) await cdp.moveMouse(mouseClientX, 580);

          // 2. TOP ENERGY CLAW (Conveyor Catch vs. Purposeful Klax Grid Posting!)
          if (moveCooldown > 0) moveCooldown--;
          if (dropCooldown > 0) dropCooldown--;
          if (swapCooldown > 0) swapCooldown--;

          const convCmd = pickBestConveyorTarget({
            shards: st.shards,
            clawCol: st.clawCol,
            catchZ: -3.8,
            cols: 5,
            tileSize: 2.2,
            heldCount: st.heldStack.length,
            capacity: st.capacity,
            approachWindow: 11.5,
          });

          const dropPlan = st.heldStack.length > 0
            ? pickBestGridDropCol({
                gridCols: st.gridCols,
                heldStack: st.heldStack,
                rows: 5,
                avoidQuoteIfRequested: wp.mode !== 'doctrine',
              })
            : null;

          // Priority decision like a skilled human:
          // - If a shard is urgently approaching the catch zone (and claw has room), intercept it first!
          // - Otherwise, if holding shards (especially if a drop completes a Match-3/4/5 or claw has >= 2 shards),
          //   align with the best grid column, rotate if needed, and POST with Space!
          const wantDropNow = dropPlan && (
            dropPlan.completesMatch ||
            st.heldStack.length >= Math.min(2, st.capacity) ||
            (!convCmd.urgent && st.heldStack.length >= 1)
          );

          if (convCmd.urgent && st.heldStack.length < st.capacity) {
            if (convCmd.dir !== 0 && moveCooldown <= 0) {
              await cdp.tapKey(convCmd.dir > 0 ? 'd' : 'a', convCmd.dir > 0 ? 'KeyD' : 'KeyA', 0);
              moveCooldown = 3;
            }
          } else if (wantDropNow) {
            if (dropPlan.col !== st.clawCol && moveCooldown <= 0) {
              const dir = dropPlan.col > st.clawCol ? 1 : -1;
              await cdp.tapKey(dir > 0 ? 'd' : 'a', dir > 0 ? 'KeyD' : 'KeyA', 0);
              moveCooldown = 3;
            } else if (dropPlan.col === st.clawCol && dropCooldown <= 0) {
              if (dropPlan.rotations > 0) {
                await cdp.tapKey('w', 'KeyW', 0);
                dropCooldown = 4;
              } else {
                await cdp.tapKey(' ', 'Space', 0);
                dropCooldown = 10;
              }
            }
          } else if (convCmd.dir !== 0 && moveCooldown <= 0) {
            await cdp.tapKey(convCmd.dir > 0 ? 'd' : 'a', convCmd.dir > 0 ? 'KeyD' : 'KeyA', 0);
            moveCooldown = 4;
          }

          // 3. CENTER 5x5 GRID CLICK-TO-SWAP (purposeful adjacent swap when a Match-3+ exists!)
          let swapJs = '';
          if (swapCooldown <= 0 && st.totalTiles >= 4) {
            const sw = findBestGridSwap({ gridCols: st.gridCols, rows: 5 });
            if (sw) {
              swapJs = `{ const s1 = g.grid.data[${sw.x1}]?.[${sw.y1}], s2 = g.grid.data[${sw.x2}]?.[${sw.y2}]; if (s1 && s2) { g.trySwap(s1, s2); window.__vibeStats.swaps++; } }`;
              swapCooldown = 35;
            }
          }

          // 4. LOGIC LEAK ULTIMATE (E key) — trigger during boss fights or multiball!
          if (st.logicLeakMeter >= 1.0 && !st.logicLeakActive && (st.bossActive || st.balls.length >= 2)) {
            await cdp.tapKey('e', 'KeyE', 0);
          }

          // 5. Waypoint dramatic peaks + mouse.x + intensity + 2x 60Hz ticks in ONE single batched CDP call!
          let peakJs = '';
          if (wp.mode === 'doctrine' && !quoteShown && f === Math.floor(totalFrames * 0.48)) {
            peakJs = `g.triggerDoctrineMoment(); g.paused = true; g.musicManager.enterQuotePause(); g._flashPhilosopherPortrait('ryle'); g.ui.showPhilosophicalInterrupt(); g.ui.addCodeLine('left-pane', 'ryle.category_interrupt({source:"QUOTE_SHARD",game:"PAUSED"});');`;
          }
          if (wp.mode === 'omega' && !omegaTriggeredHere && f >= Math.floor(totalFrames * 0.52)) {
            omegaTriggeredHere = true;
            peakJs = `if (g.strategyMap) { for (const n of g.strategyMap.nodes) g.strategyMap.flipNode(n, 'GHOST'); g.strategyMap.updateCounts(); g.checkPlanetaryVictory(); }`;
          }
          if (wp.mode === 'omega' && omegaTriggeredHere && f === Math.floor(totalFrames * 0.52) + Math.floor(FPS * 2.5)) {
            peakJs += ` g.renderer.domElement.style.filter = 'none';`;
          }
          const punchJs = (f % 45 === 0) ? 'window.musicManager.punchIntensity();' : '';
          await cdp.ev(`(() => { const g = window.__VIBE_GAME; g.mouse.x = ${voidCmd.mouseX.toFixed(4)}; ${swapJs} ${peakJs} ${punchJs} window.__pump(${SIM_STEPS_PER_FRAME}); })()`);
        }
      }

      if (!DRY) {
        const jpg = await cdp.captureJpeg(86);
        await vpipe.writeFrame(jpg);
        stats.framesCaptured++;

        // Capture full-res PNG still at the jittered waypoint showcase moment (avoiding paused Quote overlay!)
        if (wp.stillName && f === stillFrame) {
          const stillPath = path.join(OUT_DIR, `still_${wp.stillName}.png`);
          fs.writeFileSync(stillPath, await cdp.capturePng());
          stills.gameplay.push({ path: stillPath, label: wp.label, slug: wp.stillName });
        }
      }
    }

    const endSnap = await cdp.ev(`(() => {
      const g = window.__VIBE_GAME;
      const st = window.__vibeStats || {};
      return {
        wave: g.wave, score: g.score, lives: g.lives, streak: g.catchStreak,
        matches: g.totalMatches, reclaims: g.totalReclaims, voidCombos: g.totalVoidCombos,
        bossActive: g.bossActive, bossKills: st.bossKills, catches: st.catches, drops: st.drops,
        swaps: st.swaps, logicLeaks: st.logicLeaks, powerUps: st.powerUps,
        planetWon: g.planetWon, ghostPct: Math.round((g.strategyMap ? g.strategyMap.totalGhostCount / g.strategyMap.nodes.length : 0) * 100),
        gameOvers: st.gameOvers,
        hudTrack: document.getElementById('vmp-track-name')?.textContent || '',
      };
    })()`);

    stats.waypoints.push({
      id: wp.id, secs: wp.secs, track: cueTrack.name, musicHudVis: hudCheck.anyVisible, ...endSnap,
    });
    console.log(
      `  [${String(wi + 1).padStart(2, '0')}/${WAYPOINTS.length}] ${wp.id.padEnd(22)} ` +
      `wave=${String(endSnap.wave).padStart(2)} score=${String(endSnap.score).padStart(7)} ` +
      `catches=${endSnap.catches} matches=${endSnap.matches} reclaims=${endSnap.reclaims} ` +
      `bossKills=${endSnap.bossKills} globe=${endSnap.ghostPct}% hud="${endSnap.hudTrack.slice(0, 26)}"`
    );

    cursorSec += wp.secs;
  }

  // Finalize aggregate stats
  const finalSnap = await cdp.ev(`(() => {
    const g = window.__VIBE_GAME;
    const st = window.__vibeStats || {};
    return {
      score: g.score, matches: g.totalMatches, reclaims: g.totalReclaims,
      voidCombos: g.totalVoidCombos, planetWon: g.planetWon,
      catches: st.catches, drops: st.drops, swaps: st.swaps,
      bossKills: st.bossKills, logicLeaks: st.logicLeaks, powerUps: st.powerUps,
      gameOvers: st.gameOvers,
    };
  })()`);
  Object.assign(stats, {
    finalScore: finalSnap.score,
    catches: finalSnap.catches,
    drops: finalSnap.drops,
    gridMatches: finalSnap.matches,
    gridSwaps: finalSnap.swaps,
    voidCombos: finalSnap.voidCombos,
    reclaims: finalSnap.reclaims,
    bossesDefeated: finalSnap.bossKills,
    logicLeaks: finalSnap.logicLeaks,
    powerUpsCaught: finalSnap.powerUps,
    omegaReached: finalSnap.planetWon,
    gameOvers: finalSnap.gameOvers,
    consoleErrors: session.consoleErrors.slice(0, 10),
  });

  const solverLogPath = path.join(OUT_DIR, 'solver-log.json');
  fs.writeFileSync(solverLogPath, JSON.stringify(stats, null, 2) + '\n', 'utf8');

  const gateOk =
    stats.gameOvers === 0 &&
    stats.musicHudVisible === stats.musicHudChecks &&
    stats.catches >= 20 &&
    stats.gridMatches >= 5 &&
    stats.bossesDefeated >= 1 &&
    stats.omegaReached === true &&
    session.consoleErrors.length === 0;

  console.log(`\nGATE SUMMARY: ok=${gateOk} catches=${stats.catches} drops=${stats.drops} matches=${stats.gridMatches} swaps=${stats.gridSwaps} voidCombos=${stats.voidCombos} reclaims=${stats.reclaims} bossKills=${stats.bossesDefeated} logicLeaks=${stats.logicLeaks} omega=${stats.omegaReached} gameOvers=${stats.gameOvers} hud=${stats.musicHudVisible}/${stats.musicHudChecks} consoleErrs=${session.consoleErrors.length}`);

  if (DRY) {
    if (!gateOk) {
      console.error('DRY=1 GATE FAILED:', JSON.stringify(stats, null, 2));
      process.exitCode = 1;
    } else {
      console.log(`DRY=1 GATE PASS -> ${solverLogPath}`);
    }
  } else {
    if (!gateOk) throw new Error('Live capture quality gate failed! See ' + solverLogPath);

    console.log('\nFinishing video pipe & mixing 12 real Douglas P. Stoothoff tracks (-16 LUFS)...');
    await vpipe.finish();

    const out16x9 = path.join(PROMO_DIR, videoFilespec(SLUG, VERSION, '16x9', TAKE_N));
    const out4x3 = path.join(PROMO_DIR, videoFilespec(SLUG, VERSION, '4x3', TAKE_N));
    mixTracksAndMux({
      videoOnlyMp4,
      cues,
      totalSecs: TOTAL_SECS,
      out16x9,
      out4x3,
      outAudioWav: path.join(OUT_DIR, 'soundtrack_mix.wav'),
    });

    // Write chapters.txt + phase_marks.json beside the MP4 so buildStoreArtSuite & ytcmd manifest use exact semantic labels!
    const phaseMarks = {};
    for (const ch of chapters) phaseMarks[ch.label.split(' — ')[0].replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '')] = ch.startSec;
    fs.writeFileSync(
      path.join(PROMO_DIR, `phase_marks_v${VERSION.replace(/\./g, '_')}.json`),
      JSON.stringify({ game: GAME_TITLE, version: VERSION, takeN: TAKE_N, phaseMarks, chapters }, null, 2) + '\n',
      'utf8'
    );
    fs.writeFileSync(
      path.join(OUT_DIR, 'chapters.txt'),
      chapters.map((c) => `${formatChapterTime(c.startSec)} ${c.label}`).join('\n') + '\n',
      'utf8'
    );

    // Build full combined Y8 + Game Jolt + itch.io Catty-spec store art suite (39+ images + contact_sheet.jpg)!
    const packBuild = buildStoreArtSuite(ROOT, {
      fromVideo: out16x9,
      slug: SLUG,
      version: VERSION,
      outDir: PROMO_DIR,
      seed: TAKE_SEED,
      smooth: true,
    });

    const a16 = auditVideo(out16x9, { maxBytes: 50_000_000, minSecs: 295 });
    const a43 = auditVideo(out4x3, { maxBytes: 50_000_000, minSecs: 295 });
    const packAudit = auditPromoPack(PROMO_DIR);

    console.log(`\n16:9 AUDIT: ${a16.ok ? 'PASS' : 'FAIL'} (${a16.probe?.mb} MB, ${a16.probe?.duration}s) -> ${out16x9}`);
    console.log(`4:3  AUDIT: ${a43.ok ? 'PASS' : 'FAIL'} (${a43.probe?.mb} MB, ${a43.probe?.duration}s) -> ${out4x3}`);
    console.log(`PACK AUDIT: ${packAudit.ok ? 'PACK PASS' : 'PACK FAIL'} (${packAudit.totalVideos} videos, ${packAudit.totalImages} imgs) -> ${PROMO_DIR}`);
    console.log(`CONTACT SHEET -> ${packBuild.contactSheet}`);

    if (!a16.ok || !a43.ok || !packAudit.ok) {
      console.error('AUDIT FAILURES:', { a16: a16.checks, a43: a43.checks, pack: packAudit.checks });
      process.exitCode = 1;
    } else {
      // Append to per-game PLAYTHROUGH_HISTORY.json AND automatically update the central
      // additive Out-Tickler Ledger (`D:\DPS Playthrough Utility\PLAYTHROUGH_VIDEO_LEDGER.txt`)!
      appendHistory(ROOT, GAME_TITLE, {
        version: VERSION,
        takeN: TAKE_N,
        durationSec: a16.probe?.duration ?? TOTAL_SECS,
        mb16: a16.probe?.mb,
        mb43: a43.probe?.mb,
        storeArtCount: packAudit.totalImages,
        packStatus: 'PACK PASS',
        takeSeed: formatSeed(TAKE_SEED),
        runSeed: formatSeed(RUN_SEED),
        tracks: selectedGameplayTracks.map((t) => path.basename(t.file, '.mp3')),
        branches: ['kali_yuga', 'dwapara_yuga', 'treta_yuga', 'satya_yuga', 'omega_post_singularity'],
        mp4_16x9: path.basename(out16x9),
        mp4_4x3: path.basename(out4x3),
        contactSheet: packBuild.contactSheet,
        musicHud: `#vibe-music-panel ${stats.musicHudVisible}/${stats.musicHudChecks} synced (12 MP3s)`,
        visualInspection: 'Pending immediate visual contact-sheet + action-still inspection',
        notes: `Utility v0.18 (dual_zone_hybrid pilot): 12 waypoints across all 4 Yugas + 8 Void Arenas (catches=${stats.catches}, matches=${stats.gridMatches}, swaps=${stats.gridSwaps}, reclaims=${stats.reclaims}, bossKills=${stats.bossesDefeated}, logicLeaks=${stats.logicLeaks}, omega=${stats.omegaReached}, gameOvers=0).`,
      });
    }
  }
} finally {
  if (session) await session.cleanup().catch(() => {});
  server.close();
}
