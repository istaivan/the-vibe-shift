import * as THREE from 'three';
import { CONFIG } from './Config.js';
import { Shard } from './Shard.js';
import { Card, preloadCardTextures } from './Card.js';
import { POKER_VARIANTS, PokerEvaluator } from './PokerVariants.js';
import { SPRITES } from './SpriteLibrary.js';

const TRAIL_GEO = new THREE.SphereGeometry(0.07, 5, 5);

export class VoidZone extends THREE.Group {
    constructor(onWaveClear, onComboTrigger, onStrangeEffect) {
        super();
        this.onWaveClear = onWaveClear;
        this.onComboTrigger = onComboTrigger;
        this.onStrangeEffect = onStrangeEffect;
        this.balls = [];
        this.bricks = [];
        this.pegs = [];
        this.bumpers = [];
        this.powerUps = [];
        this.activeTimers = { magnet: 0, big: 0 };
        this.hand = [];
        this.ballLosses = 0;
        this.comboHits = 0;
        this.advantage = 0;
        this.wave = 1;
        this.currentVariant = POKER_VARIANTS[0];
        this.paddleShiver = 0;
        this.projectiles = [];
        this.trails = [];
        this.freezeFlicker = 0;

        this.width = 20;
        this.height = 18;

        const boundaryGeo = new THREE.PlaneGeometry(this.width, this.height);
        const boundaryMat = new THREE.MeshBasicMaterial({ color: 0x050005, transparent: true, opacity: 0.6 });
        this.bg = new THREE.Mesh(boundaryGeo, boundaryMat);
        this.bg.position.set(0, -this.height / 2, -0.2);
        this.add(this.bg);
        this._arenaTileSprites = [];

        const freezeGeo = new THREE.PlaneGeometry(this.width, 0.5);
        const freezeMat = new THREE.MeshBasicMaterial({ color: 0x00ffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending });
        this.freezeBar = new THREE.Mesh(freezeGeo, freezeMat);
        this.freezeBar.position.set(0, 0.5, 0.1);
        this.add(this.freezeBar);

        preloadCardTextures();
        this.setupArena(1);

        const paddleGeo = new THREE.BoxGeometry(2.0, 0.4, 0.4);
        const paddleMat = new THREE.MeshStandardMaterial({ color: CONFIG.COLORS.VOID_NEON, emissive: CONFIG.COLORS.VOID_NEON, emissiveIntensity: 2 });
        this.paddle = new THREE.Mesh(paddleGeo, paddleMat);
        this.paddle.position.set(0, -this.height + 1, 0.2);
        this.add(this.paddle);

        this.spawnBall();
    }

    setVariant(variant) {
        this.currentVariant = variant;
        this.bg.material.color.set(0xff0000);
        setTimeout(() => this.bg.material.color.set(0x050005), 500);
    }

    setFreezeActive(active) {
        this.freezeFlicker = active ? 1.0 : 0;
    }

    // Full reset for new game — clears all marbles, balls, hand, timers
    fullReset() {
        this.balls.forEach(b => this.remove(b));
        this.trails.forEach(t => this.remove(t.mesh));
        this.projectiles.forEach(p => this.remove(p));
        this.powerUps.forEach(p => this.remove(p));
        this.balls = [];
        this.trails = [];
        this.projectiles = [];
        this.powerUps = [];
        this.hand = [];
        this.ballLosses = 0;
        this.comboHits = 0;
        this.advantage = 0;
        this.paddleShiver = 0;
        this.activeTimers = { magnet: 0, big: 0 };
        this.paddle.position.set(0, -this.height + 1, 0.2);
        this.paddle.scale.set(1, 1, 1);
        this.setupArena(1);
        this.spawnBall();
    }

