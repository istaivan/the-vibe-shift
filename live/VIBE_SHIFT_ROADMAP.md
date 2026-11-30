# THE VIBE SHIFT: LATENT SPACE — LIVING DESIGN ROADMAP
**© Douglas P Stoothoff 2026 | Working Document**

---

## VERSION HISTORY

| Version | Label | Status |
|---------|-------|--------|
| 1.60 | Randomize philosophical CAPTCHA failure messages and prevent repeats | ✅ Released |
| **1.65** | **Fix Deferred Features + Wild Cards + GOLDEN/QUOTE mechanics** | 🔨 In Progress |
| **1.70** | **AudioContext fix, badge perks, hot streak, ball trail, lane guides, MISS indicator** | ✅ Released |
| 1.75 | QUOTE Shard Philosophical Interrupts + Combo Chain Multipliers | Planned |
| 1.80 | Named Hero Unit Personas (The Optimizer, The Masked One, The Prophet) | Planned |
| 1.85 | Void Zone Visual Pass: peg flash, bumper animations, lane guides | Planned |
| 1.90 | Tutorial / Doctrine Overlay Improvements + First Run Experience | Planned |
| 1.95 | Mobile Controls Pass + Touch Gesture Refinement | Planned |
| 2.00 | The Great Singularity Update — Full 50-Wave Endgame + Omega Credits | Planned |

---

## DEFERRED FEATURES (identified in code audit, 1.60)

These were intended but not delivered by Rosebud. Fixed status noted.

### 🃏 Poker Evaluator Stubs [PARTIALLY FIXED IN 1.65]
**Problem:** ~100 poker variants declared, only 6 types evaluated. Everything else silently falls to `evalHigh()`.

**Fixed in 1.65:**
- `WILD` card logic now active — Baseball, Dr. Pepper, One-Eyed Jacks, Lamebrain, Woolworth etc. now check wild substitutions before evaluating rank/flush/straight
- `SOKO` evaluator added — Canadian Stud with 4-card flush and 4-card straight as bonus hands
- `HI_LO` evaluator added — returns best of high/low evaluation for Stud Hi-Lo, Omaha Hi-Lo, etc.

**Still Deferred (target 1.70+):**
- `PAI_GOW` — two-hand split logic
- `HYBRID_BADUCI`, `HYBRID_BADACI`, `HYBRID_RAZZDUGI` — split pot combos
- `ARCHIE`, `ROYAL` — special qualifier variants
- `WILD_FOLLOW` (Follow the Queen dynamic wilds)

---

### 🟡 GOLDEN Shard Mechanics [FIXED IN 1.65]
**Problem:** GOLDEN shards (15% spawn rate) had yellow tint but zero mechanical effect.

**Fixed in 1.65:** When a GOLDEN shard is part of a match:
- Score multiplier: `×2` for GOLDEN match-3, `×3` for match-4, `×5` for match-5
- Visual: cascade of gold particles on clear
- Floating text shows `GOLDEN ×N` multiplier
- GOLDEN shards in grid pulse faster to signal their value

---

### 💬 QUOTE Shard Mechanics [FIXED IN 1.65]
**Problem:** `QUOTE1`/`QUOTE2` assets existed and appeared in `SHARD_TYPES` but had no special behavior on match.

**Fixed in 1.65:** When a QUOTE shard is cleared by match:
- Triggers a "Philosophical Interrupt" — a full-width philosophical aphorism flashes on screen for 2 seconds
- QUOTE shards count as wildcard matches (match any color) but do NOT block NULL shards
- Pool of 20 quotes drawn from Gilbert Ryle / Descartes / e/acc canon

---

### 🎯 Reclamation 3-Bounce Counter [FIXED IN 1.65]
**Problem:** Marble reclaimed on first paddle bounce, but Doctrine screen says "bounce 3 times."

**Fixed in 1.65:** Marbles now track `bounceCount`. Reclamation fires on 3rd paddle hit. Visual: marble glows brighter with each bounce (dim → medium → bright beam-up).

---

### 💥 Boss Projectile Penalty [FIXED IN 1.65]
**Problem:** Schizo-Post projectile hit paddle → `scrambleHand()` but no clout penalty.

**Fixed in 1.65:** Schizo-Post hit now also deducts -150 clout and triggers a brief screen red flash. This makes boss fights feel dangerous.

---

### 🎮 Badge Gameplay Perks [DEFERRED → 1.70]
**Problem:** VERIFIED/OFFICIAL/GOVERNMENT/OMEGA badges are cosmetic only.

**Planned for 1.70:**
- VERIFIED: +1 paddle capacity (catch 4 instead of 3)
- OFFICIAL: Reduced catch miss penalty (25 instead of 50)
- GOVERNMENT: Conveyor spawn rate slowed 10%
- OMEGA: All of the above + 15% score multiplier globally

---

### 🎵 Conveyor Freeze Visual Feedback [FIXED IN 1.65]
**Problem:** Logic Leak correctly paused conveyor physics, but no visual change to signal this.

