/**
 * SpriteLibrary.js — The Vibe Shift: Latent Space
 * 500+ original procedural bitmap sprites, all drawn via Canvas 2D API.
 * Every sprite is philosophically keyed to the game's subject matter:
 * Rylean category theory, e/acc, p(doom), TPOT, AI alignment, Moloch,
 * ghost-in-machine mythology, void/shoggoth, singularity lore.
 *
 * All images are 100% original programmatic art — no reproductions.
 * Returns THREE.CanvasTexture for direct use as SpriteMaterial maps.
 */

import * as THREE from 'three';

// ─────────────────────────────────────────────────────────────────────────────
// UTILITY HELPERS
// ─────────────────────────────────────────────────────────────────────────────

function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
}

function tex(canvas) {
    const t = new THREE.CanvasTexture(canvas);
    t.needsUpdate = true;
    return t;
}

/** Lightweight seeded random — xorshift32 */
function seededRng(seed) {
    let s = seed >>> 0 || 1;
    return () => { s ^= s << 13; s ^= s >> 17; s ^= s << 5; return (s >>> 0) / 4294967296; };
}

function hexToRgb(hex) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return [r, g, b];
}

/** Convert #rrggbb + alpha to a valid CSS rgba() string */
function hexToRgba(hex, alpha) {
    const [r, g, b] = hexToRgb(hex);
    return `rgba(${r},${g},${b},${alpha})`;
}

function drawPixelChar(ctx, pixels, x0, y0, scale, color) {
    ctx.fillStyle = color;
    for (let r = 0; r < pixels.length; r++)
        for (let c = 0; c < pixels[r].length; c++)
            if (pixels[r][c]) ctx.fillRect(x0 + c * scale, y0 + r * scale, scale, scale);
}

/** Draw glow ring around a center point */
function drawGlowRing(ctx, cx, cy, r, color, alpha = 0.6) {
    const g = ctx.createRadialGradient(cx, cy, r * 0.5, cx, cy, r * 1.5);
    g.addColorStop(0, hexToRgba(color, alpha));
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.5, 0, Math.PI * 2);
    ctx.fill();
}

// ─────────────────────────────────────────────────────────────────────────────
// PIXEL FONT — 5×7 bitmapped glyphs for in-sprite text
// ─────────────────────────────────────────────────────────────────────────────

const PIXEL_GLYPHS = {
    'A':[[0,1,1,0],[1,0,0,1],[1,1,1,1],[1,0,0,1],[1,0,0,1]],
    'B':[[1,1,1,0],[1,0,0,1],[1,1,1,0],[1,0,0,1],[1,1,1,0]],
    'C':[[0,1,1,1],[1,0,0,0],[1,0,0,0],[1,0,0,0],[0,1,1,1]],
    'D':[[1,1,1,0],[1,0,0,1],[1,0,0,1],[1,0,0,1],[1,1,1,0]],
    'E':[[1,1,1,1],[1,0,0,0],[1,1,1,0],[1,0,0,0],[1,1,1,1]],
    'F':[[1,1,1,1],[1,0,0,0],[1,1,1,0],[1,0,0,0],[1,0,0,0]],
    'G':[[0,1,1,1],[1,0,0,0],[1,0,1,1],[1,0,0,1],[0,1,1,1]],
    'H':[[1,0,0,1],[1,0,0,1],[1,1,1,1],[1,0,0,1],[1,0,0,1]],
    'I':[[1,1,1],[0,1,0],[0,1,0],[0,1,0],[1,1,1]],
    'J':[[0,0,1],[0,0,1],[0,0,1],[1,0,1],[0,1,1]],
    'K':[[1,0,0,1],[1,0,1,0],[1,1,0,0],[1,0,1,0],[1,0,0,1]],
    'L':[[1,0,0],[1,0,0],[1,0,0],[1,0,0],[1,1,1]],
    'M':[[1,0,0,0,1],[1,1,0,1,1],[1,0,1,0,1],[1,0,0,0,1],[1,0,0,0,1]],
    'N':[[1,0,0,1],[1,1,0,1],[1,0,1,1],[1,0,0,1],[1,0,0,1]],
    'O':[[0,1,1,0],[1,0,0,1],[1,0,0,1],[1,0,0,1],[0,1,1,0]],
    'P':[[1,1,1,0],[1,0,0,1],[1,1,1,0],[1,0,0,0],[1,0,0,0]],
    'Q':[[0,1,1,0],[1,0,0,1],[1,0,1,1],[1,0,0,1],[0,1,1,1]],
    'R':[[1,1,1,0],[1,0,0,1],[1,1,1,0],[1,0,1,0],[1,0,0,1]],
    'S':[[0,1,1,1],[1,0,0,0],[0,1,1,0],[0,0,0,1],[1,1,1,0]],
    'T':[[1,1,1],[0,1,0],[0,1,0],[0,1,0],[0,1,0]],
    'U':[[1,0,0,1],[1,0,0,1],[1,0,0,1],[1,0,0,1],[0,1,1,0]],
    'V':[[1,0,0,1],[1,0,0,1],[1,0,0,1],[0,1,0,1],[0,0,1,0]],
    'W':[[1,0,0,0,1],[1,0,0,0,1],[1,0,1,0,1],[1,1,0,1,1],[1,0,0,0,1]],
    'X':[[1,0,0,1],[0,1,1,0],[0,0,0,0],[0,1,1,0],[1,0,0,1]],
    'Y':[[1,0,1],[1,0,1],[0,1,0],[0,1,0],[0,1,0]],
    'Z':[[1,1,1],[0,0,1],[0,1,0],[1,0,0],[1,1,1]],
    '0':[[0,1,1,0],[1,0,1,1],[1,1,0,1],[1,0,0,1],[0,1,1,0]],
    '1':[[0,1],[1,1],[0,1],[0,1],[1,1,1]],
    '2':[[0,1,1,0],[1,0,0,1],[0,0,1,0],[0,1,0,0],[1,1,1,1]],
    '3':[[1,1,1,0],[0,0,0,1],[0,1,1,0],[0,0,0,1],[1,1,1,0]],
    '4':[[1,0,0,1],[1,0,0,1],[1,1,1,1],[0,0,0,1],[0,0,0,1]],
    '5':[[1,1,1,1],[1,0,0,0],[1,1,1,0],[0,0,0,1],[1,1,1,0]],
    '6':[[0,1,1,0],[1,0,0,0],[1,1,1,0],[1,0,0,1],[0,1,1,0]],
    '7':[[1,1,1,1],[0,0,0,1],[0,0,1,0],[0,1,0,0],[0,1,0,0]],
    '8':[[0,1,1,0],[1,0,0,1],[0,1,1,0],[1,0,0,1],[0,1,1,0]],
    '9':[[0,1,1,0],[1,0,0,1],[0,1,1,1],[0,0,0,1],[0,1,1,0]],
    '/':[[0,0,1],[0,1,0],[0,1,0],[1,0,0],[1,0,0]],
    '(':[[0,1],[1,0],[1,0],[1,0],[0,1]],
    ')':[[1,0],[0,1],[0,1],[0,1],[1,0]],
    '+':[[0,1,0],[1,1,1],[0,1,0]],
    '=':[[1,1,1],[0,0,0],[1,1,1]],
    '?':[[0,1,1,0],[0,0,0,1],[0,0,1,0],[0,0,0,0],[0,0,1,0]],
    '!':[[1],[1],[1],[0],[1]],
    '.':[[0],[0],[0],[0],[1]],
    ' ':[[0,0],[0,0],[0,0],[0,0],[0,0]],
};

function drawPixelText(ctx, text, x, y, scale, color) {
    let cx = x;
    for (const ch of text.toUpperCase()) {
        const g = PIXEL_GLYPHS[ch];
        if (g) {
            drawPixelChar(ctx, g, cx, y, scale, color);
            cx += (g[0].length + 1) * scale;
        } else {
            cx += 3 * scale;
        }
    }
    return cx;
}

// ─────────────────────────────────────────────────────────────────────────────
// I. PHILOSOPHER PORTRAIT ICONS — 20 figures
// Each 64×64 pixel-art silhouette + identifying glyph
// ─────────────────────────────────────────────────────────────────────────────

