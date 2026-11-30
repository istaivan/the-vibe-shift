import * as THREE from 'three';
import { CONFIG } from './Config.js';
import { SPRITES } from './SpriteLibrary.js';

const SHARD_TYPES = ['RED', 'BLUE', 'GREEN', 'PURPLE', 'QUOTE1', 'QUOTE2'];
const TEXTURES = {};
const LOADER = new THREE.TextureLoader();

export function preloadTextures() {
    SHARD_TYPES.forEach(type => {
        TEXTURES[type] = LOADER.load(CONFIG.ASSETS[type]);
    });
    TEXTURES['CARD_ACE'] = LOADER.load(CONFIG.ASSETS.CARD_ACE);
}

export class Shard extends THREE.Group {
    constructor(type) {
        super();
        this.shardType = type || SHARD_TYPES[Math.floor(Math.random() * SHARD_TYPES.length)];

        // Random Modifier — 14 types (v3.00 FLAGSHIP +4)
        this.modifier = 'NORMAL';
        // Optional doctrine force from LatentDoctrine / game flags
        if (typeof window !== 'undefined' && window.__VIBE_FORCE_MOD) {
            this.modifier = window.__VIBE_FORCE_MOD;
            window.__VIBE_FORCE_MOD = null;
        } else {
        const rand = Math.random();
        if      (rand < 0.04) this.modifier = 'VOLATILE';    // penalty ×2 on miss
        else if (rand < 0.08) this.modifier = 'PHANTOM';     // pulses transparent
        else if (rand < 0.12) this.modifier = 'GOLDEN';      // score multiplier
        else if (rand < 0.14) this.modifier = 'DOCTRINE';    // wildcard, magenta
        else if (rand < 0.17) this.modifier = 'NULL';        // grey, safe to miss
        else if (rand < 0.20) this.modifier = 'CORRUPTED';   // corrupts grid cell on catch
        else if (rand < 0.22) this.modifier = 'MIRRORED';    // reverses on belt
        else if (rand < 0.24) this.modifier = 'OVERCLOCKED'; // fast, double score
        else if (rand < 0.26) this.modifier = 'FROZEN';      // slows conveyor
        else if (rand < 0.28) this.modifier = 'BLESSED';     // +1 life on catch
        else if (rand < 0.30) this.modifier = 'ENTANGLED';   // v3 pair bonus
        else if (rand < 0.32) this.modifier = 'ECHO';        // v3 ghost twin
        else if (rand < 0.335) this.modifier = 'KARMA';      // v3 miss refund
        else if (rand < 0.355) this.modifier = 'GLITCH';     // v3 type flicker
        }

        // QUOTE shards act as wildcards in matching
        this.isQuoteShard = this.shardType.startsWith('QUOTE');
        this.isWildcard = this.isQuoteShard;

        const isQuote = this.isQuoteShard;
        const geometry = isQuote
            ? new THREE.PlaneGeometry(1.8, 0.5)
            : new THREE.PlaneGeometry(1.8, 1.8);

        let tint = 0xffffff;
        if (this.modifier === 'VOLATILE')    tint = 0xff3300;
        if (this.modifier === 'GOLDEN')      tint = 0xffff00;
        if (this.modifier === 'PHANTOM')     tint = 0x00ffff;
        if (this.modifier === 'NULL')        tint = 0x444444;
        if (this.modifier === 'DOCTRINE')    tint = 0xff00ff;
        if (this.modifier === 'CORRUPTED')   tint = 0xff6600;
        if (this.modifier === 'MIRRORED')    tint = 0x88aaff;
        if (this.modifier === 'OVERCLOCKED') tint = 0xffffff; // blazing white
        if (this.modifier === 'FROZEN')      tint = 0x88eeff;
        if (this.modifier === 'BLESSED')     tint = 0x88ff88;
        if (this.modifier === 'ENTANGLED')   tint = 0xaa66ff;
        if (this.modifier === 'ECHO')        tint = 0x66ffcc;
        if (this.modifier === 'KARMA')       tint = 0xffdd66;
        if (this.modifier === 'GLITCH')      tint = 0xff00aa;

        this.tintColor = tint;

        const material = new THREE.MeshBasicMaterial({
            map: TEXTURES[this.shardType],
            transparent: true,
            side: THREE.DoubleSide,
            color: tint
        });

        this.mesh = new THREE.Mesh(geometry, material);
        this.add(this.mesh);

        // Glow
        const glowMaterial = new THREE.MeshBasicMaterial({
            map: TEXTURES[this.shardType],
            transparent: true,
            opacity: 0.3,
            blending: THREE.AdditiveBlending,
            color: tint
        });
        this.glow = new THREE.Mesh(geometry, glowMaterial);
        this.glow.scale.set(1.1, 1.1, 1);
        this.add(this.glow);

        // Modifier ring
        if (this.modifier !== 'NORMAL') {
            const modGeo = new THREE.RingGeometry(0.9, 1.0, 16);
            const modMat = new THREE.MeshBasicMaterial({ color: tint, transparent: true, opacity: 0.5 });
            this.modRing = new THREE.LineSegments(new THREE.EdgesGeometry(modGeo), modMat);
            this.add(this.modRing);

            // Overlay a procedural modifier glyph sprite above the shard
            if (SPRITES._built) {
                const glyphTex = SPRITES.modGlyph(this.modifier, Math.floor(Math.random() * 6));
                if (glyphTex) {
                    const glyphMat = new THREE.SpriteMaterial({ map: glyphTex, transparent: true, blending: THREE.AdditiveBlending });
                    this.modGlyphSprite = new THREE.Sprite(glyphMat);
                    this.modGlyphSprite.scale.set(0.9, 0.9, 1);
                    this.modGlyphSprite.position.set(0, 0, 0.05);
                    this.add(this.modGlyphSprite);
                }
            }
        }

        // Bounce counter for marble reclamation (3-bounce system)
        this.bounceCount = 0;
        this.isMarble = false;
    }