**Fixed in 1.65:** When Logic Leak is active and balls are bouncing, the conveyor belt flickers cyan-to-black and shards on it spin in place.

---

## ENJOYABILITY IMPROVEMENTS — PRIORITY QUEUE

### TIER 1: Quick Wins (implement across 1.65–1.75)

**1. Combo Velocity — Cascading Multiplier**
Instead of flat `comboHits * 10`, implement a decay multiplier: hitting pegs quickly builds a x1 → x2 → x4 → x8 → x16 multiplier that decays after 2 seconds of no hits. Show the current multiplier on a HUD element. Makes the void game feel electric.

**2. Grid Danger Visual**
When grid reaches 60% full (15/25), individual cells should glow amber. At 80% (20/25), glow red and pulse. Currently the tile counter changes color but the 3D grid itself gives no warning.

**3. Conveyor Lane Indicators**
Show faint column markers on the conveyor so players can visually predict which column a shard will land in. Currently players have to mentally calculate it. Small QoL, huge clarity improvement.

**4. Void Zone Ball Trail**
Active balls leave a short glowing trail (last 5 positions, fading). Makes the ball easier to track and looks spectacular with multiple balls.

**5. "Near Miss" Catch Window**
Currently misses at the conveyor end are silent. Flash a brief "MISS" indicator at the column where the shard fell. Gives player feedback about what they should have done.

**6. Paddle Stack Visualization Improvement**
The three-shard paddle stack is not visually clear enough — shards overlap in Z space. Space them laterally (side-by-side) rather than stacked on Y axis. Much clearer state read.

**7. Score Pop Timing**
Currently floating text spawns at combo completion. Should spawn faster — one popup per individual cleared tile, with the total as a big popup. Makes clearing feel more satisfying.

---

### TIER 2: Medium Complexity (target 1.80–1.90)

**8. Void Zone Hazard: The Schelling Drain**
Every 30 seconds, a slow-moving "drain zone" opens at a random position along the bottom wall. If a ball exits through it, you lose a life. Close it by hitting it with a ball or completing a poker combo. Adds rhythm and urgency to bottom game.

**9. Grid Shard Aging**
Shards that sit in the grid too long (>60 seconds) visually "decay" — they darken and eventually become NULL (blocking) if not cleared. Prevents players from passively building up a grid full of one color and then dumping it.

**10. "Hot Streak" Counter**
Track consecutive catches (no drops). At 10-catch streak, gain a "Hot Streak" bonus: +50% points on matches for 15 seconds. At 20-catch, bonus doubles. Missing resets to zero. Visible counter on HUD.

**11. Poker Variant Visual Theme**
When the active poker variant changes (wave advance or boss swap), the VoidZone background briefly renders with a thematic color — Badugi = rainbow, Razz = deep red, Baseball = hot dog stand yellows. Just a 2-second background flash but massive narrative clarity.

**12. QUOTE Shard Accumulation — The Ryle Wall**
If 3 QUOTE shards are cleared in a single wave, trigger a "Ryle Wall" — the screen goes black and white, time slows to 0.1x, and a full philosophical argument (3-4 sentences) appears. Only one per game to preserve impact.

**13. Peg Density as Wave Mechanic**
Currently pegs are static after arena setup. Proposed: every 5 waves, new pegs "grow" in from the edges. Every 10 waves, old pegs can be removed by ball collision (wear mechanic). Creates an evolving playfield without full resets.

**14. Multi-Ball Differentiation**
Currently all balls are identical RED shards. When multi-ball activates, the extra balls should have distinct shard types matching your current paddle stack. This adds meaning to multi-ball — if your stack is all BLUE, your extra balls can hit BLUE bricks and build toward blue combos.

---

### TIER 3: Big System Changes (target 1.95–2.00)

**15. The "Post Frequency" System**
Replace the current static conveyor speed with a dynamic "post frequency" slider in the HUD. Players can voluntarily set it faster (higher risk, higher reward — more Clout per catch) or slower (safer, lower reward). Fits the "rational actor in the attention economy" theme perfectly.

**16. Planetary Territory Feedback Loop**
When >50% of nodes are Ghost-controlled, add a visual "aura" to the Strategy Map — the atmosphere glow shifts from blue to magenta. When >75%, the planet gains a slow red pulsing heartbeat. Reinforces the marathon 50-wave victory condition.

**17. "Doctrine Shard Accumulation" — The Argument**
Currently matching 3 Doctrine shards just triggers time-slow + quote. Proposed: accumulate up to 5 matched Doctrine shards across the game. At 5, construct the complete "Ryle Argument" — a series of 5 CAPTCHA-style UI screens, each presenting one premise. Completing it grants the GOVERNMENT badge mid-game.

**18. Wave Type Differentiation**
Currently all waves feel identical. Proposed wave types:
- STANDARD: Current behavior
- BLITZ: 2× conveyor speed, 2× clout per catch
- DECEL_SIEGE: Bricks respawn; void game is the only way to clear them
- VOID_FLOOD: Extra 3 marbles rain down at start; survive for 60 seconds
- DOCTRINE_DEBATE: Only QUOTE and DOCTRINE shards spawn; combo them for philosophy bonuses