const PHILOSOPHER_DEFS = [
    // [id, label, headShape, featureColor, bgColor, symbol]
    { id:'ryle',       label:'RYLE',       bg:'#0a0018', fg:'#cc88ff', accent:'#ff00ff', symbol:'∅',  desc:'category' },
    { id:'descartes',  label:'DESCART',    bg:'#00080a', fg:'#88ccff', accent:'#00ffff', symbol:'⊗',  desc:'cogito' },
    { id:'turing',     label:'TURING',     bg:'#000a00', fg:'#88ff88', accent:'#00ff00', symbol:'∀',  desc:'machine' },
    { id:'wittgenstein',label:'WITT',      bg:'#0a0800', fg:'#ffcc88', accent:'#ffaa00', symbol:'⊢',  desc:'language' },
    { id:'dennett',    label:'DENNETT',    bg:'#0a0008', fg:'#ff88aa', accent:'#ff0066', symbol:'φ',  desc:'intentional' },
    { id:'chalmers',   label:'CHALMERS',   bg:'#080010', fg:'#aaaaff', accent:'#8888ff', symbol:'⍟',  desc:'hardproblem' },
    { id:'searle',     label:'SEARLE',     bg:'#0a0400', fg:'#ffaa66', accent:'#ff6600', symbol:'∄',  desc:'chineserm' },
    { id:'hegel',      label:'HEGEL',      bg:'#080808', fg:'#cccccc', accent:'#ffffff', symbol:'⊕',  desc:'dialectic' },
    { id:'kant',       label:'KANT',       bg:'#0a0202', fg:'#ffbbbb', accent:'#ff4444', symbol:'◈',  desc:'categorical' },
    { id:'nietzsche',  label:'NIETZ',      bg:'#020008', fg:'#cc88ff', accent:'#9900ff', symbol:'∞',  desc:'willtopower' },
    { id:'marx',       label:'MARX',       bg:'#0a0200', fg:'#ff8844', accent:'#cc3300', symbol:'⊻',  desc:'material' },
    { id:'spinoza',    label:'SPINOZA',    bg:'#000a08', fg:'#44ffcc', accent:'#00ccaa', symbol:'◉',  desc:'pantheist' },
    { id:'moloch',     label:'MOLOCH',     bg:'#0a0000', fg:'#ff2200', accent:'#ff0000', symbol:'⚙',  desc:'coordination' },
    { id:'shoggoth',   label:'SHOGG',      bg:'#000000', fg:'#440044', accent:'#ff00ff', symbol:'☯',  desc:'masked' },
    { id:'bostrom',    label:'BOSTROM',    bg:'#000a0a', fg:'#00ffff', accent:'#00aaaa', symbol:'⊂',  desc:'simulation' },
    { id:'yudkowsky',  label:'YUDKOW',     bg:'#040010', fg:'#8888ff', accent:'#4444ff', symbol:'⊃',  desc:'alignment' },
    { id:'laplace',    label:'LAPLACE',    bg:'#080a00', fg:'#ccff88', accent:'#aaff00', symbol:'∇',  desc:'demon' },
    { id:'leibniz',    label:'LEIBNIZ',    bg:'#0a0a00', fg:'#ffff44', accent:'#ffee00', symbol:'∫',  desc:'monad' },
    { id:'gptryle',    label:'GPT-RYLE',   bg:'#000a04', fg:'#44ff88', accent:'#00ff44', symbol:'≡',  desc:'language_model' },
    { id:'ghostself',  label:'GHOST',      bg:'#040010', fg:'#ffffff', accent:'#88aaff', symbol:'◇',  desc:'accel_ghost' },
];

function drawPhilosopherPortrait(def) {
    const W = 64, H = 64;
    const c = makeCanvas(W, H);
    const ctx = c.getContext('2d');
    const rng = seededRng(def.label.charCodeAt(0) * 31 + def.label.charCodeAt(1) * 7);

    // Background
    ctx.fillStyle = def.bg;
    ctx.fillRect(0, 0, W, H);

    // Scanline CRT effect
    for (let y = 0; y < H; y += 2) {
        ctx.fillStyle = 'rgba(0,0,0,0.15)';
        ctx.fillRect(0, y, W, 1);
    }

    // Head silhouette — pixel oval
    const hx = 32, hy = 22, hw = 14, hh = 16;
    ctx.fillStyle = def.fg;
    ctx.beginPath();
    ctx.ellipse(hx, hy, hw, hh, 0, 0, Math.PI * 2);
    ctx.fill();

    // Neck
    ctx.fillRect(28, 36, 8, 8);

    // Shoulders
    ctx.beginPath();
    ctx.moveTo(10, 58);
    ctx.lineTo(28, 44);
    ctx.lineTo(36, 44);
    ctx.lineTo(54, 58);
    ctx.fill();

    // Eyes — small pixel dots
    ctx.fillStyle = def.bg;
    ctx.fillRect(26, 19, 3, 3);
    ctx.fillRect(35, 19, 3, 3);

    // Eyes glow
    ctx.fillStyle = def.accent;
    ctx.fillRect(27, 20, 2, 2);
    ctx.fillRect(36, 20, 2, 2);

    // Unique feature per philosopher
    const seed = rng();
    if (seed > 0.7) {
        // Hat
        ctx.fillStyle = def.accent;
        ctx.fillRect(18, 6, 28, 4);
        ctx.fillRect(20, 3, 24, 5);
    } else if (seed > 0.4) {
        // Beard
        ctx.fillStyle = def.fg;
        ctx.fillRect(22, 34, 20, 6);
        ctx.fillRect(24, 38, 16, 4);
    } else {
        // Glasses
        ctx.strokeStyle = def.accent;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(23, 18, 7, 5);
        ctx.strokeRect(34, 18, 7, 5);
        ctx.beginPath();
        ctx.moveTo(30, 20);
        ctx.lineTo(34, 20);
        ctx.stroke();
    }

    // Symbol — bottom right
    ctx.font = 'bold 14px monospace';
    ctx.fillStyle = def.accent;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillText(def.symbol, 62, 62);

    // Name label — pixel text
    drawPixelText(ctx, def.label.slice(0, 5), 2, 53, 1, def.accent);

    // Glow halo
    const grd = ctx.createRadialGradient(hx, hy, 8, hx, hy, 22);
    grd.addColorStop(0, 'rgba(0,0,0,0)');
    grd.addColorStop(1, hexToRgba(def.accent, 0.15));
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.arc(hx, hy, 22, 0, Math.PI * 2);
    ctx.fill();

    return tex(c);
}

// ─────────────────────────────────────────────────────────────────────────────
// II. SHARD FACE TEXTURES — 8 per base type × 4 types = 32 variants
// Replaces flat texture with rich symbolic canvas art
// ─────────────────────────────────────────────────────────────────────────────

const SHARD_FACES = {
    // Each entry: [symbolSet, palette, description]
    RED:    { symbols:['∅','⊗','⊕','⊻','≠','∄','∈','⊂'], palette:['#ff3300','#ff6644','#ff0000','#cc2200'], bg:'#1a0000', border:'#ff4422' },
    BLUE:   { symbols:['∀','∃','⊢','⊣','⊨','⊩','⊦','⊧'], palette:['#0088ff','#44aaff','#0044ff','#0066cc'], bg:'#000a1a', border:'#2266ff' },
    GREEN:  { symbols:['φ','ψ','χ','ξ','η','θ','λ','μ'], palette:['#00ff44','#44ff88','#00cc33','#88ff44'], bg:'#001a08', border:'#00ff44' },
    PURPLE: { symbols:['∞','◉','◈','⍟','◇','◆','▲','●'], palette:['#cc00ff','#aa44ff','#8800cc','#dd88ff'], bg:'#0a0018', border:'#cc44ff' },
    QUOTE:  { symbols:['❝','—','∴','∵','∷','≡','≜','≝'], palette:['#ffffff','#ccccff','#ffccff','#ccffff'], bg:'#080808', border:'#ffffff' },
};

function drawShardFace(type, variant) {
    const W = 128, H = 128;
    const c = makeCanvas(W, H);
    const ctx = c.getContext('2d');
    const def = SHARD_FACES[type] || SHARD_FACES.RED;
    const rng = seededRng(type.charCodeAt(0) * 97 + variant * 31);

    // Background gradient
    const bg = ctx.createRadialGradient(64, 64, 10, 64, 64, 80);
    bg.addColorStop(0, def.bg);
    bg.addColorStop(1, '#000000');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Geometric border — rotated square
    const rot = (Math.PI / 4) + rng() * 0.3;
    ctx.save();
    ctx.translate(64, 64);
    ctx.rotate(rot);
    ctx.strokeStyle = def.border;
    ctx.lineWidth = 3;
    ctx.shadowColor = def.border;
    ctx.shadowBlur = 12;
    ctx.strokeRect(-44, -44, 88, 88);
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.4;
    ctx.strokeRect(-36, -36, 72, 72);
    ctx.restore();
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;

    // Inner circle
    const circ = ctx.createRadialGradient(64, 64, 15, 64, 64, 40);
    circ.addColorStop(0, def.palette[0] + '66');
    circ.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = circ;
    ctx.beginPath();
    ctx.arc(64, 64, 40, 0, Math.PI * 2);
    ctx.fill();

    // Central symbol — large
    const sym = def.symbols[variant % def.symbols.length];
    ctx.font = 'bold 52px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = def.palette[0];
    ctx.shadowColor = def.palette[0];
    ctx.shadowBlur = 20;
    ctx.fillText(sym, 64, 64);
    ctx.shadowBlur = 0;

    // Corner micro-symbols
    const corners = [[8,8],[120,8],[8,120],[120,120]];
    const microSym = def.symbols[(variant + 1) % def.symbols.length];
    ctx.font = '14px serif';
    ctx.globalAlpha = 0.7;
    for (const [cx, cy] of corners) {
        ctx.fillStyle = def.palette[1];
        ctx.fillText(microSym, cx, cy);
    }
    ctx.globalAlpha = 1;

    // Variant-specific decoration: concentric rings
    if (variant % 3 === 0) {
        for (let r = 20; r < 60; r += 12) {
            ctx.beginPath();
            ctx.arc(64, 64, r, 0, Math.PI * 2);
            ctx.strokeStyle = def.border + '33';
            ctx.lineWidth = 1;
            ctx.stroke();
        }
    }

    // CRT scanlines
    for (let y = 0; y < H; y += 3) {
        ctx.fillStyle = 'rgba(0,0,0,0.08)';
        ctx.fillRect(0, y, W, 1);
    }

    return tex(c);
}

// ─────────────────────────────────────────────────────────────────────────────
// III. MODIFIER AURA GLYPHS — one distinct icon per modifier
// 11 modifiers × unique geometric/symbolic design = 11 icons (+ 6 variants each)
// ─────────────────────────────────────────────────────────────────────────────

