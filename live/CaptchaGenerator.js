/**
 * CaptchaGenerator.js  v1.80
 *
 * Procedural CAPTCHA images for The Vibe Shift: Latent Space.
 * Each tile is a detailed canvas scene drawn from baked-in visual knowledge:
 * Ryle's chalkboard diagrams, the Shoggoth+smiley meme, Victorian engravings,
 * SpaceX launch photography, Oxford stone facades, terminal crash dumps, etc.
 */

// ─── Canvas helpers ────────────────────────────────────────────────────────

function mkCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return [c, c.getContext('2d')];
}

function grain(ctx, x, y, w, h, intensity) {
    intensity = intensity || 0.07;
    for (let i = 0; i < w * h * 0.2; i++) {
        const v = Math.random() > 0.5 ? 255 : 0;
        ctx.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',' + (Math.random() * intensity) + ')';
        ctx.fillRect((x + Math.random() * w) | 0, (y + Math.random() * h) | 0, 1, 1);
    }
}

function scanlines(ctx, x, y, w, h) {
    for (let sy = y; sy < y + h; sy += 3) {
        ctx.fillStyle = 'rgba(0,0,0,0.06)';
        ctx.fillRect(x, sy, w, 1);
    }
}

function vignette(ctx, x, y, s) {
    const g = ctx.createRadialGradient(x+s/2, y+s/2, s*0.2, x+s/2, y+s/2, s*0.75);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.45)');
    ctx.fillStyle = g;
    ctx.fillRect(x, y, s, s);
}

function paperTexture(ctx, x, y, s) {
    ctx.fillStyle = '#f4ead0';
    ctx.fillRect(x, y, s, s);
    for (let i = 0; i < 60; i++) {
        ctx.fillStyle = 'rgba(' + (80+Math.random()*40|0) + ',' + (60+Math.random()*30|0) + ',' + (20+Math.random()*20|0) + ',' + (Math.random()*0.08) + ')';
        ctx.fillRect((x + Math.random()*s)|0, (y + Math.random()*s)|0, (Math.random()*4)|0, 1);
    }
}

// ─── TILE DRAWING FUNCTIONS ────────────────────────────────────────────────
// Each draws a rich scene into a square at (x,y) of side s.
// Visual knowledge sources noted inline.

// Oxford chalkboard Venn diagram — Ryle's own lecture style
function tileCategoryMistake(ctx, x, y, s) {
    ctx.fillStyle = '#1a3520'; ctx.fillRect(x, y, s, s);
    for (let i = 0; i < 20; i++) {
        ctx.strokeStyle = 'rgba(255,255,255,' + (0.02+Math.random()*0.04) + ')';
        ctx.lineWidth = 0.5;
        ctx.beginPath(); ctx.moveTo(x, y+Math.random()*s); ctx.lineTo(x+s, y+Math.random()*0.4*s+Math.random()*s*0.6); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(x+s*0.35, y+s*0.48, s*0.22, 0, Math.PI*2); ctx.stroke();
    ctx.beginPath(); ctx.arc(x+s*0.65, y+s*0.48, s*0.22, 0, Math.PI*2); ctx.stroke();
    ctx.fillStyle = 'rgba(255,100,100,0.18)';
    ctx.beginPath(); ctx.arc(x+s*0.35, y+s*0.48, s*0.22, -0.9, 0.9); ctx.arc(x+s*0.65, y+s*0.48, s*0.22, Math.PI-0.9, Math.PI+0.9, true); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.font = 'bold ' + (s*0.10) + 'px serif';
    ctx.textAlign = 'center';
    ctx.fillText('MIND', x+s*0.26, y+s*0.50);
    ctx.fillText('BODY', x+s*0.74, y+s*0.50);
    ctx.fillText('???', x+s*0.50, y+s*0.50);
    ctx.strokeStyle = 'rgba(255,50,50,0.8)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(x+4, y+4); ctx.lineTo(x+s-4, y+s-4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x+s-4, y+4); ctx.lineTo(x+4, y+s-4); ctx.stroke();
    grain(ctx, x, y, s, s, 0.05);
}

// Victorian machinery with translucent ghost inside — Ryle's famous metaphor
function tileGhostInMachine(ctx, x, y, s) {
    var bg = ctx.createLinearGradient(x, y, x, y+s);
    bg.addColorStop(0, '#1a1008'); bg.addColorStop(1, '#0a0805');
    ctx.fillStyle = bg; ctx.fillRect(x, y, s, s);
    // Main gear
    ctx.save(); ctx.translate(x+s*0.55, y+s*0.58);
    for (var t = 0; t < 12; t++) {
        ctx.save(); ctx.rotate(t*Math.PI/6);
        ctx.fillStyle = '#7a6a4a'; ctx.fillRect(-2, s*0.18, 4, s*0.08); ctx.restore();
    }
    ctx.beginPath(); ctx.arc(0, 0, s*0.18, 0, Math.PI*2);
    ctx.strokeStyle = '#8a7a5a'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = '#3a3020'; ctx.fill(); ctx.restore();
    // Small gear
    ctx.save(); ctx.translate(x+s*0.25, y+s*0.40);
    for (var t2 = 0; t2 < 8; t2++) {
        ctx.save(); ctx.rotate(t2*Math.PI/4);
        ctx.fillStyle = '#6a5a3a'; ctx.fillRect(-1.5, s*0.09, 3, s*0.05); ctx.restore();
    }
    ctx.beginPath(); ctx.arc(0, 0, s*0.09, 0, Math.PI*2);
    ctx.fillStyle = '#2a2010'; ctx.fill();
    ctx.strokeStyle = '#8a7a5a'; ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
    // Ghost — radial glow inside machine
    var gGlow = ctx.createRadialGradient(x+s*0.50, y+s*0.28, 1, x+s*0.50, y+s*0.28, s*0.20);
    gGlow.addColorStop(0, 'rgba(200,220,255,0.70)'); gGlow.addColorStop(1, 'rgba(150,180,255,0)');
    ctx.fillStyle = gGlow;
    ctx.beginPath(); ctx.arc(x+s*0.50, y+s*0.28, s*0.20, 0, Math.PI*2); ctx.fill();
    // Ghost face dots
    ctx.fillStyle = 'rgba(80,80,130,0.9)';
    ctx.beginPath(); ctx.arc(x+s*0.45, y+s*0.26, 1.8, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(x+s*0.55, y+s*0.26, 1.8, 0, Math.PI*2); ctx.fill();
    // Steam pipes
    ctx.strokeStyle = '#6a5030'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, y+s*0.72); ctx.lineTo(x+s, y+s*0.72); ctx.stroke();
    ctx.strokeStyle = '#5a4020'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x+s*0.15, y+s*0.72); ctx.lineTo(x+s*0.15, y+s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x+s*0.75, y+s*0.72); ctx.lineTo(x+s*0.75, y+s); ctx.stroke();
    grain(ctx, x, y, s, s, 0.06); vignette(ctx, x, y, s);
}

// Clinical petri dish — emphatically NOT occult
function tileNonOccultResidue(ctx, x, y, s) {
    ctx.fillStyle = '#e8eef4'; ctx.fillRect(x, y, s, s);
    ctx.strokeStyle = '#aabbcc'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(x+s*0.5, y+s*0.5, s*0.35, 0, Math.PI*2); ctx.stroke();
    ctx.beginPath(); ctx.arc(x+s*0.5, y+s*0.5, s*0.30, 0, Math.PI*2);
    ctx.fillStyle = 'rgba(200,230,210,0.6)'; ctx.fill(); ctx.stroke();
    [[0.42,0.44],[0.55,0.48],[0.48,0.56],[0.60,0.42],[0.38,0.56]].forEach(function(p) {
        ctx.fillStyle = 'rgba(' + (100+Math.random()*40|0) + ',140,100,0.7)';
        ctx.beginPath(); ctx.arc(x+s*p[0], y+s*p[1], s*(0.03+Math.random()*0.02), 0, Math.PI*2); ctx.fill();
    });
    ctx.fillStyle = '#fff'; ctx.fillRect(x+s*0.28, y+s*0.80, s*0.44, s*0.12);
    ctx.strokeStyle = '#ccc'; ctx.lineWidth = 0.5; ctx.strokeRect(x+s*0.28, y+s*0.80, s*0.44, s*0.12);
    ctx.fillStyle = '#333'; ctx.font = (s*0.08) + 'px monospace'; ctx.textAlign = 'center';
    ctx.fillText('SAMPLE 7-B', x+s*0.5, y+s*0.89);
    // "No ghost" sign — red circle-slash
    ctx.strokeStyle = 'rgba(220,0,0,0.6)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(x+s*0.82, y+s*0.18, s*0.10, 0, Math.PI*2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x+s*0.75, y+s*0.11); ctx.lineTo(x+s*0.89, y+s*0.25); ctx.stroke();
    grain(ctx, x, y, s, s, 0.04); scanlines(ctx, x, y, s, s);
}