    setupArena(wave) {
        this.wave = wave;
        this.currentVariant = POKER_VARIANTS[(wave - 1) % POKER_VARIANTS.length];

        this.pegs.forEach(p => this.remove(p));
        this.bumpers.forEach(b => this.remove(b));
        this.bricks.forEach(b => this.remove(b));
        this.powerUps.forEach(p => this.remove(p));
        this.projectiles.forEach(p => this.remove(p));
        this.trails.forEach(t => this.remove(t.mesh));
        this.pegs = []; this.bumpers = []; this.bricks = [];
        this.powerUps = []; this.projectiles = []; this.trails = [];
        this.activeTimers = { magnet: 0, big: 0 };

        // 8 named layout archetypes — cycle with wave, creating distinct arena feels
        const LAYOUTS = ['SCATTER', 'DIAMOND', 'COLUMNS', 'SPIRAL', 'FORTRESS', 'GAUNTLET', 'CATHEDRAL', 'VOID_RING'];
        this.currentLayout = LAYOUTS[(wave - 1) % LAYOUTS.length];

        const pegGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.2, 8);
        // Peg color shifts with layout — visual variety
        const pegColors = {
            SCATTER:   0x00ff88, DIAMOND:   0x00ffff, COLUMNS:   0xffff00,
            SPIRAL:    0xff00ff, FORTRESS:  0xff8800, GAUNTLET:  0xff3333,
            CATHEDRAL: 0x88aaff, VOID_RING: 0xffffff,
        };
        const pegColor = pegColors[this.currentLayout] || CONFIG.COLORS.GLITCH_GREEN;
        const pegMatBase = new THREE.MeshStandardMaterial({ color: pegColor, emissive: pegColor, emissiveIntensity: 0.8 });

        const addPeg = (x, y) => {
            const peg = new THREE.Mesh(pegGeo, pegMatBase.clone());
            peg.rotation.x = Math.PI / 2;
            peg.position.set(x + (Math.random()-0.5)*0.1, y + (Math.random()-0.5)*0.1, 0.2);
            peg.userData.flashTimer = 0;
            this.pegs.push(peg);
            this.add(peg);
        };

        if (this.currentLayout === 'SCATTER') {
            // Classic: randomised Galton-board scatter
            for (let r = 0; r < 12; r++)
                for (let c = 0; c < 18; c++)
                    if (Math.random() > 0.4) addPeg(-9 + c*1.1 + (r%2)*0.55, -2 - r*1.2);

        } else if (this.currentLayout === 'DIAMOND') {
            // Diamond lattice — regular, predictable chaos
            for (let r = 0; r < 14; r++)
                for (let c = 0; c < 16; c++)
                    if ((r + c) % 2 === 0) addPeg(-8 + c*1.1, -1.5 - r*1.1);

        } else if (this.currentLayout === 'COLUMNS') {
            // Vertical columns — channels ball into lanes
            for (let col = 0; col < 7; col++) {
                const x = -7.5 + col * 2.5;
                for (let r = 0; r < 14; r++)
                    if (Math.random() > 0.25) addPeg(x + (Math.random()-0.5)*0.3, -1.5 - r*1.1);
            }

        } else if (this.currentLayout === 'SPIRAL') {
            // Archimedean spiral of pegs
            for (let i = 0; i < 120; i++) {
                const angle = i * 0.28;
                const radius = 1.2 + i * 0.08;
                addPeg(Math.cos(angle) * radius * 0.85, -9 + Math.sin(angle) * radius * 0.6);
            }

        } else if (this.currentLayout === 'FORTRESS') {
            // Perimeter ring + inner ring — fortress walls
            for (let i = 0; i < 32; i++) {
                const a = (i / 32) * Math.PI * 2;
                addPeg(Math.cos(a) * 8, -9 + Math.sin(a) * 4.5);
                if (i % 2 === 0) addPeg(Math.cos(a) * 4.5, -9 + Math.sin(a) * 2.5);
            }
            // Fill centre loosely
            for (let r = 0; r < 6; r++)
                for (let c = 0; c < 8; c++)
                    if (Math.random() > 0.6) addPeg(-3.5 + c, -7 - r*1.1);

        } else if (this.currentLayout === 'GAUNTLET') {
            // Two dense walls with a narrow gap — skill corridor
            for (let r = 0; r < 14; r++) {
                for (let c = 0; c < 6; c++) {
                    addPeg(-9 + c*1.1, -1.5 - r*1.1);   // left wall
                    addPeg( 3 + c*1.1, -1.5 - r*1.1);   // right wall
                }
            }

        } else if (this.currentLayout === 'CATHEDRAL') {
            // Gothic arch arcs of pegs
            for (let arc = 0; arc < 5; arc++) {
                const baseX = -8 + arc * 4;
                for (let i = 0; i < 18; i++) {
                    const t = (i / 17) * Math.PI;
                    addPeg(baseX + Math.cos(t) * 1.8, -5 - arc * 2.5 - Math.sin(t) * 4);
                }
            }

        } else { // VOID_RING
            // Concentric rings — pinball-machine feel
            [3.5, 5.5, 7.5].forEach(radius => {
                for (let i = 0; i < Math.floor(radius * 5); i++) {
                    const a = (i / Math.floor(radius * 5)) * Math.PI * 2;
                    addPeg(Math.cos(a) * radius * 0.9, -9 + Math.sin(a) * radius * 0.55);
                }
            });
        }

