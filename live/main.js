const VIBE_VERSION = '3.50';
import * as THREE from 'three';
import { CONFIG } from './Config.js';
import { Shard, preloadTextures } from './Shard.js';
import { Conveyor, CATCH_ZONE_Z } from './Conveyor.js';
import { Paddle } from './Paddle.js';
import { Grid } from './Grid.js';
import { VoidZone } from './VoidZone.js';
import { StrategyMap } from './StrategyMap.js';
import { UIManager } from './UI.js';
import { AudioManager } from './AudioManager.js';
import { TPOT_JOKES, TPOT_CODE_LOGS } from './TpotLore.js';
import { POKER_VARIANTS } from './PokerVariants.js';
import { VibeMusicManager } from './VibeMusicManager.js';
import { SPRITES } from './SpriteLibrary.js';
import { yugaForWave, EXTRA_EVENTS, pickModifier, applyYugaToConfig } from './LatentDoctrine.js';

const STATES = { TITLE: 0, HIGHSCORES: 1, PLAYING: 2, NAME_ENTRY: 3 };

class Game {
    constructor() {
        this.state = STATES.TITLE;
        this._highscoreBGMActive = false;
        this.doctrinePage = 0;
        this.lives = CONFIG.LIVES;
        this.score = 0;
        this.wave = 1;
        this.paused = false;
        this.planetWon = false;
        this.highScores = this._loadScores();

        this.unlockedBadge = localStorage.getItem('ryle_badge') || 'NONE';

        this.totalMatches = 0;
        this.totalReclaims = 0;
        this.totalVoidCombos = 0;
        // Agency (life) milestone tracking
        this._waveReclaimCount = 0;
        this._waveLifeLost = false;
        this._territoryMilestones = new Set();
        this._epochsCompleted = 0;
        this.lastLossReason = 'UNKNOWN';

        this.shakeIntensity = 0;
        this.particles = [];
        this.floatingTexts = [];

        this.shadowbanTimer = 0;
        // Wave event state
        this._waveScoreMult = 1.0;
        this._peakStreak = 0;
        this._shieldActive = false;
        this._contemplationActive = false;
        this._contemplationStartStreak = 0;
        this._gridEmptyGiven = false;
        this._waveClearCount = 0;
        this._goldenWaveCatches = 0;
        this._score25kGiven = false;
        if (this._waveEventTimeout) { clearTimeout(this._waveEventTimeout); this._waveEventTimeout = null; }
        this._penaltyAmnesty = false;
        this._goldenWave = false;
        this._narrowCatch = false;
        this._agencySurge = false;
        this._conveyorReversed = false;
        this._doctrineRain = false;
        this._waveEventTimeout = null;
        this.cloutLossAccumulator = 0;

        // Movement tracking
        this.movementHistory = [];
        this.movementPattern = 'NEUTRAL';

        // Hot streak
        this.catchStreak = 0;
        this.streakBonusTimer = 0;
        this.streakMult = 1.0;

        this.timeScale = 1.0;
        this.logicLeakMeter = 0;
        this.logicLeakActive = false;
        this.logicLeakTimer = 0;
        this.bossActive = false;
        this.bossHealth = 0;
        this.bossChoiceTimer = 0;
        this.bossAttackTimer = 0;

        this.selectedShard = null;

        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        document.body.appendChild(this.renderer.domElement);

        this.clock = new THREE.Clock();
        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();

        // AudioManager now has NO Tone.js in constructor — safe to instantiate immediately
        this.audio = new AudioManager();

        // ── Background Music System ─────────────────────────────────────────
        // Instantiated here so the panel is in the DOM before any UI renders.
        this.musicManager = new VibeMusicManager();
        SPRITES.build();
        window.musicManager = this.musicManager;   // accessible from UI.js etc.

        this.ui = new UIManager(
            () => this.startGame(),
            () => this.showHighScores(),
            (name) => this.saveHighScore(name)
        );

        this.init();
        try { if (window.vibeSteam) window.vibeSteam.consider({ launch: true }); } catch (e) {}
    }

    _loadScores() {
        try {
            const cap = window.vibeDesktop ? 30 : 20;
            const parsed = JSON.parse(localStorage.getItem('ryle_scores'));
            if (parsed && Array.isArray(parsed)) return parsed.slice(0, cap);
            return Array(cap).fill(null).map((_, i) => ({ name: 'RYL', score: (cap - i) * 100 }));
        } catch (e) {
            const cap = window.vibeDesktop ? 30 : 20;
            return Array(cap).fill(null).map((_, i) => ({ name: 'RYL', score: (cap - i) * 100 }));
        }
    }

    async init() {
        preloadTextures();
        this.setupScene();
        this.setupLights();
        this.setupEntities();
        this.setupEvents();
        this.ui.showTitle();
        this.musicManager.setPhase('splash');  // start title/splash BGM
        this.animate();
    }

    async startGame() {
        await this.audio.init();
        // Resume music (after potential fade-out from previous game)
        this.audio.resumeMusic();
        // Connect AudioManager to VibeMusicManager for slider control + ducking
        this.musicManager.setAudioManager(this.audio);

        this.state = STATES.PLAYING;
        window.__VIBE_GAME = this;
        this.musicManager.setPhase('gameplay');
        this._spawnAmbientField();  // start gameplay BGM faint under procedural
        this.lives = CONFIG.LIVES;
        this.score = 0;
        this.wave = 1;
        this.paused = false;
        this.timeScale = 1.0;
        this.logicLeakMeter = 0;
        this.logicLeakActive = false;
        this.logicLeakTimer = 0;
        this.bossActive = false;
        this.bossHealth = 0;
        this.bossChoiceTimer = 0;
        this.bossAttackTimer = 0;
        this.planetWon = false;
        this.totalMatches = 0;
        this.totalReclaims = 0;
        this.totalVoidCombos = 0;
        // Agency (life) milestone tracking
        this._waveReclaimCount = 0;
        this._waveLifeLost = false;
        this._territoryMilestones = new Set();
        this._epochsCompleted = 0;
        this.catchStreak = 0;
        this.streakBonusTimer = 0;
        this.streakMult = 1.0;
        this.movementHistory = [];
        this.lastLossReason = 'UNKNOWN';
        this.shadowbanTimer = 0;
        this.cloutLossAccumulator = 0;
        this.shakeIntensity = 0;
        this.selectedShard = null;

        this.particles.forEach(p => this.scene.remove(p.mesh));
        this.particles = [];
        this.floatingTexts.forEach(ft => this.scene.remove(ft.sprite));
        this.floatingTexts = [];

        this.ui.resetSessionState();
        this.ui.showHUD();

        // Apply GOVERNMENT badge spawn rate perk
        const perks = CONFIG.BADGE_PERKS[this.unlockedBadge];
        CONFIG.CONVEYOR.SPEED = 0.05; // Reset speed before applying wave progression
        CONFIG.CONVEYOR.SPAWN_RATE = perks?.spawnRateMult
            ? 2500 / perks.spawnRateMult
            : 2500;

        // ── Full entity teardown and rebuild ──────────────────────────────────
        // This guarantees no state bleeds from a previous session:
        // conveyor shards, void marbles, balls, hand, grid tiles all start fresh.
        this.scene.remove(this.conveyor);
        this.conveyor = new Conveyor();
        this.conveyor.position.set(0, 2.5, 0);
        this.scene.add(this.conveyor);

        this.scene.remove(this.paddle);
        this.paddle = new Paddle();
        this.paddle.position.set(0, 2.7, -2.5);  // AT the green CATCH ZONE bar
        this.scene.add(this.paddle);

        this.scene.remove(this.grid);
        this.grid = new Grid();
        this.grid.position.set(0, -6, 0.1);
        this.scene.add(this.grid);

        this.scene.remove(this.voidZone);
        this.voidZone = new VoidZone(
            () => this.advanceWave(),
            (type) => this.handleVoidCombo(type),
            (effect, data) => this.handleStrangeEffect(effect, data)
        );
        this.voidZone.position.set(0, -11, 0.2);
        this.scene.add(this.voidZone);

        // Start wave 1 music
        this.audio.playEpochMusic(1);
    }

    // Clout with badge OMEGA global multiplier and streak multiplier
    addClout(amount) {
        let finalAmount = amount;
        if (amount > 0) {
            const perks = CONFIG.BADGE_PERKS[this.unlockedBadge];
            if (perks?.scoreMult) finalAmount = Math.floor(finalAmount * perks.scoreMult);
            if (CONFIG.YUGA_SCORE_MULT && CONFIG.YUGA_SCORE_MULT !== 1) finalAmount = Math.floor(finalAmount * CONFIG.YUGA_SCORE_MULT);
            if (this._waveScoreMult && this._waveScoreMult !== 1) finalAmount = Math.floor(finalAmount * this._waveScoreMult);
            finalAmount = Math.floor(finalAmount * this.streakMult);
            if (this._waveScoreMult > 1) finalAmount = Math.floor(finalAmount * this._waveScoreMult);
        }
        const _prevScore = this.score;
        this.score = Math.max(0, this.score + finalAmount);
        // PATH 16: score crosses 25k for first time → agency
        if (finalAmount > 0 && _prevScore < 25000 && this.score >= 25000 && !this._score25kGiven) {
            this._score25kGiven = true;
            this.grantAgency('SCORE_25K');
        }
        if (finalAmount < 0) {
            this.cloutLossAccumulator += Math.abs(finalAmount);
            if (this.cloutLossAccumulator >= CONFIG.PENALTIES.SHADOWBAN_THRESHOLD) this.triggerShadowban();
        }
    }

    triggerShadowban() {
        if (this.shadowbanTimer > 0) return;
        this.shadowbanTimer = CONFIG.PENALTIES.SHADOWBAN_DURATION;
        this.audio.playRyleVoiceover(() => this.ui.showRyleQuote("SHADOWBANNED: REACH EXTREMELY LIMITED"));
        this.ui.addCodeLine('right-pane', 'decel.reach_limited({reason: "CLOUT_DROP_VELOCITY"});');
    }