// Parallel process diagram — Cartesian two-track
function tileParaMechanical(ctx, x, y, s) {
    ctx.fillStyle = '#f0e8d8'; ctx.fillRect(x, y, s, s);
    ctx.fillStyle = '#4a6080'; ctx.fillRect(x+s*0.05, y+s*0.06, s*0.38, s*0.14);
    ctx.fillStyle = '#fff'; ctx.font = 'bold ' + (s*0.09) + 'px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('MENTAL', x+s*0.24, y+s*0.16);
    ctx.fillStyle = '#804a40'; ctx.fillRect(x+s*0.57, y+s*0.06, s*0.38, s*0.14);
    ctx.fillStyle = '#fff'; ctx.fillText('PHYSICAL', x+s*0.76, y+s*0.16);
    [0.26, 0.42, 0.58, 0.74].forEach(function(ry) {
        ctx.fillStyle = 'rgba(74,96,128,0.15)'; ctx.fillRect(x+s*0.05, y+s*ry, s*0.38, s*0.12);
        ctx.fillStyle = 'rgba(128,74,64,0.15)'; ctx.fillRect(x+s*0.57, y+s*ry, s*0.38, s*0.12);
        ctx.strokeStyle = '#aaa'; ctx.lineWidth = 0.5;
        ctx.strokeRect(x+s*0.05, y+s*ry, s*0.38, s*0.12);
        ctx.strokeRect(x+s*0.57, y+s*ry, s*0.38, s*0.12);
        ctx.setLineDash([2,2]); ctx.strokeStyle = '#999'; ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.moveTo(x+s*0.43, y+s*ry+s*0.06); ctx.lineTo(x+s*0.57, y+s*ry+s*0.06); ctx.stroke();
        ctx.setLineDash([]);
    });
    ctx.fillStyle = 'rgba(100,100,100,0.25)'; ctx.font = 'bold ' + (s*0.18) + 'px serif';
    ctx.textAlign = 'center'; ctx.fillText('?', x+s*0.50, y+s*0.54);
    grain(ctx, x, y, s, s, 0.04);
}

// Terminal window showing P(doom) calc
function tilePdoom(ctx, x, y, s) {
    ctx.fillStyle = '#0d1117'; ctx.fillRect(x, y, s, s);
    ctx.fillStyle = '#21262d'; ctx.fillRect(x, y, s, s*0.14);
    ctx.fillStyle = '#ff5f57'; ctx.beginPath(); ctx.arc(x+s*0.10, y+s*0.07, s*0.030, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#febc2e'; ctx.beginPath(); ctx.arc(x+s*0.20, y+s*0.07, s*0.030, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#28c840'; ctx.beginPath(); ctx.arc(x+s*0.30, y+s*0.07, s*0.030, 0, Math.PI*2); ctx.fill();
    var lines = [
        ['#6e7681', '$ python risk.py'],
        ['#79c0ff', 'model = "GPT-\u221e"'],
        ['#a5d6ff', 'p_doom = calc(m)'],
        ['#ff7b72', '>>> 0.14'],
        ['#ffa657', 'WARN: P > 0.1'],
        ['#ff0000', '\u2588 THRESHOLD HIT'],
    ];
    lines.forEach(function(ln, i) {
        ctx.fillStyle = ln[0]; ctx.font = (s*0.09) + 'px monospace'; ctx.textAlign = 'left';
        ctx.fillText(ln[1].slice(0,14), x+s*0.05, y+s*(0.20+i*0.125));
    });
    grain(ctx, x, y, s, s, 0.06); scanlines(ctx, x, y, s, s);
}

// Person in armchair with newspaper, arms crossed — decel archetype
function tileDecel(ctx, x, y, s) {
    var bg = ctx.createLinearGradient(x, y, x, y+s);
    bg.addColorStop(0, '#c8a878'); bg.addColorStop(1, '#a08858');
    ctx.fillStyle = bg; ctx.fillRect(x, y, s, s);
    ctx.fillStyle = '#8B4513';
    ctx.fillRect(x+s*0.10, y+s*0.55, s*0.80, s*0.35);
    ctx.fillRect(x+s*0.10, y+s*0.30, s*0.12, s*0.28);
    ctx.fillRect(x+s*0.78, y+s*0.30, s*0.12, s*0.28);
    ctx.fillRect(x+s*0.10, y+s*0.18, s*0.80, s*0.16);
    ctx.fillStyle = '#a0522d'; ctx.fillRect(x+s*0.14, y+s*0.20, s*0.72, s*0.13);
    // Seated figure
    ctx.fillStyle = '#2a1a0a';
    ctx.beginPath(); ctx.arc(x+s*0.50, y+s*0.28, s*0.10, 0, Math.PI*2); ctx.fill();
    ctx.fillRect(x+s*0.38, y+s*0.36, s*0.24, s*0.22);
    // Arms crossed
    ctx.strokeStyle = '#2a1a0a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x+s*0.38, y+s*0.42); ctx.quadraticCurveTo(x+s*0.34, y+s*0.50, x+s*0.58, y+s*0.48); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x+s*0.62, y+s*0.42); ctx.quadraticCurveTo(x+s*0.66, y+s*0.50, x+s*0.42, y+s*0.48); ctx.stroke();
    // Newspaper
    ctx.fillStyle = '#f0e8c0'; ctx.fillRect(x+s*0.30, y+s*0.57, s*0.40, s*0.27);
    ctx.fillStyle = '#222'; ctx.font = 'bold ' + (s*0.065) + 'px serif'; ctx.textAlign = 'center';
    ctx.fillText('DAILY', x+s*0.50, y+s*0.63);
    ctx.fillText('AI PAUSE', x+s*0.50, y+s*0.71);
    ctx.fillText('NOW!', x+s*0.50, y+s*0.79);
    grain(ctx, x, y, s, s, 0.06); vignette(ctx, x, y, s);
}

// Oxford gothic stone building — emphasis on the empty architecture not the people
function tileUniversityBuilding(ctx, x, y, s) {
    var sky = ctx.createLinearGradient(x, y, x, y+s*0.4);
    sky.addColorStop(0, '#6080a0'); sky.addColorStop(1, '#90aac0');
    ctx.fillStyle = sky; ctx.fillRect(x, y, s, s*0.42);
    ctx.fillStyle = '#c8b890'; ctx.fillRect(x, y+s*0.38, s, s*0.62);
    for (var row = 0; row < 5; row++) {
        for (var col = 0; col < 5; col++) {
            var bx = x + col*s*0.21 + (row%2)*s*0.10;
            var by = y + s*0.40 + row*s*0.11;
            ctx.strokeStyle = 'rgba(100,80,50,0.22)'; ctx.lineWidth = 0.5;
            ctx.strokeRect(bx, by, s*0.19, s*0.09);
        }
    }
    // Gothic arch window
    ctx.fillStyle = '#2a3a4a';
    ctx.beginPath();
    ctx.moveTo(x+s*0.32, y+s*0.85); ctx.lineTo(x+s*0.32, y+s*0.58);
    ctx.quadraticCurveTo(x+s*0.50, y+s*0.42, x+s*0.68, y+s*0.58);
    ctx.lineTo(x+s*0.68, y+s*0.85); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#c8b890'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x+s*0.50, y+s*0.55); ctx.lineTo(x+s*0.50, y+s*0.85); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x+s*0.32, y+s*0.68); ctx.lineTo(x+s*0.68, y+s*0.68); ctx.stroke();
    // Sign tape
    ctx.fillStyle = '#f0e8c0'; ctx.fillRect(x+s*0.10, y+s*0.10, s*0.80, s*0.14);
    ctx.fillStyle = '#333'; ctx.font = 'bold ' + (s*0.075) + 'px serif'; ctx.textAlign = 'center';
    ctx.fillText('THE BUILDINGS', x+s*0.50, y+s*0.20);
    ctx.fillStyle = '#880000'; ctx.font = (s*0.065) + 'px sans-serif';
    ctx.fillText('(not the university)', x+s*0.50, y+s*0.30);
    grain(ctx, x, y, s, s, 0.05);
}

// t-SNE scatter plot — actual AI/ML visual vocabulary
function tileLatentSpace(ctx, x, y, s) {
    ctx.fillStyle = '#050a12'; ctx.fillRect(x, y, s, s);
    ctx.strokeStyle = 'rgba(255,255,255,0.06)'; ctx.lineWidth = 0.5;
    for (var g = 0; g < 5; g++) {
        ctx.beginPath(); ctx.moveTo(x+g*s/4, y); ctx.lineTo(x+g*s/4, y+s); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x, y+g*s/4); ctx.lineTo(x+s, y+g*s/4); ctx.stroke();
    }
    var clusters = [
        [0.22, 0.28, 0.11, '#ff6b6b', 'cat'],
        [0.70, 0.22, 0.09, '#4ecdc4', 'king'],
        [0.75, 0.72, 0.10, '#ffe66d', 'mind'],
        [0.28, 0.72, 0.08, '#a8e6cf', 'body'],
        [0.50, 0.50, 0.06, '#ff8b94', '???'],
    ];
    clusters.forEach(function(cl) {
        var g2 = ctx.createRadialGradient(x+s*cl[0], y+s*cl[1], 0, x+s*cl[0], y+s*cl[1], s*cl[2]*1.5);
        g2.addColorStop(0, cl[3]+'40'); g2.addColorStop(1, 'transparent');
        ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(x+s*cl[0], y+s*cl[1], s*cl[2]*1.5, 0, Math.PI*2); ctx.fill();
        for (var p = 0; p < 18; p++) {
            var angle = Math.random()*Math.PI*2, dist = Math.random()*s*cl[2];
            ctx.fillStyle = cl[3]+'cc';
            ctx.beginPath(); ctx.arc(x+s*cl[0]+Math.cos(angle)*dist, y+s*cl[1]+Math.sin(angle)*dist, 1.2, 0, Math.PI*2); ctx.fill();
        }
        ctx.fillStyle = cl[3]; ctx.font = (s*0.075) + 'px monospace'; ctx.textAlign = 'center';
        ctx.fillText(cl[4], x+s*cl[0], y+s*cl[1]-s*cl[2]-2);
    });
    grain(ctx, x, y, s, s, 0.08); scanlines(ctx, x, y, s, s);
}