    update(time) {
        // GOLDEN and OVERCLOCKED pulse faster to signal their value
        const pulseSpeed = (this.modifier === 'GOLDEN' || this.modifier === 'OVERCLOCKED') ? 20 : 10;
        // PHANTOM fades in and out — tricky to catch
        if (this.modifier === 'PHANTOM') {
            this.mesh.material.opacity = 0.35 + Math.abs(Math.sin(time * 3.5)) * 0.65;
        }
        // OVERCLOCKED blazes white-hot
        if (this.modifier === 'OVERCLOCKED') {
            const flare = Math.abs(Math.sin(time * 25));
            this.mesh.material.color.setRGB(1, 0.8 + flare * 0.2, flare * 0.5);
        }
        // FROZEN pulses icy blue
        if (this.modifier === 'FROZEN') {
            const ice = 0.5 + Math.sin(time * 4) * 0.3;
            this.mesh.material.color.setRGB(ice * 0.5, ice * 0.9, 1);
        }
        // BLESSED has gentle gold-green shimmer
        if (this.modifier === 'BLESSED') {
            const bl = 0.7 + Math.sin(time * 6) * 0.3;
            this.mesh.material.color.setRGB(bl * 0.5, 1, bl * 0.5);
        }
        // CORRUPTED flickers orange-red
        if (this.modifier === 'CORRUPTED') {
            const cr = Math.random() > 0.9 ? 1 : 0;
            this.glow.material.opacity = 0.15 + cr * 0.35;
        }
        this.glow.material.opacity = this.glow.material.opacity || (0.2 + Math.sin(time * pulseSpeed) * 0.15);

        if (this.modRing) {
            this.modRing.rotation.z += this.modifier === 'GOLDEN' ? 0.08 : 0.05;
            this.modRing.scale.setScalar(1 + Math.sin(time * 5) * 0.1);
        }

        // Marble reclamation: glow brightens with each bounce
        if (this.isMarble && this.bounceCount > 0) {
            const bounceGlow = this.bounceCount / 3;
            this.mesh.material.color.setRGB(
                1,
                1 - bounceGlow * 0.5,
                bounceGlow
            );
            this.glow.material.opacity = 0.3 + bounceGlow * 0.5;
        }

        if (this.velocity) {
            this.mesh.rotation.z += (this.velocity.x * 0.5) + (this.velocity.y * 0.1);
        }
    }
}