    // Hot streak: called on every successful catch — 4 tiers
    onSuccessfulCatch() {
        this.catchStreak++;
        if (this.catchStreak > (this._peakStreak || 0)) this._peakStreak = this.catchStreak;
        // PATH 15: catch 8+ shards during GOLDEN_WAVE event
        if (this._goldenWave) {
            this._goldenWaveCatches = (this._goldenWaveCatches || 0) + 1;
            if (this._goldenWaveCatches === 8) {
                this.grantAgency('GOLDEN_WAVE_MASTER');
                this.ui.showRyleQuote('GOLDEN WAVE ×8: AGENCY RESTORED');
            }
        }
        const hs = CONFIG.HOT_STREAK;

        if (this.catchStreak === 50) {
            this.streakMult = 4.0;
            this.streakBonusTimer = hs.BONUS_DURATION * 2;
            this.audio.playStreakMilestone(50);
            this.musicManager.punchIntensity();
            this.grantAgency('OMEGA_STREAK_50'); // PATH 6
            this.ui.showRyleQuote('OMEGA STREAK ×50: 4× SCORE + AGENCY RESTORED');
            this.ui.addCodeLine('left-pane', 'accel.streak_milestone({count:50,mult:4.0,status:"OMEGA",agency:"+1"});');
            this.shakeIntensity = 0.4;
        } else if (this.catchStreak === 30) {
            this.streakMult = 3.0;
            this.streakBonusTimer = Math.floor(hs.BONUS_DURATION * 1.5);
            this.audio.playStreakMilestone(30);
            this.musicManager.punchIntensity();
            this.ui.showRyleQuote("HYPERSTITION STREAK ×30: TRIPLE SCORE");
            this.ui.addCodeLine('left-pane', 'accel.streak_milestone({count:30,mult:3.0});');
        } else if (this.catchStreak === hs.MILESTONE_20) {
            this.streakMult = hs.SCORE_MULT_20;
            this.streakBonusTimer = hs.BONUS_DURATION;
            this.audio.playStreakMilestone(20);
            this.musicManager.punchIntensity();
            this.ui.showRyleQuote("HOT STREAK ×20: DOUBLE SCORE ACTIVE");
            this.ui.addCodeLine('left-pane', 'accel.streak_milestone({count: 20, mult: 2.0});');
        } else if (this.catchStreak === hs.MILESTONE_10) {
            this.streakMult = hs.SCORE_MULT_10;
            this.streakBonusTimer = hs.BONUS_DURATION;
            this.audio.playStreakMilestone(10);
            this.musicManager.punchIntensity();
            this.ui.showRyleQuote("HOT STREAK ×10: 1.5× SCORE ACTIVE");
            this.ui.addCodeLine('left-pane', 'accel.streak_milestone({count: 10, mult: 1.5});');
        }
    }

    // Miss: resets streak
    onMissCatch(shardWorldX) {
        if (this.catchStreak >= CONFIG.HOT_STREAK.MILESTONE_10) {
            this.ui.addCodeLine('right-pane', `decel.streak_broken({was: ${this.catchStreak}});`);
        }
        this.catchStreak = 0;
        this.streakMult = 1.0;
        this.streakBonusTimer = 0;

        // Show MISS indicator — convert world X to screen fraction
        const screenX = (shardWorldX / (CONFIG.GRID.TILE_SIZE * 2.5) + 1) / 2;
        this.ui.showMissIndicator(screenX);
    }

    advanceWave() {
        this.wave++;
        // v3.00 FLAGSHIP yuga epoch
        try {
            const yuga = yugaForWave(this.wave);
            this.currentYuga = yuga;
            applyYugaToConfig(CONFIG, yuga);
            if (this.ui && this.ui.addCodeLine) {
                this.ui.addCodeLine('left-pane', `yuga.shift({id:"${yuga.id}",wave:${this.wave}});`);
            }
        } catch (e) {}
        this.addClout(1000 * this.wave);
        // PATH 8: wave survival bonus
        if (!this._waveLifeLost && this.wave > 1) {
            this.grantAgency('WAVE_SURVIVAL');
        }
        this._waveLifeLost = false;
        this._waveReclaimCount = 0; // reset per-wave reclaim counter
        this._waveClearCount = 0;
        this._gridEmptyGiven = false;
        this._goldenWaveCatches = 0;
        this._contemplationActive = false;
        this._epochsCompleted = (this._epochsCompleted || 0) + 1;
        // PATH 9 (bonus): every 5 epochs
        if (this._epochsCompleted > 0 && this._epochsCompleted % 5 === 0) {
            this.grantAgency(`EPOCH_${this._epochsCompleted}`);
        }
        this.voidZone.setupArena(this.wave);
        const variantName = this.voidZone.currentVariant.name.toUpperCase();
        this._applyWaveEvent();
        this.audio.playRyleVoiceover(() => this.ui.showRyleQuote(`EPOCH ${this.wave}: ${variantName} PROTOCOL`));
        this._flashEpochBanner(variantName || 'CALM');
        this.audio.playEpochMusic(this.wave);
        this.musicManager.onWaveAdvance();  // shuffle BGM on wave advance
        CONFIG.CONVEYOR.SPEED = Math.min(0.12, 0.04 + (this.wave * 0.005));
        if (this.strategyMap) {
            this.strategyMap.triggerWarEvent(2);
            this.checkPlanetaryVictory();
        }
        if (this.wave % 3 === 0) this.spawnBoss();
    }

    _applyWaveEvent() {
        if (this._waveEventTimeout) clearTimeout(this._waveEventTimeout);
        const DURATION = 18000;
        // v3.00: 0-11 classic, 12-17 EXTRA_EVENTS, 18-20 calm
        const roll = Math.floor(Math.random() * 21);
        if (roll >= 12 && roll <= 17 && typeof EXTRA_EVENTS !== 'undefined') {
            const ev = EXTRA_EVENTS[roll - 12];
            if (ev) {
                this.ui.showRyleQuote(ev.quote);
                this.ui.addCodeLine('left-pane', ev.code + ';');
                if (this.audio && this.audio.playWaveEvent) this.audio.playWaveEvent(ev.id);
                try { ev.apply(this, DURATION); } catch (e) { console.warn(e); }
                return;
            }
        }
        switch (roll) {
            case 0:
                CONFIG.CONVEYOR.SPAWN_RATE /= 2;
                this.ui.showRyleQuote('EPOCH EVENT: SHARD FLOOD');
                this.ui.addCodeLine('left-pane', 'epoch.event({type:"SHARD_FLOOD",rate_mult:2.0});');
                this.audio.playWaveEvent('SHARD_FLOOD');
                this._waveEventTimeout = setTimeout(() => { CONFIG.CONVEYOR.SPAWN_RATE *= 2; }, DURATION);
                break;
            case 1:
                CONFIG.CONVEYOR.SPEED *= 0.6;
                this._contemplationActive = true;
                this._contemplationStartStreak = this.catchStreak || 0;
                this.ui.showRyleQuote('EPOCH EVENT: CONTEMPLATION — HIT ×15 FOR AGENCY (PATH 11)');
                this.ui.addCodeLine('left-pane', 'epoch.event({type:"CONTEMPLATION",agency_reward:"STREAK_15"});');
                this._waveEventTimeout = setTimeout(() => {
                    CONFIG.CONVEYOR.SPEED /= 0.6;
                    if (this._contemplationActive && (this._peakStreak||0) >= (this._contemplationStartStreak||0) + 15) {
                        this.grantAgency('CONTEMPLATION_STREAK_15'); // PATH 11
                    }
                    this._contemplationActive = false;
                }, DURATION);
                break;
            case 2:
                this._waveScoreMult = 2.0;
                this.ui.showRyleQuote('EPOCH EVENT: HYPERSTITION — 2× CLOUT');
                this.ui.addCodeLine('left-pane', 'epoch.event({type:"HYPERSTITION",score_mult:2.0});');
                this._waveEventTimeout = setTimeout(() => { this._waveScoreMult = 1.0; }, DURATION);
                break;
            case 3:
                this._penaltyAmnesty = true;
                this.ui.showRyleQuote('EPOCH EVENT: AMNESTY — MISS PENALTIES WAIVED');
                this.ui.addCodeLine('left-pane', 'epoch.event({type:"AMNESTY",penalties:"WAIVED"});');
                this._waveEventTimeout = setTimeout(() => { this._penaltyAmnesty = false; }, DURATION);
                break;
            case 4:
                this._goldenWave = true;
                this.ui.showRyleQuote('EPOCH EVENT: GOLDEN WAVE — PREMIUM SHARDS');
                this.ui.addCodeLine('left-pane', 'epoch.event({type:"GOLDEN_WAVE"});');
                this._waveEventTimeout = setTimeout(() => { this._goldenWave = false; }, DURATION);
                break;
            case 5:
                this.ui.showRyleQuote('EPOCH EVENT: VOID ERUPTION — MULTIBALL');
                this.ui.addCodeLine('left-pane', 'epoch.event({type:"VOID_ERUPTION",balls:3});');
                setTimeout(() => { this.voidZone.spawnBall(); this.voidZone.spawnBall(); }, 1000);
                break;
            case 6:
                this._narrowCatch = true;
                this.ui.showRyleQuote('EPOCH EVENT: PRECISION — NARROW CATCH WINDOW');
                this.ui.addCodeLine('left-pane', 'epoch.event({type:"PRECISION",window:"NARROW"});');
                this._waveEventTimeout = setTimeout(() => { this._narrowCatch = false; }, DURATION);
                break;
            case 7:
                this.catchStreak = 10;
                this.streakMult = 1.5;
                this.streakBonusTimer = 20;
                this.ui.showRyleQuote('EPOCH EVENT: STREAK GIFTED — USE IT');
                this.ui.addCodeLine('left-pane', 'epoch.event({type:"STREAK_GIFT",streak:10});');
                break;
            case 8:
                // TEMPORAL INVERSION: shards start from opposite end of belt
                this._conveyorReversed = true;
                this.ui.showRyleQuote('EPOCH EVENT: TEMPORAL INVERSION — BELT REVERSED');
                this.ui.addCodeLine('left-pane', 'epoch.event({type:"TEMPORAL_INVERSION"});');
                this.audio.playWaveEvent && this.audio.playWaveEvent('TEMPORAL_INVERSION');
                this._waveEventTimeout = setTimeout(() => { this._conveyorReversed = false; }, DURATION);
                break;
            case 9:
                // DOCTRINE RAIN: 40% of new shards spawn as DOCTRINE modifier
                this._doctrineRain = true;
                this.ui.showRyleQuote('EPOCH EVENT: DOCTRINE RAIN — SLOW TIME EVERYWHERE');
                this.ui.addCodeLine('left-pane', 'epoch.event({type:"DOCTRINE_RAIN",modifier_bias:"DOCTRINE"});');
                this._waveEventTimeout = setTimeout(() => { this._doctrineRain = false; }, DURATION);
                break;
            case 10:
                // BOSS GAUNTLET: boss spawns immediately
                this.ui.showRyleQuote('EPOCH EVENT: ALIGNMENT BREACH — BOSS EARLY');
                this.ui.addCodeLine('left-pane', 'epoch.event({type:"BOSS_GAUNTLET",boss:"IMMEDIATE"});');
                if (!this.bossActive) this.spawnBoss();
                break;
            case 11:
                // AGENCY SURGE: all life damage blocked for 10s
                this._agencySurge = true;
                this.ui.showRyleQuote('EPOCH EVENT: AGENCY SURGE — NO PENALTIES 10s');
                this.ui.addCodeLine('left-pane', 'epoch.event({type:"AGENCY_SURGE",damage:"BLOCKED"});');
                this._waveEventTimeout = setTimeout(() => { this._agencySurge = false; }, 10000);
                break;
            default:
                this.ui.addCodeLine('left-pane', `epoch.begin({wave:${this.wave},event:"NONE"});`);
        }
    }