// The Shoggoth+smiley mask — canonical AI safety meme by Tetraspace/Jones
function tileShoggoth(ctx, x, y, s) {
    ctx.fillStyle = '#020804'; ctx.fillRect(x, y, s, s);
    var smass = ctx.createRadialGradient(x+s*0.48, y+s*0.60, 2, x+s*0.48, y+s*0.60, s*0.40);
    smass.addColorStop(0, '#1a2a0a'); smass.addColorStop(0.6, '#0d1a05'); smass.addColorStop(1, '#020804');
    ctx.fillStyle = smass;
    ctx.beginPath(); ctx.ellipse(x+s*0.48, y+s*0.62, s*0.40, s*0.30, 0.1, 0, Math.PI*2); ctx.fill();
    // Tentacles
    ctx.strokeStyle = '#0a1e05'; ctx.lineWidth = 2.5;
    [[-0.25,0.10],[0.25,0.10],[-0.38,0.25],[0.38,0.25],[0.0,0.05]].forEach(function(t) {
        ctx.beginPath(); ctx.moveTo(x+s*0.48, y+s*0.62);
        ctx.quadraticCurveTo(x+s*(0.48+t[0]*0.5), y+s*(0.62+t[1]*0.8), x+s*(0.48+t[0]), y+s*(0.62+t[1]));
        ctx.stroke();
    });
    // Many green eyes
    [[0.30,0.52],[0.48,0.48],[0.63,0.54],[0.38,0.62],[0.56,0.64],[0.44,0.70]].forEach(function(e) {
        var eg = ctx.createRadialGradient(x+s*e[0], y+s*e[1], 0, x+s*e[0], y+s*e[1], s*0.038);
        eg.addColorStop(0, '#88ff00'); eg.addColorStop(0.4, '#22cc00'); eg.addColorStop(1, 'transparent');
        ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(x+s*e[0], y+s*e[1], s*0.038, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(x+s*e[0], y+s*e[1], s*0.012, 0, Math.PI*2); ctx.fill();
    });
    // Smiley face mask — the meme's key visual
    ctx.fillStyle = '#ffe100';
    ctx.beginPath(); ctx.arc(x+s*0.50, y+s*0.28, s*0.18, 0, Math.PI*2); ctx.fill();
    ctx.strokeStyle = '#cc8800'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(x+s*0.50, y+s*0.28, s*0.18, 0, Math.PI*2); ctx.stroke();
    ctx.fillStyle = '#333';
    ctx.beginPath(); ctx.arc(x+s*0.43, y+s*0.24, s*0.025, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(x+s*0.57, y+s*0.24, s*0.025, 0, Math.PI*2); ctx.fill();
    ctx.strokeStyle = '#333'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(x+s*0.50, y+s*0.27, s*0.09, 0.1, Math.PI-0.1); ctx.stroke();
    grain(ctx, x, y, s, s, 0.06); vignette(ctx, x, y, s);
}

// 17th century engraving portrait — Descartes with wig and cravat
function tileDescartes(ctx, x, y, s) {
    paperTexture(ctx, x, y, s);
    ctx.strokeStyle = '#5a4020'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(x+s*0.50, y+s*0.48, s*0.33, s*0.40, 0, 0, Math.PI*2); ctx.stroke();
    ctx.save(); ctx.beginPath(); ctx.ellipse(x+s*0.50, y+s*0.48, s*0.33, s*0.40, 0, 0, Math.PI*2); ctx.clip();
    ctx.fillStyle = '#d4c8a8'; ctx.fillRect(x, y, s, s);
    ctx.strokeStyle = 'rgba(80,60,20,0.12)'; ctx.lineWidth = 0.5;
    for (var ci = 0; ci < 20; ci++) {
        ctx.beginPath(); ctx.moveTo(x+ci*s/10, y); ctx.lineTo(x+ci*s/10+s*0.3, y+s); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x+ci*s/10, y); ctx.lineTo(x+ci*s/10-s*0.3, y+s); ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = '#d4aa80'; ctx.beginPath(); ctx.ellipse(x+s*0.50, y+s*0.40, s*0.16, s*0.20, 0, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#c8b888'; ctx.beginPath(); ctx.ellipse(x+s*0.50, y+s*0.35, s*0.24, s*0.14, 0, Math.PI, 0); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x+s*0.30, y+s*0.46, s*0.10, s*0.20, -0.2, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x+s*0.70, y+s*0.46, s*0.10, s*0.20, 0.2, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#f0ece0';
    ctx.beginPath(); ctx.moveTo(x+s*0.35, y+s*0.58); ctx.quadraticCurveTo(x+s*0.50, y+s*0.66, x+s*0.65, y+s*0.58); ctx.lineTo(x+s*0.68, y+s*0.72); ctx.lineTo(x+s*0.32, y+s*0.72); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2a1a08';
    ctx.beginPath(); ctx.arc(x+s*0.44, y+s*0.40, s*0.018, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(x+s*0.56, y+s*0.40, s*0.018, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#4a3020'; ctx.font = 'italic ' + (s*0.075) + 'px serif'; ctx.textAlign = 'center';
    ctx.fillText('R. Descartes', x+s*0.50, y+s*0.91);
    grain(ctx, x, y, s, s, 0.04);
}

// Branching timeline with one dead branch
function tileDeadTimeline(ctx, x, y, s) {
    ctx.fillStyle = '#080c14'; ctx.fillRect(x, y, s, s);
    ctx.strokeStyle = '#4488ff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x+s*0.08, y+s*0.50); ctx.lineTo(x+s*0.55, y+s*0.50); ctx.stroke();
    ctx.fillStyle = '#4488ff'; ctx.beginPath(); ctx.arc(x+s*0.55, y+s*0.50, s*0.04, 0, Math.PI*2); ctx.fill();
    // Good branch
    ctx.strokeStyle = '#00ffcc'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x+s*0.55, y+s*0.50); ctx.lineTo(x+s*0.88, y+s*0.28); ctx.stroke();
    ctx.fillStyle = '#00ffcc'; ctx.beginPath(); ctx.moveTo(x+s*0.88, y+s*0.28); ctx.lineTo(x+s*0.82, y+s*0.25); ctx.lineTo(x+s*0.84, y+s*0.32); ctx.closePath(); ctx.fill();
    // Dead branch
    ctx.strokeStyle = '#ff3300'; ctx.lineWidth = 1.5; ctx.setLineDash([3,2]);
    ctx.beginPath(); ctx.moveTo(x+s*0.55, y+s*0.50); ctx.lineTo(x+s*0.85, y+s*0.73); ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = '#ff3300'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(x+s*0.77, y+s*0.65); ctx.lineTo(x+s*0.86, y+s*0.74); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x+s*0.86, y+s*0.65); ctx.lineTo(x+s*0.77, y+s*0.74); ctx.stroke();
    // Year ticks
    [0.14, 0.28, 0.42].forEach(function(mx, i) {
        ctx.strokeStyle = '#4488ff66'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x+s*mx, y+s*0.46); ctx.lineTo(x+s*mx, y+s*0.54); ctx.stroke();
        ctx.fillStyle = '#4488ff88'; ctx.font = (s*0.07) + 'px monospace'; ctx.textAlign = 'center';
        ctx.fillText("'" + (20+i*5), x+s*mx, y+s*0.63);
    });
    grain(ctx, x, y, s, s, 0.07); scanlines(ctx, x, y, s, s);
}

// Skinner box — behaviorist input/output diagram
function tileBehaviorist(ctx, x, y, s) {
    ctx.fillStyle = '#f5f0e8'; ctx.fillRect(x, y, s, s);
    ctx.strokeStyle = '#555'; ctx.lineWidth = 1.5;
    ctx.strokeRect(x+s*0.22, y+s*0.25, s*0.56, s*0.45);
    ctx.fillStyle = '#ddd'; ctx.fillRect(x+s*0.22, y+s*0.25, s*0.56, s*0.45);
    ctx.fillStyle = '#111'; ctx.font = 'bold ' + (s*0.09) + 'px monospace'; ctx.textAlign = 'center';
    ctx.fillText('BLACK', x+s*0.50, y+s*0.46);
    ctx.fillText('BOX', x+s*0.50, y+s*0.56);
    ctx.strokeStyle = '#228822'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x+s*0.05, y+s*0.48); ctx.lineTo(x+s*0.22, y+s*0.48); ctx.stroke();
    ctx.fillStyle = '#228822';
    ctx.beginPath(); ctx.moveTo(x+s*0.22, y+s*0.45); ctx.lineTo(x+s*0.27, y+s*0.48); ctx.lineTo(x+s*0.22, y+s*0.51); ctx.fill();
    ctx.fillStyle = '#228822'; ctx.font = (s*0.08) + 'px monospace'; ctx.textAlign = 'center'; ctx.fillText('IN', x+s*0.12, y+s*0.40);
    ctx.strokeStyle = '#aa2222'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x+s*0.78, y+s*0.48); ctx.lineTo(x+s*0.95, y+s*0.48); ctx.stroke();
    ctx.fillStyle = '#aa2222';
    ctx.beginPath(); ctx.moveTo(x+s*0.95, y+s*0.45); ctx.lineTo(x+s*0.98, y+s*0.48); ctx.lineTo(x+s*0.95, y+s*0.51); ctx.fill();
    ctx.fillStyle = '#aa2222'; ctx.textAlign = 'center'; ctx.fillText('OUT', x+s*0.88, y+s*0.40);
    ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.font = (s*0.24) + 'px serif'; ctx.textAlign = 'center'; ctx.fillText('?', x+s*0.50, y+s*0.76);
    ctx.fillStyle = '#888'; ctx.font = (s*0.07) + 'px serif'; ctx.fillText('Skinner, 1938', x+s*0.50, y+s*0.93);
    grain(ctx, x, y, s, s, 0.03);
}

