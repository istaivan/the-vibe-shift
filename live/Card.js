import * as THREE from 'three';
import { CONFIG } from './Config.js';
import { SPRITES } from './SpriteLibrary.js';

const SUITS = ['Hearts', 'Diamonds', 'Clubs', 'Spades'];
const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
const SPECIALS = ['RYLE_KING', 'DESCARTES_QUEEN'];

const TEXTURES = {};
const LOADER = new THREE.TextureLoader();

export function preloadCardTextures() {
    TEXTURES['TEMPLATE'] = LOADER.load(CONFIG.ASSETS.CARD_TEMPLATE);
    TEXTURES['RYLE_KING'] = LOADER.load(CONFIG.ASSETS.RYLE_KING);
    TEXTURES['DESCARTES_QUEEN'] = LOADER.load(CONFIG.ASSETS.DESCARTES_QUEEN);
}

export class Card extends THREE.Group {
    constructor(rank, suit) {
        super();
        this.rank = rank;
        this.suit = suit;
        this.isSpecial = SPECIALS.includes(rank);
        
        // Card Body
        const geometry = new THREE.PlaneGeometry(0.6, 0.8);
        const material = new THREE.MeshStandardMaterial({
            map: this.isSpecial ? TEXTURES[this.rank] : TEXTURES['TEMPLATE'],
            transparent: true,
            side: THREE.DoubleSide
        });
        
        this.mesh = new THREE.Mesh(geometry, material);
        this.add(this.mesh);
        
        if (!this.isSpecial) {
            this.addRankSuitText();
        }
    }

    addRankSuitText() {
        // Try to use SpriteLibrary philosophical card art first
        const philoTex = SPRITES._built ? SPRITES.card(this.rank, this.suit) : null;
        if (philoTex) {
            // Replace the base card mesh with the full philosophical art
            this.mesh.material.map = philoTex;
            this.mesh.material.needsUpdate = true;
            return;
        }
        // Fallback: draw rank+suit text
        const canvas = document.createElement('canvas');
        canvas.width = 128;
        canvas.height = 128;
        const ctx = canvas.getContext('2d');
        const color = (this.suit === 'Hearts' || this.suit === 'Diamonds') ? '#ff0000' : '#000000';
        ctx.fillStyle = color;
        ctx.font = 'bold 40px serif';
        ctx.textAlign = 'center';
        ctx.fillText(this.rank, 64, 50);
        const suitSymbol = { 'Hearts': '♥', 'Diamonds': '♦', 'Clubs': '♣', 'Spades': '♠' }[this.suit];
        ctx.font = '50px serif';
        ctx.fillText(suitSymbol, 64, 100);
        const texture = new THREE.CanvasTexture(canvas);
        const geo = new THREE.PlaneGeometry(0.4, 0.4);
        const mat = new THREE.MeshBasicMaterial({ map: texture, transparent: true });
        const textMesh = new THREE.Mesh(geo, mat);
        textMesh.position.z = 0.01;
        this.add(textMesh);
    }

    static getRandom() {
        if (Math.random() < 0.05) {
            return new Card(SPECIALS[Math.floor(Math.random() * SPECIALS.length)], null);
        }
        const rank = RANKS[Math.floor(Math.random() * RANKS.length)];
        const suit = SUITS[Math.floor(Math.random() * SUITS.length)];
        return new Card(rank, suit);
    }
}
