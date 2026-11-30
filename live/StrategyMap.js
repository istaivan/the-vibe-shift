import * as THREE from 'three';
import { CONFIG } from './Config.js';
import { TPOT_CODE_LOGS } from './TpotLore.js';

export class StrategyMap extends THREE.Group {
    constructor() {
        super();
        this.nodes = [];
        this.heroes = [];
        this.totalGhostCount = 0;
        
        const loader = new THREE.TextureLoader();
        const planetTexture = loader.load('https://rosebud.ai/assets/hyperstition_planet_map.png.webp?9fc2');
        const cloudTexture = loader.load('https://rosebud.ai/assets/data_clouds_map.png.webp?G7v9');
        
        // 1. Base Planet (Naturalistic)
        const sphereGeo = new THREE.SphereGeometry(4, 64, 64);
        const planetMat = new THREE.MeshStandardMaterial({ 
            map: planetTexture,
            roughness: 0.8,
            metalness: 0.2,
            emissive: new THREE.Color(0x111122),
            emissiveIntensity: 0.2
        });
        this.baseGlobe = new THREE.Mesh(sphereGeo, planetMat);
        this.add(this.baseGlobe);

        // 2. Vector Shell (Never Say Never Again style)
        const vectorGeo = new THREE.SphereGeometry(4.02, 32, 24);
        const wireframe = new THREE.WireframeGeometry(vectorGeo);
        const vectorMat = new THREE.LineBasicMaterial({ 
            color: 0x00ffff, 
            transparent: true, 
            opacity: 0.15,
            blending: THREE.AdditiveBlending 
        });
        this.vectorShell = new THREE.LineSegments(wireframe, vectorMat);
        this.add(this.vectorShell);

        // 3. Cloud Layer
        const cloudGeo = new THREE.SphereGeometry(4.15, 64, 64);
        const cloudMat = new THREE.MeshStandardMaterial({
            alphaMap: cloudTexture,
            transparent: true,
            blending: THREE.AdditiveBlending,
            opacity: 0.4,
            side: THREE.DoubleSide
        });
        this.clouds = new THREE.Mesh(cloudGeo, cloudMat);
        this.add(this.clouds);

        // 4. Atmosphere Glow
        const atmosphereGeo = new THREE.SphereGeometry(4.4, 32, 32);
        const atmosphereMat = new THREE.ShaderMaterial({
            uniforms: {
                glowColor: { value: new THREE.Color(0x00ccff) },
                viewVector: { value: new THREE.Vector3() }
            },
            vertexShader: `
                uniform vec3 viewVector;
                varying float intensity;
                void main() {
                    vec3 vNormal = normalize( normalMatrix * normal );
                    vec3 vNormel = normalize( normalMatrix * viewVector );
                    intensity = pow( 0.6 - dot(vNormal, vec3(0,0,1.0)), 4.0 );
                    gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
                }
            `,
            fragmentShader: `
                uniform vec3 glowColor;
                varying float intensity;
                void main() {
                    vec3 glow = glowColor * intensity;
                    gl_FragColor = vec4( glow, 1.0 );
                }
            `,
            side: THREE.BackSide,
            blending: THREE.AdditiveBlending,
            transparent: true
        });
        this.atmosphere = new THREE.Mesh(atmosphereGeo, atmosphereMat);
        this.add(this.atmosphere);
        
        this.setupMap();
        this.initHeroes();
    }

    setupMap() {
        const nodeCount = 120;
        const initialGhostRatio = 0.10; // Exactly 10% Ghost (Accel), 90% Human (Decel)
        
        for (let i = 0; i < nodeCount; i++) {
            const phi = Math.acos(-1 + (2 * i) / nodeCount);
            const theta = Math.sqrt(nodeCount * Math.PI) * phi;
            
            const pos = new THREE.Vector3().setFromSphericalCoords(4, phi, theta);
            // Ensure exactly 10% distribution by checking index
            const faction = i < (nodeCount * initialGhostRatio) ? 'GHOST' : 'HUMAN'; 
            
            // Marker: Logic Spire (Now looking like a Shard / Grid Pillar)
            const height = 0.4;
            const geo = new THREE.BoxGeometry(0.12, height, 0.12);
            const color = faction === 'GHOST' ? 0xff3333 : 0x3333ff;
            const mat = new THREE.MeshStandardMaterial({ 
                color, 
                emissive: color, 
                emissiveIntensity: 1.0,
                transparent: true,
                opacity: 0.8
            });
            const marker = new THREE.Mesh(geo, mat);
            marker.position.copy(pos.clone().multiplyScalar(1.05));
            marker.lookAt(pos.clone().multiplyScalar(2));
            
            // Territory Ring (Now looking like a Bumper/Bollard ring)
            const ringGeo = new THREE.TorusGeometry(0.18, 0.02, 8, 16);
            const ringMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.4 });
            const ring = new THREE.Mesh(ringGeo, ringMat);
            ring.position.copy(pos.clone().multiplyScalar(1.01));
            ring.lookAt(pos.clone().multiplyScalar(2));
            