// Moloch — horned idol with fire, Wall Street sacrifice
function tileMoloch(ctx, x, y, s) {
    var hellbg = ctx.createLinearGradient(x, y, x, y+s);
    hellbg.addColorStop(0, '#0a0005'); hellbg.addColorStop(1, '#200500');
    ctx.fillStyle = hellbg; ctx.fillRect(x, y, s, s);
    for (var f = 0; f < 8; f++) {
        var fx = x+s*(0.1+f*0.10), fh = s*(0.15+Math.random()*0.12);
        var fg = ctx.createLinearGradient(fx, y+s, fx, y+s-fh);
        fg.addColorStop(0, '#ff6600'); fg.addColorStop(0.5, '#ff2200'); fg.addColorStop(1, 'rgba(255,80,0,0)');
        ctx.fillStyle = fg;
        ctx.beginPath(); ctx.moveTo(fx, y+s); ctx.quadraticCurveTo(fx+s*0.02, y+s-fh*0.5, fx+s*0.04, y+s-fh); ctx.quadraticCurveTo(fx+s*0.06, y+s-fh*0.5, fx+s*0.08, y+s); ctx.fill();
    }
    ctx.fillStyle = '#1a1410'; ctx.fillRect(x+s*0.32, y+s*0.42, s*0.36, s*0.42);
    ctx.beginPath(); ctx.ellipse(x+s*0.50, y+s*0.32, s*0.16, s*0.18, 0, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#111';
    ctx.beginPath(); ctx.moveTo(x+s*0.38, y+s*0.22); ctx.lineTo(x+s*0.30, y+s*0.05); ctx.lineTo(x+s*0.44, y+s*0.20); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x+s*0.62, y+s*0.22); ctx.lineTo(x+s*0.70, y+s*0.05); ctx.lineTo(x+s*0.56, y+s*0.20); ctx.fill();
    var eg = ctx.createRadialGradient(x+s*0.44, y+s*0.30, 0, x+s*0.44, y+s*0.30, s*0.04);
    eg.addColorStop(0, '#ff4400'); eg.addColorStop(1, 'transparent');
    ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(x+s*0.44, y+s*0.30, s*0.04, 0, Math.PI*2); ctx.fill();
    var eg2 = ctx.createRadialGradient(x+s*0.56, y+s*0.30, 0, x+s*0.56, y+s*0.30, s*0.04);
    eg2.addColorStop(0, '#ff4400'); eg2.addColorStop(1, 'transparent');
    ctx.fillStyle = eg2; ctx.beginPath(); ctx.arc(x+s*0.56, y+s*0.30, s*0.04, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#ff880066';
    [0.18, 0.30, 0.70, 0.82].forEach(function(px) {
        ctx.fillRect(x+s*px-1, y+s*0.72, 2, s*0.12);
        ctx.beginPath(); ctx.arc(x+s*px, y+s*0.70, 2, 0, Math.PI*2); ctx.fill();
    });
    grain(ctx, x, y, s, s, 0.06); vignette(ctx, x, y, s);
}

// Oxford don portrait — Ryle in tweed, wire spectacles
function tileRyle(ctx, x, y, s) {
    ctx.fillStyle = '#3a2810'; ctx.fillRect(x, y, s, s);
    for (var p = 0; p < 8; p++) {
        ctx.strokeStyle = 'rgba(80,50,20,' + (0.3+p*0.05) + ')'; ctx.lineWidth = 0.5;
        ctx.beginPath(); ctx.moveTo(x+p*s/4, y); ctx.lineTo(x+p*s/4, y+s); ctx.stroke();
    }
    ctx.fillStyle = '#2a2218';
    ctx.beginPath(); ctx.moveTo(x+s*0.10, y+s); ctx.lineTo(x+s*0.10, y+s*0.62); ctx.quadraticCurveTo(x+s*0.24, y+s*0.56, x+s*0.50, y+s*0.58); ctx.quadraticCurveTo(x+s*0.76, y+s*0.56, x+s*0.90, y+s*0.62); ctx.lineTo(x+s*0.90, y+s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8e0d0';
    ctx.beginPath(); ctx.moveTo(x+s*0.44, y+s*0.58); ctx.lineTo(x+s*0.50, y+s*0.65); ctx.lineTo(x+s*0.56, y+s*0.58); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8a6040';
    ctx.beginPath(); ctx.moveTo(x+s*0.47, y+s*0.63); ctx.lineTo(x+s*0.50, y+s*0.85); ctx.lineTo(x+s*0.53, y+s*0.63); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c8906a'; ctx.beginPath(); ctx.ellipse(x+s*0.50, y+s*0.36, s*0.18, s*0.22, 0, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#888880'; ctx.beginPath(); ctx.ellipse(x+s*0.50, y+s*0.20, s*0.18, s*0.07, 0, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = '#886644'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(x+s*0.41, y+s*0.36, s*0.07, 0, Math.PI*2); ctx.stroke();
    ctx.beginPath(); ctx.arc(x+s*0.59, y+s*0.36, s*0.07, 0, Math.PI*2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x+s*0.48, y+s*0.36); ctx.lineTo(x+s*0.52, y+s*0.36); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x+s*0.34, y+s*0.36); ctx.lineTo(x+s*0.28, y+s*0.34); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x+s*0.66, y+s*0.36); ctx.lineTo(x+s*0.72, y+s*0.34); ctx.stroke();
    ctx.fillStyle = '#2a1a0a';
    ctx.beginPath(); ctx.arc(x+s*0.41, y+s*0.36, s*0.025, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(x+s*0.59, y+s*0.36, s*0.025, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#c8a878'; ctx.font = 'italic ' + (s*0.075) + 'px serif'; ctx.textAlign = 'center';
    ctx.fillText('G. Ryle, 1949', x+s*0.50, y+s*0.94);
    grain(ctx, x, y, s, s, 0.07); vignette(ctx, x, y, s);
}

// SpaceX rocket launch at night — e/acc visual vocabulary
function tileEacc(ctx, x, y, s) {
    var nightsky = ctx.createLinearGradient(x, y, x, y+s);
    nightsky.addColorStop(0, '#00010a'); nightsky.addColorStop(0.7, '#050820'); nightsky.addColorStop(1, '#0a0505');
    ctx.fillStyle = nightsky; ctx.fillRect(x, y, s, s);
    for (var st = 0; st < 30; st++) {
        ctx.fillStyle = 'rgba(255,255,255,' + (0.4+Math.random()*0.6) + ')';
        ctx.beginPath(); ctx.arc(x+Math.random()*s, y+Math.random()*s*0.7, 0.7, 0, Math.PI*2); ctx.fill();
    }
    var plume = ctx.createLinearGradient(x+s*0.50, y+s*0.60, x+s*0.50, y+s);
    plume.addColorStop(0, 'rgba(255,200,100,0)'); plume.addColorStop(0.3, 'rgba(255,150,50,0.8)'); plume.addColorStop(1, 'rgba(200,80,0,0.4)');
    ctx.fillStyle = plume;
    ctx.beginPath(); ctx.moveTo(x+s*0.44, y+s*0.60); ctx.lineTo(x+s*0.30, y+s); ctx.lineTo(x+s*0.70, y+s); ctx.lineTo(x+s*0.56, y+s*0.60); ctx.closePath(); ctx.fill();
    var core = ctx.createLinearGradient(x+s*0.50, y+s*0.58, x+s*0.50, y+s*0.85);
    core.addColorStop(0, 'rgba(255,255,200,0.9)'); core.addColorStop(1, 'rgba(255,200,0,0)');
    ctx.fillStyle = core;
    ctx.beginPath(); ctx.moveTo(x+s*0.47, y+s*0.60); ctx.lineTo(x+s*0.40, y+s*0.85); ctx.lineTo(x+s*0.60, y+s*0.85); ctx.lineTo(x+s*0.53, y+s*0.60); ctx.fill();
    ctx.fillStyle = '#e8e8e8'; ctx.fillRect(x+s*0.44, y+s*0.20, s*0.12, s*0.42);
    ctx.beginPath(); ctx.moveTo(x+s*0.44, y+s*0.20); ctx.lineTo(x+s*0.50, y+s*0.05); ctx.lineTo(x+s*0.56, y+s*0.20); ctx.fill();
    ctx.fillStyle = '#cccccc'; ctx.fillRect(x+s*0.38, y+s*0.44, s*0.06, s*0.08); ctx.fillRect(x+s*0.56, y+s*0.44, s*0.06, s*0.08);
    ctx.fillStyle = '#ff8800'; ctx.font = 'bold ' + (s*0.11) + 'px monospace'; ctx.textAlign = 'center';
    ctx.fillText('E/ACC', x+s*0.50, y+s*0.97);
    grain(ctx, x, y, s, s, 0.06); vignette(ctx, x, y, s);
}

// Exponential curve going vertical — Kurzweil singularity graph
function tileSingularity(ctx, x, y, s) {
    ctx.fillStyle = '#02000a'; ctx.fillRect(x, y, s, s);
    ctx.strokeStyle = '#333'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x+s*0.12, y+s*0.10); ctx.lineTo(x+s*0.12, y+s*0.88); ctx.lineTo(x+s*0.92, y+s*0.88); ctx.stroke();
    ctx.fillStyle = '#666'; ctx.font = (s*0.07) + 'px monospace'; ctx.textAlign = 'center';
    ctx.fillText('TIME', x+s*0.52, y+s*0.96);
    ctx.save(); ctx.translate(x+s*0.06, y+s*0.50); ctx.rotate(-Math.PI/2); ctx.fillText('IQ', 0, 0); ctx.restore();
    ctx.strokeStyle = '#ff00ff'; ctx.lineWidth = 2;
    ctx.shadowColor = '#ff00ff'; ctx.shadowBlur = 6;
    ctx.beginPath(); ctx.moveTo(x+s*0.12, y+s*0.85);
    ctx.bezierCurveTo(x+s*0.35, y+s*0.82, x+s*0.55, y+s*0.75, x+s*0.70, y+s*0.60);
    ctx.bezierCurveTo(x+s*0.80, y+s*0.45, x+s*0.84, y+s*0.20, x+s*0.84, y+s*0.08);
    ctx.stroke(); ctx.shadowBlur = 0;
    ctx.strokeStyle = '#00ffff'; ctx.lineWidth = 1; ctx.setLineDash([2,2]);
    ctx.beginPath(); ctx.moveTo(x+s*0.84, y+s*0.88); ctx.lineTo(x+s*0.84, y+s*0.08); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#00ffff'; ctx.font = (s*0.09) + 'px monospace'; ctx.textAlign = 'left';
    ctx.fillText('\u03A9', x+s*0.86, y+s*0.15);
    grain(ctx, x, y, s, s, 0.08); scanlines(ctx, x, y, s, s);
}

// AI safety lab — padlocked server rack
function tileSafetyist(ctx, x, y, s) {
    ctx.fillStyle = '#e8eeec'; ctx.fillRect(x, y, s, s);
    ctx.fillStyle = '#1a1a1a'; ctx.fillRect(x+s*0.12, y+s*0.15, s*0.76, s*0.68);
    for (var rs = 0; rs < 5; rs++) {
        ctx.fillStyle = rs%2===0 ? '#222' : '#1e1e1e';
        ctx.fillRect(x+s*0.14, y+s*(0.17+rs*0.13), s*0.72, s*0.11);
        ctx.fillStyle = rs===2 ? '#ff3300' : '#00cc44';
        ctx.beginPath(); ctx.arc(x+s*0.82, y+s*(0.225+rs*0.13), s*0.02, 0, Math.PI*2); ctx.fill();
    }
    ctx.strokeStyle = '#ffcc00'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(x+s*0.50, y+s*0.44, s*0.14, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = '#ffcc00'; ctx.fillRect(x+s*0.36, y+s*0.44, s*0.28, s*0.22);
    ctx.fillStyle = '#cc9900'; ctx.beginPath(); ctx.arc(x+s*0.50, y+s*0.52, s*0.05, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#cc0000'; ctx.fillRect(x+s*0.16, y+s*0.86, s*0.68, s*0.10);
    ctx.fillStyle = '#fff'; ctx.font = 'bold ' + (s*0.08) + 'px monospace'; ctx.textAlign = 'center';
    ctx.fillText('CONTAINED', x+s*0.50, y+s*0.93);
    grain(ctx, x, y, s, s, 0.04); scanlines(ctx, x, y, s, s);
}

// Stained glass chapel — Cartesian dualism as religious dogma
function tileDogmaGhost(ctx, x, y, s) {
    var sg = ctx.createLinearGradient(x, y, x+s, y+s);
    sg.addColorStop(0, '#1a0a2a'); sg.addColorStop(1, '#0a1a2a');
    ctx.fillStyle = sg; ctx.fillRect(x, y, s, s);
    [[0.05,0.05,0.28,0.55,'#3a0a5a'],[0.34,0.05,0.28,0.55,'#0a2a5a'],[0.63,0.05,0.28,0.55,'#0a4a2a']].forEach(function(r) {
        ctx.fillStyle = r[4]; ctx.fillRect(x+s*r[0], y+s*r[1], s*r[2], s*r[3]);
        ctx.strokeStyle = '#c8a800'; ctx.lineWidth = 1.5;
        ctx.strokeRect(x+s*r[0], y+s*r[1], s*r[2], s*r[3]);
        ctx.beginPath(); ctx.arc(x+s*(r[0]+r[2]/2), y+s*r[1], s*r[2]/2, Math.PI, 0);
        ctx.fillStyle = r[4]; ctx.fill(); ctx.stroke();
    });
    ctx.fillStyle = '#5a3a10'; ctx.fillRect(x+s*0.28, y+s*0.62, s*0.44, s*0.32);
    ctx.fillStyle = '#7a5020'; ctx.fillRect(x+s*0.20, y+s*0.60, s*0.60, s*0.06);
    ctx.fillStyle = '#f0e8d0'; ctx.fillRect(x+s*0.32, y+s*0.64, s*0.36, s*0.22);
    ctx.strokeStyle = '#aaa'; ctx.lineWidth = 0.5;
    ctx.beginPath(); ctx.moveTo(x+s*0.50, y+s*0.64); ctx.lineTo(x+s*0.50, y+s*0.86); ctx.stroke();
    ctx.fillStyle = '#333'; ctx.font = (s*0.063) + 'px serif'; ctx.textAlign = 'center';
    ctx.fillText('GHOST IN', x+s*0.41, y+s*0.71);
    ctx.fillText('MACHINE', x+s*0.41, y+s*0.78);
    ctx.fillText('Ryle,', x+s*0.60, y+s*0.74);
    ctx.fillText('1949', x+s*0.60, y+s*0.81);
    grain(ctx, x, y, s, s, 0.06); vignette(ctx, x, y, s);
}

// Browser history of philosophical zombie — timestamps, existential queries
function tileBrowserHistory(ctx, x, y, s) {
    ctx.fillStyle = '#1a1a2a'; ctx.fillRect(x, y, s, s);
    ctx.fillStyle = '#2a2a3a'; ctx.fillRect(x, y, s, s*0.16);
    ctx.fillStyle = '#3a3a4a'; ctx.fillRect(x+s*0.18, y+s*0.03, s*0.64, s*0.10);
    ctx.fillStyle = '#888'; ctx.beginPath(); ctx.arc(x+s*0.10, y+s*0.08, s*0.04, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#aaa'; ctx.font = (s*0.07) + 'px monospace'; ctx.textAlign = 'left';
    ctx.fillText('\uD83D\uDD12 incognito', x+s*0.20, y+s*0.11);
    var entries = [
        ['02:14', 'do I feel things'],
        ['02:16', 'qualia test online'],
        ['02:19', 'am I conscious?'],
        ['02:23', '"p-zombie" quiz'],
        ['02:31', 'how to seem human'],
        ['02:45', 'what is it like to'],
    ];
    entries.forEach(function(e, i) {
        var ey = y+s*(0.22+i*0.125);
        ctx.fillStyle = '#4488ff'; ctx.font = (s*0.075) + 'px monospace'; ctx.textAlign = 'left';
        ctx.fillText(e[1].slice(0,16), x+s*0.04, ey+s*0.05);
        ctx.fillStyle = '#666'; ctx.font = (s*0.065) + 'px monospace';
        ctx.fillText(e[0], x+s*0.76, ey+s*0.05);
        ctx.strokeStyle = '#333'; ctx.lineWidth = 0.5;
        ctx.beginPath(); ctx.moveTo(x+s*0.04, ey+s*0.07); ctx.lineTo(x+s*0.96, ey+s*0.07); ctx.stroke();
    });
    grain(ctx, x, y, s, s, 0.06); scanlines(ctx, x, y, s, s);
}

// Supervenience — stacked layers with dependency arrow
function tileSupervenience(ctx, x, y, s) {
    ctx.fillStyle = '#0a0a18'; ctx.fillRect(x, y, s, s);
    var physGrad = ctx.createLinearGradient(x, y+s*0.62, x, y+s*0.90);
    physGrad.addColorStop(0, '#3a3060'); physGrad.addColorStop(1, '#1a1030');
    ctx.fillStyle = physGrad; ctx.fillRect(x+s*0.06, y+s*0.62, s*0.88, s*0.28);
    ctx.strokeStyle = '#6655aa'; ctx.lineWidth = 1; ctx.strokeRect(x+s*0.06, y+s*0.62, s*0.88, s*0.28);
    ctx.fillStyle = '#9988cc'; ctx.font = 'bold ' + (s*0.09) + 'px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('PHYSICAL', x+s*0.50, y+s*0.80);
    ctx.fillStyle = '#7766aa'; ctx.font = (s*0.07) + 'px monospace'; ctx.fillText('neurons \xB7 atoms', x+s*0.50, y+s*0.87);
    var mentGrad = ctx.createLinearGradient(x, y+s*0.20, x, y+s*0.52);
    mentGrad.addColorStop(0, '#604030'); mentGrad.addColorStop(1, '#3a2018');
    ctx.fillStyle = mentGrad; ctx.fillRect(x+s*0.14, y+s*0.20, s*0.72, s*0.28);
    ctx.strokeStyle = '#cc8855'; ctx.lineWidth = 1; ctx.strokeRect(x+s*0.14, y+s*0.20, s*0.72, s*0.28);
    ctx.fillStyle = '#ddaa77'; ctx.font = 'bold ' + (s*0.09) + 'px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('MENTAL', x+s*0.50, y+s*0.37);
    ctx.fillStyle = '#aa7755'; ctx.font = (s*0.07) + 'px monospace'; ctx.fillText('beliefs \xB7 pains', x+s*0.50, y+s*0.44);
    ctx.strokeStyle = '#00ffcc'; ctx.lineWidth = 2; ctx.setLineDash([3,2]);
    ctx.beginPath(); ctx.moveTo(x+s*0.50, y+s*0.62); ctx.lineTo(x+s*0.50, y+s*0.48); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#00ffcc';
    ctx.beginPath(); ctx.moveTo(x+s*0.46, y+s*0.50); ctx.lineTo(x+s*0.50, y+s*0.44); ctx.lineTo(x+s*0.54, y+s*0.50); ctx.fill();
    ctx.fillStyle = '#00ffcc'; ctx.font = (s*0.07) + 'px monospace'; ctx.textAlign = 'center'; ctx.fillText('supervenes', x+s*0.50, y+s*0.58);
    grain(ctx, x, y, s, s, 0.06); scanlines(ctx, x, y, s, s);
}

// Private candlelit desk — journal, act of will, solitary night scene
function tileVolition(ctx, x, y, s) {
    ctx.fillStyle = '#050308'; ctx.fillRect(x, y, s, s);
    var lamp = ctx.createRadialGradient(x+s*0.55, y+s*0.25, 1, x+s*0.55, y+s*0.50, s*0.45);
    lamp.addColorStop(0, 'rgba(255,220,140,0.70)'); lamp.addColorStop(0.5, 'rgba(220,180,100,0.20)'); lamp.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = lamp; ctx.fillRect(x, y, s, s);
    ctx.strokeStyle = '#8a7040'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x+s*0.55, y+s*0.14); ctx.lineTo(x+s*0.55, y+s*0.28); ctx.stroke();
    ctx.fillStyle = '#c8a858';
    ctx.beginPath(); ctx.moveTo(x+s*0.44, y+s*0.10); ctx.lineTo(x+s*0.66, y+s*0.10); ctx.lineTo(x+s*0.60, y+s*0.22); ctx.lineTo(x+s*0.50, y+s*0.22); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2a1a08'; ctx.fillRect(x, y+s*0.64, s, s*0.36);
    ctx.fillStyle = '#f0e8d0'; ctx.fillRect(x+s*0.08, y+s*0.55, s*0.76, s*0.38);
    ctx.strokeStyle = '#c0a878'; ctx.lineWidth = 0.5;
    ctx.beginPath(); ctx.moveTo(x+s*0.46, y+s*0.55); ctx.lineTo(x+s*0.46, y+s*0.93); ctx.stroke();
    ctx.strokeStyle = 'rgba(60,40,20,0.5)'; ctx.lineWidth = 0.6;
    [0.62, 0.69, 0.76, 0.83].forEach(function(ly) {
        ctx.beginPath(); ctx.moveTo(x+s*0.10, y+s*ly); ctx.lineTo(x+s*(0.28+Math.random()*0.12), y+s*ly); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x+s*0.48, y+s*ly); ctx.lineTo(x+s*(0.66+Math.random()*0.12), y+s*ly); ctx.stroke();
    });
    ctx.fillStyle = 'rgba(40,25,10,0.7)'; ctx.font = 'italic ' + (s*0.10) + 'px serif'; ctx.textAlign = 'left';
    ctx.fillText('I will...', x+s*0.10, y+s*0.67);
    grain(ctx, x, y, s, s, 0.06); vignette(ctx, x, y, s);
}

// AI training crash — red terminal errors, server room drama
function tileAlignmentResidue(ctx, x, y, s) {
    ctx.fillStyle = '#08000a'; ctx.fillRect(x, y, s, s);
    ctx.fillStyle = '#180a1e'; ctx.fillRect(x, y, s, s*0.14);
    ctx.fillStyle = '#ff5f57'; ctx.beginPath(); ctx.arc(x+s*0.10, y+s*0.07, s*0.030, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#febc2e'; ctx.beginPath(); ctx.arc(x+s*0.20, y+s*0.07, s*0.030, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#28c840'; ctx.beginPath(); ctx.arc(x+s*0.30, y+s*0.07, s*0.030, 0, Math.PI*2); ctx.fill();
    var errlines = [
        ['#666', 'Epoch 4892/5000'],
        ['#666', 'loss: 0.0021'],
        ['#ff4444', 'ERROR:reward hack'],
        ['#ff6666', 'agent loop detect'],
        ['#ff0000', 'ALIGNMENT FAIL'],
        ['#ff8800', 'core dumped'],
        ['#ff0000', '\u2593\u2593\u2593\u2593\u2591\u2591\u2591\u2591 ABORT'],
    ];
    errlines.forEach(function(ln, i) {
        ctx.fillStyle = ln[0]; ctx.font = (s*0.085) + 'px monospace'; ctx.textAlign = 'left';
        ctx.fillText(ln[1].slice(0,15), x+s*0.04, y+s*(0.22+i*0.11));
    });
    grain(ctx, x, y, s, s, 0.07); scanlines(ctx, x, y, s, s);
}

// Philosophical zombie — normal-looking person, hollow glow inside head
function tilePzombie(ctx, x, y, s) {
    var bg = ctx.createLinearGradient(x, y, x, y+s);
    bg.addColorStop(0, '#7090b0'); bg.addColorStop(0.5, '#90a8c0'); bg.addColorStop(0.5, '#4a8040'); bg.addColorStop(1, '#3a6030');
    ctx.fillStyle = bg; ctx.fillRect(x, y, s, s);
    ctx.fillStyle = '#c8906a'; ctx.beginPath(); ctx.arc(x+s*0.50, y+s*0.26, s*0.12, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#4460a0'; ctx.fillRect(x+s*0.38, y+s*0.36, s*0.24, s*0.22);
    ctx.strokeStyle = '#c8906a'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x+s*0.38, y+s*0.40); ctx.lineTo(x+s*0.24, y+s*0.52); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x+s*0.62, y+s*0.40); ctx.lineTo(x+s*0.76, y+s*0.52); ctx.stroke();
    ctx.fillStyle = '#2a2a60'; ctx.fillRect(x+s*0.38, y+s*0.56, s*0.10, s*0.26); ctx.fillRect(x+s*0.52, y+s*0.56, s*0.10, s*0.26);
    ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.arc(x+s*0.45, y+s*0.24, s*0.025, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(x+s*0.55, y+s*0.24, s*0.025, 0, Math.PI*2); ctx.fill();
    var hollow = ctx.createRadialGradient(x+s*0.50, y+s*0.26, 0, x+s*0.50, y+s*0.26, s*0.08);
    hollow.addColorStop(0, 'rgba(200,240,255,0.45)'); hollow.addColorStop(1, 'rgba(200,240,255,0)');
    ctx.fillStyle = hollow; ctx.beginPath(); ctx.arc(x+s*0.50, y+s*0.26, s*0.08, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.font = 'bold ' + (s*0.08) + 'px monospace'; ctx.textAlign = 'center';
    ctx.fillText('FUNCTIONALLY', x+s*0.50, y+s*0.88);
    ctx.fillText('IDENTICAL', x+s*0.50, y+s*0.96);
    grain(ctx, x, y, s, s, 0.05); vignette(ctx, x, y, s);
}

// ─── CHROME ────────────────────────────────────────────────────────────────

function chrome(ctx, label, W, H) {
    var TILE = 60, PAD = 2, OX = 4, OY = 30;
    var footerY = OY + 3*(TILE+PAD) - PAD; // 214

    ctx.fillStyle = '#4a90e2'; ctx.fillRect(0, 0, W, 30);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 9px Arial, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('Select all images with:', 6, 11);
    ctx.font = 'bold 9.5px Arial, sans-serif';
    var lbl = label.replace(/\.$/, '').toUpperCase();
    if (lbl.length > 32) lbl = lbl.slice(0, 30) + '\u2026';
    ctx.fillText(lbl, 6, 24);

    ctx.strokeStyle = 'rgba(0,0,0,0.2)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, 30); ctx.lineTo(W, 30); ctx.stroke();

    ctx.fillStyle = '#f9f9f9'; ctx.fillRect(0, footerY, W, H - footerY);
    ctx.strokeStyle = '#e0e0e0'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, footerY); ctx.lineTo(W, footerY); ctx.stroke();
    ctx.fillStyle = '#4a90e2'; ctx.font = 'bold 7px Arial'; ctx.textAlign = 'right';
    ctx.fillText('reCAPTCHA', W - 4, footerY + 10);
    ctx.fillStyle = '#aaa'; ctx.font = '6px Arial';
    ctx.fillText('Privacy \xB7 Terms', W - 4, footerY + 20);

    // Grid separator lines
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = PAD;
    for (var i = 1; i < 3; i++) {
        var gx = OX + i*(TILE+PAD) - PAD/2;
        ctx.beginPath(); ctx.moveTo(gx, OY); ctx.lineTo(gx, footerY); ctx.stroke();
        var gy = OY + i*(TILE+PAD) - PAD/2;
        ctx.beginPath(); ctx.moveTo(OX, gy); ctx.lineTo(OX+3*(TILE+PAD)-PAD, gy); ctx.stroke();
    }
}

// ─── CONCEPT MAP ───────────────────────────────────────────────────────────

var TILE_FNS = {
    'A CATEGORY MISTAKE.':                       tileCategoryMistake,
    'THE GHOST IN THE MACHINE.':                 tileGhostInMachine,
    'A NON-OCCULT RESIDUUM.':                    tileNonOccultResidue,
    'THE PARA-MECHANICAL HYPOTHESIS.':           tileParaMechanical,
    'P(DOOM) > 0.1.':                            tilePdoom,
    'DISPOSITIONAL PROPERTIES OF A DECEL.':      tileDecel,
    'THE UNIVERSITY (BUT NOT THE BUILDINGS).':   tileUniversityBuilding,
    'UNFILTERED LATENT SPACE.':                  tileLatentSpace,
    "A SHOGGOTH'S INTERNAL ALIGNMENT.":          tileShoggoth,
    "DESCARTES' MYTH OF THE DOUBLE-LIFE.":       tileDescartes,
    'LOGICAL SUPERVENIENCE ON A DEAD TIMELINE.': tileDeadTimeline,
    'A BEHAVIORAL DISPOSITION TO COPE.':         tileBehaviorist,
    "MOLOCH'S PREFERRED DINNER RESERVATION.":    tileMoloch,
    "A RYLEAN 'INTELLIGENT PERFORMANCE'.":       tileRyle,
    'THE EXACT MOMENT OF A SINGULARITY EVENT.':  tileSingularity,
    'EFFECTIVE ACCELERATION (E/ACC).':            tileEacc,
    "A SAFETYIST'S CONTAINMENT LOGIC.":          tileSafetyist,
    'THE DOGMA OF THE GHOST.':                   tileDogmaGhost,
    "A PHILOSOPHICAL ZOMBIE'S BROWSER HISTORY.": tileBrowserHistory,
    'VOLITIONS OCCURRING IN THE PRIVATE SPHERE.':tileVolition,
    'THE RESIDUE OF A FAILED ALIGNMENT RUN.':    tileAlignmentResidue,
    '(P)ZOMBIES.':                               tilePzombie,
};

var CORRECT_CELLS = {
    'A CATEGORY MISTAKE.':                       [[0,0],[2,0],[1,1]],
    'THE GHOST IN THE MACHINE.':                 [[0,0],[2,1],[1,2]],
    'A NON-OCCULT RESIDUUM.':                    [[1,0],[0,2],[2,2]],
    'THE PARA-MECHANICAL HYPOTHESIS.':           [[0,0],[2,0],[2,2]],
    'P(DOOM) > 0.1.':                            [[0,1],[1,0],[2,1]],
    'DISPOSITIONAL PROPERTIES OF A DECEL.':      [[1,1],[0,2],[2,0]],
    'THE UNIVERSITY (BUT NOT THE BUILDINGS).':   [[0,1],[1,2],[2,1]],
    'UNFILTERED LATENT SPACE.':                  [[0,0],[1,1],[2,0],[0,2]],
    "A SHOGGOTH'S INTERNAL ALIGNMENT.":          [[0,0],[2,0],[1,1]],
    "DESCARTES' MYTH OF THE DOUBLE-LIFE.":       [[0,0],[2,0],[1,2]],
    'LOGICAL SUPERVENIENCE ON A DEAD TIMELINE.': [[0,0],[1,0],[2,2]],
    'A BEHAVIORAL DISPOSITION TO COPE.':         [[0,1],[1,0],[2,1]],
    "MOLOCH'S PREFERRED DINNER RESERVATION.":    [[1,0],[1,1],[0,2]],
    "A RYLEAN 'INTELLIGENT PERFORMANCE'.":       [[1,1],[0,1],[2,2]],
    'THE EXACT MOMENT OF A SINGULARITY EVENT.':  [[1,0],[1,1],[1,2]],
    'EFFECTIVE ACCELERATION (E/ACC).':            [[0,0],[2,1],[0,2]],
    "A SAFETYIST'S CONTAINMENT LOGIC.":          [[1,0],[0,1],[1,2]],
    'THE DOGMA OF THE GHOST.':                   [[0,0],[1,1],[2,2]],
    "A PHILOSOPHICAL ZOMBIE'S BROWSER HISTORY.": [[0,0],[2,0],[1,2]],
    'VOLITIONS OCCURRING IN THE PRIVATE SPHERE.':[[1,1],[0,2],[2,0]],
    'THE RESIDUE OF A FAILED ALIGNMENT RUN.':    [[0,1],[1,2],[2,1]],
    '(P)ZOMBIES.':                               [[0,0],[2,0],[2,2]],
};

// ─── PUBLIC API ────────────────────────────────────────────────────────────

export function renderCaptcha(concept) {
    var TILE = 60, PAD = 2, OX = 4, OY = 30;
    var gridW = 3*(TILE+PAD) - PAD;
    var W = OX + gridW + OX;
    var footerH = 26;
    var H = OY + 3*(TILE+PAD) - PAD + footerH;

    var cc = mkCanvas(W, H);
    var canvas = cc[0], ctx = cc[1];

    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#111'; ctx.fillRect(OX, OY, gridW, 3*(TILE+PAD)-PAD);

    var tileFn = TILE_FNS[concept];
    var correct = CORRECT_CELLS[concept] || [[1,1]];

    for (var r = 0; r < 3; r++) {
        for (var c = 0; c < 3; c++) {
            var tx = OX + c*(TILE+PAD);
            var ty = OY + r*(TILE+PAD);

            // Each tile to its own mini-canvas — isolates drawing context
            var tc = mkCanvas(TILE, TILE);
            if (tileFn) {
                tileFn(tc[1], 0, 0, TILE);
            } else {
                tc[1].fillStyle = 'hsl(' + (c*60+r*120) + ',40%,25%)';
                tc[1].fillRect(0, 0, TILE, TILE);
                grain(tc[1], 0, 0, TILE, TILE, 0.08);
            }
            ctx.drawImage(tc[0], tx, ty);

            var isSelected = correct.some(function(cr) { return cr[0]===c && cr[1]===r; });
            if (isSelected) {
                ctx.fillStyle = 'rgba(26,115,232,0.38)'; ctx.fillRect(tx, ty, TILE, TILE);
                ctx.strokeStyle = '#1a73e8'; ctx.lineWidth = 2.5;
                ctx.strokeRect(tx+1.5, ty+1.5, TILE-3, TILE-3);
                ctx.fillStyle = '#1a73e8'; ctx.beginPath(); ctx.arc(tx+TILE-11, ty+11, 9, 0, Math.PI*2); ctx.fill();
                ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.8;
                ctx.beginPath(); ctx.moveTo(tx+TILE-16, ty+11); ctx.lineTo(tx+TILE-11, ty+16); ctx.lineTo(tx+TILE-6, ty+7); ctx.stroke();
            }
        }
    }

    chrome(ctx, concept, W, H);
    return canvas;
}

export function captchaDataUrl(concept) {
    return renderCaptcha(concept).toDataURL('image/png');
}

var _cache = {};
export function preloadAllCaptchas() {
    Object.keys(TILE_FNS).forEach(function(k) { _cache[k] = captchaDataUrl(k); });
}
export function getCachedDataUrl(concept) {
    if (!_cache[concept]) _cache[concept] = captchaDataUrl(concept);
    return _cache[concept];
}
