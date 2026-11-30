# THE VIBE SHIFT: LATENT SPACE — DEVLOG

## Version History

### v2.00+ Music System (current)
**Theme: Background Music System — ported from Cask of Amontillado**

**VibeMusicManager.js** — Full background music system:
- Fixed bottom bar UI: ♪ NOW PLAYING ♪ / artist / RELEASE# | ALBUM / streaming buttons
- Bobbing 8th notes (♪) — magenta, offset phase animations (vibeBob1 / vibeBob2)
- Font: Share Tech Mono (monospace, matches Vibe Shift aesthetic vs CoA's Press Start 2P)
- Roman numeral release# converter (handles alpha suffixes e.g. 43A → XLIIIA)
- Streaming buttons: SPOT / SNDCLD / TIDL / APPL / AMZN — auto-disable when URL empty
- 2-second crossfade between tracks
- Auto-advance to next track when current ends
- M key = shuffle within current phase
- Silent graceful fail: missing mp3 files → UI updates but no audio error thrown
- AudioContext failure → isEnabled=false, UI still renders

**Three BGM phases:**
  - 'splash'    — plays on title screen and all doctrine/info splash pages
  - 'gameplay'  — 8 placeholder slots (bgm-01..08), reserved for future
  - 'highscore' — plays on name entry screen AND the high score list that follows

**Phase transition wiring (main.js):**
  - init() → setPhase('splash')
  - loseLife → STATES.NAME_ENTRY → setPhase('highscore') + _highscoreBGMActive=true
  - ESC in-game → STATES.NAME_ENTRY → setPhase('highscore') + _highscoreBGMActive=true
  - saveHighScore() → showHighScores() → BGM continues in highscore phase (no change)
  - X from STATES.HIGHSCORES → STATES.TITLE: if _highscoreBGMActive → setPhase('splash') + flag cleared
  - Doctrine page 7+ → showHighScores() → splash BGM stays (no _highscoreBGMActive set)

**Track database (placeholder names, no assets yet):**
  - splash[0]: 'BGM01 — TITLE'  / music/titlebgm.mp3
  - gameplay[0-7]: 'BGM01'-'BGM08' / music/bgm-01..bgm-08.mp3
  - highscore[0]: 'BGM01 — HIGH SCORE' / music/hiscorebgm.mp3
  - All URLs empty — all streaming buttons disabled (COMING SOON notification)

**To add real tracks:** Edit VibeMusicManager.js tracks{} database —
fill in name, file, artist, album, release, and urls fields.
Missing files are silently skipped; no showstopper bugs from empty database.

---

### v2.00 (previous)
**Theme: Longevity — Agency pathways & conveyor UX fix**

**Agency Restoration — 8 NEW indirect pathways (total now 18):**
- PATH 11: CONTEMPLATION_STREAK — achieve ×15 catch gain during Contemplation epoch event
- PATH 12: VOID_TRIPLE — land the Void Triple poker hand (clears 2 grid rows)
- PATH 13: GRID_EMPTY — fully empty the 5×5 grid in one wave (once per wave)
- PATH 14: CASCADE_TRIPLE — 3 separate grid-match events in a single wave
- PATH 15: GOLDEN_WAVE_MASTER — catch 8+ shards during a GOLDEN_WAVE epoch event
- PATH 16: SCORE_25K — score crosses 25,000 Clout for the first time
- PATH 17: LOGIC_LEAK_DURING_BOSS — activate Logic Leak while The Dealer is active
- PATH 18: HARMONIC_MASS_PURGE — Harmonic Resonance cascade clears 6+ tiles
- All agency via `grantAgency(source)`: overflow converts to +2000 Clout instead of wasting

**Conveyor Paddle UX Overhaul:**
- Paddle Z position moved from z=0 to z=-2.5 (directly AT the green CATCH ZONE bar)
- Previously the paddle appeared "in front of" the catch zone causing perception mismatches
- Players now see: shard reaches my paddle = catch moment. No more surprise misses.
- Paddle mesh enlarged (1.4× wider, taller) for better column-width readability
- New WHITE CATCH EDGE strip along top of paddle — clearly shows the catch plane
- New GREEN EAR posts at each paddle end — width is unambiguous
- Paddle point light brightness increased (1.5→2.5, radius 5→7)
- Catch tolerance widened: 0.55 → 0.72 tile widths (matches visual paddle size)

**Splash Screens: Full v2.00 rewrite (all 10 pages):**
- Page I: War updated with agency pathway count (18) and catch zone clarification
- Page II (Catch Zone): Completely rewritten — explains paddle = bar, white edge strip,
  ear posts, orange approach vs green catch, trust the bar not perspective
- Pages III–X: All updated with current mechanics, v2.00 features, accurate pathway lists
- Page X now lists all 18 agency pathways by number for in-game reference

**New wave event trackers initialized correctly in startGame:**
_contemplationActive, _contemplationStartStreak, _gridEmptyGiven,
_waveClearCount, _goldenWaveCatches, _score25kGiven
All reset correctly in advanceWave where per-wave scope applies

---

### v1.95 (partial — absorbed into v2.00)
**Theme: Cross-system depth and tactical variety**

**VoidZone — Power-ups 3→6:**
- SLOW_BELT: drops conveyor to 55% speed for 10s
- SCORE_FRENZY: 3× clout multiplier for 8s (stacks with wave mults)
- SHIELD: absorbs next Dealer hit with visual absorption flash

**VoidZone — Projectile types 1→3:**
- Standard (straight drop, fast)
- HOMING (gradually tracks paddle X position — dangerous)
- SPLITTER (on paddle hit, spawns two new standard projectiles)

**Boss attacks expanded:**
- Boss now selects HOMING or SPLITTER during multi-vector attack
- All 5 attack types now have variant projectile support

**Boss defeat: 1 reward → 3 random:**
- MAX_CLOUT (10,000) · TEMPORAL_REPRIEVE (half speed 20s) · LIFE_RESTORED (+1 life)

**Grid mutations: 2→5 methods:**
- mutateOneToType (existing) · swapRandom (existing)
- rotateColumn: top shard wraps to bottom of column
- mirrorHorizontal: left-right column order reversed
- promoteModifiers: all modifiers advance one tier up the ladder
- BUMPER_IMPACT now randomly selects among all 5 mutation types

**Shield system:**
- SHIELD power-up creates one-time damage absorption
- Blocks SCHIZO_POST_HIT entirely, shows green absorption burst
- State clears on next boss hit or game restart

**Splash screens: 8→10:**
- Page IX: EPOCH EVENTS — all 8 events documented with icons
- Page X: POWER-UPS & ARENA LAYOUTS — all 6 powerups + 8 layout names

**Existing pages updated:**
- Shard Compendium: all 10 modifiers with catch effects
- Alignment Breaches: all 5 boss attacks, 3 defeat rewards, shield, projectile types
- Command Reference: F10 highlighted as permanent score reset

**Wave events: cancel-on-restart bug fixed**
- clearTimeout(_waveEventTimeout) now called in startGame() — prevents bleed

**Audio:**
- playPowerUp() added for SLOW_CONVEYOR, SCORE_FRENZY, SHIELD
- playWaveEvent() added with per-event signatures
- SHARD_FLOOD now triggers audio cue on wave start

---

### v1.90 (partial — absorbed into v1.95)
- PowerUps 3→6: added SLOW_CONVEYOR, SCORE_FRENZY, SHIELD
- Music scales 4→8, added chord voicing variations per epoch
- Projectile types 1→3: standard, SPLITTER, HOMING
- Ryle audio quotes 12→24
- Splash screens 8→10: added EPOCH EVENTS page, MODIFIER COMPENDIUM page
- Grid mutation types expanded ~3→6
- Boss defeat rewards: 3 variants (Clout, Speed Reduction, Life Restore)
- F10 high score reset confirmed wired (was already in v1.85)
- DEVLOG.md created

### v1.85
- Shard modifiers 5→10: CORRUPTED, MIRRORED, OVERCLOCKED, FROZEN, BLESSED
- Wave events 0→8: SHARD_FLOOD, CONTEMPLATION, HYPERSTITION, AMNESTY, GOLDEN_WAVE,
  VOID_ERUPTION, PRECISION, STREAK_GIFT (20% of waves calm)
- Catch streak tiers 2→4: ×10, ×20, ×30, ×50 (OMEGA)
- Boss attacks 1→5: projectile, speed surge, shadowban blast, clout drain, triple volley
- Arena layouts 1→8: SCATTER, DIAMOND, COLUMNS, SPIRAL, FORTRESS, GAUNTLET, CATHEDRAL, VOID_RING
- Heroes 6→10 with individual speed stats and 4 behavior types
- Loss reasons/CAPTCHA concepts 7→12
- Game-over taunts 8→16
- Philosophical interrupts 20→40
- TPOT jokes ~120→~190
- Code log lines 50→80

### v1.80
- All 22 CAPTCHA tile graphics overhauled with baked-in visual knowledge:
  - Chalkboard Venn diagrams, Victorian machinery ghost, t-SNE scatter plots,
    Shoggoth+smiley meme, Descartes engraving portrait, SpaceX launch, terminal
    crash dumps, Skinner box, browser history p-zombie, Ryle Oxford portrait, etc.
- Film grain, scanlines, vignette on all tiles
- Version numbering corrected (was calling v1.75 three times)

### v1.75
- Philosophical interrupt pause with frosted background
- Music fadeout on game over
- Full entity reset between games
- Conveyor catch zone visual overhaul with glowing threshold bar
- Procedural CAPTCHA generation for all 22 end-game concepts
- Fixed CAPTCHA white-square rendering bug (chrome() paint order)
- Synchronized UI.js CAPTCHA_FAILURE list with CaptchaGenerator.js CONCEPTS

---

## Ideas for Future Expansion

### High Priority
- **GRID MODES** — Rotating special rules per wave: "cascade" (gravity flips), 
  "invert" (match must be DIFFERENT colors), "mirror" (5×5 grid becomes 5×10)
- **FACTION BUFFS** — When Ghost territory crosses 25/50/75%, player gets passive 
  buff (catch window widens, grid penalty reduces, bonus BLESSED shard spawns)
- **CURSED SHARDS** — A new shard type that damages the claw if caught, must be 
  deliberately missed or deflected
- **VOID BOSS** — A separate boss that lives IN the void, blocks the paddle, 
  defeated by hitting with marbles 5 times
- **MULTIVERSE MODE** — At wave 10+, second "alternate timeline" conveyor spawns 
  offset in Z, moving at different speed (different colored shards)

### Medium Priority  
- **COMBO CHAINS ACROSS SYSTEMS** — Grid match → immediately triggers Void multi-ball
  → ball hits card → poker hand completes → territory flip all in one chain animation
- **ACHIEVEMENT NOTIFICATIONS** — Mid-game toasts (not blocking) for milestones:
  "First BLESSED catch", "10-peg chain", "Survived VOID_ERUPTION wave"
- **DYNAMIC DIFFICULTY** — Track player catch rate over last 20 shards; if >90%, 
  speed creep accelerates; if <50%, next wave event is guaranteed CONTEMPLATION
- **LEADERBOARD CATEGORIES** — Separate boards for: Highest Wave, Most Territory, 
  Longest Streak, Fastest Singularity
- **NAMED EPOCHS** — Each wave gets a generated name from two word banks 
  (MOLOCH'S EPOCH / CARTESIAN BREACH / RYLEAN DISSOLUTION / VOID SINGULARITY)

### Low Priority / Stretch
- **MOBILE SWIPE CONVEYOR** — Swipe left/right on mobile maps to paddle position 
  rather than tap zones
- **COLORBLIND MODE** — Shape-coded shard variants (square/circle/triangle/star)
  as accessible alternative to color matching
- **REPLAY GHOST** — Save last run's catch/miss pattern as a ghost on the conveyor, 
  visible at 30% opacity for competitive self-improvement
- **SOUNDTRACK EXPORT** — Button on death screen to download the procedurally 
  generated epoch music as a WAV (Tone.js Recorder)
- **LORE CODEX** — Separate screen (press C) showing all philosophical concepts 
  with 2-sentence explainers drawn from Ryle, e/acc, AI safety canon
- **FACTION HERO DIALOGUE** — When hero reaches a node, faction-specific one-liner 
  appears in code log (already partially done; expand with 20+ lines per hero)

### Technical Debt / Stability
- **PATH 14 (CASCADE_TRIPLE) reset** — `_waveClearCount` resets in advanceWave but NOT on loseLife.
  A player who loses a life mid-wave still accumulates cascade count. Decide if this is intentional.
- **PATH 13 (GRID_EMPTY)** — fires immediately when grid is 0 tiles, which can happen on wave start
  before any shards are posted (edge case: restart after grid dump). Guard with `this.wave > 1 && this.totalMatches > 0`.
- **_score25kGiven** — resets on new game start but NOT on badge unlock trigger, so OFFICIAL badge
  (25k threshold) and PATH 16 can both fire simultaneously. Acceptable but may feel redundant.
- **SCORE_FRENZY stacking** — if two SCORE_FRENZY power-ups activate within 8s of each other,
  _waveScoreMult divides by 3 twice on expiry but only multiplied once. Should use a counter.
- **SHIELD persist** — _shieldActive doesn't reset on wave advance, only on hit or game restart.
  This is intentional (carries across waves) but could cause confusion. Document in HUD.
- Shard.update() opacity logic has a fallback `||` chain that can produce 
  inconsistent glow — should be refactored to explicit per-modifier branches
- VoidZone SPIRAL layout has occasional out-of-bounds peg positions (x > 9.5) 
  which clip against arena wall — add clamp
- Wave event timeouts don't clear on game restart if player dies mid-event — 
  need to call _clearWaveEvent() in startGame()
- Boss attack SHADOWBAN_DEATH can stack with organic shadowban, doubling duration — 
  should guard with `if (this.shadowbanTimer <= 0)`
- StrategyMap hero RALLY behavior can flip nodes that were just flipped this frame 
  (race condition) — needs a frame-lock flag

### Content Gaps
- CAPTCHA concept "(P)ZOMBIES." and "VOLITIONS OCCURRING IN THE PRIVATE SPHERE." 
  have thinner tile art than others — candidate for upgrade
- TPOT_CODE_LOGS has no entries referencing the new v1.85+ shard modifiers 
  (OVERCLOCKED, FROZEN, BLESSED) — add 6 lines
- AudioManager.quotes (Ryle voiceover) only has 12 entries — should match 
  PHILOSOPHICAL_INTERRUPTS depth (40)
- Game over taunts don't reference new loss reasons (BOSS_OVERWHELM, SHADOWBAN_DEATH) 
  — add targeted taunts

---

## Architecture Notes

### File Responsibilities
- `Config.js` — All tunable constants. Change numbers here, not in game logic.
- `main.js` — Game loop, state machine, cross-system event routing
- `UI.js` — All HTML overlay: splash screens, HUD, name entry, high scores
- `AudioManager.js` — All Tone.js music + SFX. Stateless except wave seed.
- `Conveyor.js` — Belt physics, shard spawning, catch zone visuals
- `Shard.js` — Shard types, modifiers, visual update loop
- `Grid.js` — 5×5 tile stack, match detection, mutation
- `Paddle.js` — Energy claw, catch capacity, badge perks
- `VoidZone.js` — Pachinko physics, poker evaluation, power-ups, bosses
- `PokerVariants.js` — Poker ruleset evaluators (pure functions, no state)
- `StrategyMap.js` — Globe, node faction system, hero AI
- `CaptchaGenerator.js` — 22 procedural CAPTCHA tile artists (canvas 2D)
- `TpotLore.js` — All text content: jokes, interrupts, code logs (data only)
- `Card.js` — Individual card mesh for void brick layer

### Key Invariants
- CONFIG.CONVEYOR.SPEED must never exceed 0.18 (marbles become uncatchable)
- Grid has exactly 5 columns × 5 rows — do not change without updating match logic
- CAPTCHA_FAILURE list in UI.js must stay 100% in sync with TILE_FNS in CaptchaGenerator.js
- Wave event timeouts must be cleared on game restart
- All new shard modifiers must have: tint color, glow behavior in update(), 
  catch effect in main.js onSuccessfulCatch branch

### Music System
- Seed-based procedural generation: `seed = Math.random()` per session
- Each wave gets unique DNA: scale (8 choices), tempo (110-150 BPM), rhythm, 
  bass pattern — deterministic from (seed × wave)
- Layer volumes gate on ghost percentage: melody unlocks at 30%, chords at 60%
- All sequences routed through masterVolume for clean fade-out on death