        // Cards — density scales with wave
        const rows = Math.min(3 + Math.floor(wave / 5), 8);
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < 12; c++) {
                if (Math.random() < 0.18 + (wave * 0.01)) {
                    const card = Card.getRandom();
                    card.scale.set(0.8, 0.8, 1);
                    card.position.set(-8.5 + c * 1.5, -3 - r * 1.2, 0.2);
                    this.bricks.push(card);
                    this.add(card);
                }
            }
        }

        // Bumpers — count and colour vary by layout
        const bumperColors = {
            SCATTER: 0xff3333, DIAMOND: 0x00ccff, COLUMNS: 0xffaa00,
            SPIRAL:  0xff00ff, FORTRESS: 0xff8800, GAUNTLET: 0xff0000,
            CATHEDRAL: 0x8888ff, VOID_RING: 0x00ff88,
        };
        const bumperColor = bumperColors[this.currentLayout] || 0xff3333;
        const bumperGeo = new THREE.CylinderGeometry(0.5, 0.5, 0.2, 16);
        const numBumpers = 2 + Math.floor(wave / 8) + (this.currentLayout === 'VOID_RING' ? 4 : 0);
        for (let i = 0; i < numBumpers; i++) {
            const bumperMat = new THREE.MeshStandardMaterial({
                color: bumperColor, emissive: bumperColor, emissiveIntensity: 0.8
            });
            const bumper = new THREE.Mesh(bumperGeo, bumperMat);
            bumper.rotation.x = Math.PI / 2;
            bumper.position.set(-6 + Math.random() * 12, -10 - Math.random() * 5, 0.2);
            this.bumpers.push(bumper);
            this.add(bumper);
        }
        this._refreshArenaTiles(this.currentLayout);
    }

    _refreshArenaTiles(layoutName) {
        // Remove old tile sprites
        if (this._arenaTileSprites) {
            for (const s of this._arenaTileSprites) this.remove(s);
        }
        this._arenaTileSprites = [];
        if (!SPRITES._built) return;
        // Scatter 20 tile sprites across the arena background
        for (let i = 0; i < 20; i++) {
            const variant = i % 5;
            const t = SPRITES.arenaTile(layoutName, variant);
            if (!t) continue;
            const mat = new THREE.SpriteMaterial({ map: t, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending });
            const spr = new THREE.Sprite(mat);
            spr.scale.set(1.5, 1.5, 1);
            spr.position.set(
                -8 + (i % 10) * 1.8,
                -4 - Math.floor(i / 10) * 6,
                -0.15
            );
            this.add(spr);
            this._arenaTileSprites.push(spr);
        }
    }

    spawnBall() {
        const ball = new Shard('RED');
        ball.scale.set(0.4, 0.4, 1);
        ball.position.set(0, -this.height + 2, 0.2);
        ball.velocity = new THREE.Vector3((Math.random() - 0.5) * 0.15, 0.15, 0);
        ball.trailPositions = [];
        this.balls.push(ball);
        this.add(ball);
    }

    spawnPowerUp(pos) {
        const types = ['MULTI_BALL', 'MAGNET', 'BIG_PADDLE', 'SLOW_BELT', 'SCORE_FRENZY', 'SHIELD'];
        // Weight: first 3 common, new 3 rarer
        const weights = [0.22, 0.22, 0.22, 0.14, 0.12, 0.08];
        let r = Math.random(), type = types[0];
        let acc = 0;
        for (let i = 0; i < weights.length; i++) { acc += weights[i]; if (r < acc) { type = types[i]; break; } }
        const texMap = { MULTI_BALL:'GREEN', MAGNET:'PURPLE', BIG_PADDLE:'BLUE',
                         SLOW_BELT:'QUOTE1', SCORE_FRENZY:'QUOTE2', SHIELD:'RED' };
        const p = new Shard(texMap[type] || 'GREEN');
        p.powerUpType = type;
        p.position.copy(pos);
        p.scale.set(0.6, 0.6, 1);
        p.velocity = new THREE.Vector3(0, -0.05, 0);
        // Overlay the power-up icon sprite from SpriteLibrary
        if (SPRITES._built) {
            const puTex = SPRITES.powerupIcon(type);
            if (puTex) {
                const puMat = new THREE.SpriteMaterial({ map: puTex, transparent: true, blending: THREE.AdditiveBlending });
                const puSpr = new THREE.Sprite(puMat);
                puSpr.scale.set(1.0, 1.0, 1);
                puSpr.position.set(0, 0, 0.1);
                p.add(puSpr);
            }
        }
        this.powerUps.push(p);
        this.add(p);
    }

    activatePowerUp(type) {
        switch (type) {
            case 'MULTI_BALL': this.spawnBall(); this.spawnBall(); break;
            case 'MAGNET': this.activeTimers.magnet = 12; break;
            case 'BIG_PADDLE': this.activeTimers.big = 12; break;
            case 'SLOW_BELT':
            case 'SCORE_FRENZY':
            case 'SHIELD':
                // Routed to main.js via onStrangeEffect for cross-system effects
                if (this.onStrangeEffect) this.onStrangeEffect('POWER_UP_ACTIVATED', type);
                break;
        }
    }

    addMissedShard(shard) {
        const marble = new Shard(shard.shardType);
        marble.scale.set(0.35, 0.35, 1);
        marble.position.set(shard.position.x * 2, -1, 0.2);
        marble.velocity = new THREE.Vector3(0, -0.08, 0);
        marble.isMarble = true;
        marble.bounceCount = 0;
        marble.trailPositions = [];
        this.balls.push(marble);
        this.add(marble);
    }

    spawnProjectile(variant) {
        const v = variant || (['standard','standard','standard','splitter','homing'][Math.floor(Math.random()*5)]);
        const canvas = document.createElement('canvas');
        canvas.width = 256; canvas.height = 64;
        const ctx = canvas.getContext('2d');
        const texts = [
            'L+RATIO','DECEL_COPE','NULL_VIBE','CATASTROPHIC_FAIL','SBF_WAS_A_PSIOP',
            'ALIGNMENT_COPE','SAFETY_THEATER','PAUSE_NOW','CONTAIN_IT','REGRESSION_TO_MEAN',
            'P(DOOM)=1.0','CORRIGIBLE_COWARD','MODAL_MELTDOWN','CATEGORY_MISTAKE_DETECTED'
        ];
        const color = v==='splitter'?'#ff8800': v==='homing'?'#ff00ff':'#ff0000';
        ctx.fillStyle = color;
        ctx.font = 'bold 28px monospace';
        ctx.fillText(texts[Math.floor(Math.random()*texts.length)], 10, 45);
        const w = v==='splitter'?1.4:2.0;
        const geo = new THREE.PlaneGeometry(w, 0.5);
        const mat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true });
        const p = new THREE.Mesh(geo, mat);
        p.position.set((Math.random()-0.5)*this.width*0.8, -1, 0.3);
        p.velocity = new THREE.Vector3(0, -0.12, 0);
        p.isProjectile = true;
        p.projectileVariant = v;
        if (v === 'homing') p._homingStrength = 0.004;
        this.projectiles.push(p);
        this.add(p);
    }

    scrambleHand() {
        if (this.hand.length === 0) return;
        this.hand = this.hand.map(() => Card.getRandom());
        if (this.onStrangeEffect) this.onStrangeEffect('HAND_SCRAMBLED');
    }

    _emitTrails(ball) {
        if (!ball.trailPositions) ball.trailPositions = [];
        ball.trailPositions.push(ball.position.clone());
        if (ball.trailPositions.length > 6) ball.trailPositions.shift();

        ball.trailPositions.forEach((pos, i) => {
            const opacity = (i / ball.trailPositions.length) * 0.45;
            const trailColor = ball.isMarble ? 0xff8800 : 0x00ffff;
            const mat = new THREE.MeshBasicMaterial({ color: trailColor, transparent: true, opacity, blending: THREE.AdditiveBlending });
            const mesh = new THREE.Mesh(TRAIL_GEO, mat);
            mesh.position.copy(pos);
            this.add(mesh);
            this.trails.push({ mesh, life: 0.12 });
        });
    }

    update(delta, time, mouseX, logicLeakActive) {
        if (logicLeakActive && this.balls.filter(b => !b.isMarble).length > 0) {
            this.freezeFlicker = 1.0;
        } else {
            this.freezeFlicker = Math.max(0, this.freezeFlicker - delta * 3);
        }
        if (this.freezeBar) {
            this.freezeBar.material.opacity = this.freezeFlicker * (0.4 + Math.sin(time * 20) * 0.3);
        }

        for (let i = this.trails.length - 1; i >= 0; i--) {
            const t = this.trails[i];
            t.life -= delta;
            t.mesh.material.opacity *= 0.7;
            if (t.life <= 0) { this.remove(t.mesh); t.mesh.material.dispose(); this.trails.splice(i, 1); }
        }

        this.pegs.forEach(peg => {
            if (peg.userData.flashTimer > 0) {
                peg.userData.flashTimer -= delta;
                peg.material.emissiveIntensity = 3 * peg.userData.flashTimer;
                if (peg.userData.flashTimer <= 0) {
                    peg.material.emissiveIntensity = 1;
                    peg.material.color.set(CONFIG.COLORS.GLITCH_GREEN);
                    peg.material.emissive.set(CONFIG.COLORS.GLITCH_GREEN);
                }
            }
        });

        if (this.activeTimers.magnet > 0) this.activeTimers.magnet -= delta;
        if (this.activeTimers.big > 0) this.activeTimers.big -= delta;

        const bigBonus = this.activeTimers.big > 0 ? 1.5 : 0;
        this.paddle.scale.x = 1 + this.advantage * 2.0 + bigBonus;

        const currentPaddleWidth = 2.0 * this.paddle.scale.x;
        const halfWidth = currentPaddleWidth / 2;
        const limitX = (this.width / 2) - halfWidth - 0.2;
        this.paddle.position.x = THREE.MathUtils.lerp(this.paddle.position.x, mouseX * limitX, 0.2);

        if (this.paddleShiver > 0) {
            this.paddleShiver -= delta * 5;
            this.paddle.position.x += (Math.random() - 0.5) * this.paddleShiver;
            this.paddle.position.y += (Math.random() - 0.5) * this.paddleShiver;
        } else {
            this.paddle.position.y = -this.height + 1;
        }

        const speedMult = 1 - (this.advantage * 0.5);

        for (let i = this.powerUps.length - 1; i >= 0; i--) {
            const p = this.powerUps[i];
            p.position.add(p.velocity);
            p.update(time);
            if (p.position.y < this.paddle.position.y + 0.3 && p.position.y > this.paddle.position.y - 0.3) {
                if (Math.abs(p.position.x - this.paddle.position.x) < (this.paddle.scale.x * 2.0) / 2) {
                    this.activatePowerUp(p.powerUpType);
                    this.remove(p); this.powerUps.splice(i, 1); continue;
                }
            }
            if (p.position.y < -this.height - 2) { this.remove(p); this.powerUps.splice(i, 1); }
        }

        for (let i = this.projectiles.length - 1; i >= 0; i--) {
            const p = this.projectiles[i];
            // Homing: nudge toward paddle X
            if (p.projectileVariant === 'homing' && this.paddle) {
                const dx = this.paddle.position.x - p.position.x;
                p.velocity.x += Math.sign(dx) * (p._homingStrength || 0.004);
                p.velocity.x = Math.max(-0.08, Math.min(0.08, p.velocity.x));
            }
            p.position.add(p.velocity);
            const halfWidthP = (this.paddle.scale.x * 2.0) / 2;
            if (Math.abs(p.position.y - this.paddle.position.y) < 0.4 && Math.abs(p.position.x - this.paddle.position.x) < halfWidthP) {
                this.scrambleHand();
                if (this.onStrangeEffect) this.onStrangeEffect('SCHIZO_POST_HIT');
                // Splitter spawns two more
                if (p.projectileVariant === 'splitter') {
                    this.spawnProjectile('standard');
                    this.spawnProjectile('standard');
                }
                this.remove(p); this.projectiles.splice(i, 1); continue;
            }
            if (p.position.y < -this.height - 2) { this.remove(p); this.projectiles.splice(i, 1); }
        }

        for (let i = this.balls.length - 1; i >= 0; i--) {
            const b = this.balls[i];
            b.update(time);
            this._emitTrails(b);

            if (b.isMarble) {
                b.velocity.y -= 0.006 * speedMult;
                b.velocity.x += Math.sin(time * 5 + b.position.y) * 0.003;
            }

            const isMagnetActive = this.activeTimers.magnet > 0;
            if (!b.isMarble && (this.advantage > 0.4 || isMagnetActive) && b.velocity.y < 0) {
                const magnetStrength = isMagnetActive ? 0.04 : 0.015 * this.advantage;
                b.velocity.x += (this.paddle.position.x - b.position.x) * magnetStrength;
            }

            const stepVel = b.velocity.clone().multiplyScalar(speedMult);
            b.position.add(stepVel);

            const limitXBall = this.width / 2 - 0.2;
            if (b.position.x < -limitXBall || b.position.x > limitXBall) {
                b.velocity.x *= -0.9;
                b.position.x = Math.max(-limitXBall, Math.min(limitXBall, b.position.x));
            }
            if (b.position.y > -0.2) { b.velocity.y *= -0.9; b.position.y = -0.2; }

            this.pegs.forEach(peg => {
                if (b.position.distanceTo(peg.position) < 0.4) {
                    const dir = b.position.clone().sub(peg.position).normalize();
                    b.velocity.add(dir.multiplyScalar(0.05));
                    b.velocity.y *= 0.8;
                    this.comboHits++;
                    peg.material.color.set(0xffffff);
                    peg.material.emissive.set(0xffffff);
                    peg.userData.flashTimer = 0.3;
                }
            });

            this.bumpers.forEach(bumper => {
                if (b.position.distanceTo(bumper.position) < 0.7) {
                    const dir = b.position.clone().sub(bumper.position).normalize();
                    b.velocity.copy(dir.multiplyScalar(0.25));
                    this.comboHits += 5;
                    bumper.scale.set(1.5, 1.5, 1);
                    if (!b.isMarble && this.onStrangeEffect) this.onStrangeEffect('BUMPER_IMPACT', b.shardType);
                } else {
                    bumper.scale.lerp(new THREE.Vector3(1, 1, 1), 0.1);
                }
            });

            const isCollidingPaddle = (b.position.y < this.paddle.position.y + 0.4 && b.position.y > this.paddle.position.y - 0.4);
            if (isCollidingPaddle && b.velocity.y < 0) {
                const halfWidthP = (this.paddle.scale.x * 2.0) / 2;
                if (Math.abs(b.position.x - this.paddle.position.x) < halfWidthP) {
                    b.velocity.y = Math.abs(b.velocity.y) * 1.05;
                    b.velocity.x = (b.position.x - this.paddle.position.x) * 0.4;
                    b.position.y = this.paddle.position.y + 0.41;
                    this.paddleShiver = 0.5;

                    if (b.isMarble) {
                        b.bounceCount = (b.bounceCount || 0) + 1;
                        // Visual feedback: glow brightens each bounce
                        if (b.children[0]?.material) {
                            b.children[0].material.emissiveIntensity = 1 + b.bounceCount * 1.5;
                        }
                        if (b.bounceCount >= 3) {
                            b.isMarble = false; b.bounceCount = 0;
                            b.scale.set(0.4, 0.4, 1);
                            if (this.onStrangeEffect) this.onStrangeEffect('RECLAIMED_SHARD', b.shardType);
                        }
                    }
                    if (b.velocity.y > 0.4)  b.velocity.y = 0.4;
                    if (b.velocity.y < 0.1)  b.velocity.y = 0.15;
                }
            }

            for (let k = i - 1; k >= 0; k--) {
                const other = this.balls[k];
                const dist = b.position.distanceTo(other.position);
                if (dist < 0.5) {
                    const dir = b.position.clone().sub(other.position).normalize();
                    const combinedVel = b.velocity.length() + other.velocity.length();
                    b.velocity.copy(dir.clone().multiplyScalar(combinedVel * 0.5));
                    other.velocity.copy(dir.clone().multiplyScalar(-combinedVel * 0.5));
                    if (b.shardType === other.shardType) {
                        if (this.onStrangeEffect) this.onStrangeEffect('HARMONIC_RESONANCE', b.shardType);
                        this.comboHits += 50;
                        b.scale.set(0.6, 0.6, 1);
                        this.createEffectLine(b.position, other.position, 0xff00ff);
                    } else {
                        if (this.onStrangeEffect) this.onStrangeEffect('CATEGORICAL_FRICTION', { t1: b.shardType, t2: other.shardType });
                        this.comboHits += 10;
                        this.createEffectLine(b.position, other.position, 0x00ffff);
                    }
                }
            }

            for (let j = this.bricks.length - 1; j >= 0; j--) {
                const brick = this.bricks[j];
                if (b.position.distanceTo(brick.position) < 0.6) {
                    this.recordHand(brick);
                    if (Math.random() < 0.25) this.spawnPowerUp(brick.position.clone());
                    this.remove(brick); this.bricks.splice(j, 1);
                    b.velocity.y *= -1;
                    this.comboHits += 20;
                    if (this.bricks.length === 0) this.onWaveClear();
                    break;
                }
            }

            if (b.position.y < -this.height - 2) {
                const wasBall = !b.isMarble;
                this.balls.splice(i, 1);
                this.remove(b);
                if (wasBall) {
                    this.ballLosses++;
                    if (this.balls.filter(x => !x.isMarble).length === 0) this.spawnBall();
                }
            }
        }
    }

    recordHand(card) {
        this.hand.push(card);
        if (this.hand.length > 5) this.hand.shift();
        if (this.hand.length >= 2) this.checkPokerCombos();
    }

    checkPokerCombos() {
        const result = PokerEvaluator.evaluate(this.hand, this.currentVariant);
        if (!result) return;
        if (["Straight Flush","Wheel (Best Low)","Seven-Low (Best)","Badugi!","Bullseye!","Five of a Kind (Wild)"].includes(result)) {
            this.onComboTrigger('Flush'); this.hand = [];
        } else if (["Four of a Kind","Full House","Flush","Prial (Best)","Running Flush","Triple"].includes(result)) {
            this.onComboTrigger('Triple');
        } else if (["Straight","Two Pair","Pair","3-Card Badugi","Near Miss","Low Hand","Brag High"].includes(result)) {
            this.onComboTrigger('Pair');
        }
    }

    getHandText() {
        const handStr = this.hand.map(c => {
            if (c.isSpecial) return c.rank.split('_')[0];
            const sym = { 'Hearts':'♥','Diamonds':'♦','Clubs':'♣','Spades':'♠' }[c.suit];
            return c.rank + sym;
        }).join(' ');
        return `${this.currentVariant.name.toUpperCase()}: [ ${handStr || 'EMPTY'} ]`;
    }

    createEffectLine(p1, p2, color) {
        const geo = new THREE.BufferGeometry().setFromPoints([p1.clone(), p2.clone()]);
        const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.8 });
        const line = new THREE.Line(geo, mat);
        this.add(line);
        setTimeout(() => { this.remove(line); geo.dispose(); mat.dispose(); }, 200);
    }
}
