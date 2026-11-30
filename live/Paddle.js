import * as THREE from 'three';
import { CONFIG } from './Config.js';

export class Paddle extends THREE.Group {
    constructor() {
        super();
        this.capacity = 3; // Base capacity; badge perks modify this at runtime
        this.caughtShards = [];
        this.position.y = 0;
        this.position.z = 0;

        // Paddle is wider and taller so it's impossible to miss visually at catch zone
        const geometry = new THREE.BoxGeometry(CONFIG.GRID.TILE_SIZE * 1.4, 0.35, 0.35);
        const material = new THREE.MeshStandardMaterial({
            color: CONFIG.COLORS.GHOST_NEON,
            emissive: CONFIG.COLORS.GHOST_NEON,
            emissiveIntensity: 2,
            transparent: true,
            opacity: 0.8
        });
        this.mesh = new THREE.Mesh(geometry, material);
        this.add(this.mesh);

        this.light = new THREE.PointLight(CONFIG.COLORS.GHOST_NEON, 2.5, 7);
        this.light.position.y = 0.5;
        this.add(this.light);

        // Bold "catch edge" — a contrasting neon strip along the top face
        // so the player can read exactly which column the paddle occupies
        const edgeGeo = new THREE.BoxGeometry(CONFIG.GRID.TILE_SIZE * 1.4, 0.06, 0.06);
        const edgeMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1.0 });
        this.catchEdge = new THREE.Mesh(edgeGeo, edgeMat);
        this.catchEdge.position.set(0, 0.2, 0);
        this.add(this.catchEdge);

        // Bright neon column indicators — two vertical "ears" at each end
        for (let side = -1; side <= 1; side += 2) {
            const earGeo = new THREE.BoxGeometry(0.12, 0.7, 0.12);
            const earMat = new THREE.MeshBasicMaterial({ color: 0x00ff88, transparent: true, opacity: 0.9 });
            const ear = new THREE.Mesh(earGeo, earMat);
            ear.position.set(side * CONFIG.GRID.TILE_SIZE * 0.72, 0.4, 0);
            this.add(ear);
        }
    }

    rotateStack() {
        if (this.caughtShards.length > 1) {
            const top = this.caughtShards.pop();
            this.caughtShards.unshift(top);
            this.updateShardPositions();
        }
    }

    // Side-by-side layout so player can clearly read the stack
    updateShardPositions() {
        const count = this.caughtShards.length;
        const spacing = CONFIG.GRID.TILE_SIZE * 0.6;
        const totalWidth = (count - 1) * spacing;
        this.caughtShards.forEach((shard, i) => {
            const x = -totalWidth / 2 + i * spacing;
            shard.position.set(x, 0.9, 0);
            shard.scale.setScalar(0.55); // Slightly smaller so they don't overlap
        });
    }

    catch(shard) {
        if (this.caughtShards.length < this.capacity) {
            this.caughtShards.push(shard);
            this.add(shard);
            this.updateShardPositions();
            return true;
        }
        return false;
    }

    drop() {
        if (this.caughtShards.length > 0) {
            const shard = this.caughtShards.pop();
            this.remove(shard);
            // Restore scale when ejected
            shard.scale.setScalar(1);
            return shard;
        }
        return null;
    }

    update(time, badge = 'NONE') {
        this.mesh.material.opacity = 0.6 + Math.sin(time * 15) * 0.2;

        // Apply badge perks to capacity
        const perks = CONFIG.BADGE_PERKS[badge];
        this.capacity = perks ? perks.catchCapacity : 3;

        // Cosmetic + mechanical badge effects
        if (badge === 'VERIFIED') {
            this.mesh.material.color.set(0x1d9bf0);
            this.mesh.material.emissive.set(0x1d9bf0);
            this.light.color.set(0x1d9bf0);
            this.mesh.scale.x = 1.0;
            this.mesh.scale.y = 1.0;
        } else if (badge === 'OFFICIAL') {
            this.mesh.material.color.set(0xffb000);
            this.mesh.material.emissive.set(0xffb000);
            this.light.color.set(0xffb000);
            this.mesh.scale.y = 1.2;
            this.mesh.scale.x = 1.0;
        } else if (badge === 'GOVERNMENT') {
            this.mesh.material.color.set(0x829aab);
            this.mesh.material.emissive.set(0x829aab);
            this.light.color.set(0x829aab);
            this.mesh.scale.x = 1.2;
            this.mesh.scale.y = 1.0;
        } else if (badge === 'OMEGA') {
            this.mesh.material.color.set(0xff00ff);
            this.mesh.material.emissive.set(0xff00ff);
            this.light.color.set(0xff00ff);
            this.mesh.scale.x = 1.15;
            this.mesh.rotation.x = Math.sin(time * 5) * 0.2;
        } else {
            // Reset to defaults
            this.mesh.material.color.set(CONFIG.COLORS.GHOST_NEON);
            this.mesh.material.emissive.set(CONFIG.COLORS.GHOST_NEON);
            this.light.color.set(CONFIG.COLORS.GHOST_NEON);
            this.mesh.scale.x = 1.0;
            this.mesh.scale.y = 1.0;
        }
    }
}