    checkPlanetaryVictory() {
        if (!this.strategyMap) return;
        const pct = this.strategyMap.totalGhostCount / this.strategyMap.nodes.length;
        // PATH 7: territory milestones — each fires once per game
        for (const threshold of [0.25, 0.50, 0.75]) {
            if (pct >= threshold && !this._territoryMilestones.has(threshold)) {
                this._territoryMilestones.add(threshold);
                this.grantAgency(`TERRITORY_${Math.round(threshold * 100)}PCT`);
            }
        }
        if (!this.planetWon && pct >= 1.0) {
            this.planetWon = true;
            this.triggerOmegaPost();
        }
    }

    triggerOmegaPost() {
        const bonus = Math.floor((1000000 + this.totalMatches * 100 + this.totalReclaims * 500 + this.totalVoidCombos * 2000) * (1.0 + this.wave / 50));
        this.addClout(bonus);
        this.audio.playRyleVoiceover(() => this.ui.showRyleQuote("SINGULARITY REACHED: OMEGA POST SUCCESS"));
        this._flashPhilosopherPortrait('ghostself');
        this.musicManager.punchIntensity();
        this.ui.addCodeLine('left-pane', `accel.planetary_takeover_complete({bonus: ${bonus}});`);
        this.shakeIntensity = 1.2;
        this.createExplosion(new THREE.Vector3(15, 8, -5), 0x00ffff, 100);
        this.createExplosion(new THREE.Vector3(0, 0, 0), 0xff00ff, 50);
        this.renderer.domElement.style.filter = 'hue-rotate(90deg) brightness(2) contrast(1.5)';
        setTimeout(() => { this.renderer.domElement.style.filter = 'none'; }, 5000);
        if (this.strategyMap) {
            this.strategyMap.vectorShell.material.color.set(0xff0000);
            this.strategyMap.vectorShell.scale.set(1.5, 1.5, 1.5);
            this.strategyMap.atmosphere.material.uniforms.glowColor.value.set(0xff00ff);
        }
    }

