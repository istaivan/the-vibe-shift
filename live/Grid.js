import * as THREE from 'three';
import { CONFIG } from './Config.js';
import { Shard } from './Shard.js';

export class Grid extends THREE.Group {
    constructor() {
        super();
        this.cols = CONFIG.GRID.COLS;
        this.rows = CONFIG.GRID.ROWS;
        this.tileSize = CONFIG.GRID.TILE_SIZE;
        this.data = Array.from({ length: this.cols }, () => []);
        this.busy = false;

        // Visual background plane
        const gridGeometry = new THREE.PlaneGeometry(this.cols * this.tileSize, this.rows * this.tileSize);
        const gridMaterial = new THREE.MeshBasicMaterial({
            color: 0x00ffff,
            transparent: true,
            opacity: 0.1,
            side: THREE.DoubleSide
        });
        this.gridPlane = new THREE.Mesh(gridGeometry, gridMaterial);
        this.gridPlane.position.set(0, (this.rows / 2) * this.tileSize, -0.1);
        this.add(this.gridPlane);

        // Grid lines
        const lineGeo = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, this.rows * this.tileSize, 0)
        ]);
        for (let i = 0; i <= this.cols; i++) {
            const line = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0x00ffff, transparent: true, opacity: 0.5 }));
            line.position.set((-this.cols / 2 + i) * this.tileSize, 0, 0);
            this.add(line);
        }
    }

    addShard(shard, col) {
        if (this.data[col].length < this.rows) {
            this.data[col].push(shard);
            this.add(shard);
            this.updateShardPositions();
            return true;
        }
        return false;
    }

    updateShardPositions() {
        for (let x = 0; x < this.cols; x++) {
            for (let y = 0; y < this.data[x].length; y++) {
                const s = this.data[x][y];
                const targetY = (y + 0.5) * this.tileSize;
                const targetX = (x - this.cols / 2 + 0.5) * this.tileSize;
                s.position.set(targetX, targetY, 0);
            }
        }

        // Update grid plane color based on fill level (danger indicator)
        const fill = this.getTotalTiles() / CONFIG.MAX_TILES;
        if (fill >= 0.8) {
            this.gridPlane.material.color.set(0xff0000);
            this.gridPlane.material.opacity = 0.15 + Math.sin(Date.now() * 0.005) * 0.05;
        } else if (fill >= 0.6) {
            this.gridPlane.material.color.set(0xff8800);
            this.gridPlane.material.opacity = 0.12;
        } else {
            this.gridPlane.material.color.set(0x00ffff);
            this.gridPlane.material.opacity = 0.1;
        }
    }

    // Returns { cleared, info, hasGolden }
    checkMatches(onMatch) {
        const toClear = new Set();
        const comboInfo = [];

        const isMatch = (s1, s2, s3) => {
            if (!s1 || !s2 || !s3) return false;
            if (s1.modifier === 'NULL' || s2.modifier === 'NULL' || s3.modifier === 'NULL') return false;

            // QUOTE shards are wildcards — they match any type
            const nonWild = [s1, s2, s3].filter(s => s.modifier !== 'PHANTOM' && !s.isWildcard);
            if (nonWild.length === 0) return true;
            const firstType = nonWild[0].shardType;
            return nonWild.every(s => s.shardType === firstType);
        };

        const findLines = (dx, dy, typeName) => {
            for (let x = 0; x < this.cols; x++) {
                for (let y = 0; y < this.rows; y++) {
                    let chain = [];
                    let curX = x, curY = y;
                    while (curX >= 0 && curX < this.cols && curY >= 0 && curY < this.rows) {
                        const s = this.data[curX][curY];
                        if (!s) break;
                        if (chain.length > 0) {
                            if (!isMatch(chain[0], chain[chain.length - 1], s)) break;
                        }
                        chain.push(s);
                        curX += dx;
                        curY += dy;
                    }
                    if (chain.length >= 3) {
                        const hasGolden = chain.some(s => s.modifier === 'GOLDEN');
                        chain.forEach(s => toClear.add(s));
                        comboInfo.push({
                            type: typeName,
                            count: chain.length,
                            hasGolden,
                            pos: chain[Math.floor(chain.length / 2)].position.clone()
                        });
                    }
                }
            }
        };

        findLines(1, 0, 'Horizontal');
        findLines(0, 1, 'Vertical');
        findLines(1, 1, 'Diagonal');
        findLines(1, -1, 'Diagonal');

        if (toClear.size > 0) {
            let hasGoldenOverall = false;
            toClear.forEach(shard => {
                if (shard.modifier === 'GOLDEN') hasGoldenOverall = true;
                if (onMatch) onMatch(shard);
                this.removeShardFromData(shard);
                this.remove(shard);
            });
            this.applyGravity();
            const recursiveResult = this.checkMatches(onMatch);
            return {
                cleared: toClear.size,
                info: comboInfo.concat(recursiveResult.info || []),
                hasGolden: hasGoldenOverall || recursiveResult.hasGolden
            };
        }
        return { cleared: 0, info: [], hasGolden: false };
    }

    explode(shard) {
        let targetX = -1, targetY = -1;
        for (let x = 0; x < this.cols; x++) {
            const y = this.data[x].indexOf(shard);
            if (y !== -1) { targetX = x; targetY = y; break; }
        }
        if (targetX !== -1) {
            this.clearRow(targetY);
            this.clearColumn(targetX);
        }
    }

    getTotalTiles() {
        return this.data.reduce((sum, col) => sum + col.length, 0);
    }

    clearColumn(col) {
        if (col >= 0 && col < this.cols) {
            this.data[col].forEach(s => this.remove(s));
            this.data[col] = [];
            this.updateShardPositions();
        }
    }

    clearRow(row) {
        for (let x = 0; x < this.cols; x++) {
            if (this.data[x][row]) {
                const s = this.data[x].splice(row, 1)[0];
                this.remove(s);
            }
        }
        this.updateShardPositions();
    }

    clearAll() {
        for (let x = 0; x < this.cols; x++) {
            this.data[x].forEach(s => this.remove(s));
            this.data[x] = [];
        }
        this.updateShardPositions();
    }

    removeShardFromData(shard) {
        for (let x = 0; x < this.cols; x++) {
            this.data[x] = this.data[x].filter(s => s !== shard);
        }
    }

    applyGravity() {
        this.updateShardPositions();
    }

    getShardAt(x, y) {
        if (x < 0 || x >= this.cols || y < 0 || y >= this.rows) return null;
        return this.data[x][y] || null;
    }

    clearAllOfType(type) {
        let cleared = 0;
        for (let x = 0; x < this.cols; x++) {
            for (let y = this.data[x].length - 1; y >= 0; y--) {
                if (this.data[x][y].shardType === type) {
                    const s = this.data[x].splice(y, 1)[0];
                    this.remove(s);
                    cleared++;
                }
            }
        }
        this.updateShardPositions();
        return cleared;
    }

    removeOneOfType(type) {
        for (let y = this.rows - 1; y >= 0; y--) {
            for (let x = 0; x < this.cols; x++) {
                const s = this.data[x][y];
                if (s && s.shardType === type) {
                    this.data[x].splice(y, 1);
                    this.remove(s);
                    this.updateShardPositions();
                    return true;
                }
            }
        }
        return false;
    }

    mutateOneToType(type) {
        if (this.getTotalTiles() === 0) return;
        const x = Math.floor(Math.random() * this.cols);
        if (this.data[x].length === 0) return;
        const y = Math.floor(Math.random() * this.data[x].length);

        const oldShard = this.data[x][y];
        const newShard = new Shard(type);
        newShard.position.copy(oldShard.position);

        this.remove(oldShard);
        this.add(newShard);
        this.data[x][y] = newShard;

        this.checkMatches();
    }

    swapRandom() {
        if (this.getTotalTiles() < 2) return;
        const x1 = Math.floor(Math.random() * this.cols);
        const x2 = Math.floor(Math.random() * this.cols);
        if (this.data[x1].length === 0 || this.data[x2].length === 0) return;

        const y1 = Math.floor(Math.random() * this.data[x1].length);
        const y2 = Math.floor(Math.random() * this.data[x2].length);

        const s1 = this.data[x1][y1];
        const s2 = this.data[x2][y2];

        this.data[x1][y1] = s2;
        this.data[x2][y2] = s1;

        this.updateShardPositions();
        this.checkMatches();
    }

    swap(x1, y1, x2, y2) {
        const s1 = this.data[x1][y1];
        const s2 = this.data[x2][y2];
        if (!s1 || !s2) return;
        this.data[x1][y1] = s2;
        this.data[x2][y2] = s1;
        this.updateShardPositions();
        this.checkMatches();
    }

    // Shift entire column up by one (top shard wraps to bottom)
    rotateColumn(col) {
        if (!this.data[col] || this.data[col].length < 2) return;
        const top = this.data[col].pop();
        this.data[col].unshift(top);
        this.updateShardPositions();
    }

    // Mirror the grid left-right (each column's order inverted)
    mirrorHorizontal() {
        this.data.reverse();
        this.updateShardPositions();
    }

    // Promote all shards' modifiers one tier (NULL→NORMAL, NORMAL→GOLDEN, etc.)
    promoteModifiers() {
        const ladder = ['NULL','NORMAL','PHANTOM','CORRUPTED','MIRRORED','FROZEN','OVERCLOCKED','DOCTRINE','GOLDEN','BLESSED'];
        for (let x = 0; x < this.cols; x++) {
            for (let y = 0; y < this.data[x].length; y++) {
                const s = this.data[x][y];
                const idx = ladder.indexOf(s.modifier);
                if (idx >= 0 && idx < ladder.length - 1) {
                    s.modifier = ladder[idx + 1];
                    // Recolour tint
                    const tints = {NULL:0x444444,NORMAL:0xffffff,PHANTOM:0x00ffff,CORRUPTED:0xff6600,MIRRORED:0x88aaff,FROZEN:0x88eeff,OVERCLOCKED:0xffffff,DOCTRINE:0xff00ff,GOLDEN:0xffff00,BLESSED:0x88ff88};
                    const t = tints[s.modifier] || 0xffffff;
                    if (s.mesh && s.mesh.material) s.mesh.material.color.setHex(t);
                }
            }
        }
    }
}
