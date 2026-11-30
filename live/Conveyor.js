import * as THREE from 'three';
import { pickModifier } from './LatentDoctrine.js';
import { Shard } from './Shard.js';
import { CONFIG } from './Config.js';

// How far in Z before end-of-belt a shard becomes catchable.
// Positive = catchable earlier. We set this generously so the player gets fair warning.
const CATCH_ZONE_Z = -3.8;  // WIDER catch window: shard catchable earlier for better readability
export { CATCH_ZONE_Z };

export class Conveyor extends THREE.Group {
    constructor() {
        super();
        this.shards = [];
        this.spawnTimer = 0;
        this.spawnRate = CONFIG.CONVEYOR.SPAWN_RATE;
        this.speed = CONFIG.CONVEYOR.SPEED;

        const beltWidth = CONFIG.GRID.TILE_SIZE * 5 + 0.5;

        // Belt surface
        const beltGeometry = new THREE.PlaneGeometry(beltWidth, CONFIG.CONVEYOR.LENGTH);
        const beltMaterial = new THREE.MeshStandardMaterial({
            color: 0x111111, roughness: 0.1, metalness: 0.8, side: THREE.DoubleSide
        });
        this.belt = new THREE.Mesh(beltGeometry, beltMaterial);
        this.belt.rotation.x = -Math.PI / 2;
        this.belt.position.z = -CONFIG.CONVEYOR.LENGTH / 2;
        this.add(this.belt);

        // Side rails
        const sideGeo = new THREE.BoxGeometry(0.1, 0.4, CONFIG.CONVEYOR.LENGTH);
        const sideMat = new THREE.MeshBasicMaterial({ color: 0x00ffff });
        const leftSide = new THREE.Mesh(sideGeo, sideMat);
        leftSide.position.set(-beltWidth / 2, 0.2, -CONFIG.CONVEYOR.LENGTH / 2);
        const rightSide = new THREE.Mesh(sideGeo, sideMat);
        rightSide.position.set(beltWidth / 2, 0.2, -CONFIG.CONVEYOR.LENGTH / 2);
        this.add(leftSide, rightSide);

        // Lane guide lines — faint column separators
        const guideMat = new THREE.LineBasicMaterial({ color: 0x00ffff, transparent: true, opacity: 0.15 });
        for (let i = 0; i <= CONFIG.GRID.COLS; i++) {
            const gridX = (i - CONFIG.GRID.COLS / 2) * CONFIG.GRID.TILE_SIZE;
            const pts = [
                new THREE.Vector3(gridX, 0.32, -CONFIG.CONVEYOR.LENGTH),
                new THREE.Vector3(gridX, 0.32, 1.5)
            ];
            const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), guideMat);
            this.add(line);
        }

        // Column number labels at the near end
        for (let i = 0; i < CONFIG.GRID.COLS; i++) {
            const gridX = (i - CONFIG.GRID.COLS / 2 + 0.5) * CONFIG.GRID.TILE_SIZE;
            const canvas = document.createElement('canvas');
            canvas.width = 64; canvas.height = 64;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = 'rgba(0,255,255,0.45)';
            ctx.font = 'bold 36px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(i + 1, 32, 44);
            const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true }));
            sprite.position.set(gridX, 0.7, 1.0);
            sprite.scale.set(0.85, 0.85, 1);
            this.add(sprite);
        }

        // ─── CATCH ZONE: The most important UX element ─────────────────────────
        // A bright glowing bar at CATCH_ZONE_Z that reads "CATCH HERE"
        // so the player knows exactly when a shard is catchable.
        this._buildCatchZone(beltWidth);
    }

    _buildCatchZone(beltWidth) {
        // Solid glowing bar across the full width
        const barGeo = new THREE.BoxGeometry(beltWidth, 0.18, 0.08);
        const barMat = new THREE.MeshBasicMaterial({ color: 0x00ff88, transparent: true, opacity: 0.85 });
        this.catchBar = new THREE.Mesh(barGeo, barMat);
        this.catchBar.position.set(0, 0.42, CATCH_ZONE_Z);
        this.add(this.catchBar);

        // Secondary glow halo around the bar
        const glowGeo = new THREE.BoxGeometry(beltWidth + 0.4, 0.55, 0.04);
        const glowMat = new THREE.MeshBasicMaterial({ color: 0x00ff88, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending });
        this.catchBarGlow = new THREE.Mesh(glowGeo, glowMat);
        this.catchBarGlow.position.set(0, 0.42, CATCH_ZONE_Z - 0.01);
        this.add(this.catchBarGlow);

        // "CATCH" label floating above the bar
        const canvas = document.createElement('canvas');
        canvas.width = 512; canvas.height = 96;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = 'rgba(0,255,136,0.9)';
        ctx.font = 'bold 52px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('▼ CATCH ZONE ▼', 256, 68);
        const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true }));
        sprite.position.set(0, 1.2, CATCH_ZONE_Z);
        sprite.scale.set(5.5, 1.0, 1);
        this.catchLabel = sprite;
        this.add(sprite);

        // Arrow pointers per column
        this._catchArrows = [];
        for (let i = 0; i < CONFIG.GRID.COLS; i++) {
            const gridX = (i - CONFIG.GRID.COLS / 2 + 0.5) * CONFIG.GRID.TILE_SIZE;
            const arrowCanvas = document.createElement('canvas');
            arrowCanvas.width = 64; arrowCanvas.height = 64;
            const ac = arrowCanvas.getContext('2d');
            ac.fillStyle = 'rgba(0,255,136,0.0)'; // start invisible, lit when shard in column
            ac.font = 'bold 48px monospace';
            ac.textAlign = 'center';
            ac.fillText('▼', 32, 50);
            const arrowTex = new THREE.CanvasTexture(arrowCanvas);
            const arrowSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: arrowTex, transparent: true }));
            arrowSprite.position.set(gridX, 0.9, CATCH_ZONE_Z + 0.1);
            arrowSprite.scale.set(0.7, 0.7, 1);
            arrowSprite._col = i;
            arrowSprite._canvas = arrowCanvas;
            arrowSprite._ctx = ac;
            arrowSprite._tex = arrowTex;
            this._catchArrows.push(arrowSprite);
            this.add(arrowSprite);
        }
    }

    // Per-shard X-position shadow indicator — a bright dot on the catch bar
    // that tracks each shard's X as it approaches, so the player knows exactly
    // where to position the paddle BEFORE the shard is catchable
    _updateShadow(x, active) {
        if (!this._shadowIndicator) {
            const shadowGeo = new THREE.SphereGeometry(0.22, 8, 8);
            const shadowMat = new THREE.MeshBasicMaterial({
                color: 0xffffff, transparent: true, opacity: 0,
                blending: THREE.AdditiveBlending
            });
            this._shadowIndicator = new THREE.Mesh(shadowGeo, shadowMat);
            this._shadowIndicator.position.y = 0.55;
            this._shadowIndicator.position.z = CATCH_ZONE_Z;
            this.add(this._shadowIndicator);
        }
        this._shadowIndicator.position.x = x;
        this._shadowIndicator.material.opacity = active ? 0.75 : 0;
    }

    // Redraw a per-column catch arrow with given color/opacity
    _setArrow(col, color, opacity) {
        const arrow = this._catchArrows[col];
        if (!arrow) return;
        const ac = arrow._ctx;
        ac.clearRect(0, 0, 64, 64);
        ac.fillStyle = color;
        ac.globalAlpha = opacity;
        ac.font = 'bold 48px monospace';
        ac.textAlign = 'center';
        ac.fillText('▼', 32, 50);
        arrow._tex.needsUpdate = true;
    }

    update(delta, time) {
        this.spawnTimer += delta * 1000;
        if (this.spawnTimer > this.spawnRate) {
            this.spawnTimer = 0;
            this.spawnShard();
        }

        // Pulse the catch bar
        const pulse = 0.65 + Math.sin(time * 8) * 0.2;
        if (this.catchBar) this.catchBar.material.opacity = pulse;
        if (this.catchBarGlow) this.catchBarGlow.material.opacity = pulse * 0.22;
        if (this.catchLabel) this.catchLabel.material.opacity = 0.55 + Math.sin(time * 4) * 0.2;

        // Clear all arrows first
        for (let i = 0; i < CONFIG.GRID.COLS; i++) this._setArrow(i, 'rgba(0,255,136,0)', 0);

        // Find the nearest shard and show its X-position shadow on the catch bar
        let nearestShard = null, nearestDist = Infinity;
        for (const s of this.shards) {
            const dist = CATCH_ZONE_Z - s.position.z; // negative when shard has passed zone
            if (dist < 6 && dist > -2) { // within 6 units of catch zone
                if (Math.abs(dist) < nearestDist) { nearestDist = Math.abs(dist); nearestShard = s; }
            }
        }
        if (nearestShard) {
            this._updateShadow(nearestShard.position.x, true);
        } else {
            this._updateShadow(0, false);
        }

        for (let i = this.shards.length - 1; i >= 0; i--) {
            const s = this.shards[i];
            s.position.z += this.speed;
            s.update(time);
            s.position.y = 0.4 + Math.sin(time * 3 + s.position.z) * 0.08;
            s.rotation.y = Math.sin(time * 2);

            // Determine how close to the catch zone the shard is
            const distToCatch = s.position.z - CATCH_ZONE_Z;
            // distToCatch < 0 = approaching; distToCatch >= 0 = in/past catch zone

            if (s.position.z >= CATCH_ZONE_Z) {
                // IN THE CATCH ZONE — flash bright green/white, scale up slightly for visibility
                s.scale.setScalar(1.0 + Math.sin(time * 20) * 0.12);

                // Bright white-green flash on the shard material
                if (s.children[0]?.material) {
                    s.children[0].material.emissiveIntensity = 3.5 + Math.sin(time * 20) * 1.5;
                    s.children[0].material.emissive?.set(0x00ff88);
                }

                // Light up the column arrow for this shard's column
                const col = Math.round((s.position.x / CONFIG.GRID.TILE_SIZE) + CONFIG.GRID.COLS / 2 - 0.5);
                if (col >= 0 && col < CONFIG.GRID.COLS) {
                    this._setArrow(col, 'rgba(0,255,136,1.0)', 1.0);
                }
            } else {
                // APPROACHING — fade in highlight as shard nears catch zone
                const approachDist = -distToCatch; // positive, how far before catch zone
                if (approachDist < 3.0) {
                    const approachFrac = 1.0 - approachDist / 3.0; // 0→1 as shard approaches
                    s.scale.setScalar(0.85 + approachFrac * 0.15);
                    if (s.children[0]?.material) {
                        s.children[0].material.emissiveIntensity = 1 + approachFrac * 2;
                    }
                    // Dim arrow to warn player it's coming
                    const col = Math.round((s.position.x / CONFIG.GRID.TILE_SIZE) + CONFIG.GRID.COLS / 2 - 0.5);
                    if (col >= 0 && col < CONFIG.GRID.COLS) {
                        this._setArrow(col, `rgba(255,200,0,${approachFrac * 0.7})`, approachFrac * 0.7);
                    }
                } else {
                    s.scale.setScalar(0.85);
                    if (s.children[0]?.material) {
                        s.children[0].material.emissiveIntensity = 1;
                    }
                }
            }
        }
    }

    spawnShard() {
        const shard = (function(){ try { const g = window.__VIBE_GAME; const flags = g ? { latentBloom:g._latentBloom, mirrorBelt:g._mirrorBelt, doctrineRain:g._doctrineRain, goldenWave:g._goldenWave } : {}; const LD = window.LATENT_DOCTRINE; const fm = (LD && LD.pickModifier) ? LD.pickModifier(flags) : null; if (fm) window.__VIBE_FORCE_MOD = fm; } catch(e){} return new Shard(); })();
        const col = Math.floor(Math.random() * CONFIG.GRID.COLS);
        const gridX = (col - CONFIG.GRID.COLS / 2 + 0.5) * CONFIG.GRID.TILE_SIZE;
        shard.position.set(gridX, 0.4, -CONFIG.CONVEYOR.LENGTH);
        shard.scale.setScalar(0.85);
        this.shards.push(shard);
        this.add(shard);
    }

    removeShard(shard) {
        // Restore emissive to normal so recycled objects don't stay green
        if (shard.children[0]?.material) {
            shard.children[0].material.emissiveIntensity = 1;
        }
        this.shards = this.shards.filter(s => s !== shard);
        this.remove(shard);
    }
}