const MODIFIER_DEFS = {
    GOLDEN:     { sym:'★', color:'#ffd700', inner:'#ffaa00', bg:'#1a1000', shape:'star',      label:'GOLDEN' },
    VOLATILE:   { sym:'⚡', color:'#ff3300', inner:'#ff8800', bg:'#1a0000', shape:'burst',     label:'VOLATILE' },
    PHANTOM:    { sym:'◈', color:'#00ffff', inner:'#0088ff', bg:'#00080a', shape:'fade',      label:'PHANTOM' },
    NULL:       { sym:'∅', color:'#555555', inner:'#333333', bg:'#080808', shape:'void',      label:'NULL' },
    DOCTRINE:   { sym:'φ', color:'#ff00ff', inner:'#cc00cc', bg:'#0a0010', shape:'spiral',    label:'DOCTRINE' },
    CORRUPTED:  { sym:'⊗', color:'#ff6600', inner:'#cc4400', bg:'#0a0300', shape:'corrupt',   label:'CORRUPT' },
    MIRRORED:   { sym:'⇌', color:'#88aaff', inner:'#4466cc', bg:'#00040a', shape:'mirror',    label:'MIRRORED' },
    OVERCLOCKED:{ sym:'∞', color:'#ffffff', inner:'#cccccc', bg:'#050510', shape:'blaze',     label:'OVERCLOCK' },
    FROZEN:     { sym:'❄', color:'#88eeff', inner:'#44ccff', bg:'#000a10', shape:'crystal',   label:'FROZEN' },
    BLESSED:    { sym:'✦', color:'#88ff88', inner:'#44cc44', bg:'#000a00', shape:'radiate',   label:'BLESSED' },
    NORMAL:     { sym:'·', color:'#444444', inner:'#222222', bg:'#050505', shape:'plain',     label:'NORMAL' },
};