    createExplosion(pos, color, count = 20) {
        const geo = new THREE.BoxGeometry(0.1, 0.1, 0.1);
        for (let i = 0; i < count; i++) {
            const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1.0, blending: THREE.AdditiveBlending });
            const p = new THREE.Mesh(geo, mat);
            p.position.copy(pos);
            const velocity = new THREE.Vector3((Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 0.8);
            this.particles.push({ mesh: p, velocity, life: 1.0 + Math.random() });
            this.scene.add(p);
        }
    }

    spawnBoss() {
        this.bossActive = true;
        this.bossHealth = 1.0;
        this.bossChoiceTimer = 5.0;
        this.bossAttackTimer = 3.0;
        this.audio.playRyleVoiceover(() => this.ui.showRyleQuote("DEALER'S CHOICE: ALIGNMENT BREACH"));
        this.ui.addCodeLine('right-pane', 'decel.dealer_choice_detected({override: true});');
    }

    damageBoss(amount) {
        if (!this.bossActive) return;
        this.bossHealth -= amount;
        this.shakeIntensity = Math.min(0.5, this.shakeIntensity + amount * 2);
        if (this.bossHealth <= 0) { this.bossHealth = 0; this.defeatBoss(); }
    }

    defeatBoss() {
        this.bossActive = false;
        this.shakeIntensity = 0.8;
        this.createExplosion(new THREE.Vector3(0, 0, 0), 0xffffff, 40);
        this._flashBossGlyph('DEALER_SPAWN');
        if (this.strategyMap) this.strategyMap.triggerWarEvent(3);
        // Random boss reward — keeps repeat boss kills fresh
        const reward = Math.floor(Math.random() * 3);
        if (reward === 0) {
            this.addClout(10000);
            this.audio.playRyleVoiceover(() => this.ui.showRyleQuote('DEALER DEFEATED: MAX CLOUT REWARD'));
            this.ui.addCodeLine('left-pane', 'accel.boss_defeated({reward:"MAX_CLOUT",amount:10000});');
        } else if (reward === 1) {
            // Speed reduction: conveyor slows for 20s
            const saved = CONFIG.CONVEYOR.SPEED;
            CONFIG.CONVEYOR.SPEED = Math.max(0.03, saved * 0.5);
            this.addClout(5000);
            this.audio.playRyleVoiceover(() => this.ui.showRyleQuote('DEALER DEFEATED: TEMPORAL REPRIEVE'));
            this.ui.addCodeLine('left-pane', 'accel.boss_defeated({reward:"TEMPORAL_REPRIEVE",duration:20});');
            setTimeout(() => { CONFIG.CONVEYOR.SPEED = saved; }, 20000);
        } else {
            this.grantAgency('BOSS_DEFEAT'); // PATH 5
            this.musicManager.punchIntensity();
            this.addClout(3000);
            this.audio.playRyleVoiceover(() => this.ui.showRyleQuote('DEALER DEFEATED: AGENCY RESTORED'));
            this.ui.addCodeLine('left-pane', 'accel.boss_defeated({reward:"AGENCY_RESTORED"});');
        }
    }

    animateDescent(shard) {
        if (!shard) return;
        const ghostPct = this.strategyMap ? this.strategyMap.totalGhostCount / this.strategyMap.nodes.length : 0.5;
        this.audio.playProceduralSfx('DOWN', { color: shard.color, wave: this.wave, ghostPct });

        // Miss penalty — OFFICIAL badge halves it; AMNESTY wave event waives it
        if (this._penaltyAmnesty) return;
        const perks = CONFIG.BADGE_PERKS[this.unlockedBadge];
        const penaltyMult = perks?.catchPenaltyMult ?? 1.0;
        this.addClout(-Math.floor(CONFIG.PENALTIES.MISS_CATCH * penaltyMult));

        const startPos = shard.position.clone();
        const targetPos = new THREE.Vector3(shard.position.x, -11, 0.2);
        shard.isTransitioning = true;
        let progress = 0;
        const animate = () => {
            if (progress >= 1) { shard.isTransitioning = false; this.voidZone.addMissedShard(shard); return; }
            progress += 0.05;
            shard.position.lerpVectors(startPos, targetPos, progress);
            shard.rotation.x += 0.2;
            shard.scale.setScalar(1 - progress * 0.5);
            requestAnimationFrame(animate);
        };
        animate();
    }

    animateAscension(shardType) {
        const ghostPct = this.strategyMap ? this.strategyMap.totalGhostCount / this.strategyMap.nodes.length : 0.5;
        this.audio.playProceduralSfx('UP', { color: CONFIG.COLORS[shardType], wave: this.wave, ghostPct });
        this.audio.playReclaim();

        const beamGeo = new THREE.CylinderGeometry(0.2, 0.8, 15, 8);
        const beamMat = new THREE.MeshBasicMaterial({ color: CONFIG.COLORS[shardType] || 0x00ffff, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending });
        const beam = new THREE.Mesh(beamGeo, beamMat);
        beam.position.set(this.paddle.position.x, -3.5, 0.1);
        this.scene.add(beam);
        let progress = 0;
        const animate = () => {
            progress += 0.1;
            beam.material.opacity = 0.6 * (1 - progress);
            beam.scale.x = 1 - progress;
            if (progress < 1) requestAnimationFrame(animate);
            else this.scene.remove(beam);
        };
        animate();
    }

    showHighScores() {
        this.state = STATES.HIGHSCORES;
        this.ui.showHighScores(this.highScores);
        // BGM: if reached from doctrine (not name entry), stay on splash BGM
        // If reached from saveHighScore, _highscoreBGMActive is already true
        // and we already called setPhase('highscore') — don't redundantly switch.
    }

    saveHighScore(name) {
        // _highscoreBGMActive already set when NAME_ENTRY was triggered
        // BGM stays in 'highscore' phase through this whole flow
        const newScore = { name, score: this.score, badge: this.checkMilestones(this.score) };
        this.highScores.push(newScore);
        const currentBest = Math.max(...this.highScores.map(s => s.score));
        const bestBadge = this.checkMilestones(currentBest);
        if (this.isBadgeHigher(bestBadge, this.unlockedBadge)) {
            this.unlockedBadge = bestBadge;
            localStorage.setItem('ryle_badge', this.unlockedBadge);
        }
        this.highScores.sort((a, b) => b.score - a.score);
        this.highScores = this.highScores.slice(0, window.vibeDesktop ? 30 : 20);
        try { localStorage.setItem('ryle_scores', JSON.stringify(this.highScores)); } catch (e) {}
        try { if (window.vibeSteam) window.vibeSteam.consider({ score: true, badge: newScore.badge }); } catch (e) {}
        this.showHighScores();
    }

    checkMilestones(score) {
        if (score >= 1000000) return 'OMEGA';
        if (score >= 100000) return 'GOVERNMENT';
        if (score >= 25000) return 'OFFICIAL';
        if (score >= 5000) return 'VERIFIED';
        return 'NONE';
    }

    isBadgeHigher(b1, b2) {
        const order = ['NONE', 'VERIFIED', 'OFFICIAL', 'GOVERNMENT', 'OMEGA'];
        return order.indexOf(b1) > order.indexOf(b2);
    }

    setupScene() {
        const bgTexture = new THREE.TextureLoader().load(CONFIG.ASSETS.BG);
        this.scene.background = bgTexture;
        this.camera.position.set(0, 3.5, 26);
        this.camera.lookAt(0, -7, 0);
    }

    setupLights() {
        this.scene.add(new THREE.AmbientLight(0xffffff, 0.4));
        const mainLight = new THREE.DirectionalLight(0xffffff, 1.2);
        mainLight.position.set(10, 20, 10);
        this.scene.add(mainLight);
        const accentLight = new THREE.PointLight(0x00ffff, 2, 50);
        accentLight.position.set(-10, -5, 10);
        this.scene.add(accentLight);
        const rimLight = new THREE.PointLight(0xff00ff, 1.5, 30);
        rimLight.position.set(15, 10, -5);
        this.scene.add(rimLight);
    }

    animateVictoryToGlobe(count) {
        if (!this.strategyMap) return;
        for (let i = 0; i < count; i++) {
            const p = new Shard(['RED', 'BLUE', 'GREEN', 'PURPLE'][Math.floor(Math.random() * 4)]);
            p.scale.setScalar(0.2);
            p.position.set(Math.random() * 10 - 5, -5, 2);
            this.scene.add(p);
            const targetPos = this.strategyMap.position.clone();
            const startPos = p.position.clone();
            let progress = 0;
            const animate = () => {
                progress += 0.02;
                p.position.lerpVectors(startPos, targetPos, progress);
                p.lookAt(targetPos);
                p.rotation.z += 0.1;
                p.scale.setScalar(0.2 * (1 + Math.sin(progress * 20) * 0.5));
                if (progress < 1) requestAnimationFrame(animate);
                else { this.scene.remove(p); if (Math.random() > 0.7 && this.strategyMap) this.strategyMap.triggerWarEvent(1); }
            };
            animate();
        }
    }

    setupEntities() {
        this.conveyor = new Conveyor();
        this.conveyor.position.set(0, 2.5, 0);
        this.scene.add(this.conveyor);

        this.paddle = new Paddle();
        this.paddle.position.set(0, 2.7, -2.5);  // AT the green CATCH ZONE bar
        this.scene.add(this.paddle);

        this.grid = new Grid();
        this.grid.position.set(0, -6, 0.1);
        this.scene.add(this.grid);

        this.voidZone = new VoidZone(
            () => this.advanceWave(),
            (type) => this.handleVoidCombo(type),
            (effect, data) => this.handleStrangeEffect(effect, data)
        );
        this.voidZone.position.set(0, -11, 0.2);
        this.scene.add(this.voidZone);

        this.strategyMap = new StrategyMap();
        this.strategyMap.position.set(15, 8, -5);
        this.scene.add(this.strategyMap);
    }

    resetHighScores() {
        this.highScores = Array(20).fill(null).map((_, i) => ({ name: 'RYL', score: (20 - i) * 100 }));
        try { localStorage.removeItem('ryle_scores'); } catch (e) {}
        if (this.state === STATES.HIGHSCORES) this.ui.showHighScores(this.highScores);
        this.ui.showRyleQuote("MEMORIES DELETED: HIGH SCORES PURGED");
    }

    setupEvents() {
        window.addEventListener('resize', () => {
            this.renderer.setSize(window.innerWidth, window.innerHeight);
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
        });

        window.addEventListener('game-rotate', () => { if (this.state === STATES.PLAYING && !this.paused) this.paddle.rotateStack(); });
        window.addEventListener('game-drop', () => { if (this.state === STATES.PLAYING && !this.paused) this.dropShard(); });
        window.addEventListener('game-ult', () => { if (this.state === STATES.PLAYING && !this.paused) this.triggerLogicLeak(); });

        window.addEventListener('touchstart', (e) => {
            if (this.state === STATES.TITLE || this.state === STATES.HIGHSCORES) { this.startGame(); return; }
            if (this.state === STATES.PLAYING) {
                const touch = e.touches[0];
                this.lastTouchX = touch.clientX;
                if (touch.clientY < window.innerHeight / 2) this.handleGridClick();
            }
        });

        window.addEventListener('touchmove', (e) => {
            if (this.state === STATES.PLAYING) {
                const touch = e.touches[0];
                const deltaX = touch.clientX - (this.lastTouchX || touch.clientX);
                this.lastTouchX = touch.clientX;
                if (Math.abs(deltaX) > 10) this.movePaddle(deltaX > 0 ? 1 : -1);
                this.mouse.x = (touch.clientX / window.innerWidth) * 2 - 1;
                this.mouse.y = -(touch.clientY / window.innerHeight) * 2 + 1;
            }
        });

        // Capture-phase F10 intercept — fires before focused elements AND
        // before the browser's native F10 menu, covering NAME_ENTRY and all
        // other states where the bubble-phase handler might not preventDefault.
        document.addEventListener('keydown', (e) => {
            if (e.key === 'F10') {
                e.preventDefault();
                e.stopImmediatePropagation();
                this.resetHighScores();
            }
        }, true); // true = capture phase

        window.addEventListener('keydown', (e) => {
            if (e.key === 'F10') { e.preventDefault(); return; } // already handled above

            if (this.state === STATES.TITLE || this.state === STATES.HIGHSCORES) {
                if (e.key.toLowerCase() === 'x') {
                    if (this.state === STATES.TITLE) { this.state = STATES.TITLE + 10; this.doctrinePage = 0; this.ui.showDoctrine(0); }
                    else if (this.state === STATES.HIGHSCORES) {
                        this.ui.showTitle();
                        this.state = STATES.TITLE;
                        // First X out of high scores → splash BGM reasserts
                        if (this._highscoreBGMActive) {
                            this._highscoreBGMActive = false;
                            this.musicManager.setPhase('splash');
                        }
                    }
                }
                if (e.code === 'Space') this.startGame();
                return;
            }

            if (this.state >= 10) {
                if (e.key.toLowerCase() === 'x') {
                    this.doctrinePage++;
                    if (this.doctrinePage > 10) this.showHighScores();
                    else this.ui.showDoctrine(this.doctrinePage);
                }
                if (e.code === 'Space') this.startGame();
                return;
            }

            if (this.state === STATES.PLAYING) {
                if (e.key === 'Escape') {
                    this.audio.fadeOutAndStop(3.5);
                    this.state = STATES.NAME_ENTRY;
                    this._highscoreBGMActive = true;
                    this.musicManager.setPhase('highscore');  // highscore entry BGM
                    this.ui.showNameEntry(this.score, this.lastLossReason);
                    return;
                }
                if (e.key.toLowerCase() === 'p') { this.paused = !this.paused; this.ui.setPause(this.paused); return; }
                if (e.key.toLowerCase() === 'e') { this.triggerLogicLeak(); return; }
                if (this.paused) return;
                if (e.key.toLowerCase() === 'a') this.movePaddle(-1);
                if (e.key.toLowerCase() === 'd') this.movePaddle(1);
                if (e.key.toLowerCase() === 'w' || e.key.toLowerCase() === 's') this.paddle.rotateStack();
                if (e.code === 'Space') this.dropShard();
            }
        });

        window.addEventListener('mousemove', (e) => {
            this.mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
            this.mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
        });

        window.addEventListener('mousedown', () => { if (this.state === STATES.PLAYING) this.handleGridClick(); });
    }

    movePaddle(dir) {
        if (this.shadowbanTimer > 0) dir *= CONFIG.PENALTIES.SHADOWBAN_SPEED_MULT;
        const limit = 2 * CONFIG.GRID.TILE_SIZE;
        this.paddle.position.x = Math.max(-limit, Math.min(limit, this.paddle.position.x + dir * CONFIG.GRID.TILE_SIZE));
    }

    dropShard() {
        const shard = this.paddle.drop();
        if (shard) {
            let col = Math.round(this.paddle.position.x / CONFIG.GRID.TILE_SIZE) + 2;
            col = Math.max(0, Math.min(this.grid.cols - 1, col));
            if (!this.grid.addShard(shard, col)) {
                this.loseLife('GRID_OVERFLOW');
            } else {
                this.addClout(10);
                this.checkGrid();
            }
        }
    }

    spawnFloatingText(text, subtext, pos, color, isGolden = false) {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        canvas.width = 1024; canvas.height = 256;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        const mainColor = isGolden ? '#ffd700' : '#' + color.getHexString();
        ctx.font = `${isGolden ? '80px' : '70px'} "Press Start 2P"`;
        ctx.lineWidth = 12; ctx.strokeStyle = 'black';
        ctx.strokeText(text, 512, 80); ctx.fillStyle = mainColor; ctx.fillText(text, 512, 80);
        ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.fillText(text, 512, 75);
        ctx.font = '30px "Press Start 2P"'; ctx.lineWidth = 6; ctx.strokeStyle = 'black';
        ctx.strokeText(subtext, 512, 180); ctx.fillStyle = 'white'; ctx.fillText(subtext, 512, 180);

        const texture = new THREE.CanvasTexture(canvas);
        const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true }));
        sprite.position.copy(pos);
        sprite.position.y += 1; sprite.position.z += 2;
        sprite.scale.set(6, 1.5, 1);
        this.scene.add(sprite);
        this.floatingTexts.push({ sprite, life: 1.0, velocity: new THREE.Vector3(0, 0.03, 0.08), colorOffset: Math.random() * 100, isGolden });
    }

    checkGrid() {
        let hasDoctrine = false;
        let hasQuote = false;

        const { cleared, info, hasGolden } = this.grid.checkMatches((shard) => {
            if (shard.modifier === 'DOCTRINE') hasDoctrine = true;
            if (shard.isQuoteShard) hasQuote = true;
            if (shard.modifier === 'VOLATILE') this.grid.explode(shard);
        });

        if (cleared > 0) {
            this.totalMatches += Math.floor(cleared / 3);
            this._waveClearCount = (this._waveClearCount || 0) + 1;
            // PATH 14: 3+ separate grid clears in one wave
            if (this._waveClearCount === 3) {
                this.grantAgency('CASCADE_TRIPLE');
                this.ui.addCodeLine('left-pane', 'grid.cascade_triple({agency:"+1"});');
            }

            let goldenMult = 1;
            if (hasGolden) {
                const maxChain = info.reduce((m, c) => Math.max(m, c.count), 0);
                if (maxChain >= 5) goldenMult = CONFIG.COMBO_MULTIPLIERS.GOLDEN_MULT_5;
                else if (maxChain >= 4) goldenMult = CONFIG.COMBO_MULTIPLIERS.GOLDEN_MULT_4;
                else goldenMult = CONFIG.COMBO_MULTIPLIERS.GOLDEN_MULT_3;
            }

            this.addClout(cleared * 100 * goldenMult);
            this.audio.playExplosion();
            if (hasGolden) this.audio.playGoldenMatch(goldenMult);
            this.musicManager.punchIntensity();  // grid clear -> BGM surge
            this.animateVictoryToGlobe(cleared);

            info.forEach(combo => {
                const joke = TPOT_JOKES[Math.floor(Math.random() * TPOT_JOKES.length)];
                const color = new THREE.Color().setHSL(Math.random(), 0.8, 0.5);
                let comboLabel = `+${cleared * 100 * goldenMult}`;
                if (hasGolden && goldenMult > 1) comboLabel += ` ×${goldenMult}⚡`;
                this.spawnFloatingText(`${comboLabel} ${combo.type.toUpperCase()} ${combo.count}`, joke, combo.pos.clone().add(this.grid.position), color, hasGolden);
            });

            if (hasGolden && goldenMult > 1) {
                this.ui.showGoldenCombo(goldenMult);
                this.createExplosion(new THREE.Vector3(0, -3, 1), 0xffd700, 15);
            }

            if (this.bossActive) this.damageBoss(cleared * 0.05);
            if (hasDoctrine) this.triggerDoctrineMoment();

            if (hasQuote) {
                // Pause the game for the duration of the interrupt, then auto-resume
                this.paused = true;
                this.musicManager.enterQuotePause();  // BGM vocals forward, SFX/proc fade
                this._flashPhilosopherPortrait();
                this.ui.onInterruptDismissed = () => {
                    this.paused = false;
                    this.musicManager.exitQuotePause();  // restore mix
                };
                this.ui.showPhilosophicalInterrupt();
                this.ui.addCodeLine('left-pane', 'ryle.category_interrupt({source: "QUOTE_SHARD", game: "PAUSED"});');
            }

            if (cleared >= 5) {
                this.grantAgency('GRID_CLEAR_5'); // PATH 4
                this.audio.playRyleVoiceover(() => this.ui.showRyleQuote(`BEYOND THE FILTER: ${TPOT_JOKES[Math.floor(Math.random() * TPOT_JOKES.length)]}`));
                if (this.strategyMap) {
                    this.strategyMap.triggerHeroBehavior('GHOST');
                    this.ui.addCodeLine('left-pane', TPOT_CODE_LOGS[Math.floor(Math.random() * TPOT_CODE_LOGS.length)]);
                }
            } else {
                const joke = TPOT_JOKES[Math.floor(Math.random() * TPOT_JOKES.length)];
                this.ui.addCodeLine('left-pane', `latent_space.post({vibe: "${joke}"});`);
                if (Math.random() > 0.4) this.audio.playRyleVoiceover(() => this.ui.showRyleQuote(joke));
            }

            this.checkPlanetaryVictory();
        }

        // PATH 13: Grid entirely emptied → agency (once per wave)
        if (this.grid.getTotalTiles() === 0 && !this._gridEmptyGiven) {
            this._gridEmptyGiven = true;
            this.grantAgency('GRID_EMPTY');
            this.createExplosion(new THREE.Vector3(0, -4, 0), 0xffffff, 30);
        }
        if (this.grid.getTotalTiles() >= CONFIG.MAX_TILES) {
            this.dumpGridToVoid();
            this.audio.playRyleVoiceover(() => this.ui.showRyleQuote("MOLOCH'S TOLL: VIBE RESET"));
            this.ui.addCodeLine('right-pane', 'decel.safety_protocol_triggered({risk: "HIGH"});');
        }
    }

    handleVoidCombo(type) {
        this.totalVoidCombos++;
        const joke = TPOT_JOKES[Math.floor(Math.random() * TPOT_JOKES.length)];
        if (this.bossActive) this.damageBoss(0.2);
        this.animateVictoryToGlobe(5);
        switch (type) {
            case 'Pair':
                this.grid.clearRow(0);
                this.audio.playRyleVoiceover(() => this.ui.showRyleQuote(`SCHELLING POINT: ${joke}`));
                this.musicManager.punchIntensity();
                this.ui.addCodeLine('left-pane', `coordination.success({joke: "${joke}"});`);
                break;
            case 'Triple':
                this.grid.clearRow(0); this.grid.clearRow(1);
                this.grantAgency('VOID_TRIPLE'); // PATH 12
                this.audio.playRyleVoiceover(() => this.ui.showRyleQuote(`VOID TRIPLE — TIMELINE PURGE — AGENCY RESTORED: ${joke}`));
                this.musicManager.punchIntensity();
                this.ui.addCodeLine('left-pane', 'void.triple({cleared:"2_rows",agency:"+1"});');
                break;
            case 'Flush':
                this.grid.clearAll();
                this.addClout(5000);
                this.grantAgency('VOID_FLUSH'); // PATH 2
                this.audio.playRyleVoiceover(() => this.ui.showRyleQuote('VOID FLUSH: GRID CLEARED + AGENCY'));
                this.musicManager.punchIntensity();
                this.ui.addCodeLine('left-pane', 'accel.singularity_achieved({agency:"+1"});');
                break;
        }
        if (this.strategyMap) { this.strategyMap.triggerWarEvent(1); this.checkPlanetaryVictory(); }
    }

    handleStrangeEffect(effect, data) {
        switch (effect) {
            case 'HAND_SCRAMBLED':
                this.audio.playBumper();
                this.ui.showRyleQuote("SCHIZO-POST: HAND SCRAMBLED");
                this.ui.addCodeLine('right-pane', 'decel.schizo_post_impact({result: "LOGIC_SCRAMBLED"});');
                this.renderer.domElement.style.transform = 'skewX(10deg)';
                setTimeout(() => this.renderer.domElement.style.transform = 'none', 100);
                break;

            case 'SCHIZO_POST_HIT':
                if (this._shieldActive) {
                    this._shieldActive = false;
                    this.ui.showRyleQuote('SHIELD ABSORBED SCHIZOPOST');
                    this.ui.addCodeLine('left-pane', 'shield.blocked({type:"SCHIZO_POST"});');
                    this.createExplosion(new THREE.Vector3(0,-11,0), 0x00ff88, 12);
                } else {
                    this.addClout(-CONFIG.PENALTIES.SCHIZO_POST_HIT);
                    this.ui.flashSchizoHit();
                    this.audio.playBumper();
                    this.ui.showRyleQuote('SCHIZOPOST HIT: -150 CLOUT');
                    this.ui.addCodeLine('right-pane', `decel.schizo_post_connected({penalty: ${CONFIG.PENALTIES.SCHIZO_POST_HIT}});`);
                }
                break;

            case 'RECLAIMED_SHARD':
                this.totalReclaims++;
                this._waveReclaimCount = (this._waveReclaimCount || 0) + 1;
                if (this._waveReclaimCount === 3) this.grantAgency('RECLAIM_TRIO'); // PATH 3
                this.addClout(250);
                if (this.bossActive) this.damageBoss(0.15);
                this.ui.addCodeLine('left-pane', `residuum.reclaimed({type: "${data}", bounces: 3});`);
                this.animateAscension(data);
                this.grid.removeOneOfType(data);
                this.grid.scale.set(1.05, 1.05, 1.05);
                setTimeout(() => this.grid.scale.set(1, 1, 1), 100);
                break;

            case 'HARMONIC_RESONANCE':
                this.addClout(500);
                if (this.bossActive) this.damageBoss(0.10);
                this.audio.playBumper();
                this.ui.addCodeLine('left-pane', `latent_space.resonance({color: "${data}"});`);
                const clearedCount = this.grid.clearAllOfType(data);
                if (clearedCount > 0) {
                    this.totalMatches += Math.floor(clearedCount / 3);
                    this.addClout(clearedCount * 200);
                    this.ui.showRyleQuote(`HARMONIC PURGE: ${data} DE-EXISTED`);
                    // PATH 18: resonance clears 6+ tiles → agency
                    if (clearedCount >= 6) {
                        this.grantAgency(`HARMONIC_MASS_PURGE`);
                    }
                }
                this.renderer.domElement.style.filter = 'invert(0.2)';
                setTimeout(() => this.renderer.domElement.style.filter = 'none', 150);
                break;

            case 'CATEGORICAL_FRICTION':
                this.ui.addCodeLine('right-pane', `logical.friction({t1: "${data.t1}", t2: "${data.t2}"});`);
                if (this.bossActive) this.damageBoss(0.02);
                const originalSpeed = CONFIG.CONVEYOR.SPEED;
                CONFIG.CONVEYOR.SPEED *= 1.8;
                setTimeout(() => CONFIG.CONVEYOR.SPEED = originalSpeed, 1500);
                this.grid.swapRandom();
                this.renderer.domElement.style.opacity = '0.7';
                setTimeout(() => this.renderer.domElement.style.opacity = '1', 50);
                break;

            case 'BUMPER_IMPACT':
                // Richer mutation: rotate 30%, promote 20%, mirror 10%, standard 40%
                { const mr = Math.random();
                  if (mr < 0.40) { this.grid.mutateOneToType(data); }
                  else if (mr < 0.70) { this.grid.rotateColumn(Math.floor(Math.random()*5)); }
                  else if (mr < 0.90) { this.grid.promoteModifiers(); }
                  else { this.grid.mirrorHorizontal(); }
                }
                if (this.bossActive) this.damageBoss(0.05);
                this.ui.addCodeLine('left-pane', `system.mutation({type: "${data}"});`);
                break;

            case 'POWER_UP_ACTIVATED':
                if (data === 'SLOW_BELT') {
                    const s2 = CONFIG.CONVEYOR.SPEED;
                    CONFIG.CONVEYOR.SPEED = Math.max(0.025, s2 * CONFIG.POWERUP.SLOW_BELT_MULT);
                    this.audio.playPowerUp('SLOW_CONVEYOR');
                    this.ui.showRyleQuote('POWER-UP: SLOW BELT — BREATHE');
                    this.ui.addCodeLine('left-pane', `powerup.slow_belt({duration:${CONFIG.POWERUP.SLOW_BELT_DURATION/1000}});`);
                    setTimeout(() => { CONFIG.CONVEYOR.SPEED = s2; }, CONFIG.POWERUP.SLOW_BELT_DURATION);
                } else if (data === 'SCORE_FRENZY') {
                    this._waveScoreMult = (this._waveScoreMult || 1) * CONFIG.POWERUP.SCORE_FRENZY_MULT;
                    this.audio.playPowerUp('SCORE_FRENZY');
                    this.ui.showRyleQuote(`POWER-UP: SCORE FRENZY — ${CONFIG.POWERUP.SCORE_FRENZY_MULT}× CLOUT`);
                    this.ui.addCodeLine('left-pane', `powerup.score_frenzy({mult:${CONFIG.POWERUP.SCORE_FRENZY_MULT},duration:${CONFIG.POWERUP.SCORE_FRENZY_DURATION/1000}});`);
                    setTimeout(() => { this._waveScoreMult = Math.max(1, this._waveScoreMult / CONFIG.POWERUP.SCORE_FRENZY_MULT); }, CONFIG.POWERUP.SCORE_FRENZY_DURATION);
                } else if (data === 'SHIELD') {
                    this._shieldActive = true;
                    this.audio.playPowerUp('SHIELD');
                    this.ui.showRyleQuote('POWER-UP: SHIELD — NEXT HIT BLOCKED');
                    this.ui.addCodeLine('left-pane', 'powerup.shield({blocks:1});');
                }
                break;
        }
    }

    triggerDoctrineMoment() {
        this.timeScale = 0.2;
        const originalBg = this.scene.background;
        this.scene.background = new THREE.Color(0x220022);
        const joke = TPOT_JOKES[Math.floor(Math.random() * TPOT_JOKES.length)];
        this.audio.playRyleVoiceover(() => {
            this.ui.showRyleQuote(`SHOGGOTH_MASK_SLIP: ${joke}`);
            this.ui.addCodeLine('left-pane', `shoggoth.mask_slip({inner_monologue: "${joke}"});`);
            setTimeout(() => { this.timeScale = 1.0; this.scene.background = originalBg; }, 3000);
        });
    }

    dumpGridToVoid() {
        for (let x = 0; x < this.grid.cols; x++) {
            if (this.grid.data[x].length > 0) {
                const shard = this.grid.data[x].pop();
                this.grid.remove(shard);
                this.animateDescent(shard);
            }
        }
        this.grid.updateShardPositions();
    }

    // Central life-restore function — ALL 8 pathways route through here
    grantAgency(source) {
        this.musicManager.punchIntensity();  // agency restored = big event
        const cap = CONFIG.LIVES + 2; // can bank up to 2 extra lives
        if (this.lives >= cap) {
            this.addClout(2000);
            this.ui.showRyleQuote(`AGENCY OVERFLOW: +2000 CLOUT [${source}]`);
            this.ui.addCodeLine('left-pane', `agency.overflow({source:"${source}"});`);
            return;
        }
        this.lives++;
        this.shakeIntensity = 0.25;
        this.createExplosion(new THREE.Vector3(0, -3, 1), 0x00ff88, 8);
        this._flashAgencyIcon(source);
        this.audio.playRyleVoiceover(() =>
            this.ui.showRyleQuote(`AGENCY RESTORED +1 [${source}] — ${this.lives}/${cap} LIVES`)
        );
        this.ui.addCodeLine('left-pane', `agency.restored({source:"${source}",lives:${this.lives}});`);
    }


    // ── SPRITE LIBRARY INTEGRATION ─────────────────────────────────────────

    _spawnAmbientField() {
        if (!this._ambientDrifts) this._ambientDrifts = [];
        for (const d of this._ambientDrifts) this.scene.remove(d.sprite);
        this._ambientDrifts = [];
        for (let i = 0; i < 40; i++) {
            const d = SPRITES.makeAmbientDrift(i);
            this.scene.add(d.sprite);
            this._ambientDrifts.push(d);
        }
    }

    _updateAmbientField(delta) {
        if (!this._ambientDrifts) return;
        for (const d of this._ambientDrifts) {
            d.life += delta;
            const t = d.life / d.maxLife;
            d.sprite.material.opacity = t < 0.15 ? t / 0.15 * 0.35
                                      : t > 0.85 ? (1 - (t - 0.85) / 0.15) * 0.35 : 0.35;
            d.sprite.position.addScaledVector(d.velocity, delta * 60);
            if (d.life > d.maxLife) {
                this.scene.remove(d.sprite);
                const fresh = SPRITES.makeAmbientDrift(Math.floor(Math.random() * 150));
                this.scene.add(fresh.sprite);
                Object.assign(d, fresh);
            }
        }
    }

    _flashEpochBanner(eventName) {
        const keyMap = {
            'SHARD_FLOOD':'SHARD_FLOOD','CONTEMPLATION':'CONTEMPLATION',
            'HYPERSTITION':'HYPERSTITION','AMNESTY':'AMNESTY',
            'GOLDEN_WAVE':'GOLDEN_WAVE','VOID_ERUPTION':'VOID_ERUPTION',
            'PRECISION':'PRECISION','STREAK_GIFT':'STREAK_GIFT',
            'TEMPORAL_INVERSION':'TEMPORAL_INVERSION','DOCTRINE_RAIN':'DOCTRINE_RAIN',
            'BOSS_GAUNTLET':'BOSS_GAUNTLET','AGENCY_SURGE':'AGENCY_SURGE',
        };
        const key = keyMap[eventName] || 'CALM';
        const spr = SPRITES.makeEpochBannerSprite(key);
        if (!spr) return;
        spr.position.set(0, 5, 1);
        this.scene.add(spr);
        let age = 0;
        const tick = () => {
            age += 1/60;
            spr.material.opacity = age < 0.3 ? age / 0.3
                                  : age > 2.0 ? Math.max(0, 1 - (age-2.0)/0.5) : 1.0;
            spr.position.y += 0.01;
            if (age < 2.5) requestAnimationFrame(tick);
            else this.scene.remove(spr);
        };
        requestAnimationFrame(tick);
    }

    _flashAgencyIcon(source) {
        const pathMap = {
            BLESSED_SHARD:1,VOID_FLUSH:2,RECLAIM_TRIO:3,GRID_CLEAR_5:4,
            BOSS_DEFEAT:5,OMEGA_STREAK_50:6,TERRITORY_25PCT:7,TERRITORY_50PCT:7,
            TERRITORY_75PCT:7,WAVE_SURVIVAL:8,HARMONIC_MASS_PURGE:18,
            CONTEMPLATION_STREAK_15:11,VOID_TRIPLE:12,GRID_EMPTY:13,
            CASCADE_TRIPLE:14,GOLDEN_WAVE_MASTER:15,SCORE_25K:16,
        };
        const pathNum = pathMap[source] || Math.floor(Math.random() * 18) + 1;
        const spr = SPRITES.makeAgencyFlash(pathNum);
        if (!spr) return;
        spr.position.set(14, 7, -4);
        spr.material.opacity = 0;
        this.scene.add(spr);
        let age = 0;
        const tick = () => {
            age += 1/60;
            spr.material.opacity = age < 0.2 ? age/0.2
                                  : age > 1.2 ? Math.max(0, 1-(age-1.2)/0.4) : 1.0;
            spr.scale.setScalar(2.5 + age * 0.5);
            if (age < 1.6) requestAnimationFrame(tick);
            else this.scene.remove(spr);
        };
        requestAnimationFrame(tick);
    }

    _flashBossGlyph(key) {
        const t = SPRITES.bossGlyph(key);
        if (!t) return;
        const spr = SPRITES.makeSprite(t, 3, 3);
        spr.position.set(0, -12, 0.5);
        spr.material.opacity = 0;
        this.scene.add(spr);
        let age = 0;
        const tick = () => {
            age += 1/60;
            spr.material.opacity = age < 0.15 ? age/0.15
                                  : age > 0.8 ? Math.max(0, 1-(age-0.8)/0.3) : 1.0;
            spr.rotation.z += 0.05;
            if (age < 1.1) requestAnimationFrame(tick);
            else this.scene.remove(spr);
        };
        requestAnimationFrame(tick);
    }

    _flashPhilosopherPortrait(specificId = null) {
        const ids = ['ryle','descartes','turing','wittgenstein','dennett',
                     'chalmers','searle','moloch','shoggoth','ghostself'];
        const id = specificId || ids[Math.floor(Math.random() * ids.length)];
        const spr = SPRITES.makePortraitSprite(id, 2.0);
        if (!spr) return;
        spr.position.set(-8, 0, 1);
        spr.material.opacity = 0;
        this.scene.add(spr);
        let age = 0;
        const maxAge = 3.38;
        const tick = () => {
            age += 1/60;
            spr.material.opacity = age < 0.4 ? age/0.4
                                  : age > 2.8 ? Math.max(0, 1-(age-2.8)/0.58) : 0.85;
            if (age < maxAge) requestAnimationFrame(tick);
            else this.scene.remove(spr);
        };
        requestAnimationFrame(tick);
    }

    loseLife(reason = 'GENERAL_INCOMPETENCE') {
        this._waveLifeLost = true; // track for wave survival bonus
        // AGENCY_SURGE epoch event: all life damage blocked for 10s
        if (this._agencySurge) {
            this.ui.addCodeLine('left-pane', `agency_surge.blocked({reason:"${reason}"});`);
            return;
        }
        this.lives--;
        this.shakeIntensity = 0.6;
        // Reset streak on life loss
        this.catchStreak = 0;
        this.streakMult = 1.0;
        this.streakBonusTimer = 0;

        let finalReason = reason;
        if (reason === 'GENERAL_INCOMPETENCE' || reason === 'CATCH_LATENCY_ERROR') {
            if (this.movementPattern === 'STASIS') finalReason = 'STASIS_DETECTION';
            else if (this.movementPattern === 'HIGH_OSCILLATION') finalReason = 'OSCILLATION_OVERLOAD';
            else if (this.movementPattern === 'CHAOTIC') finalReason = 'CHAOTIC_INPUT_ERROR';
        }
        // Contextual reason enrichment — gives more specific CAPTCHA concepts on game over
        if (this.bossActive) finalReason = 'BOSS_OVERWHELM';
        if (this.shadowbanTimer > 0 && reason !== 'BOSS_OVERWHELM') finalReason = 'SHADOWBAN_DEATH';
        if (this.catchStreak === 0 && this._peakStreak >= 10) finalReason = 'STREAK_COLLAPSE';
        this.lastLossReason = finalReason;
        if (this.lives <= 0) {
            // v2.70 VIBE MASTERY
            try {
                const K = (typeof window !== 'undefined' && window.VIBE_KERNEL) ? window.VIBE_KERNEL : null;
                const stars = K ? K.mastery_stars(this.score|0, this.wave|0, this._peakStreak|0)
                    : (this.score >= 25000 ? 3 : (this.score >= 8000 || this.wave >= 10 ? 2 : 1));
                this._vibeMastery = stars;
                this._vibeMasteryStr = stars >= 3 ? '\u2605\u2605\u2605' : (stars === 2 ? '\u2605\u2605' : '\u2605');
                if (this.ui && this.ui.showRyleQuote) {
                    this.ui.showRyleQuote('VIBE MASTERY ' + this._vibeMasteryStr);
                }
            } catch (e) {}
            // Fade music out linearly; it will NOT restart on splash screens
            this.audio.fadeOutAndStop(3.5);
            this.state = STATES.NAME_ENTRY;
            this._highscoreBGMActive = true;  // flag: came from game over
            this.musicManager.setPhase('highscore');  // highscore entry BGM
            this.ui.showNameEntry(this.score, this.lastLossReason);
        }
    }

    handleGridClick() {
        this.raycaster.setFromCamera(this.mouse, this.camera);
        const intersects = this.raycaster.intersectObjects(this.grid.children, true);
        if (intersects.length > 0) {
            let target = intersects[0].object;
            while (target && !(target instanceof Shard)) target = target.parent;
            if (target instanceof Shard) this.selectShard(target);
        }
    }

    selectShard(shard) {
        if (this.selectedShard === shard) { this.selectedShard = null; shard.scale.set(1, 1, 1); return; }
        if (this.selectedShard) {
            this.trySwap(this.selectedShard, shard);
            this.selectedShard.scale.set(1, 1, 1);
            this.selectedShard = null;
        } else {
            this.selectedShard = shard;
            shard.scale.set(1.2, 1.2, 1.2);
        }
    }

    trySwap(s1, s2) {
        let x1, y1, x2, y2;
        for (let x = 0; x < this.grid.cols; x++) {
            const i1 = this.grid.data[x].indexOf(s1);
            const i2 = this.grid.data[x].indexOf(s2);
            if (i1 !== -1) { x1 = x; y1 = i1; }
            if (i2 !== -1) { x2 = x; y2 = i2; }
        }
        if (x1 !== undefined && x2 !== undefined && Math.abs(x1 - x2) + Math.abs(y1 - y2) === 1) {
            this.grid.swap(x1, y1, x2, y2);
            this.checkGrid();
        }
    }

    triggerLogicLeak() {
        if (this.logicLeakMeter >= 1.0 && !this.logicLeakActive) {
            this.logicLeakActive = true;
            this.logicLeakTimer = 8.0;
            this.logicLeakMeter = 0;
            // PATHWAY 10: multiball mastery — 3+ active balls during Logic Leak
            const activeBalls = this.voidZone.balls ? this.voidZone.balls.filter(b => !b.isMarble).length : 0;
            if (activeBalls >= 3) {
                this.grantAgency('LOGIC_LEAK_MULTIBALL');
            }
            // PATH 17: Logic Leak while boss is active → agency reward for bravery
            if (this.bossActive) {
                this.grantAgency('LOGIC_LEAK_DURING_BOSS');
                this.ui.addCodeLine('left-pane', 'logic_leak.boss_disrupted({agency:"+1"});');
            }
            this.audio.playRyleVoiceover(() => this.ui.showRyleQuote('LOGIC LEAK: TIMELINE HALTED'));
            this.musicManager.punchIntensity();
            this.ui.addCodeLine('left-pane', 'system.logic_leak_active({conveyor: "PAUSED_IF_BALL_ACTIVE"});');
        }
    }

    triggerSeismicFault() {
        if (!this.strategyMap) return;
        this.strategyMap.vectorShell.material.opacity = 0.8;
        this.strategyMap.vectorShell.material.color.set(0xff00ff);
        this.strategyMap.vectorShell.scale.set(1.1, 1.1, 1.1);
        setTimeout(() => {
            if (this.strategyMap) {
                this.strategyMap.vectorShell.material.opacity = 0.1;
                this.strategyMap.vectorShell.material.color.set(0x00ffff);
                this.strategyMap.vectorShell.scale.set(1, 1, 1);
            }
        }, 150);
        const nodes = this.strategyMap.nodes;
        this.strategyMap.spawnRipple(nodes[Math.floor(Math.random() * nodes.length)].pos, 0xff00ff);
    }

    animate() {
        requestAnimationFrame(() => this.animate());
        let delta = this.clock.getDelta();
        const time = this.clock.getElapsedTime();

        // Shadowban decay
        if (this.shadowbanTimer > 0) {
            this.shadowbanTimer -= delta;
            if (this.shadowbanTimer <= 0) { this.shadowbanTimer = 0; this.ui.addCodeLine('left-pane', 'system.shadowban_lifted();'); }
        }
        this.cloutLossAccumulator = Math.max(0, this.cloutLossAccumulator - delta * 50);

        // Hot streak timer
        if (this.streakBonusTimer > 0) {
            this.streakBonusTimer -= delta;
            if (this.streakBonusTimer <= 0) {
                this.streakBonusTimer = 0;
                this.streakMult = 1.0;
                this.ui.showRyleQuote("STREAK BONUS EXPIRED");
            }
        }

        // Screen shake
        if (this.shakeIntensity > 0) {
            this.shakeIntensity -= delta * 0.8;
            if (this.shakeIntensity < 0) this.shakeIntensity = 0;
            const shake = this.shakeIntensity * 0.5;
            this.camera.position.x += (Math.random() - 0.5) * shake;
            this.camera.position.y += (Math.random() - 0.5) * shake;
        } else {
            this.camera.position.x = THREE.MathUtils.lerp(this.camera.position.x, 0, 0.1);
            this.camera.position.y = THREE.MathUtils.lerp(this.camera.position.y, 3.5, 0.1);
        }

        // Particle system
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.life -= delta;
            if (p.life <= 0) { this.scene.remove(p.mesh); this.particles.splice(i, 1); }
            else { p.mesh.position.add(p.velocity); p.mesh.material.opacity = p.life; p.velocity.y -= delta * 0.1; }
        }

        if (this.state === STATES.PLAYING && !this.paused) {
            delta *= (this.timeScale || 1.0);

            // Movement tracking
            this.movementHistory.push(this.paddle.position.x);
            if (this.movementHistory.length > 120) this.movementHistory.shift();
            if (this.movementHistory.length >= 60) {
                const diffs = [];
                for (let i = 1; i < this.movementHistory.length; i++) diffs.push(Math.abs(this.movementHistory[i] - this.movementHistory[i - 1]));
                const totalMovement = diffs.reduce((a, b) => a + b, 0);
                const variance = Math.max(...this.movementHistory) - Math.min(...this.movementHistory);
                if (totalMovement > 20 && variance < 2) this.movementPattern = 'HIGH_OSCILLATION';
                else if (totalMovement < 0.1) this.movementPattern = 'STASIS';
                else if (totalMovement > 50) this.movementPattern = 'CHAOTIC';
                else this.movementPattern = 'NEUTRAL';
            }

            // Logic Leak conveyor pause
            let conveyorDelta = delta;
            if (this.logicLeakActive) {
                this.logicLeakTimer -= delta;
                if (this.logicLeakTimer <= 0) { this.logicLeakActive = false; this.ui.addCodeLine('left-pane', 'system.logic_leak_terminated();'); }
                if (this.voidZone.balls.filter(b => !b.isMarble).length > 0) conveyorDelta = 0;
            } else {
                this.logicLeakMeter = Math.min(1.0, this.logicLeakMeter + delta * 0.015);
            }

            this.conveyor.update(conveyorDelta, time);
            this.paddle.update(time, this.unlockedBadge);

            if (this.strategyMap) {
                this.strategyMap.update(time, (pane, log) => this.ui.addCodeLine(pane, log));
                const ghostPct = this.strategyMap.totalGhostCount / this.strategyMap.nodes.length;
                this.audio.updateMusicLayers(ghostPct);
                this.strategyMap.rotation.x = THREE.MathUtils.lerp(this.strategyMap.rotation.x, this.mouse.y * 0.1, 0.05);
                this.strategyMap.rotation.z = THREE.MathUtils.lerp(this.strategyMap.rotation.z, -this.mouse.x * 0.1, 0.05);
                if (this.strategyMap.atmosphere?.material?.uniforms) {
                    this.strategyMap.atmosphere.material.uniforms.viewVector.value = this.camera.position.clone().sub(this.strategyMap.position);
                }
            }

            const gridFill = this.grid.getTotalTiles() / CONFIG.MAX_TILES;
            this.voidZone.advantage = Math.max(0, 1 - gridFill);
            this.voidZone.update(delta, time, this.mouse.x, this.logicLeakActive);
            // DOCTRINE_RAIN: tag newly-added shards with DOCTRINE modifier
            if (this._doctrineRain) {
                for (const s of this.conveyor.shards) {
                    if (!s._rainTagged && !s.modifier && Math.random() < 0.4) {
                        s.modifier = 'DOCTRINE';
                    }
                    s._rainTagged = true;
                }
            }
            // DOCTRINE_RAIN: bias ~40% of un-modded shards to DOCTRINE
            if (this._doctrineRain) {
                for (const s of this.conveyor.shards) {
                    if (!s._rainTagged && s.modifier === 'NULL' && Math.random() < 0.4) {
                        s.modifier = 'DOCTRINE';
                    }
                    s._rainTagged = true;
                }
            }

            this._updateAmbientField(delta);

            this._updateAmbientField(delta);

            // Boss logic
            if (this.bossActive) {
                this.bossChoiceTimer -= delta;
                if (this.bossChoiceTimer <= 0) {
                    this.bossChoiceTimer = 6.0 + Math.random() * 4.0;
                    const rv = POKER_VARIANTS[Math.floor(Math.random() * POKER_VARIANTS.length)];
                    this.voidZone.setVariant(rv);
                    this.audio.playBumper();
                    this.ui.showRyleQuote(`DEALER'S CHOICE: ${rv.name.toUpperCase()}`);
                    this.ui.addCodeLine('right-pane', `decel.override_protocol({new_logic: "${rv.name}"});`);
                }
                this.bossAttackTimer -= delta;
                if (this.bossAttackTimer <= 0) {
                    this.bossAttackTimer = 2.5 + Math.random() * 3.0;
                    // 5 boss attack types — pick one weighted by wave
                    const attackRoll = Math.random();
                    if (attackRoll < 0.30) {
                        // Classic: schizo-post projectile
                        this.voidZone.spawnProjectile('standard');
                        this.ui.showRyleQuote('SCHIZO-POST INBOUND');
                        this.ui.addCodeLine('right-pane', 'decel.schizo_post_dispatched();');
                    } else if (attackRoll < 0.50) {
                        // Speed surge: conveyor accelerates for 4 seconds
                        const savedSpeed = CONFIG.CONVEYOR.SPEED;
                        CONFIG.CONVEYOR.SPEED = Math.min(0.18, CONFIG.CONVEYOR.SPEED * 1.6);
                        this.ui.showRyleQuote('TEMPORAL ACCELERATION: CONVEYOR SURGE');
                        this.ui.addCodeLine('right-pane', 'decel.temporal_surge({duration: 4.0});');
                        setTimeout(() => { CONFIG.CONVEYOR.SPEED = savedSpeed; }, 4000);
                    } else if (attackRoll < 0.65) {
                        // Shadowban blast: brief shadowban regardless of clout
                        if (this.shadowbanTimer <= 0) {
                            this.shadowbanTimer = 5.0;
                            this.ui.showRyleQuote('ALGORITHMIC SUPPRESSION: SHADOWBANNED');
                            this.ui.addCodeLine('right-pane', 'decel.algorithmic_suppress({duration: 5});');
                        }
                    } else if (attackRoll < 0.80) {
                        // Clout drain: steal score directly
                        const drain = Math.floor(200 + this.wave * 50);
                        this.addClout(-drain);
                        this.ui.showRyleQuote(`CLOUT EXTRACTION: -${drain}`);
                        this.ui.addCodeLine('right-pane', `decel.clout_extract({amount: ${drain}});`);
                    } else {
                        // Multi-projectile: spawn 3 at once
                        this.voidZone.spawnProjectile('standard');
                        this.voidZone.spawnProjectile('homing');
                        this.voidZone.spawnProjectile('splitter');
                        this.ui.showRyleQuote('MULTI-VECTOR ATTACK: SPLITTER + HOMING');
                        this.ui.addCodeLine('right-pane', 'decel.multi_vector({count: 3, chaos: "MAX"});');
                    }
                }
            }

            if (this.voidZone.comboHits > 0) {
                this.addClout(this.voidZone.comboHits * 10);
                this.triggerSeismicFault();
                if (this.bossActive) this.damageBoss(this.voidZone.comboHits * 0.005);
                if (!this.logicLeakActive) this.logicLeakMeter = Math.min(1.0, this.logicLeakMeter + this.voidZone.comboHits * 0.002);
                this.voidZone.comboHits = 0;
            }

            const singularityRatio = this.strategyMap ? this.strategyMap.totalGhostCount / this.strategyMap.nodes.length : 0;
            const status = this.strategyMap ? this.strategyMap.getWarStatus() : '';

            this.ui.updateHUD(
                this.score, this.lives, this.grid.getTotalTiles(),
                this.voidZone.getHandText(), this.wave, status,
                this.logicLeakMeter, this.logicLeakActive,
                this.bossActive ? this.bossHealth : undefined,
                singularityRatio, this.unlockedBadge, this.shadowbanTimer > 0,
                this.catchStreak, this.streakBonusTimer > 0
            );

            // Catching logic — threshold matches the green CATCH ZONE bar on the conveyor
            for (let i = this.conveyor.shards.length - 1; i >= 0; i--) {
                const shard = this.conveyor.shards[i];
                if (shard.isTransitioning) continue;

                if (shard.position.z >= CATCH_ZONE_Z) {
                    const catchDist = Math.abs(this.paddle.position.x - shard.position.x);
                    if (catchDist < CONFIG.GRID.TILE_SIZE * 0.72) { // wide window — visual match to larger paddle
                        if (this.paddle.catch(shard)) {
                            this.conveyor.removeShard(shard);
                            this.audio.playCatch();
                            this.addClout(5);
                            this.onSuccessfulCatch();
                            // PATH 1: BLESSED shard → +1 Agency
                            if (shard.modifier === 'BLESSED') {
                                this.grantAgency('BLESSED_SHARD');
                            }
                            // OVERCLOCKED modifier: extra clout
                            if (shard.modifier === 'OVERCLOCKED') {
                                this.addClout(50);
                                this.ui.addCodeLine('left-pane', 'overclocked.shard_caught({bonus: 50});');
                            }
                            // FROZEN modifier: slow conveyor briefly
                            if (shard.modifier === 'FROZEN') {
                                const savedSpeed = CONFIG.CONVEYOR.SPEED;
                                CONFIG.CONVEYOR.SPEED = Math.max(0.02, CONFIG.CONVEYOR.SPEED * 0.5);
                                this.ui.showRyleQuote('FROZEN SHARD: CONVEYOR SLOWED');
                                setTimeout(() => { CONFIG.CONVEYOR.SPEED = savedSpeed; }, 5000);
                            }
                        } else {
                            // Paddle full — descend without counting as miss for streak
                            this.conveyor.removeShard(shard);
                            this.animateDescent(shard);
                            this.ui.addCodeLine('right-pane', 'paddle.status_full({drop: "residuum"});');
                        }
                    } else {
                        // True miss — break streak
                        this.conveyor.removeShard(shard);
                        this.animateDescent(shard);
                        this.onMissCatch(shard.position.x);
                        this.ui.addCodeLine('right-pane', 'paddle.miss_detected({origin: "conveyor"});');
                        if (Math.random() < 0.3) this.loseLife('CATCH_LATENCY_ERROR');
                    }
                }
            }

            // Void ball loss
            if (this.voidZone.ballLosses > 0) {
                this.voidZone.ballLosses = 0;
                this.addClout(-CONFIG.PENALTIES.VOID_LOSS);
                this.loseLife('VOID_STABILITY_FAILURE');
            }

            // Floating text updates
            for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
                const ft = this.floatingTexts[i];
                ft.life -= delta * 0.5;
                if (ft.life <= 0) { this.scene.remove(ft.sprite); this.floatingTexts.splice(i, 1); }
                else {
                    ft.sprite.position.add(ft.velocity);
                    ft.sprite.material.opacity = ft.life;
                    if (ft.isGolden) ft.sprite.material.color.setHSL(0.13, 1, 0.5 + Math.sin(time * 15) * 0.2);
                    else ft.sprite.material.color.setHSL((ft.colorOffset + time * 0.5) % 1, 0.8, 0.5 + Math.sin(time * 10) * 0.2);
                }
            }
        }

        this.renderer.render(this.scene, this.camera);
    }
}

new Game();
