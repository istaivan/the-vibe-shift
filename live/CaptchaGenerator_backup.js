/**
 * CaptchaGenerator.js  v1.75
 *
 * Generates all 22 CAPTCHA concept images procedurally via HTML5 Canvas.
 * Each concept gets a unique 3×3 grid of 64×64-px tiles, drawn with
 * themed pixel-art / icon-art. The result is a data-URL that can be
 * dropped straight into an <img> tag — no network required, always ships
 * in the zip.
 *
 * Usage:
 *   import { renderCaptcha } from './CaptchaGenerator.js';
 *   const dataUrl = renderCaptcha('THE GHOST IN THE MACHINE.');
 */

// ─── Shared drawing helpers ────────────────────────────────────────────────

function mkCanvas(w = 192, h = 192) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return [c, c.getContext('2d')];
}

function noise(ctx, x, y, w, h, alpha = 0.06) {
    for (let i = 0; i < w * h * 0.15; i++) {
        ctx.fillStyle = `rgba(255,255,255,${Math.random() * alpha})`;
        ctx.fillRect(x + Math.random() * w | 0, y + Math.random() * h | 0, 1, 1);
    }
}

function grid3x3(ctx, drawTile) {
    // Draws a 3×3 CAPTCHA-style grid. drawTile(ctx,col,row,x,y,size) is called per cell.
    const size = 60, pad = 2, off = 4;
    for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
            const x = off + c * (size + pad);
            const y = off + r * (size + pad);
            drawTile(ctx, c, r, x, y, size);
        }
    }
}

// Draw the outer reCAPTCHA-style chrome
function chrome(ctx, label, W = 192, H = 192) {
    // Header bar ONLY — never fills the tile area
    ctx.fillStyle = '#4a90e2';
    ctx.fillRect(0, 0, W, 30);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 9px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Select all squares with:', 6, 11);
    ctx.font = 'bold 10px Arial, sans-serif';
    let lbl = label.replace(/\.$/, '').toUpperCase();
    if (lbl.length > 30) lbl = lbl.slice(0, 28) + '…';
    ctx.fillText(lbl, 6, 24);

    // Thin divider under header
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, 30); ctx.lineTo(W, 30); ctx.stroke();

    // Footer strip — sits exactly at bottom of tile grid
    const TILE = 60, PAD = 2, OX = 4, OY = 30;
    const gridBottom = OY + 3 * (TILE + PAD) - PAD; // = 214
    const footerY = gridBottom;
    ctx.fillStyle = '#f9f9f9';
    ctx.fillRect(0, footerY, W, 22);
    ctx.strokeStyle = '#e0e0e0';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, footerY); ctx.lineTo(W, footerY); ctx.stroke();
    ctx.fillStyle = '#4a90e2';
    ctx.font = 'bold 7px Arial';
    ctx.textAlign = 'right';
    ctx.fillText('reCAPTCHA', W - 4, footerY + 10);
    ctx.fillStyle = '#aaa';
    ctx.font = '6px Arial';
    ctx.fillText('Privacy · Terms', W - 4, footerY + 19);

    // White grid lines between the 9 tiles (drawn last so they sit on top)
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = PAD;
    for (let i = 1; i < 3; i++) {
        const gx = OX + i * (TILE + PAD) - PAD / 2;
        ctx.beginPath(); ctx.moveTo(gx, OY); ctx.lineTo(gx, OY + 3 * (TILE + PAD)); ctx.stroke();
        const gy = OY + i * (TILE + PAD) - PAD / 2;
        ctx.beginPath(); ctx.moveTo(OX, gy); ctx.lineTo(OX + 3 * (TILE + PAD), gy); ctx.stroke();
    }
}

// ─── Tile drawing vocabularies ─────────────────────────────────────────────