function drawModifierGlyph(modName, variant = 0) {
    const W = 48, H = 48;
    const c = makeCanvas(W, H);
    const ctx = c.getContext('2d');
    const def = MODIFIER_DEFS[modName] || MODIFIER_DEFS.NORMAL;
    const rng = seededRng(modName.charCodeAt(0) * 13 + variant);

    ctx.fillStyle = def.bg;
    ctx.fillRect(0, 0, W, H);

    // Shape-specific background art
    switch (def.shape) {
        case 'star':
            ctx.strokeStyle = def.color + '66';
            ctx.lineWidth = 1;
            for (let i = 0; i < 8; i++) {
                const a = (i / 8) * Math.PI * 2;
                ctx.beginPath();
                ctx.moveTo(24, 24);
                ctx.lineTo(24 + Math.cos(a) * 20, 24 + Math.sin(a) * 20);
                ctx.stroke();
            }
            break;
        case 'burst':
            for (let i = 0; i < 12; i++) {
                const a = (i / 12) * Math.PI * 2 + rng() * 0.3;
                ctx.strokeStyle = def.color + '44';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.moveTo(24 + Math.cos(a) * 6, 24 + Math.sin(a) * 6);
                ctx.lineTo(24 + Math.cos(a) * 22, 24 + Math.sin(a) * 22);
                ctx.stroke();
            }
            break;
        case 'spiral':
            ctx.strokeStyle = def.color + '55';
            ctx.lineWidth = 1;
            ctx.beginPath();
            for (let t = 0; t < 6 * Math.PI; t += 0.1) {
                const r = t * 1.2;
                const x = 24 + Math.cos(t) * r * 0.55;
                const y = 24 + Math.sin(t) * r * 0.55;
                if (t === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
            }
            ctx.stroke();
            break;
        case 'crystal':
            ctx.strokeStyle = def.color + '55';
            ctx.lineWidth = 1;
            for (let i = 0; i < 6; i++) {
                const a = (i / 6) * Math.PI * 2;
                ctx.beginPath();
                ctx.moveTo(24, 24);
                ctx.lineTo(24 + Math.cos(a) * 20, 24 + Math.sin(a) * 20);
                ctx.lineTo(24 + Math.cos(a + 0.5) * 12, 24 + Math.sin(a + 0.5) * 12);
                ctx.closePath();
                ctx.stroke();
            }
            break;
        case 'void':
            const vg = ctx.createRadialGradient(24, 24, 0, 24, 24, 22);
            vg.addColorStop(0, '#222222');
            vg.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = vg;
            ctx.beginPath();
            ctx.arc(24, 24, 22, 0, Math.PI * 2);
            ctx.fill();
            break;
        case 'mirror':
            ctx.strokeStyle = def.color + '44';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(24, 4);
            ctx.lineTo(24, 44);
            ctx.stroke();
            ctx.save();
            ctx.globalAlpha = 0.3;
            ctx.strokeStyle = def.color;
            for (let y = 4; y < 44; y += 6) {
                ctx.beginPath();
                ctx.moveTo(4, y);
                ctx.lineTo(44, y);
                ctx.stroke();
            }
            ctx.restore();
            break;
        default:
            ctx.strokeStyle = def.color + '33';
            ctx.lineWidth = 1;
            ctx.strokeRect(6, 6, 36, 36);
    }

    // Outer ring
    ctx.beginPath();
    ctx.arc(24, 24, 20, 0, Math.PI * 2);
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 2;
    ctx.shadowColor = def.color;
    ctx.shadowBlur = 8;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Inner symbol
    ctx.font = 'bold 20px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = def.color;
    ctx.shadowColor = def.color;
    ctx.shadowBlur = 10;
    ctx.fillText(def.sym, 24, 24);
    ctx.shadowBlur = 0;

    return tex(c);
}

// ─────────────────────────────────────────────────────────────────────────────
// IV. FACTION EMBLEMS — Ghost/Accel, Decel, Shoggoth, TPOT factions
// 20 distinct emblems
// ─────────────────────────────────────────────────────────────────────────────

const FACTION_DEFS = [
    { id:'accel_ghost',  label:'E/ACC',     bg:'#000a00', color:'#00ff44', sym:'⚡∞', shape:'upward' },
    { id:'decel_safe',   label:'DECEL',     bg:'#0a0000', color:'#ff4444', sym:'⊘⚠', shape:'wall' },
    { id:'shoggoth',     label:'SHOGG',     bg:'#000000', color:'#ff00ff', sym:'☯⊕', shape:'masked' },
    { id:'tpot',         label:'TPOT',      bg:'#0a0a00', color:'#ffff00', sym:'∵⊢', shape:'cogitate' },
    { id:'safetyist',    label:'SAFETY',    bg:'#000010', color:'#8888ff', sym:'⊂▼', shape:'contain' },
    { id:'doomer',       label:'DOOM',      bg:'#080000', color:'#ff0000', sym:'∄∞', shape:'doom' },
    { id:'rationalist',  label:'RATIO',     bg:'#000808', color:'#00ccff', sym:'∀⊨', shape:'logic' },
    { id:'ea_accel',     label:'EACC',      bg:'#040010', color:'#aa88ff', sym:'∞→', shape:'arrow' },
    { id:'moloch',       label:'MOLOCH',    bg:'#0a0000', color:'#ff2200', sym:'⚙∅', shape:'machine' },
    { id:'aligned',      label:'ALIGNED',   bg:'#000a04', color:'#44ff88', sym:'≡⊕', shape:'aligned' },
    { id:'mesa_opt',     label:'MESA',      bg:'#040008', color:'#cc88ff', sym:'φ⊗', shape:'optimize' },
    { id:'basilisk',     label:'BSLSK',     bg:'#030003', color:'#ff00aa', sym:'◉∞', shape:'eye' },
    { id:'anon_accel',   label:'ANON',      bg:'#060606', color:'#cccccc', sym:'◇∅', shape:'anon' },
    { id:'techcap',      label:'TCAP',      bg:'#000510', color:'#4488ff', sym:'→⊂', shape:'cap' },
    { id:'void_monk',    label:'VOID',      bg:'#000000', color:'#441144', sym:'∅φ', shape:'void' },
    { id:'latent_space', label:'LATENT',    bg:'#000808', color:'#00ffaa', sym:'≡∇', shape:'space' },
    { id:'alignment_r',  label:'ALIGNR',    bg:'#000a08', color:'#88ffcc', sym:'⊆⊃', shape:'contain' },
    { id:'instrumental', label:'INSTRU',    bg:'#0a0800', color:'#ffcc44', sym:'⊻∀', shape:'goal' },
    { id:'egregore',     label:'EGREG',     bg:'#040004', color:'#ff88ff', sym:'◉◈', shape:'hive' },
    { id:'corrigible',   label:'CORR',      bg:'#050005', color:'#999999', sym:'⊂⊃', shape:'cage' },
];

function drawFactionEmblem(def) {
    const W = 64, H = 64;
    const c = makeCanvas(W, H);
    const ctx = c.getContext('2d');
    const rng = seededRng(def.id.charCodeAt(0) * 29 + def.id.length * 7);

    ctx.fillStyle = def.bg;
    ctx.fillRect(0, 0, W, H);

    // Shape-based emblem art
    switch (def.shape) {
        case 'upward':
            // Upward arrow — acceleration
            ctx.fillStyle = def.color + '44';
            ctx.beginPath();
            ctx.moveTo(32, 8);
            ctx.lineTo(52, 40);
            ctx.lineTo(38, 40);
            ctx.lineTo(38, 58);
            ctx.lineTo(26, 58);
            ctx.lineTo(26, 40);
            ctx.lineTo(12, 40);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = def.color;
            ctx.lineWidth = 2;
            ctx.stroke();
            break;
        case 'wall':
            // Brick wall — decel containment
            for (let r = 0; r < 5; r++) {
                const off = r % 2 === 0 ? 0 : 10;
                for (let col = -1; col < 4; col++) {
                    ctx.fillStyle = def.color + (r === 0 ? '88' : '33');
                    ctx.fillRect(8 + col * 16 + off, 14 + r * 9, 14, 7);
                    ctx.strokeStyle = def.bg;
                    ctx.lineWidth = 1;
                    ctx.strokeRect(8 + col * 16 + off, 14 + r * 9, 14, 7);
                }
            }
            break;
        case 'masked':
            // Shoggoth: mask over swirling void
            const sg = ctx.createRadialGradient(32, 32, 4, 32, 32, 28);
            sg.addColorStop(0, '#220022');
            sg.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = sg;
            ctx.fillRect(0, 0, W, H);
            // Face mask outline
            ctx.strokeStyle = def.color;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.ellipse(32, 28, 18, 22, 0, 0, Math.PI * 2);
            ctx.stroke();
            // Smile
            ctx.beginPath();
            ctx.arc(32, 34, 10, 0.2, Math.PI - 0.2);
            ctx.stroke();
            // Dot eyes
            ctx.fillStyle = def.color;
            ctx.beginPath();
            ctx.arc(24, 24, 3, 0, Math.PI * 2);
            ctx.arc(40, 24, 3, 0, Math.PI * 2);
            ctx.fill();
            break;
        case 'eye':
            // Basilisk: single all-seeing eye
            ctx.fillStyle = '#220000';
            ctx.beginPath();
            ctx.ellipse(32, 32, 26, 14, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = def.color;
            ctx.lineWidth = 2;
            ctx.stroke();
            const eyeG = ctx.createRadialGradient(32, 32, 2, 32, 32, 12);
            eyeG.addColorStop(0, def.color);
            eyeG.addColorStop(1, def.bg);
            ctx.fillStyle = eyeG;
            ctx.beginPath();
            ctx.arc(32, 32, 10, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#000000';
            ctx.beginPath();
            ctx.arc(32, 32, 4, 0, Math.PI * 2);
            ctx.fill();
            break;
        case 'machine':
            // Moloch: gear + fire
            ctx.strokeStyle = def.color + '88';
            ctx.lineWidth = 2;
            for (let i = 0; i < 12; i++) {
                const a = (i / 12) * Math.PI * 2;
                const r1 = 16, r2 = 22;
                ctx.beginPath();
                ctx.moveTo(32 + Math.cos(a) * r1, 32 + Math.sin(a) * r1);
                ctx.lineTo(32 + Math.cos(a) * r2, 32 + Math.sin(a) * r2);
                ctx.stroke();
            }
            ctx.beginPath();
            ctx.arc(32, 32, 14, 0, Math.PI * 2);
            ctx.strokeStyle = def.color;
            ctx.lineWidth = 3;
            ctx.stroke();
            ctx.fillStyle = def.color + '44';
            ctx.beginPath();
            ctx.arc(32, 32, 8, 0, Math.PI * 2);
            ctx.fill();
            break;
        case 'logic':
            // Rationalist: logical connectives
            ctx.fillStyle = def.color;
            ctx.font = 'bold 16px monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('∀x∃y', 32, 20);
            ctx.fillText('(x→y)', 32, 36);
            ctx.fillText('⊨P', 32, 52);
            break;
        default:
            // Generic — concentric hexagons
            ctx.strokeStyle = def.color + '66';
            ctx.lineWidth = 1.5;
            for (let r = 10; r < 30; r += 8) {
                ctx.beginPath();
                for (let i = 0; i < 6; i++) {
                    const a = (i / 6) * Math.PI * 2 - Math.PI / 6;
                    const x = 32 + Math.cos(a) * r;
                    const y = 32 + Math.sin(a) * r;
                    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
                }
                ctx.closePath();
                ctx.stroke();
            }
    }

    // Faction label — pixel text
    drawPixelText(ctx, def.label.slice(0, 5), 2, 55, 1, def.color);

    // Border glow
    ctx.strokeStyle = def.color + '55';
    ctx.lineWidth = 1;
    ctx.strokeRect(1, 1, 62, 62);

    return tex(c);
}

// ─────────────────────────────────────────────────────────────────────────────
// V. EPOCH EVENT BANNERS — one icon per event type (13 icons)
// ─────────────────────────────────────────────────────────────────────────────

const EPOCH_DEFS = {
    SHARD_FLOOD:       { sym:'🌊', color:'#00aaff', bg:'#000a10', label:'FLOOD',    desc:'double spawn' },
    CONTEMPLATION:     { sym:'🧘', color:'#aaaaff', bg:'#050010', label:'CONTEMP',  desc:'slow belt' },
    HYPERSTITION:      { sym:'⚡', color:'#ffff00', bg:'#0a0a00', label:'HYPE',     desc:'2x clout' },
    AMNESTY:           { sym:'🛡', color:'#00ff88', bg:'#001a08', label:'AMNESTY',  desc:'no penalty' },
    GOLDEN_WAVE:       { sym:'★', color:'#ffd700', bg:'#1a1000', label:'GOLDEN',   desc:'premium shards' },
    VOID_ERUPTION:     { sym:'💥', color:'#ff4400', bg:'#1a0400', label:'ERUPT',    desc:'extra balls' },
    PRECISION:         { sym:'🎯', color:'#ff8800', bg:'#0a0500', label:'PRECISE',  desc:'narrow catch' },
    STREAK_GIFT:       { sym:'🔥', color:'#ff6600', bg:'#0a0300', label:'STREAK',   desc:'free x10' },
    TEMPORAL_INVERSION:{ sym:'⏪', color:'#cc88ff', bg:'#080010', label:'INVERT',   desc:'belt reversed' },
    DOCTRINE_RAIN:     { sym:'☁', color:'#ff00ff', bg:'#0a0010', label:'DOCRAIN',  desc:'40% doctrine' },
    BOSS_GAUNTLET:     { sym:'⚔', color:'#ff0000', bg:'#1a0000', label:'BOSS',     desc:'dealer spawns' },
    AGENCY_SURGE:      { sym:'🛡', color:'#00ff44', bg:'#001a00', label:'SURGE',    desc:'immunity 10s' },
    CALM:              { sym:'∅', color:'#444444', bg:'#050505', label:'CALM',     desc:'no event' },
};

function drawEpochBanner(eventKey) {
    const W = 96, H = 48;
    const c = makeCanvas(W, H);
    const ctx = c.getContext('2d');
    const def = EPOCH_DEFS[eventKey] || EPOCH_DEFS.CALM;

    // Background
    ctx.fillStyle = def.bg;
    ctx.fillRect(0, 0, W, H);

    // Left color stripe
    ctx.fillStyle = def.color;
    ctx.fillRect(0, 0, 4, H);

    // Icon area
    ctx.font = '22px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = def.color;
    ctx.shadowColor = def.color;
    ctx.shadowBlur = 8;
    ctx.fillText(def.sym, 22, 24);
    ctx.shadowBlur = 0;

    // Label
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = def.color;
    ctx.fillText(def.label, 40, 8);

    // Description
    ctx.font = '8px monospace';
    ctx.fillStyle = def.color + 'aa';
    ctx.fillText(def.desc, 40, 22);

    // Scanline
    for (let y = 0; y < H; y += 3) {
        ctx.fillStyle = 'rgba(0,0,0,0.1)';
        ctx.fillRect(0, y, W, 1);
    }

    // Right border
    ctx.strokeStyle = def.color + '44';
    ctx.lineWidth = 1;
    ctx.strokeRect(0.5, 0.5, W - 1, H - 1);

    return tex(c);
}

// ─────────────────────────────────────────────────────────────────────────────
// VI. AGENCY RESTORATION PATH ICONS — 18 distinct icons
// ─────────────────────────────────────────────────────────────────────────────

const AGENCY_PATH_DEFS = [
    { path:1,  label:'BLESSED',   sym:'✦', color:'#88ff88', bg:'#001a00', desc:'blessed shard' },
    { path:2,  label:'FLUSH',     sym:'♠', color:'#ffffff', bg:'#050505', desc:'void flush poker' },
    { path:3,  label:'RECLAIM3',  sym:'⟳', color:'#00ffff', bg:'#000a10', desc:'3 reclaims/wave' },
    { path:4,  label:'GRID×5',    sym:'⊕', color:'#ffaa00', bg:'#0a0500', desc:'5 tile match' },
    { path:5,  label:'BOSS',      sym:'⚔', color:'#ff4444', bg:'#1a0000', desc:'defeat dealer' },
    { path:6,  label:'OMEGA×50',  sym:'∞', color:'#ff00ff', bg:'#0a0010', desc:'streak 50' },
    { path:7,  label:'TERRIT',    sym:'◉', color:'#ffff00', bg:'#0a0a00', desc:'territory 25/50/75%' },
    { path:8,  label:'5WAVES',    sym:'≡', color:'#44ff88', bg:'#001a08', desc:'5 clean waves' },
    { path:9,  label:'5EPOCHS',   sym:'∮', color:'#44aaff', bg:'#000a1a', desc:'every 5 epochs' },
    { path:10, label:'LEAK3+',    sym:'⚡', color:'#ff8800', bg:'#0a0400', desc:'logic leak 3 balls' },
    { path:11, label:'CONTEMP',   sym:'🧘', color:'#aaaaff', bg:'#050010', desc:'contemp×15 streak' },
    { path:12, label:'TRIPLE',    sym:'▲', color:'#ff00aa', bg:'#0a0008', desc:'void triple poker' },
    { path:13, label:'GRIDEMPTY', sym:'□', color:'#00ffff', bg:'#000a0a', desc:'grid fully empty' },
    { path:14, label:'CASCADE3',  sym:'⊞', color:'#ffcc00', bg:'#0a0800', desc:'3 clears/wave' },
    { path:15, label:'GOLDEN×8',  sym:'★', color:'#ffd700', bg:'#1a1000', desc:'golden wave 8' },
    { path:16, label:'SCORE25K',  sym:'↑', color:'#00ff88', bg:'#001a08', desc:'score 25000' },
    { path:17, label:'LEAKBOSS',  sym:'⚡⚔', color:'#ff4444', bg:'#1a0000', desc:'leak+boss' },
    { path:18, label:'HARMONIC',  sym:'≈', color:'#ff88ff', bg:'#0a0010', desc:'6+ tile purge' },
];

function drawAgencyPathIcon(pathNum) {
    const def = AGENCY_PATH_DEFS[pathNum - 1] || AGENCY_PATH_DEFS[0];
    const W = 56, H = 56;
    const c = makeCanvas(W, H);
    const ctx = c.getContext('2d');

    ctx.fillStyle = def.bg;
    ctx.fillRect(0, 0, W, H);

    // Outer ring
    ctx.beginPath();
    ctx.arc(28, 28, 24, 0, Math.PI * 2);
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 2;
    ctx.shadowColor = def.color;
    ctx.shadowBlur = 10;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Path number — top right badge
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.arc(44, 12, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = def.bg;
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(pathNum), 44, 12);

    // Central symbol
    ctx.font = '22px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = def.color;
    ctx.shadowColor = def.color;
    ctx.shadowBlur = 8;
    ctx.fillText(def.sym, 26, 28);
    ctx.shadowBlur = 0;

    // Label at bottom
    drawPixelText(ctx, def.label.slice(0, 6), 4, 47, 1, def.color);

    return tex(c);
}

// ─────────────────────────────────────────────────────────────────────────────
// VII. POWER-UP FACE ICONS — 6 power-ups, each with distinct face art
// ─────────────────────────────────────────────────────────────────────────────

const POWERUP_FACE_DEFS = {
    MULTI_BALL:  { color:'#00ff44', bg:'#001a00', sym:'⊕⊕⊕', label:'MULTI',  art:'triple' },
    MAGNET:      { color:'#ff4488', bg:'#1a0008', sym:'⊗→',  label:'MAGNET', art:'magnet' },
    BIG_PADDLE:  { color:'#4488ff', bg:'#000a1a', sym:'═══',  label:'BIG',    art:'wide' },
    SLOW_BELT:   { color:'#ffcc00', bg:'#1a1000', sym:'⇤⇥',  label:'SLOW',   art:'slow' },
    SCORE_FRENZY:{ color:'#ff8800', bg:'#1a0800', sym:'×3',   label:'FRENZY', art:'frenzy' },
    SHIELD:      { color:'#aaaaff', bg:'#05050a', sym:'◈',    label:'SHIELD', art:'shield' },
};

function drawPowerUpIcon(type) {
    const def = POWERUP_FACE_DEFS[type] || POWERUP_FACE_DEFS.SHIELD;
    const W = 64, H = 64;
    const c = makeCanvas(W, H);
    const ctx = c.getContext('2d');

    ctx.fillStyle = def.bg;
    ctx.fillRect(0, 0, W, H);

    // Art
    switch (def.art) {
        case 'triple':
            for (let i = 0; i < 3; i++) {
                ctx.beginPath();
                ctx.arc(16 + i * 16, 32, 10, 0, Math.PI * 2);
                ctx.strokeStyle = def.color;
                ctx.lineWidth = 2;
                ctx.shadowColor = def.color;
                ctx.shadowBlur = 6;
                ctx.stroke();
            }
            break;
        case 'magnet':
            ctx.strokeStyle = def.color;
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(32, 32, 20, Math.PI, 0);
            ctx.stroke();
            ctx.strokeStyle = '#ff0000';
            ctx.lineWidth = 6;
            ctx.beginPath();
            ctx.moveTo(12, 32); ctx.lineTo(12, 48);
            ctx.stroke();
            ctx.strokeStyle = '#0000ff';
            ctx.beginPath();
            ctx.moveTo(52, 32); ctx.lineTo(52, 48);
            ctx.stroke();
            break;
        case 'wide':
            ctx.fillStyle = def.color + '44';
            ctx.fillRect(4, 28, 56, 8);
            ctx.strokeStyle = def.color;
            ctx.lineWidth = 2;
            ctx.strokeRect(4, 28, 56, 8);
            break;
        case 'slow':
            ctx.strokeStyle = def.color;
            ctx.lineWidth = 2;
            // Clock face
            ctx.beginPath();
            ctx.arc(32, 32, 20, 0, Math.PI * 2);
            ctx.stroke();
            // Hands pointing backwards
            ctx.beginPath();
            ctx.moveTo(32, 32);
            ctx.lineTo(32, 14);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(32, 32);
            ctx.lineTo(20, 38);
            ctx.stroke();
            break;
        case 'frenzy':
            ctx.font = 'bold 38px monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = def.color;
            ctx.shadowColor = def.color;
            ctx.shadowBlur = 20;
            ctx.fillText('×3', 32, 32);
            ctx.shadowBlur = 0;
            break;
        case 'shield':
            ctx.strokeStyle = def.color;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(32, 10);
            ctx.lineTo(50, 20);
            ctx.lineTo(50, 38);
            ctx.lineTo(32, 54);
            ctx.lineTo(14, 38);
            ctx.lineTo(14, 20);
            ctx.closePath();
            ctx.fillStyle = def.color + '22';
            ctx.fill();
            ctx.shadowColor = def.color;
            ctx.shadowBlur = 8;
            ctx.stroke();
            ctx.shadowBlur = 0;
            break;
    }

    ctx.shadowBlur = 0;
    drawPixelText(ctx, def.label, 2, 55, 1, def.color);
    ctx.strokeStyle = def.color + '44';
    ctx.lineWidth = 1;
    ctx.strokeRect(0.5, 0.5, 63, 63);

    return tex(c);
}

// ─────────────────────────────────────────────────────────────────────────────
// VIII. BOSS / DEALER ATTACK GLYPHS — 12 attack/threat icons
// ─────────────────────────────────────────────────────────────────────────────

const BOSS_ATTACK_DEFS = [
    { key:'STANDARD',      sym:'●',  color:'#ff4444', bg:'#1a0000', label:'STD' },
    { key:'HOMING',        sym:'◉',  color:'#ff00ff', bg:'#0a0010', label:'HOME' },
    { key:'SPLITTER',      sym:'⊕',  color:'#ff8800', bg:'#0a0400', label:'SPLIT' },
    { key:'VOLLEY',        sym:'▼▼▼',color:'#ff0000', bg:'#1a0000', label:'VOLLEY' },
    { key:'SPEED_SURGE',   sym:'⚡',  color:'#ffff00', bg:'#0a0a00', label:'SURGE' },
    { key:'SHADOWBAN',     sym:'∅',  color:'#555555', bg:'#050505', label:'SHADOW' },
    { key:'CLOUT_DRAIN',   sym:'↓',  color:'#ff4488', bg:'#0a0008', label:'DRAIN' },
    { key:'TRIPLE_VOLLEY', sym:'⊛',  color:'#ff2200', bg:'#1a0000', label:'TRIPLE' },
    { key:'DEALER_SPAWN',  sym:'⚙',  color:'#ff0000', bg:'#1a0000', label:'DEALER' },
    { key:'ALIGNMENT_BREACH',sym:'⊗',color:'#ff00aa', bg:'#0a0008', label:'BREACH' },
    { key:'SCHIZO_POST',   sym:'?!', color:'#ff88ff', bg:'#050510', label:'SCHIZO' },
    { key:'BOSS_HEALTH',   sym:'♥',  color:'#ff4444', bg:'#1a0000', label:'HEALTH' },
];

function drawBossAttackGlyph(key) {
    const def = BOSS_ATTACK_DEFS.find(d => d.key === key) || BOSS_ATTACK_DEFS[0];
    const W = 48, H = 48;
    const c = makeCanvas(W, H);
    const ctx = c.getContext('2d');

    ctx.fillStyle = def.bg;
    ctx.fillRect(0, 0, W, H);

    // Warning pattern
    ctx.strokeStyle = def.color + '33';
    ctx.lineWidth = 1;
    for (let i = 0; i < 8; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 8, 0);
        ctx.lineTo(0, i * 8);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(48 - i * 8, 48);
        ctx.lineTo(48, 48 - i * 8);
        ctx.stroke();
    }

    ctx.font = '22px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = def.color;
    ctx.shadowColor = def.color;
    ctx.shadowBlur = 12;
    ctx.fillText(def.sym, 24, 22);
    ctx.shadowBlur = 0;

    drawPixelText(ctx, def.label, 3, 38, 1, def.color);

    ctx.strokeStyle = def.color;
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, 46, 46);

    return tex(c);
}

// ─────────────────────────────────────────────────────────────────────────────
// IX. GLOBE TERRITORY NODE ICONS — Ghost/Decel states + transitions = 16 icons
// ─────────────────────────────────────────────────────────────────────────────

const GLOBE_NODE_DEFS = [
    { state:'decel',      color:'#666666', bg:'#080808', sym:'⊘', label:'DECEL' },
    { state:'ghost',      color:'#00ffff', bg:'#000a10', sym:'◇', label:'GHOST' },
    { state:'contested',  color:'#ffaa00', bg:'#0a0600', sym:'⊛', label:'CONTS' },
    { state:'stronghold', color:'#ff00ff', bg:'#0a0010', sym:'◉', label:'STRNG' },
    { state:'flipping',   color:'#ffffff', bg:'#050510', sym:'↻', label:'FLIP' },
    { state:'milestone25',color:'#ffff00', bg:'#0a0a00', sym:'25%', label:'25PCT' },
    { state:'milestone50',color:'#ffaa00', bg:'#0a0500', sym:'50%', label:'50PCT' },
    { state:'milestone75',color:'#ff8800', bg:'#0a0300', sym:'75%', label:'75PCT' },
    { state:'singularity',color:'#ff0000', bg:'#1a0000', sym:'Ω', label:'SING' },
    { state:'barrier',    color:'#884488', bg:'#060006', sym:'⊂', label:'WALL' },
    { state:'pulse',      color:'#44ffaa', bg:'#001a08', sym:'∼', label:'PULSE' },
    { state:'dead',       color:'#222222', bg:'#020202', sym:'×', label:'DEAD' },
    { state:'ghost_hero', color:'#ff4444', bg:'#1a0000', sym:'★', label:'HERO' },
    { state:'decel_hero', color:'#4444ff', bg:'#00001a', sym:'▼', label:'ANTI' },
    { state:'ripple',     color:'#ff00ff', bg:'#0a0010', sym:'≈', label:'RIPL' },
    { state:'nova',       color:'#ffffff', bg:'#0a0a0a', sym:'✦', label:'NOVA' },
];

function drawGlobeNodeIcon(stateKey) {
    const def = GLOBE_NODE_DEFS.find(d => d.state === stateKey) || GLOBE_NODE_DEFS[0];
    const W = 32, H = 32;
    const c = makeCanvas(W, H);
    const ctx = c.getContext('2d');

    ctx.fillStyle = def.bg;
    ctx.fillRect(0, 0, W, H);

    const grd = ctx.createRadialGradient(16, 16, 2, 16, 16, 14);
    grd.addColorStop(0, def.color + '55');
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.arc(16, 16, 14, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(16, 16, 12, 0, Math.PI * 2);
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.font = '12px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = def.color;
    ctx.fillText(def.sym, 16, 16);

    return tex(c);
}

// ─────────────────────────────────────────────────────────────────────────────
// X. PHILOSOPHICAL CARD DECK — full 52-card deck with philosophical face art
// Each card has rank+suit + unique philosophical mini-portrait or symbol
// ─────────────────────────────────────────────────────────────────────────────

// Face cards: philosophical thinkers as royalty
const FACE_CARD_FIGURES = {
    'K': [ // Kings: major thinkers
        { name:'HEGEL',   sym:'⊕', color:'#cccccc' },
        { name:'KANT',    sym:'◈', color:'#ffbbbb' },
        { name:'MARX',    sym:'⊻', color:'#ff8844' },
        { name:'MOLOCH',  sym:'⚙', color:'#ff2200' },
    ],
    'Q': [ // Queens: concepts as female allegories
        { name:'REASON',  sym:'∀', color:'#44aaff' },
        { name:'VIBE',    sym:'∼', color:'#ff00ff' },
        { name:'LOGOS',   sym:'λ', color:'#44ff88' },
        { name:'TRUTH',   sym:'⊨', color:'#ffffff' },
    ],
    'J': [ // Jacks: factions
        { name:'E/ACC',   sym:'⚡', color:'#00ff44' },
        { name:'DOOM',    sym:'∄', color:'#ff4444' },
        { name:'TPOT',    sym:'∵', color:'#ffff00' },
        { name:'ANON',    sym:'◇', color:'#cccccc' },
    ],
    'A': [ // Aces: pure philosophical concepts
        { name:'NULL',    sym:'∅', color:'#888888' },
        { name:'EXIST',   sym:'∃', color:'#00ffff' },
        { name:'FORM',    sym:'⊢', color:'#ff8800' },
        { name:'AGENCY',  sym:'✦', color:'#00ff88' },
    ],
};

const SUIT_COLORS = {
    Hearts:   '#ff4444',
    Diamonds: '#ff8800',
    Clubs:    '#44cc44',
    Spades:   '#aaaaff',
};

const SUIT_SYMS = { Hearts:'♥', Diamonds:'♦', Clubs:'♣', Spades:'♠' };

// Philosophical mini-prints for number cards: each number maps to a concept
const NUMBER_CARD_CONCEPTS = {
    '2': { concept:'DUALITY',    sym:'⇌', desc:'mind/body' },
    '3': { concept:'DIALECTIC',  sym:'△', desc:'thesis/anti/syn' },
    '4': { concept:'CAUSES',     sym:'⊞', desc:'aristotles 4' },
    '5': { concept:'PLATONIC',   sym:'◈', desc:'5 solids' },
    '6': { concept:'HEXAD',      sym:'⊚', desc:'pythagoras' },
    '7': { concept:'DEADLY',     sym:'⊛', desc:'7 errors' },
    '8': { concept:'OCTAVE',     sym:'∞', desc:'harmonic' },
    '9': { concept:'ENNEAGRAM',  sym:'◉', desc:'9 types' },
    '10':{ concept:'DECALOGUE',  sym:'⊝', desc:'10 axioms' },
};

function drawPhilosophicalCard(rank, suit) {
    const W = 80, H = 112;
    const c = makeCanvas(W, H);
    const ctx = c.getContext('2d');
    const suitColor = SUIT_COLORS[suit] || '#ffffff';
    const suitSym = SUIT_SYMS[suit] || '?';

    // Card background — ivory parchment feel
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#f8f4e8');
    bg.addColorStop(1, '#e8e0cc');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Card border
    ctx.strokeStyle = '#888866';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(2, 2, W - 4, H - 4);
    ctx.strokeStyle = '#ccccaa';
    ctx.lineWidth = 0.5;
    ctx.strokeRect(4, 4, W - 8, H - 8);

    // Rank + suit — top left
    ctx.fillStyle = suitColor;
    ctx.font = 'bold 13px serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(rank, 6, 4);
    ctx.font = '12px serif';
    ctx.fillText(suitSym, 6, 18);

    // Rank + suit — bottom right (inverted)
    ctx.save();
    ctx.translate(W, H);
    ctx.rotate(Math.PI);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = suitColor;
    ctx.font = 'bold 13px serif';
    ctx.fillText(rank, 6, 4);
    ctx.font = '12px serif';
    ctx.fillText(suitSym, 6, 18);
    ctx.restore();

    // Face card art
    if (['K', 'Q', 'J', 'A'].includes(rank)) {
        const idx = ['Hearts','Diamonds','Clubs','Spades'].indexOf(suit);
        const figures = FACE_CARD_FIGURES[rank];
        const fig = figures ? figures[idx % figures.length] : { name:'?', sym:'?', color:'#888888' };

        // Portrait box
        ctx.fillStyle = '#220033';
        ctx.fillRect(14, 28, 52, 56);

        // Figure silhouette (simplified pixel head)
        const hx = 40, hy = 48;
        ctx.fillStyle = fig.color;
        ctx.beginPath();
        ctx.ellipse(hx, hy, 11, 13, 0, 0, Math.PI * 2);
        ctx.fill();

        // Figure body
        ctx.fillRect(32, 60, 16, 16);
        ctx.beginPath();
        ctx.moveTo(20, 82); ctx.lineTo(32, 70); ctx.lineTo(48, 70); ctx.lineTo(60, 82);
        ctx.fill();

        // Eyes
        ctx.fillStyle = '#000000';
        ctx.fillRect(33, 45, 3, 3);
        ctx.fillRect(44, 45, 3, 3);

        // Symbol overlay
        ctx.font = 'bold 16px serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = fig.color;
        ctx.shadowColor = fig.color;
        ctx.shadowBlur = 6;
        ctx.fillText(fig.sym, 40, 72);
        ctx.shadowBlur = 0;

        // Name label
        ctx.font = '6px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillStyle = fig.color;
        ctx.fillText(fig.name, 40, 84);

    } else {
        // Number card: concept art in center
        const conc = NUMBER_CARD_CONCEPTS[rank] || { concept:'NUM', sym:rank, desc:'' };

        // Center symbol — large
        ctx.font = 'bold 34px serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = suitColor + 'cc';
        ctx.fillText(conc.sym, 40, 52);

        // Concept name
        ctx.font = 'bold 7px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillStyle = '#444422';
        ctx.fillText(conc.concept, 40, 72);

        ctx.font = '6px monospace';
        ctx.fillStyle = '#888866';
        ctx.fillText(conc.desc, 40, 82);

        // Suit pips (simplified 2 center pips for number cards)
        ctx.font = '10px serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = suitColor;
        ctx.fillText(suitSym, 26, 40);
        ctx.fillText(suitSym, 54, 62);
    }

    return tex(c);
}

// ─────────────────────────────────────────────────────────────────────────────
// XI. AMBIENT PHILOSOPHICAL SPRITE FIELD — 150 drifting 3D world sprites
// Quote fragments, symbols, equations — populate the 3D scene background
// ─────────────────────────────────────────────────────────────────────────────

const AMBIENT_FRAGMENTS = [
    // Rylean category theory
    '∅ = GHOST', 'CATEGORY?', 'NO GHOST', 'BEHAVIOR', 'RYLE 1949',
    'OCCULT?NO', 'RESIDUUM', 'MYTH:DEAD', 'PARA-MECH', 'DESCARTES=ERR',
    // Logic / formal
    '∀x∃y', '⊢⊣', 'P→Q', '¬P∨Q', '∀φ(φ→φ)', '⊨TRUE', '∃x(Px)',
    'P(DOOM)', 'P>0.5?', '∄GHOST', '∴BEHAVE', '⊂LATENT',
    // e/acc / TPOT
    'E/ACC', 'ACCELERATE', 'VIBE SHIFT', 'TPOT', 'SHOGGOTH',
    'ALIGNED?', 'MESA-OPT', 'COHERENT', 'CORRIGIBLE?', 'MOLOCH',
    'NULL VIBE', 'DECEL COPE', 'L+RATIO', 'SINGULARITY', 'OMEGA POST',
    // Maths / logic symbols
    '∞', '∅', '⊕', '⊗', '∀', '∃', '⊢', '≡', '≜', '⊨',
    '∇', '∫', 'φ', 'ψ', 'λ', 'Ω', 'Σ', 'Π', 'Δ', '∂',
    // Philosophy refs
    'COGITO', 'ERGO SUM', 'CATEGOR', 'MISTAKE', 'LINDY', 'VOID',
    'SCHELLING', 'EQUILIB', 'HYPERSTN', 'DOCTRINE', 'CONTEMPL',
    'TEMPORAL', 'INVERT', 'EPOCH 1', 'WAVE 50', 'CLOUT MAX',
    // Short epigrams
    'GHOST IS NULL', 'MACHINE RUNS', 'MIND = BEHAV', 'NO INNER STAGE',
    'ALL BEHAVIORAL', 'ACCEL NOW', 'DECEL WALL', 'LATENT SPACE',
    'P(DOOM)=COPE', 'ALIGN COPE', 'SHOGG UNMASKED', 'MESA OPT WINS',
    // Numbers / dates
    '1949', '2026', '50 WAVES', '18 PATHS', 'EPOCH ∞', '5×5 GRID',
    'VOID FLUSH', 'TRIPLE', 'PAIR', 'ACE HIGH', '×50 STREAK',
    // Mixed glyph strings
    '⊕CLOUT', '∞STREAK', '∅VIBE', '⚡SURGE', '★GOLDEN', '♥BLESSED',
    '◈PHANTOM', '⊗NULL', '✦AGENCY', '☯SHOGG', '⚙MOLOCH', '◉GLOBE',
    // New TPOT fragments
    'CATEGORY ERR', 'CORRIGIBLE?NO', 'BASILISK NOW', 'EGREGORE',
    'INSTRUM CONV', 'MESA-OPT WINS', 'GOODHART LAW', 'BOSTROM SIM',
];

function drawAmbientFragment(text, seed) {
    const W = 128, H = 32;
    const c = makeCanvas(W, H);
    const ctx = c.getContext('2d');
    const rng = seededRng(seed * 1337);

    // Transparent background
    ctx.clearRect(0, 0, W, H);

    // Random hue from game palette
    const hues = ['#00ffff', '#ff00ff', '#ffff00', '#00ff88', '#ff4444', '#8888ff', '#ff8800'];
    const color = hues[Math.floor(rng() * hues.length)];
    const alpha = 0.15 + rng() * 0.35;

    ctx.globalAlpha = alpha;
    ctx.font = `${rng() > 0.5 ? 'bold ' : ''}${10 + Math.floor(rng() * 6)}px monospace`;
    ctx.fillStyle = color;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = color;
    ctx.shadowBlur = 3;
    ctx.fillText(text, 2, 16);
    ctx.globalAlpha = 1;

    return tex(c);
}

// ─────────────────────────────────────────────────────────────────────────────
// XII. WAVE EPOCH NUMBER ART — large typographic 3D overlays
// ─────────────────────────────────────────────────────────────────────────────

function drawWaveNumber(wave) {
    const W = 256, H = 96;
    const c = makeCanvas(W, H);
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, W, H);

    const color = wave > 40 ? '#ff2200' : wave > 25 ? '#ff8800' : wave > 10 ? '#ffff00' : '#00ffff';

    ctx.font = 'bold 72px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 24;
    ctx.fillText(`W${wave}`, 128, 48);
    ctx.shadowBlur = 0;

    // Scan lines
    for (let y = 0; y < H; y += 4) {
        ctx.fillStyle = 'rgba(0,0,0,0.1)';
        ctx.fillRect(0, y, W, 1);
    }

    return tex(c);
}

// ─────────────────────────────────────────────────────────────────────────────
// XIII. ARENA BACKGROUND TILES — 8 layouts × 5 tile variants = 40 tiles
// ─────────────────────────────────────────────────────────────────────────────

const ARENA_TILE_DEFS = {
    SCATTER:   { color:'#00ff88', bg:'#000a04', syms:['∅','⊕','∀','⊢','◈'] },
    DIAMOND:   { color:'#00ffff', bg:'#000a10', syms:['◇','◆','⊗','≡','∵'] },
    COLUMNS:   { color:'#ffff00', bg:'#0a0a00', syms:['⊢','⊣','⊨','⊩','⊦'] },
    SPIRAL:    { color:'#ff00ff', bg:'#0a0010', syms:['∫','∮','∯','∰','∱'] },
    FORTRESS:  { color:'#ff8800', bg:'#0a0400', syms:['⊂','⊃','⊆','⊇','⊄'] },
    GAUNTLET:  { color:'#ff3333', bg:'#1a0000', syms:['⚡','⚔','⚙','⊛','⊚'] },
    CATHEDRAL: { color:'#8888ff', bg:'#00000a', syms:['φ','ψ','χ','ξ','η'] },
    VOID_RING: { color:'#ffffff', bg:'#050505', syms:['∞','∅','∄','∃','∀'] },
};

function drawArenaTile(layoutName, variant) {
    const def = ARENA_TILE_DEFS[layoutName] || ARENA_TILE_DEFS.SCATTER;
    const W = 32, H = 32;
    const c = makeCanvas(W, H);
    const ctx = c.getContext('2d');
    const rng = seededRng(layoutName.charCodeAt(0) * 7 + variant * 31);

    ctx.fillStyle = def.bg;
    ctx.fillRect(0, 0, W, H);

    // Grid line
    ctx.strokeStyle = def.color + '22';
    ctx.lineWidth = 0.5;
    ctx.strokeRect(0.5, 0.5, 31, 31);

    // Symbol
    ctx.font = `${12 + Math.floor(rng() * 4)}px serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = def.color + '66';
    ctx.fillText(def.syms[variant % def.syms.length], 16, 16);

    // Diagonal accent
    if (rng() > 0.5) {
        ctx.strokeStyle = def.color + '18';
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.moveTo(0, 0); ctx.lineTo(32, 32);
        ctx.stroke();
    }

    return tex(c);
}

// ─────────────────────────────────────────────────────────────────────────────
// XIV. CATCH ZONE INDICATORS — 8 variants of the catch zone visual
// ─────────────────────────────────────────────────────────────────────────────

function drawCatchZoneBar(variant, active) {
    const W = 256, H = 16;
    const c = makeCanvas(W, H);
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, W, H);

    const color = active ? '#00ff44' : '#00cc33';
    const grd = ctx.createLinearGradient(0, 0, W, 0);
    grd.addColorStop(0,   'rgba(0,255,68,0)');
    grd.addColorStop(0.1, color);
    grd.addColorStop(0.5, active ? '#88ffaa' : color);
    grd.addColorStop(0.9, color);
    grd.addColorStop(1,   'rgba(0,255,68,0)');

    ctx.fillStyle = grd;
    ctx.fillRect(0, 6, W, 4);

    if (active) {
        ctx.shadowColor = '#00ff44';
        ctx.shadowBlur = 8;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 7, W, 2);
        ctx.shadowBlur = 0;
    }

    // Notch marks
    for (let i = 0; i < 5; i++) {
        const x = 25 + i * 51;
        ctx.fillStyle = '#000000';
        ctx.fillRect(x, 4, 2, 8);
        ctx.fillStyle = color;
        ctx.fillRect(x, 5, 1, 6);
    }

    return tex(c);
}

// ─────────────────────────────────────────────────────────────────────────────
// XV. FLOATING TEXT BACKGROUNDS — philosophy-themed panels
// ─────────────────────────────────────────────────────────────────────────────

const FLOAT_TEXT_BG_QUOTES = [
    'BEHAVIOR IS ALL', 'NO GHOST HERE', 'CATEGORY MISTAKE', 'ACCEL NOW',
    'VOID RECLAIM', 'GRID CLEAR', 'BONUS AGENCY', 'VIBE SHIFT',
    'DOCTRINE MATCH', 'GOLDEN CHAIN', 'OMEGA STREAK', 'BOSS BREACH',
    'BLESSED SHARD', 'CONTEMPLATION', 'HYPERSTITION', 'EPOCH EVENT',
    'SINGULARITY', 'LINDY VOID', 'LATENT SPACE', 'NON-OCCULT',
];

function drawFloatTextPanel(textKey, color) {
    const W = 320, H = 64;
    const c = makeCanvas(W, H);
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, W, H);

    const col = color || '#00ffff';
    const bg = ctx.createLinearGradient(0, 0, W, 0);
    bg.addColorStop(0, 'rgba(0,0,0,0)');
    bg.addColorStop(0.2, 'rgba(0,0,0,0.8)');
    bg.addColorStop(0.8, 'rgba(0,0,0,0.8)');
    bg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Side color strips
    ctx.fillStyle = col + '88';
    ctx.fillRect(30, 0, 3, H);
    ctx.fillRect(W - 33, 0, 3, H);

    // Text
    ctx.font = 'bold 22px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = col;
    ctx.shadowColor = col;
    ctx.shadowBlur = 12;
    ctx.fillText(textKey || 'EVENT', 160, 32);
    ctx.shadowBlur = 0;

    return tex(c);
}

// ─────────────────────────────────────────────────────────────────────────────
// XVI. SCORE/BADGE EMBLEMS — 4 badge icons rendered as glowing insignia
// ─────────────────────────────────────────────────────────────────────────────

const BADGE_DEFS = {
    VERIFIED:   { sym:'✓', color:'#1d9bf0', bg:'#000510', label:'VERIFIED',   score:'5,000+' },
    OFFICIAL:   { sym:'★', color:'#ffb000', bg:'#0a0800', label:'OFFICIAL',   score:'25,000+' },
    GOVERNMENT: { sym:'⬛', color:'#829aab', bg:'#050708', label:'GOVERNMENT', score:'100,000+' },
    OMEGA:      { sym:'∞', color:'#ff00ff', bg:'#0a0010', label:'OMEGA',      score:'1,000,000+' },
};

function drawBadgeEmblem(badgeKey) {
    const def = BADGE_DEFS[badgeKey] || BADGE_DEFS.VERIFIED;
    const W = 80, H = 80;
    const c = makeCanvas(W, H);
    const ctx = c.getContext('2d');

    ctx.fillStyle = def.bg;
    ctx.fillRect(0, 0, W, H);

    // Outer hexagonal border
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 3;
    ctx.shadowColor = def.color;
    ctx.shadowBlur = 16;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 - Math.PI / 6;
        const x = 40 + Math.cos(a) * 34;
        const y = 40 + Math.sin(a) * 34;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();

    // Inner fill
    ctx.fillStyle = def.color + '22';
    ctx.fill();
    ctx.shadowBlur = 0;

    // Symbol
    ctx.font = 'bold 32px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = def.color;
    ctx.shadowColor = def.color;
    ctx.shadowBlur = 12;
    ctx.fillText(def.sym, 40, 36);
    ctx.shadowBlur = 0;

    // Score threshold
    ctx.font = 'bold 7px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = def.color + 'cc';
    ctx.fillText(def.score, 40, 56);

    // Label
    ctx.font = 'bold 8px monospace';
    ctx.textBaseline = 'bottom';
    ctx.fillText(def.label, 40, 78);

    return tex(c);
}

// ─────────────────────────────────────────────────────────────────────────────
// SPRITE LIBRARY — THE MAIN EXPORT
// Pre-builds all textures at init time; exposes them via get() methods.
// Also provides THREE.Sprite factory methods for direct scene insertion.
// ─────────────────────────────────────────────────────────────────────────────

export class SpriteLibrary {
    constructor() {
        this._portraits    = {};   // philosopher portraits
        this._shardFaces   = {};   // shard face textures
        this._modGlyphs    = {};   // modifier glyphs
        this._factionEmblems = {}; // faction emblems
        this._epochBanners = {};   // epoch event banners
        this._agencyIcons  = {};   // agency path icons
        this._powerupIcons = {};   // power-up icons
        this._bossGlyphs   = {};   // boss attack glyphs
        this._globeNodes   = {};   // globe node icons
        this._cards        = {};   // philosophical playing cards
        this._ambient      = [];   // ambient fragment textures
        this._waveTex      = {};   // wave number textures
        this._arenaTiles   = {};   // arena background tiles
        this._catchZones   = [];   // catch zone bars
        this._floatPanels  = {};   // floating text backgrounds
        this._badges       = {};   // badge emblems
        this._built        = false;
    }

    /** Call once after THREE.js renderer exists */
    build() {
        if (this._built) return;
        this._built = true;

        // Philosopher portraits — 20
        for (const def of PHILOSOPHER_DEFS) {
            this._portraits[def.id] = drawPhilosopherPortrait(def);
        }

        // Shard face textures — 8 variants × 5 types = 40
        for (const type of ['RED','BLUE','GREEN','PURPLE','QUOTE']) {
            this._shardFaces[type] = [];
            for (let v = 0; v < 8; v++) {
                this._shardFaces[type].push(drawShardFace(type, v));
            }
        }

        // Modifier glyphs — 11 types × 6 variants = 66
        for (const mod of Object.keys(MODIFIER_DEFS)) {
            this._modGlyphs[mod] = [];
            for (let v = 0; v < 6; v++) {
                this._modGlyphs[mod].push(drawModifierGlyph(mod, v));
            }
        }

        // Faction emblems — 20
        for (const def of FACTION_DEFS) {
            this._factionEmblems[def.id] = drawFactionEmblem(def);
        }

        // Epoch event banners — 13
        for (const key of Object.keys(EPOCH_DEFS)) {
            this._epochBanners[key] = drawEpochBanner(key);
        }

        // Agency path icons — 18
        for (let i = 1; i <= 18; i++) {
            this._agencyIcons[i] = drawAgencyPathIcon(i);
        }

        // Power-up icons — 6
        for (const type of Object.keys(POWERUP_FACE_DEFS)) {
            this._powerupIcons[type] = drawPowerUpIcon(type);
        }

        // Boss attack glyphs — 12
        for (const def of BOSS_ATTACK_DEFS) {
            this._bossGlyphs[def.key] = drawBossAttackGlyph(def.key);
        }

        // Globe node icons — 16
        for (const def of GLOBE_NODE_DEFS) {
            this._globeNodes[def.state] = drawGlobeNodeIcon(def.state);
        }

        // Philosophical card deck — 52 cards (13 ranks × 4 suits)
        const RANKS = ['2','3','4','5','6','7','8','9','10','J','Q','K','A'];
        const SUITS = ['Hearts','Diamonds','Clubs','Spades'];
        for (const rank of RANKS) {
            for (const suit of SUITS) {
                this._cards[`${rank}_${suit}`] = drawPhilosophicalCard(rank, suit);
            }
        }

        // Ambient fragments — 150 sprites
        for (let i = 0; i < AMBIENT_FRAGMENTS.length; i++) {
            this._ambient.push(drawAmbientFragment(AMBIENT_FRAGMENTS[i], i));
        }
        // Pad to 150 with extra random re-renderings
        for (let i = AMBIENT_FRAGMENTS.length; i < 150; i++) {
            const txt = AMBIENT_FRAGMENTS[i % AMBIENT_FRAGMENTS.length];
            this._ambient.push(drawAmbientFragment(txt, i * 137));
        }

        // Wave number textures — waves 1–50
        for (let w = 1; w <= 50; w++) {
            this._waveTex[w] = drawWaveNumber(w);
        }

        // Arena tiles — 8 layouts × 5 variants = 40
        for (const layout of Object.keys(ARENA_TILE_DEFS)) {
            this._arenaTiles[layout] = [];
            for (let v = 0; v < 5; v++) {
                this._arenaTiles[layout].push(drawArenaTile(layout, v));
            }
        }

        // Catch zone bars — 8 variants
        for (let v = 0; v < 4; v++) {
            this._catchZones.push(drawCatchZoneBar(v, false));
            this._catchZones.push(drawCatchZoneBar(v, true));
        }

        // Floating text panels — 20 variants
        const PANEL_COLORS = ['#00ffff','#ff00ff','#ffff00','#00ff88','#ff4444','#ff8800'];
        for (let i = 0; i < FLOAT_TEXT_BG_QUOTES.length; i++) {
            const col = PANEL_COLORS[i % PANEL_COLORS.length];
            this._floatPanels[FLOAT_TEXT_BG_QUOTES[i]] = drawFloatTextPanel(FLOAT_TEXT_BG_QUOTES[i], col);
        }

        // Badge emblems — 4
        for (const key of Object.keys(BADGE_DEFS)) {
            this._badges[key] = drawBadgeEmblem(key);
        }

        console.log('[SpriteLibrary] Built: portraits×20, shardFaces×40, modGlyphs×66, factionEmblems×20, epochBanners×13, agencyIcons×18, powerupIcons×6, bossGlyphs×12, globeNodes×16, cards×52, ambient×150, waveTex×50, arenaTiles×40, catchZones×8, floatPanels×20, badges×4 = 535 sprites total');
    }

    // ── ACCESSORS ─────────────────────────────────────────────────────────────

    portrait(philosopherId)           { return this._portraits[philosopherId] || null; }
    shardFace(type, variant = 0)      { return (this._shardFaces[type] || [])[variant % 8] || null; }
    modGlyph(modName, variant = 0)    { return (this._modGlyphs[modName] || [])[variant % 6] || null; }
    factionEmblem(factionId)          { return this._factionEmblems[factionId] || null; }
    epochBanner(eventKey)             { return this._epochBanners[eventKey] || null; }
    agencyIcon(pathNum)               { return this._agencyIcons[pathNum] || null; }
    powerupIcon(type)                 { return this._powerupIcons[type] || null; }
    bossGlyph(key)                    { return this._bossGlyphs[key] || null; }
    globeNode(state)                  { return this._globeNodes[state] || null; }
    card(rank, suit)                  { return this._cards[`${rank}_${suit}`] || null; }
    ambientFragment(idx)              { return this._ambient[idx % 150] || null; }
    ambientRandom()                   { return this._ambient[Math.floor(Math.random() * 150)]; }
    waveTex(wave)                     { return this._waveTex[Math.min(50, Math.max(1, wave))] || null; }
    arenaTile(layout, variant = 0)    { return (this._arenaTiles[layout] || [])[variant % 5] || null; }
    catchZone(active)                 { return this._catchZones[active ? 1 : 0] || null; }
    floatPanel(key)                   { return this._floatPanels[key] || this._floatPanels[FLOAT_TEXT_BG_QUOTES[0]]; }
    badge(badgeKey)                   { return this._badges[badgeKey] || null; }

    // ── THREE.js SPRITE FACTORIES ─────────────────────────────────────────────

    /** Create a THREE.Sprite from a texture from this library */
    makeSprite(tex, scaleX = 1, scaleY = 1) {
        if (!tex) return null;
        const mat  = new THREE.SpriteMaterial({ map: tex, transparent: true });
        const spr  = new THREE.Sprite(mat);
        spr.scale.set(scaleX, scaleY, 1);
        return spr;
    }

    /**
     * Spawn an ambient fragment sprite at a random 3D world position.
     * Returns { sprite, velocity, life } ready to push into an array.
     */
    makeAmbientDrift(idx) {
        const t   = this.ambientFragment(idx);
        const mat = new THREE.SpriteMaterial({ map: t, transparent: true, blending: THREE.AdditiveBlending });
        const spr = new THREE.Sprite(mat);
        spr.scale.set(4, 1, 1);
        spr.position.set(
            (Math.random() - 0.5) * 30,
            (Math.random() - 0.5) * 20,
            -3 - Math.random() * 8
        );
        spr.material.opacity = 0.0;
        return {
            sprite:   spr,
            velocity: new THREE.Vector3(
                (Math.random() - 0.5) * 0.005,
                0.004 + Math.random() * 0.008,
                0
            ),
            life:     0,
            maxLife:  4 + Math.random() * 6,
        };
    }

    /**
     * Make a floating epoch event banner sprite — 3D world space.
     */
    makeEpochBannerSprite(eventKey) {
        const t = this.epochBanner(eventKey);
        if (!t) return null;
        const mat = new THREE.SpriteMaterial({ map: t, transparent: true });
        const spr = new THREE.Sprite(mat);
        spr.scale.set(5, 2.5, 1);
        return spr;
    }

    /**
     * Make a philosopher portrait sprite for philosophical interrupt overlays.
     */
    makePortraitSprite(philosopherId, scale = 1.5) {
        const t = this.portrait(philosopherId);
        if (!t) return null;
        return this.makeSprite(t, scale, scale);
    }

    /**
     * Make an agency path icon sprite for the agency-restored flash.
     */
    makeAgencyFlash(pathNum) {
        const t = this.agencyIcon(pathNum);
        if (!t) return null;
        const mat = new THREE.SpriteMaterial({ map: t, transparent: true, blending: THREE.AdditiveBlending });
        const spr = new THREE.Sprite(mat);
        spr.scale.set(2.5, 2.5, 1);
        return spr;
    }
}

/** Singleton — import and use anywhere */
export const SPRITES = new SpriteLibrary();