**19. Leaderboard Differentiation by Badge**
High score screen currently shows all scores together. Add tabs: ALL / VERIFIED / OFFICIAL / GOVERNMENT / OMEGA. This makes earning higher badges feel like entering a different prestige bracket, not just a cosmetic change.

**20. The Final Boss: DESCARTES GHOST**
At wave 50 (or Omega Post completion), spawn a unique boss: the Descartes Ghost. Unlike the Dealer (which spams variant swaps), the Descartes Ghost spawns DOCTRINE shards on the grid automatically and attempts to fill columns with NULL shards. Defeating it requires: clearing a Doctrine shard combo + completing a Flush in the void simultaneously. True synergy required.

---

## LORE / NARRATIVE TODO

- [ ] Expand TpotLore.js TPOT_CODE_LOGS with 50 more lines (currently loops too quickly)
- [ ] Add "EIGENROBOT" and "SELENTELECHIA" named quotes to the philosophical CAPTCHA pool  
- [ ] The "ANO" on the default high scores should be "RYL" (Ryle reference) — inconsistency in code
- [ ] Doctrine scroll pages 6 and 7 reference content that doesn't exist yet
- [ ] The title says "CATEGORY MISTAKE: THE NON-OCCULT RESIDUUM" in Config but "THE VIBE SHIFT: LATENT SPACE" in UI — pick one canonical name

---

## BUG LOG

| Bug | Severity | Status |
|-----|----------|--------|
| `localStorage` not available in some iframe contexts (itch.io) | Medium | Open |
| Marble reclamation triggers on first bounce (should be 3) | High | Fixed 1.65 |
| GOLDEN shards have no mechanical effect | High | Fixed 1.65 |
| Boss projectile hit has no clout penalty | Medium | Fixed 1.65 |
| QUOTE shards functionally identical to regular shards | High | Fixed 1.65 |
| WILD variant poker types fall through to evalHigh silently | High | Partially Fixed 1.65 |
| Logic Leak active: no visual feedback on conveyor | Medium | Fixed 1.65 |
| `this.lastShownConcept` persists across games (should reset on new game) | Low | Fixed 1.65 |
| `highScores` default shows 'ANO' instead of 'RYL' | Low | Fixed 1.65 |

---

## TECHNICAL DEBT

- AudioManager creates too many Tone.js objects at construction; should lazy-init per-sound-type
- VoidZone `createEffectLine()` leaks geometries/materials if remove never fires (rare but real)
- `animateDescent()` and `animateAscension()` use raw `requestAnimationFrame` loops; should be integrated into main game loop for proper time-scaling
- StrategyMap nodes are `const dt = 0.016` hardcoded — should use actual delta
- `CONFIG.CONVEYOR.SPEED` is mutated directly during gameplay — should use a runtime override pattern instead of mutating config
- The `highScores` default-fill uses `Array.fill()` with shared object reference (technically safe in this use but pattern is dangerous)

---

*Last updated: v1.65 build | Next review: after v1.65 playtesting*

---

## v1.70 CHANGELOG

**Console error fixed:**
- AudioContext spam eliminated — all Tone.js object construction moved from `constructor()` to `init()`, which is only called after first user gesture (SPACE to start). The error was firing once per animation frame because `new Tone.X()` internally calls `new AudioContext()`.

**New features:**
- **Badge gameplay perks**: VERIFIED=+1 catch capacity (hold 4), OFFICIAL=miss penalty ×0.5, GOVERNMENT=spawn rate −10%, OMEGA=all perks + 15% global score mult. Perk label shown in HUD under score.
- **Hot Streak counter**: Consecutive catches (no drops) build a streak. At 10: ×1.5 score for 15s. At 20: ×2.0 score. Breaking streak resets mult. Visible in HUD with color escalation (orange→gold→magenta).
- **Ball trail effect**: Active balls leave a 6-frame cyan trail; marbles leave orange. Trail dots fade and are pooled to avoid GC spikes.
- **Conveyor lane guides**: Faint numbered cyan column separators on the conveyor belt show exactly which grid column a shard will land in. Shards now snap to exact column X positions (not random within range).
- **Paddle side-by-side shard display**: Caught shards now render side-by-side at 0.55× scale instead of stacked on Y axis. Stack state is much clearer at a glance.
- **MISS indicator**: When a shard drops off the conveyor, a red "MISS" text floats up from the miss position for 1.2 seconds.
- **Golden combo audio**: Matching a GOLDEN shard plays a bright ascending shimmer chord (new `goldenSynth`).
- **Reclaim audio**: Beaming a marble back up plays a rising 4-note arpeggio via `playReclaim()`.
- **Streak milestone audio**: `playStreakMilestone(n)` fires a triple-burst tone at 10 and 20 streak.
- **autofocus warning silenced**: `input.focus()` now wrapped in `setTimeout(100ms)` + try/catch to avoid the cross-origin subframe console error.
- **localStorage wrapped in try/catch**: Prevents crashes in iframe environments where storage is blocked.