function tileGhost(ctx, x, y, s, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    // Body
    const grd = ctx.createRadialGradient(x + s * 0.5, y + s * 0.35, 2, x + s * 0.5, y + s * 0.4, s * 0.38);
    grd.addColorStop(0, '#e8e8ff'); grd.addColorStop(1, '#9999cc');
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.arc(x + s * 0.5, y + s * 0.38, s * 0.3, Math.PI, 0, false);
    ctx.lineTo(x + s * 0.8, y + s * 0.78);
    // Wavy hem
    for (let i = 0; i <= 4; i++) {
        const wx = x + s * 0.8 - i * (s * 0.15);
        const wy = y + s * 0.78 + (i % 2 === 0 ? s * 0.06 : 0);
        ctx.lineTo(wx, wy);
    }
    ctx.lineTo(x + s * 0.2, y + s * 0.78);
    ctx.closePath();
    ctx.fill();
    // Eyes
    ctx.fillStyle = '#222';
    ctx.beginPath(); ctx.arc(x + s * 0.38, y + s * 0.36, s * 0.055, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + s * 0.62, y + s * 0.36, s * 0.055, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
}

function tileMachine(ctx, x, y, s, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    // Box body
    ctx.fillStyle = '#bbb';
    ctx.fillRect(x + s * 0.15, y + s * 0.25, s * 0.7, s * 0.55);
    ctx.strokeStyle = '#555'; ctx.lineWidth = 1.5;
    ctx.strokeRect(x + s * 0.15, y + s * 0.25, s * 0.7, s * 0.55);
    // Gear
    ctx.fillStyle = '#777';
    ctx.beginPath(); ctx.arc(x + s * 0.5, y + s * 0.52, s * 0.15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#aaa';
    ctx.beginPath(); ctx.arc(x + s * 0.5, y + s * 0.52, s * 0.07, 0, Math.PI * 2); ctx.fill();
    // Crank
    ctx.strokeStyle = '#444'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + s * 0.65, y + s * 0.25); ctx.lineTo(x + s * 0.65, y + s * 0.12);
    ctx.lineTo(x + s * 0.72, y + s * 0.12); ctx.stroke();
    ctx.restore();
}

function tileZombie(ctx, x, y, s, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    // Body — faint/translucent
    ctx.fillStyle = `rgba(180,220,180,${0.6 * alpha})`;
    ctx.fillRect(x + s * 0.3, y + s * 0.45, s * 0.4, s * 0.4);
    // Head
    ctx.fillStyle = `rgba(200,230,200,${0.7 * alpha})`;
    ctx.beginPath(); ctx.arc(x + s * 0.5, y + s * 0.32, s * 0.22, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#888'; ctx.lineWidth = 1;
    ctx.stroke();
    // X eyes
    ctx.strokeStyle = '#555'; ctx.lineWidth = 1.5;
    ['M', 'B'].forEach((_, i) => {
        const ex = x + s * (0.38 + i * 0.24);
        const ey = y + s * 0.30;
        ctx.beginPath(); ctx.moveTo(ex - 4, ey - 4); ctx.lineTo(ex + 4, ey + 4); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(ex + 4, ey - 4); ctx.lineTo(ex - 4, ey + 4); ctx.stroke();
    });
    ctx.restore();
}

function tileShoggoth(ctx, x, y, s, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    // Blob body
    const g = ctx.createRadialGradient(x + s * 0.5, y + s * 0.55, 2, x + s * 0.5, y + s * 0.55, s * 0.4);
    g.addColorStop(0, '#1a3a1a'); g.addColorStop(1, '#050f05');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x + s * 0.5, y + s * 0.58, s * 0.36, s * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    // Random eyes
    const eyePositions = [[0.32, 0.42], [0.55, 0.38], [0.68, 0.52], [0.4, 0.58], [0.6, 0.64]];
    eyePositions.forEach(([ex, ey]) => {
        ctx.fillStyle = '#00ff00';
        ctx.beginPath(); ctx.arc(x + s * ex, y + s * ey, s * 0.045, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#003300';
        ctx.beginPath(); ctx.arc(x + s * ex, y + s * ey, s * 0.018, 0, Math.PI * 2); ctx.fill();
    });
    // Tentacles
    ctx.strokeStyle = '#0a2a0a'; ctx.lineWidth = 2;
    [[0.2, 0.7], [0.5, 0.82], [0.8, 0.72]].forEach(([tx, ty]) => {
        ctx.beginPath();
        ctx.moveTo(x + s * 0.5, y + s * 0.58);
        ctx.quadraticCurveTo(x + s * tx * 0.7, y + s * 0.65, x + s * tx, y + s * ty);
        ctx.stroke();
    });
    ctx.restore();
}

function tileUniversity(ctx, x, y, s, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    // Pillared building
    ctx.fillStyle = '#e8d8b0';
    ctx.fillRect(x + s * 0.1, y + s * 0.3, s * 0.8, s * 0.55);
    // Pediment roof
    ctx.fillStyle = '#d4c090';
    ctx.beginPath();
    ctx.moveTo(x + s * 0.05, y + s * 0.3);
    ctx.lineTo(x + s * 0.5, y + s * 0.08);
    ctx.lineTo(x + s * 0.95, y + s * 0.3);
    ctx.closePath(); ctx.fill();
    // Pillars
    ctx.fillStyle = '#f0e8d0';
    [0.18, 0.35, 0.52, 0.69].forEach(px => {
        ctx.fillRect(x + s * px, y + s * 0.3, s * 0.08, s * 0.55);
    });
    ctx.fillStyle = '#555'; ctx.font = `bold ${s * 0.12}px serif`;
    ctx.textAlign = 'center';
    ctx.fillText('UNIVERSITY', x + s * 0.5, y + s * 0.92);
    ctx.restore();
}

function tileDescartes(ctx, x, y, s, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    // Portrait silhouette — Descartes' famous wig
    ctx.fillStyle = '#f5deb3';
    ctx.beginPath(); ctx.arc(x + s * 0.5, y + s * 0.38, s * 0.22, 0, Math.PI * 2); ctx.fill();
    // Wig
    ctx.fillStyle = '#ddd';
    ctx.beginPath();
    ctx.arc(x + s * 0.5, y + s * 0.26, s * 0.28, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#e8e8e8';
    ctx.beginPath(); ctx.ellipse(x + s * 0.28, y + s * 0.45, s * 0.1, s * 0.22, -0.3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + s * 0.72, y + s * 0.45, s * 0.1, s * 0.22, 0.3, 0, Math.PI * 2); ctx.fill();
    // "I THINK" label
    ctx.fillStyle = '#333'; ctx.font = `${s * 0.1}px serif`;
    ctx.textAlign = 'center';
    ctx.fillText('COGITO', x + s * 0.5, y + s * 0.76);
    ctx.fillText('ERGO SUM', x + s * 0.5, y + s * 0.88);
    ctx.restore();
}

function tileBrain(ctx, x, y, s, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#e8a0a0';
    // Simple brain shape — two lobes
    ctx.beginPath();
    ctx.arc(x + s * 0.38, y + s * 0.45, s * 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + s * 0.62, y + s * 0.45, s * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c06060'; ctx.lineWidth = 1;
    // Folds
    ctx.beginPath(); ctx.moveTo(x + s * 0.28, y + s * 0.38); ctx.quadraticCurveTo(x + s * 0.38, y + s * 0.28, x + s * 0.5, y + s * 0.35); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + s * 0.22, y + s * 0.5); ctx.quadraticCurveTo(x + s * 0.35, y + s * 0.62, x + s * 0.42, y + s * 0.58); ctx.stroke();
    ctx.restore();
}

function tileEacc(ctx, x, y, s, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    // Rising rocket / acceleration
    ctx.fillStyle = '#ff4400';
    ctx.beginPath();
    ctx.moveTo(x + s * 0.5, y + s * 0.1);
    ctx.lineTo(x + s * 0.62, y + s * 0.45);
    ctx.lineTo(x + s * 0.55, y + s * 0.45);
    ctx.lineTo(x + s * 0.55, y + s * 0.75);
    ctx.lineTo(x + s * 0.45, y + s * 0.75);
    ctx.lineTo(x + s * 0.45, y + s * 0.45);
    ctx.lineTo(x + s * 0.38, y + s * 0.45);
    ctx.closePath(); ctx.fill();
    // Flame
    ctx.fillStyle = '#ffaa00';
    ctx.beginPath();
    ctx.moveTo(x + s * 0.42, y + s * 0.75);
    ctx.quadraticCurveTo(x + s * 0.5, y + s * 0.92, x + s * 0.58, y + s * 0.75);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = `bold ${s * 0.11}px monospace`;
    ctx.textAlign = 'center';
    ctx.fillText('E/ACC', x + s * 0.5, y + s * 0.93);
    ctx.restore();
}

function tileSingularity(ctx, x, y, s, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    // Swirling vortex
    const cx = x + s * 0.5, cy = y + s * 0.5;
    for (let r = s * 0.35; r > 2; r -= 4) {
        const hue = (r * 8) % 360;
        ctx.strokeStyle = `hsla(${hue},100%,60%,0.7)`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 1.6);
        ctx.stroke();
    }
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(cx, cy, s * 0.08, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
}

function tileMoloch(ctx, x, y, s, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    // Horned skull silhouette
    ctx.fillStyle = '#550000';
    // Head
    ctx.beginPath(); ctx.arc(x + s * 0.5, y + s * 0.5, s * 0.28, 0, Math.PI * 2); ctx.fill();
    // Horns
    ctx.fillStyle = '#880000';
    ctx.beginPath();
    ctx.moveTo(x + s * 0.3, y + s * 0.3);
    ctx.lineTo(x + s * 0.2, y + s * 0.05);
    ctx.lineTo(x + s * 0.4, y + s * 0.28); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + s * 0.7, y + s * 0.3);
    ctx.lineTo(x + s * 0.8, y + s * 0.05);
    ctx.lineTo(x + s * 0.6, y + s * 0.28); ctx.fill();
    // Eyes — glowing red
    ctx.fillStyle = '#ff0000';
    ctx.beginPath(); ctx.arc(x + s * 0.38, y + s * 0.47, s * 0.06, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + s * 0.62, y + s * 0.47, s * 0.06, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
}

function tileLatentSpace(ctx, x, y, s, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    // Neural net nodes
    ctx.fillStyle = '#000';
    ctx.fillRect(x, y, s, s);
    const nodes = [[0.2, 0.25], [0.2, 0.5], [0.2, 0.75], [0.5, 0.35], [0.5, 0.65], [0.8, 0.5]];
    // Edges
    ctx.strokeStyle = 'rgba(0,255,255,0.3)'; ctx.lineWidth = 0.8;
    nodes.forEach(([ax, ay], i) => {
        nodes.forEach(([bx, by], j) => {
            if (j > i && Math.random() > 0.4) {
                ctx.beginPath();
                ctx.moveTo(x + s * ax, y + s * ay);
                ctx.lineTo(x + s * bx, y + s * by);
                ctx.stroke();
            }
        });
    });
    // Nodes
    nodes.forEach(([nx, ny]) => {
        ctx.fillStyle = '#00ffff';
        ctx.beginPath(); ctx.arc(x + s * nx, y + s * ny, s * 0.055, 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();
}

function tileRyle(ctx, x, y, s, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    // Austere philosopher portrait — rimmed spectacles, tweed
    ctx.fillStyle = '#d4aa70';
    ctx.beginPath(); ctx.arc(x + s * 0.5, y + s * 0.35, s * 0.2, 0, Math.PI * 2); ctx.fill();
    // Spectacles
    ctx.strokeStyle = '#333'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(x + s * 0.39, y + s * 0.34, s * 0.09, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + s * 0.61, y + s * 0.34, s * 0.09, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + s * 0.48, y + s * 0.34); ctx.lineTo(x + s * 0.52, y + s * 0.34); ctx.stroke();
    // Jacket
    ctx.fillStyle = '#4a3728';
    ctx.fillRect(x + s * 0.25, y + s * 0.52, s * 0.5, s * 0.32);
    // Collar / tie
    ctx.fillStyle = '#aaa';
    ctx.beginPath();
    ctx.moveTo(x + s * 0.42, y + s * 0.52);
    ctx.lineTo(x + s * 0.5, y + s * 0.62);
    ctx.lineTo(x + s * 0.58, y + s * 0.52); ctx.fill();
    ctx.fillStyle = '#222'; ctx.font = `${s * 0.09}px serif`;
    ctx.textAlign = 'center';
    ctx.fillText('G. RYLE', x + s * 0.5, y + s * 0.92);
    ctx.restore();
}

function tileSafetyist(ctx, x, y, s, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    // Containment box with padlock
    ctx.fillStyle = '#003333';
    ctx.fillRect(x + s * 0.15, y + s * 0.2, s * 0.7, s * 0.62);
    ctx.strokeStyle = '#00ffff'; ctx.lineWidth = 2;
    ctx.strokeRect(x + s * 0.15, y + s * 0.2, s * 0.7, s * 0.62);
    // Padlock
    ctx.strokeStyle = '#ffd700'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x + s * 0.5, y + s * 0.4, s * 0.12, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = '#ffd700';
    ctx.fillRect(x + s * 0.37, y + s * 0.42, s * 0.26, s * 0.2);
    ctx.fillStyle = '#222'; ctx.font = `bold ${s * 0.11}px monospace`;
    ctx.textAlign = 'center';
    ctx.fillText('CONTAINED', x + s * 0.5, y + s * 0.88);
    ctx.restore();
}

function tileDoom(ctx, x, y, s, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    // P(doom) curve
    ctx.fillStyle = '#111';
    ctx.fillRect(x, y, s, s);
    // Axes
    ctx.strokeStyle = '#888'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x + s * 0.12, y + s * 0.85); ctx.lineTo(x + s * 0.88, y + s * 0.85); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + s * 0.12, y + s * 0.15); ctx.lineTo(x + s * 0.12, y + s * 0.85); ctx.stroke();
    // Rising doom curve
    ctx.strokeStyle = '#ff3300'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + s * 0.12, y + s * 0.75);
    ctx.bezierCurveTo(x + s * 0.4, y + s * 0.72, x + s * 0.6, y + s * 0.4, x + s * 0.88, y + s * 0.18);
    ctx.stroke();
    ctx.fillStyle = '#ff3300'; ctx.font = `bold ${s * 0.11}px monospace`;
    ctx.textAlign = 'center';
    ctx.fillText('P(DOOM)', x + s * 0.5, y + s * 0.96);
    ctx.restore();
}

function tileVolition(ctx, x, y, s, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    // Abstract will-sphere with sparks
    ctx.fillStyle = '#110022';
    ctx.fillRect(x, y, s, s);
    const grd = ctx.createRadialGradient(x + s * 0.5, y + s * 0.5, 2, x + s * 0.5, y + s * 0.5, s * 0.3);
    grd.addColorStop(0, 'rgba(180,0,255,0.9)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grd;
    ctx.beginPath(); ctx.arc(x + s * 0.5, y + s * 0.5, s * 0.3, 0, Math.PI * 2); ctx.fill();
    // Sparks
    ctx.fillStyle = '#ff00ff';
    for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const r = s * (0.3 + Math.random() * 0.08);
        ctx.beginPath();
        ctx.arc(x + s * 0.5 + Math.cos(a) * r, y + s * 0.5 + Math.sin(a) * r, 1.5, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();
}

function tileTimeline(ctx, x, y, s, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#000';
    ctx.fillRect(x, y, s, s);
    // Branching timeline
    ctx.strokeStyle = '#00ffff'; ctx.lineWidth = 1.5;
    const mx = x + s * 0.2, my = y + s * 0.5;
    ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(x + s * 0.5, my); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + s * 0.5, my); ctx.lineTo(x + s * 0.82, y + s * 0.3); ctx.stroke();
    ctx.strokeStyle = '#ff0000';
    ctx.beginPath(); ctx.moveTo(x + s * 0.5, my); ctx.lineTo(x + s * 0.82, y + s * 0.7); ctx.stroke();
    // Dead branch X
    ctx.strokeStyle = '#ff0000'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + s * 0.74, y + s * 0.62); ctx.lineTo(x + s * 0.82, y + s * 0.76); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + s * 0.82, y + s * 0.62); ctx.lineTo(x + s * 0.74, y + s * 0.76); ctx.stroke();
    // Good branch arrow
    ctx.fillStyle = '#00ffff';
    ctx.beginPath();
    ctx.moveTo(x + s * 0.82, y + s * 0.28);
    ctx.lineTo(x + s * 0.78, y + s * 0.33);
    ctx.lineTo(x + s * 0.86, y + s * 0.33); ctx.fill();
    ctx.restore();
}

function tileBehaviorist(ctx, x, y, s, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    // Input → Behavior black box
    ctx.fillStyle = '#222';
    ctx.fillRect(x + s * 0.18, y + s * 0.28, s * 0.64, s * 0.44);
    ctx.strokeStyle = '#aaa'; ctx.lineWidth = 1.5;
    ctx.strokeRect(x + s * 0.18, y + s * 0.28, s * 0.64, s * 0.44);
    ctx.fillStyle = '#888'; ctx.font = `bold ${s * 0.1}px monospace`;
    ctx.textAlign = 'center';
    ctx.fillText('BEHAVIOR', x + s * 0.5, y + s * 0.54);
    // Arrow in
    ctx.strokeStyle = '#00ff00'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + s * 0.04, y + s * 0.5); ctx.lineTo(x + s * 0.18, y + s * 0.5); ctx.stroke();
    ctx.fillStyle = '#00ff00';
    ctx.beginPath(); ctx.moveTo(x + s * 0.18, y + s * 0.47); ctx.lineTo(x + s * 0.22, y + s * 0.5); ctx.lineTo(x + s * 0.18, y + s * 0.53); ctx.fill();
    // Arrow out
    ctx.strokeStyle = '#ff4400'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + s * 0.82, y + s * 0.5); ctx.lineTo(x + s * 0.96, y + s * 0.5); ctx.stroke();
    ctx.fillStyle = '#ff4400';
    ctx.beginPath(); ctx.moveTo(x + s * 0.96, y + s * 0.47); ctx.lineTo(x + s * 0.92, y + s * 0.5); ctx.lineTo(x + s * 0.96, y + s * 0.53); ctx.fill();
    ctx.restore();
}

function tileSupervenience(ctx, x, y, s, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#001122';
    ctx.fillRect(x, y, s, s);
    // Two stacked layers with upward arrow
    ctx.fillStyle = '#334455';
    ctx.fillRect(x + s * 0.1, y + s * 0.55, s * 0.8, s * 0.28);
    ctx.fillStyle = '#445566';
    ctx.fillRect(x + s * 0.1, y + s * 0.2, s * 0.8, s * 0.28);
    ctx.fillStyle = '#fff'; ctx.font = `${s * 0.09}px monospace`;
    ctx.textAlign = 'center';
    ctx.fillText('MENTAL', x + s * 0.5, y + s * 0.38);
    ctx.fillText('PHYSICAL', x + s * 0.5, y + s * 0.73);
    // Upward dependency arrow
    ctx.strokeStyle = '#00ffff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + s * 0.5, y + s * 0.55); ctx.lineTo(x + s * 0.5, y + s * 0.48); ctx.stroke();
    ctx.fillStyle = '#00ffff';
    ctx.beginPath(); ctx.moveTo(x + s * 0.46, y + s * 0.5); ctx.lineTo(x + s * 0.5, y + s * 0.44); ctx.lineTo(x + s * 0.54, y + s * 0.5); ctx.fill();
    ctx.restore();
}

function tileAlignmentResidue(ctx, x, y, s, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#0a0008';
    ctx.fillRect(x, y, s, s);
    // Broken circuit
    ctx.strokeStyle = '#ff0000'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + s * 0.1, y + s * 0.5); ctx.lineTo(x + s * 0.4, y + s * 0.5); ctx.stroke();
    ctx.strokeStyle = '#444'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + s * 0.6, y + s * 0.5); ctx.lineTo(x + s * 0.9, y + s * 0.5); ctx.stroke();
    // Gap sparks
    ctx.fillStyle = '#ff6600';
    for (let i = 0; i < 5; i++) {
        const sx = x + s * (0.42 + Math.random() * 0.16);
        const sy = y + s * (0.38 + Math.random() * 0.24);
        ctx.beginPath(); ctx.arc(sx, sy, 1.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#ff3300'; ctx.font = `bold ${s * 0.1}px monospace`;
    ctx.textAlign = 'center';
    ctx.fillText('MISALIGNED', x + s * 0.5, y + s * 0.88);
    ctx.restore();
}

function tilePdoomGraph(ctx, x, y, s, alpha = 1) {
    // Same as tileDoom but greener for the "P(DOOM) > 0.1" variant
    ctx.save();
    ctx.globalAlpha = alpha;
    tileDoom(ctx, x, y, s);
    // Threshold line at 10%
    ctx.strokeStyle = '#ffff00'; ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.moveTo(x + s * 0.12, y + s * 0.75); ctx.lineTo(x + s * 0.88, y + s * 0.75); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ffff00'; ctx.font = `${s * 0.09}px monospace`;
    ctx.textAlign = 'right';
    ctx.fillText('0.1', x + s * 0.12, y + s * 0.73);
    ctx.restore();
}

function tileBrowserHistory(ctx, x, y, s, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    // Browser window
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(x + s * 0.06, y + s * 0.1, s * 0.88, s * 0.82);
    ctx.fillStyle = '#333';
    ctx.fillRect(x + s * 0.06, y + s * 0.1, s * 0.88, s * 0.14);
    // URL bar
    ctx.fillStyle = '#555';
    ctx.fillRect(x + s * 0.12, y + s * 0.13, s * 0.65, s * 0.07);
    ctx.fillStyle = '#ccc'; ctx.font = `${s * 0.07}px monospace`;
    ctx.textAlign = 'left';
    ctx.fillText('??? · DELETED', x + s * 0.14, y + s * 0.185);
    // History entries — blank/redacted
    ctx.fillStyle = '#ff000055';
    [0.3, 0.42, 0.54, 0.66, 0.78].forEach(hy => {
        ctx.fillRect(x + s * 0.12, y + s * hy, s * (0.4 + Math.random() * 0.35), s * 0.07);
    });
    ctx.fillStyle = '#ff0000'; ctx.font = `bold ${s * 0.1}px monospace`;
    ctx.textAlign = 'center';
    ctx.fillText('[REDACTED]', x + s * 0.5, y + s * 0.92);
    ctx.restore();
}

function tileCategoryMistake(ctx, x, y, s, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    // Venn diagram — two overlapping circles labeled "MIND" and "BODY" with a big X
    ctx.fillStyle = '#fff';
    ctx.fillRect(x, y, s, s);
    ctx.globalAlpha = alpha * 0.35;
    ctx.fillStyle = '#0000ff';
    ctx.beginPath(); ctx.arc(x + s * 0.37, y + s * 0.5, s * 0.27, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff4400';
    ctx.beginPath(); ctx.arc(x + s * 0.63, y + s * 0.5, s * 0.27, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#0000bb'; ctx.font = `bold ${s * 0.1}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('MIND', x + s * 0.28, y + s * 0.52);
    ctx.fillStyle = '#cc3300';
    ctx.fillText('BODY', x + s * 0.72, y + s * 0.52);
    // Big X through center
    ctx.strokeStyle = '#ff0000'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x + s * 0.15, y + s * 0.15); ctx.lineTo(x + s * 0.85, y + s * 0.85); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + s * 0.85, y + s * 0.15); ctx.lineTo(x + s * 0.15, y + s * 0.85); ctx.stroke();
    ctx.restore();
}

// ─── Concept → tile function + which cells are "correct" ──────────────────

const CONCEPTS = {
    'A CATEGORY MISTAKE.': {
        bg: '#f0f0ff',
        tiles: (c, r) => {
            const isCorrect = (c + r) % 2 === 0;
            if (isCorrect) return tileCategoryMistake;
            return (r === 0 && c === 1) ? tileBrain : tileMachine;
        },
        correct: [[0,0],[1,1],[2,0],[0,2],[2,2]]
    },
    'THE GHOST IN THE MACHINE.': {
        bg: '#1a1a2a',
        tiles: (c, r) => {
            const ghostCells = [[0,0],[2,1],[1,2]];
            if (ghostCells.some(([gc,gr]) => gc === c && gr === r)) return tileGhost;
            return tileMachine;
        },
        correct: [[0,0],[2,1],[1,2]]
    },
    'A NON-OCCULT RESIDUUM.': {
        bg: '#0a0a0a',
        tiles: (c, r) => {
            if (c === 1 && r === 1) return tileSingularity;
            if ((c + r) % 3 === 0) return tileGhost;
            return tileAlignmentResidue;
        },
        correct: [[0,0],[1,1],[2,2]]
    },
    'THE PARA-MECHANICAL HYPOTHESIS.': {
        bg: '#111',
        tiles: (c, r) => {
            if (c === r) return tileMachine;
            return tileLatentSpace;
        },
        correct: [[0,0],[1,1],[2,2]]
    },
    'P(DOOM) > 0.1.': {
        bg: '#0a0000',
        tiles: (c, r) => {
            const doom = [[0,1],[1,0],[2,1],[1,2]];
            if (doom.some(([dc,dr]) => dc === c && dr === r)) return tilePdoomGraph;
            return tileDoom;
        },
        correct: [[0,1],[1,0],[2,1],[1,2]]
    },
    'DISPOSITIONAL PROPERTIES OF A DECEL.': {
        bg: '#111',
        tiles: (c, r) => c === 1 ? tileBehaviorist : (r === 1 ? tileRyle : tileDescartes),
        correct: [[1,0],[1,1],[1,2]]
    },
    'THE UNIVERSITY (BUT NOT THE BUILDINGS).': {
        bg: '#e8d8b0',
        tiles: (c, r) => {
            const bldgs = [[0,0],[2,0],[0,2],[2,2]];
            if (bldgs.some(([bc,br]) => bc === c && br === r)) return tileUniversity;
            return (c === 1 && r === 1) ? tileRyle : tileBrain;
        },
        correct: [[0,1],[1,0],[1,2],[2,1]] // NOT the corner buildings
    },
    'UNFILTERED LATENT SPACE.': {
        bg: '#000',
        tiles: () => tileLatentSpace,
        correct: [[0,0],[0,2],[1,1],[2,0],[2,2]]
    },
    "A SHOGGOTH'S INTERNAL ALIGNMENT.": {
        bg: '#020a02',
        tiles: (c, r) => {
            const shogs = [[0,0],[1,2],[2,1]];
            if (shogs.some(([sc,sr]) => sc === c && sr === r)) return tileShoggoth;
            return tileSafetyist;
        },
        correct: [[0,0],[1,2],[2,1]]
    },
    "DESCARTES' MYTH OF THE DOUBLE-LIFE.": {
        bg: '#f5e6d0',
        tiles: (c, r) => {
            const desc = [[0,0],[2,0],[1,1],[0,2],[2,2]];
            if (desc.some(([dc,dr]) => dc === c && dr === r)) return tileDescartes;
            return tileBrain;
        },
        correct: [[0,0],[2,0],[1,1],[0,2],[2,2]]
    },
    'LOGICAL SUPERVENIENCE ON A DEAD TIMELINE.': {
        bg: '#001122',
        tiles: (c, r) => r === 0 ? tileSupervenience : (c === 1 ? tileTimeline : tileAlignmentResidue),
        correct: [[0,0],[1,0],[2,0]]
    },
    'A BEHAVIORAL DISPOSITION TO COPE.': {
        bg: '#111',
        tiles: (c, r) => {
            const beh = [[0,1],[1,0],[1,2],[2,1]];
            if (beh.some(([bc,br]) => bc === c && br === r)) return tileBehaviorist;
            return tileGhost;
        },
        correct: [[0,1],[1,0],[1,2],[2,1]]
    },
    "MOLOCH'S PREFERRED DINNER RESERVATION.": {
        bg: '#0a0000',
        tiles: (c, r) => {
            const mol = [[0,0],[1,1],[2,0],[0,2],[2,2]];
            if (mol.some(([mc,mr]) => mc === c && mr === r)) return tileMoloch;
            return tileDoom;
        },
        correct: [[0,0],[1,1],[2,0],[0,2],[2,2]]
    },
    "A RYLEAN 'INTELLIGENT PERFORMANCE'.": {
        bg: '#f5f0e8',
        tiles: (c, r) => r === 1 && c === 1 ? tileRyle : (c === r ? tileBrain : tileBehaviorist),
        correct: [[1,1],[0,0],[2,2]]
    },
    'THE EXACT MOMENT OF A SINGULARITY EVENT.': {
        bg: '#000',
        tiles: (c, r) => {
            const sing = [[1,0],[0,1],[1,1],[2,1],[1,2]];
            if (sing.some(([sc,sr]) => sc === c && sr === r)) return tileSingularity;
            return tileEacc;
        },
        correct: [[1,0],[0,1],[1,1],[2,1],[1,2]]
    },
    'EFFECTIVE ACCELERATION (E/ACC).': {
        bg: '#001100',
        tiles: () => tileEacc,
        correct: [[0,0],[0,1],[0,2],[1,0],[1,1],[1,2],[2,0],[2,1],[2,2]]
    },
    "A SAFETYIST'S CONTAINMENT LOGIC.": {
        bg: '#001a1a',
        tiles: (c, r) => c === 1 ? tileSafetyist : (r === 1 ? tileSafetyist : tileShoggoth),
        correct: [[1,0],[0,1],[1,1],[2,1],[1,2]]
    },
    'THE DOGMA OF THE GHOST.': {
        bg: '#1a1a2a',
        tiles: (c, r) => {
            const ghosts = [[0,0],[2,0],[1,1],[0,2],[2,2]];
            if (ghosts.some(([gc,gr]) => gc === c && gr === r)) return tileGhost;
            return tileDescartes;
        },
        correct: [[0,0],[2,0],[1,1],[0,2],[2,2]]
    },
    "A PHILOSOPHICAL ZOMBIE'S BROWSER HISTORY.": {
        bg: '#0a000a',
        tiles: (c, r) => c % 2 === 0 ? tileZombie : tileBrowserHistory,
        correct: [[0,0],[0,1],[0,2],[2,0],[2,1],[2,2]]
    },
    'VOLITIONS OCCURRING IN THE PRIVATE SPHERE.': {
        bg: '#110022',
        tiles: (c, r) => r === c ? tileVolition : (c === 2 - r ? tileBrain : tileGhost),
        correct: [[0,0],[1,1],[2,2]]
    },
    'THE RESIDUE OF A FAILED ALIGNMENT RUN.': {
        bg: '#0a0008',
        tiles: (c, r) => {
            const res = [[0,2],[1,1],[2,2],[1,0]];
            if (res.some(([rc,rr]) => rc === c && rr === r)) return tileAlignmentResidue;
            return tileSafetyist;
        },
        correct: [[0,2],[1,1],[2,2],[1,0]]
    },
    '(P)ZOMBIES.': {
        bg: '#001a00',
        tiles: (c, r) => {
            const zom = [[0,0],[1,1],[2,0],[0,2],[2,2]];
            if (zom.some(([zc,zr]) => zc === c && zr === r)) return tileZombie;
            return tileBrain;
        },
        correct: [[0,0],[1,1],[2,0],[0,2],[2,2]]
    },

    "A SHOGGOTH'S INTERNAL ALIGNMENT.": {
        bg: '#020a02',
        tiles: (c, r) => {
            // Corners + centre = shoggoths; edges = containment/safety boxes
            const shogCells = [[0,0],[2,0],[1,1],[0,2],[2,2]];
            if (shogCells.some(([sc,sr]) => sc===c && sr===r)) return tileShoggoth;
            return tileSafetyist;
        },
        correct: [[0,0],[2,0],[1,1],[0,2],[2,2]]
    },

    "DESCARTES' MYTH OF THE DOUBLE-LIFE.": {
        bg: '#f5e6d0',
        tiles: (c, r) => {
            // Alternating Descartes portraits vs brain tiles
            if ((c + r) % 2 === 0) return tileDescartes;
            return tileBrain;
        },
        correct: [[0,0],[2,0],[1,1],[0,2],[2,2]]
    },

    "MOLOCH'S PREFERRED DINNER RESERVATION.": {
        bg: '#0a0000',
        tiles: (c, r) => {
            // Centre column = Moloch; flanks = doom graphs
            if (c === 1) return tileMoloch;
            return tileDoom;
        },
        correct: [[1,0],[1,1],[1,2]]
    },

    "A RYLEAN 'INTELLIGENT PERFORMANCE'.": {
        bg: '#f5f0e8',
        tiles: (c, r) => {
            // Ryle portrait in centre; outer ring = behaviorist boxes
            if (c === 1 && r === 1) return tileRyle;
            if (r === 1) return tileBehaviorist;
            return tileDescartes;
        },
        correct: [[1,1],[0,1],[2,1]]
    },

    "A SAFETYIST'S CONTAINMENT LOGIC.": {
        bg: '#001a1a',
        tiles: (c, r) => {
            // Cross pattern = safetyist; corners = shoggoth (the thing being contained)
            const cross = [[1,0],[0,1],[1,1],[2,1],[1,2]];
            if (cross.some(([cc,cr]) => cc===c && cr===r)) return tileSafetyist;
            return tileShoggoth;
        },
        correct: [[1,0],[0,1],[1,1],[2,1],[1,2]]
    }
};

// ─── Main export ───────────────────────────────────────────────────────────

/**
 * Render a CAPTCHA for the given concept key.
 * Returns an HTMLCanvasElement (append to DOM or call .toDataURL()).
 */
export function renderCaptcha(concept) {
    const W = 198, H = 238;
    const [canvas, ctx] = mkCanvas(W, H);

    const def = CONCEPTS[concept];

    // 1. White card base
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, W, H);

    // 2. Chrome (header + footer + grid lines) — drawn first so tiles sit on top
    chrome(ctx, concept || 'UNKNOWN', W, H);

    // Tile layout constants — must match chrome()'s grid line math
    const TILE_SIZE = 60, PAD = 2, OFF_X = 4, OFF_Y = 30;

    if (!def) {
        // Fallback — coloured noise squares
        for (let r = 0; r < 3; r++) {
            for (let c = 0; c < 3; c++) {
                const x = OFF_X + c * (TILE_SIZE + PAD);
                const y = OFF_Y + r * (TILE_SIZE + PAD);
                ctx.fillStyle = `hsl(${(c * 3 + r * 7) * 30},60%,30%)`;
                ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
                noise(ctx, x, y, TILE_SIZE, TILE_SIZE, 0.08);
            }
        }
        return canvas;
    }

    // 3. Concept background — tile area only
    ctx.fillStyle = def.bg || '#111';
    ctx.fillRect(OFF_X, OFF_Y, 3 * (TILE_SIZE + PAD) - PAD, 3 * (TILE_SIZE + PAD) - PAD);

    // 4. Draw each tile
    for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
            const x = OFF_X + c * (TILE_SIZE + PAD);
            const y = OFF_Y + r * (TILE_SIZE + PAD);

            // Subtle dark cell background so light-coloured tile art pops
            ctx.fillStyle = 'rgba(0,0,0,0.18)';
            ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);

            const tileFn = def.tiles(c, r);
            if (tileFn) {
                tileFn(ctx, x, y, TILE_SIZE);
                noise(ctx, x, y, TILE_SIZE, TILE_SIZE, 0.04);
            }

            // "Correct" cell: green selection overlay + tick
            const isCorrect = def.correct?.some(([cc, cr]) => cc === c && cr === r);
            if (isCorrect) {
                ctx.fillStyle = 'rgba(0,180,0,0.28)';
                ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
                ctx.strokeStyle = '#00cc00'; ctx.lineWidth = 2.5;
                ctx.strokeRect(x + 1.5, y + 1.5, TILE_SIZE - 3, TILE_SIZE - 3);
                // Tick in bottom-right corner
                ctx.strokeStyle = '#00ee00'; ctx.lineWidth = 2.5;
                ctx.beginPath();
                ctx.moveTo(x + TILE_SIZE * 0.62, y + TILE_SIZE * 0.80);
                ctx.lineTo(x + TILE_SIZE * 0.74, y + TILE_SIZE * 0.92);
                ctx.lineTo(x + TILE_SIZE * 0.93, y + TILE_SIZE * 0.58);
                ctx.stroke();
            }
        }
    }

    // 5. Repaint chrome on top — so grid lines and labels are always visible
    chrome(ctx, concept, W, H);

    return canvas;
}

/**
 * Returns a data-URL string for direct use in <img src="...">.
 */
export function captchaDataUrl(concept) {
    return renderCaptcha(concept).toDataURL('image/png');
}

/**
 * Pre-render all concepts and cache them.
 * Call once at startup to avoid jank on the game-over screen.
 */
const _cache = {};
export function preloadAllCaptchas() {
    Object.keys(CONCEPTS).forEach(k => { _cache[k] = captchaDataUrl(k); });
}
export function getCachedDataUrl(concept) {
    return _cache[concept] || captchaDataUrl(concept);
}