            const node = {
                marker,
                ring,
                faction,
                id: i,
                pos,
                pulse: 0,
                baseEmissive: 1.0
            };
            
            this.nodes.push(node);
            this.add(marker, ring);
        }
        this.updateCounts();
    }

    initHeroes() {
        const personas = [
            // Accel Faction (Red/Aggressive/Abstract/Tech)
            { id: 'beff',      faction: 'GHOST', style: 'abstract', name: 'THE_OPTIMIZER',   color: 0xff0000, speed: 0.6 },
            { id: 'shoggoth',  faction: 'GHOST', style: 'cartoon',  name: 'THE_MASKED_ONE',  color: 0xff00ff, speed: 0.3 },
            { id: 'cyborg',    faction: 'GHOST', style: 'anime',    name: 'VECTOR_PILOT',    color: 0xff4400, speed: 0.8 },
            { id: 'accel_anon',faction: 'GHOST', style: 'abstract', name: 'ANON_POSTER',     color: 0xff8800, speed: 1.2 },
            { id: 'egregore',  faction: 'GHOST', style: 'anime',    name: 'THE_EGREGORE',    color: 0xcc00ff, speed: 0.4 },
            // Decel Faction (Blue/Defensive/Cartoon/Safety)
            { id: 'safety',    faction: 'HUMAN', style: 'abstract', name: 'SAFETY_OFFICER',  color: 0x0088ff, speed: 0.4 },
            { id: 'archivist', faction: 'HUMAN', style: 'cartoon',  name: 'THE_LIBRARIAN',   color: 0x00ffff, speed: 0.5 },
            { id: 'doomer',    faction: 'HUMAN', style: 'anime',    name: 'THE_PROPHET',     color: 0x4444ff, speed: 0.3 },
            { id: 'alignment', faction: 'HUMAN', style: 'abstract', name: 'ALIGNMENT_RESEARCHER', color: 0x00aacc, speed: 0.6 },
            { id: 'ryle',      faction: 'HUMAN', style: 'cartoon',  name: 'PROF_RYLE',       color: 0x88aaff, speed: 0.35 },
        ];

        personas.forEach((p, i) => {
            const hero = {
                ...p,
                nodeIndex: Math.floor(Math.random() * this.nodes.length),
                mesh: this.createPersonaMesh(p),
                targetNodeIndex: null,
                moveProgress: 0,
                oscillation: Math.random() * Math.PI * 2
            };
            hero.mesh.position.copy(this.nodes[hero.nodeIndex].pos).multiplyScalar(1.15);
            this.add(hero.mesh);
            this.heroes.push(hero);
        });
    }

    createPersonaMesh(persona) {
        const group = new THREE.Group();
        
        // Rasterized Sprite for the Persona Head
        const canvas = document.createElement('canvas');
        canvas.width = 32; // Low res for rasterized look
        canvas.height = 32;
        const ctx = canvas.getContext('2d');
        
        // Background
        ctx.fillStyle = persona.faction === 'GHOST' ? 'rgba(40,0,0,0.8)' : 'rgba(0,0,40,0.8)';
        ctx.fillRect(0, 0, 32, 32);
        
        // Draw the "Subtle" Persona based on style
        ctx.fillStyle = '#' + new THREE.Color(persona.color).getHexString();
        
        if (persona.style === 'abstract') {
            // Beff/Safety style: Geometric patterns
            ctx.fillRect(8, 8, 16, 16);
            ctx.clearRect(12, 12, 8, 8);
            ctx.fillRect(14, 14, 4, 4);
        } else if (persona.style === 'cartoon') {
            // Shoggoth/Archivist style: Simple rounded character
            ctx.beginPath();
            ctx.arc(16, 16, 10, 0, Math.PI * 2);
            ctx.fill();
            // Eyes
            ctx.fillStyle = 'white';
            ctx.fillRect(10, 12, 4, 4);
            ctx.fillRect(18, 12, 4, 4);
        } else if (persona.style === 'anime') {
            // Pilot/Prophet style: Stylized face/hair
            ctx.beginPath();
            ctx.moveTo(16, 6);
            ctx.lineTo(26, 26);
            ctx.lineTo(6, 26);
            ctx.closePath();
            ctx.fill();
            // Glowy eyes
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(14, 18, 2, 2);
            ctx.fillRect(18, 18, 2, 2);
        }

        const texture = new THREE.CanvasTexture(canvas);
        texture.magFilter = THREE.NearestFilter;
        texture.minFilter = THREE.NearestFilter;
        
        const spriteMat = new THREE.SpriteMaterial({ 
            map: texture, 
            transparent: true,
            opacity: 0.9
        });
        const sprite = new THREE.Sprite(spriteMat);
        sprite.scale.set(0.6, 0.6, 1);
        sprite.position.y = 0.2;
        group.add(sprite);

        // Tech Base (Energy Claw / Paddle mix)
        const coreGeo = new THREE.BoxGeometry(0.35, 0.1, 0.05);
        const coreMat = new THREE.MeshStandardMaterial({ 
            color: persona.color, 
            emissive: persona.color, 
            emissiveIntensity: 1 
        });
        const core = new THREE.Mesh(coreGeo, coreMat);
        group.add(core);
        
        // Orbitals: Void Marbles
        const marbleGeo = new THREE.SphereGeometry(0.06, 6, 6);
        const marbleMat = new THREE.MeshBasicMaterial({ color: persona.color, transparent: true, opacity: 0.6 });
        for (let i = 0; i < 2; i++) {
            const marble = new THREE.Mesh(marbleGeo, marbleMat);
            marble.position.set(Math.cos(i * Math.PI) * 0.3, 0, 0);
            group.add(marble);
        }
        
        return group;
    }

    triggerHeroBehavior(faction) {
        const factionHeroes = this.heroes.filter(h => h.faction === faction);
        if (!factionHeroes.length) return;
        const hero = factionHeroes[Math.floor(Math.random() * factionHeroes.length)];
        const roll = Math.random();

        if (roll < 0.50) {
            // Standard: advance on enemy node
            const targets = this.nodes.filter(n => n.faction !== faction);
            if (targets.length > 0) {
                const target = targets[Math.floor(Math.random() * targets.length)];
                hero.targetNodeIndex = target.id;
                hero.moveProgress = 0;
            }
        } else if (roll < 0.70) {
            // Reinforce: move to own nearest threatened node
            const own = this.nodes.filter(n => n.faction === faction);
            if (own.length > 0) {
                const target = own[Math.floor(Math.random() * own.length)];
                hero.targetNodeIndex = target.id;
                hero.moveProgress = 0;
            }
        } else if (roll < 0.85) {
            // Blitz: fast hero moves at 2× speed this trip
            const targets = this.nodes.filter(n => n.faction !== faction);
            if (targets.length > 0) {
                const target = targets[Math.floor(Math.random() * targets.length)];
                hero.targetNodeIndex = target.id;
                hero.moveProgress = 0;
                hero._blitz = true;
            }
        } else {
            // Rally: flip adjacent nodes (flip 2 at once)
            const targets = this.nodes.filter(n => n.faction !== faction);
            if (targets.length > 1) {
                for (let i = 0; i < 2; i++) {
                    const t = targets[Math.floor(Math.random() * targets.length)];
                    this.flipNode(t, faction);
                    this.spawnRipple(t.pos, faction === 'GHOST' ? 0xff00ff : 0x0088ff);
                }
                this.updateCounts();
            }
        }
    }

    triggerWarEvent(outcome) {
        // Drastically slowed down conquering speed for ~50 wave marathon
        // outcome: 1 = small combo event, 2 = wave clear, 3 = boss kill
        let targetCount = 0;
        let flipChance = 1.0;

        if (outcome === 1) { // Combo
            targetCount = 1;
            flipChance = 0.3; // 30% chance per combo
        } else if (outcome === 2) { // Wave Clear
            targetCount = 2; // Exactly 2 nodes per wave
        } else if (outcome === 3) { // Boss Kill
            targetCount = 3; // Exactly 3 nodes per boss
        }

        for (let i = 0; i < targetCount; i++) {
            if (Math.random() < flipChance) {
                const humanNodes = this.nodes.filter(n => n.faction === 'HUMAN');
                if (humanNodes.length > 0) {
                    const target = humanNodes[Math.floor(Math.random() * humanNodes.length)];
                    this.flipNode(target, 'GHOST');
                    this.spawnRipple(target.pos, 0xff00ff);
                }
            }
        }
        this.updateCounts();
    }

    spawnRipple(pos, color) {
        const geo = new THREE.TorusGeometry(0.1, 0.01, 8, 32);
        const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 });
        const ripple = new THREE.Mesh(geo, mat);
        ripple.position.copy(pos).multiplyScalar(1.02);
        ripple.lookAt(pos.clone().multiplyScalar(2));
        this.add(ripple);

        let s = 1;
        const animate = () => {
            s += 0.2;
            ripple.scale.set(s, s, 1);
            ripple.material.opacity -= 0.05;
            if (ripple.material.opacity > 0) {
                requestAnimationFrame(animate);
            } else {
                this.remove(ripple);
                geo.dispose();
                mat.dispose();
            }
        };
        animate();
    }

    flipNode(node, faction) {
        node.faction = faction;
        const color = faction === 'GHOST' ? 0xff3333 : 0x3333ff;
        node.marker.material.color.set(color);
        node.marker.material.emissive.set(color);
        node.ring.material.color.set(color);
        node.pulse = 1.0;
    }

    updateCounts() {
        const ghostCount = this.nodes.filter(n => n.faction === 'GHOST').length;
        this.totalGhostCount = ghostCount;
    }

    update(time, onLog) {
        this.baseGlobe.rotation.y += 0.002;
        this.vectorShell.rotation.y += 0.002;
        this.clouds.rotation.y += 0.003;
        this.clouds.rotation.x += 0.001;
        
        const dt = 0.016; 
        this.heroes.forEach(hero => {
            hero.oscillation += dt * 2;
            const floatOffset = 1.15 + Math.sin(hero.oscillation) * 0.05;
            
            if (hero.targetNodeIndex !== null) {
                const moveSpeed = hero._blitz ? (hero.speed || 0.4) * 2.5 : (hero.speed || 0.4);
                hero.moveProgress += dt * moveSpeed;
                if (hero.moveProgress >= 1) {
                    hero.nodeIndex = hero.targetNodeIndex;
                    hero.targetNodeIndex = null;
                    hero._blitz = false;
                    this.flipNode(this.nodes[hero.nodeIndex], hero.faction);
                    this.updateCounts();
                    
                    if (onLog) {
                        const pane = hero.faction === 'GHOST' ? 'left-pane' : 'right-pane';
                        const behavior = hero.faction === 'GHOST' ? 'emergent_behavior.claim_node' : 'dogmatic_myth.reassert_control';
                        onLog(pane, `${behavior}({id: ${this.nodes[hero.nodeIndex].id}});`);
                    }
                } else {
                    const startPos = this.nodes[hero.nodeIndex].pos.clone().multiplyScalar(floatOffset);
                    const endPos = this.nodes[hero.targetNodeIndex].pos.clone().multiplyScalar(floatOffset);
                    hero.mesh.position.lerpVectors(startPos, endPos, hero.moveProgress);
                    hero.mesh.lookAt(0,0,0);
                }
            } else {
                if (Math.random() < 0.002) this.triggerHeroBehavior(hero.faction);
                hero.mesh.position.copy(this.nodes[hero.nodeIndex].pos).multiplyScalar(floatOffset);
                hero.mesh.rotation.y += 0.05;
                hero.mesh.rotation.z += 0.02;
            }
        });

        this.nodes.forEach(node => {
            if (node.pulse > 0) {
                node.pulse -= 0.02;
                const s = 1 + node.pulse * 3;
                node.marker.scale.set(s, s, s);
                node.marker.material.emissiveIntensity = 2 + node.pulse * 5;
            } else {
                node.marker.material.emissiveIntensity = 1.0 + Math.sin(time * 2 + node.id) * 0.3;
            }
        });
    }

    getWarStatus() {
        const pct = Math.floor((this.totalGhostCount / this.nodes.length) * 100);
        return `PLANETARY POSSESSION: ${pct}%`;
    }
}
