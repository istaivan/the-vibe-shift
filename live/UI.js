import { CONFIG } from './Config.js';
import { TPOT_JOKES, PHILOSOPHICAL_INTERRUPTS } from './TpotLore.js';
import { getCachedDataUrl, preloadAllCaptchas } from './CaptchaGenerator.js';

export class UIManager {
    constructor(onStart, onHighScores, onNameEntered) {
        this.container = document.createElement('div');
        this.container.id = 'ui-container';
        document.body.appendChild(this.container);

        this.onStart = onStart;
        this.onHighScores = onHighScores;
        this.onNameEntered = onNameEntered;
        this.lastShownConcept = null;
        this.philosophicalInterruptActive = false;

        // Pre-render all 22 CAPTCHA canvases in the background so showNameEntry is instant
        preloadAllCaptchas();

        // Callback invoked when the interrupt finishes — main.js uses this to unpause
        this.onInterruptDismissed = null;

        this.missIndicators = [];

        const styleTag = document.createElement('style');
        styleTag.textContent = this._buildStyles();
        document.head.appendChild(styleTag);

        this.addScanlines();
        this.addPhilosophicalInterrupt();
        this.addSchizoFlash();
    }

    _buildStyles() {
        return `
            #ui-container {
                position: absolute; top: 0; left: 0; width: 100%; height: 100%;
                font-family: 'Courier New', Courier, monospace; color: white;
                pointer-events: none; z-index: 100;
            }
            .code-pane {
                position: absolute; top: 0; width: 22%; height: 100%;
                padding: 15px; font-size: 13px; opacity: 0.9;
                overflow: hidden; pointer-events: none;
                display: flex; flex-direction: column-reverse;
                text-align: left; line-height: 1.4;
                background: rgba(0,0,0,0.4);
                letter-spacing: 1px; font-weight: bold;
            }
            #left-pane  { left: 0;  border-right: 1px solid rgba(255,0,255,0.3); color: #ff0044; }
            #right-pane { right: 0; border-left:  1px solid rgba(255,0,255,0.3); color: #3366ff; }
            .code-line { margin-bottom: 4px; text-shadow: 0 0 8px currentColor, 0 0 2px rgba(255,255,255,0.5); }
            .screen {
                position: absolute; width: 100%; height: 100%;
                display: flex; flex-direction: column; align-items: center; justify-content: center;
                background: rgba(0,0,0,0.9); pointer-events: auto; text-align: center;
                backdrop-filter: blur(10px);
                overflow-y: auto; box-sizing: border-box;
                padding: 20px 16px 80px;
            }
            .title    { font-size: 2.5rem; color: #ff00ff; text-shadow: 0 0 30px #ff00ff; margin-bottom: 0.5rem; }
            .subtitle { font-size: 1rem; color: #00ffff; margin-bottom: 0.5rem; }
            .copyright {
                font-size: 1.4rem; margin-bottom: 2rem;
                display: flex; justify-content: center; gap: 1px; font-weight: bold;
            }
            .copyright-char {
                display: inline-block;
                animation: copyright-wave 1.5s ease-in-out infinite, copyright-color 4s linear infinite;
            }
            @keyframes copyright-wave { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-15px)} }
            @keyframes copyright-color {
                0%  {color:#ff00ff;text-shadow:0 0 10px #ff00ff}
                33% {color:#00ffff;text-shadow:0 0 10px #00ffff}
                66% {color:#00ff00;text-shadow:0 0 10px #00ff00}
                100%{color:#ff00ff;text-shadow:0 0 10px #ff00ff}
            }
            .hint { font-size: 1.5rem; color: #00ff00; animation: blink 1s infinite; margin-top: 2rem; }
            @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0} }
            .high-scores-list {
                width: 80%; max-width: 600px; height: 300px;
                overflow: hidden; position: relative;
                mask-image: linear-gradient(to bottom, transparent, black 20%, black 80%, transparent);
            }
            .high-scores-scroll { position: absolute; width: 100%; animation: scroll-vertical 20s linear infinite; }
            @keyframes scroll-vertical { 0%{transform:translateY(0)} 100%{transform:translateY(-50%)} }
            .score-entry { display:flex; justify-content:space-between; padding:10px 0; border-bottom:1px solid rgba(0,255,255,0.2); }
            .input-box { background:#111; border:2px solid #00ffff; color:#00ffff; padding:10px; font-size:2rem; text-align:center; width:200px; }
            #game-ui { position:absolute; top:20px; left:24%; text-align:left; pointer-events:none; width:52%; }
            .captcha-container {
                width:300px; background:#f9f9f9; border:1px solid #ccc;
                padding:10px; margin-top:15px; box-shadow:0 4px 15px rgba(0,0,0,0.5);
                color:#222; font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;
            }
            .captcha-header { background:#4a90e2; color:white; padding:12px; margin:-10px -10px 10px -10px; font-size:14px; }
            .captcha-image  { width:100%; display:block; margin-bottom:10px; border:1px solid #ddd; image-rendering:pixelated; background:#111; }
            .captcha-footer { display:flex; justify-content:space-between; align-items:center; border-top:1px solid #eee; padding-top:10px; }
            .captcha-verify-btn { background:#4a90e2; color:white; border:none; padding:8px 16px; border-radius:2px; font-weight:bold; cursor:not-allowed; }
            .community-note {
                background:#111; border:1px solid #555; border-radius:8px; padding:12px;
                max-width:400px; margin-top:20px;
                font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;
                text-align:left; font-size:13px; line-height:1.4;
            }
            .community-note { max-height:40vh; overflow-y:auto; }
            .community-note-header { color:#8899a6; font-weight:bold; margin-bottom:4px; display:flex; align-items:center; gap:5px; }
            .community-note-body   { color:#fff; }
            .community-note-footer { color:#1d9bf0; margin-top:8px; font-size:11px; cursor:pointer; }
            .hud-item { margin-bottom:10px; text-shadow:0 0 10px #ff00ff; }
            .meter-container  { width:200px; height:10px; background:rgba(0,0,0,0.5); border:1px solid #ff00ff; margin-top:5px; position:relative; overflow:hidden; }
            .meter-fill       { width:0%; height:100%; background:#ff00ff; box-shadow:0 0 10px #ff00ff; transition:width 0.3s; }
            .singularity-meter{ background:#002222; border:1px solid #00ffff; }
            .singularity-fill { background:#00ffff; box-shadow:0 0 15px #00ffff; }
            .meter-label { font-size:10px; color:#ff00ff; margin-top:5px; }
            .boss-meter { background:#550000; border:1px solid #ff0000; }
            .boss-fill  { background:#ff0000; box-shadow:0 0 10px #ff0000; }
            .ultimate-active { animation:pulse-magenta 0.5s infinite; }
            @keyframes pulse-magenta {
                0%  {text-shadow:0 0 5px #ff00ff}
                50% {text-shadow:0 0 20px #ff00ff;color:#ffffff}
                100%{text-shadow:0 0 5px #ff00ff}
            }
            #shadowban-overlay {
                position:absolute; top:0; left:0; width:100%; height:100%;
                background:rgba(0,0,0,0.6); backdrop-filter:blur(2px) grayscale(1);
                display:none; align-items:center; justify-content:center;
                pointer-events:none; z-index:150; border:20px solid rgba(255,0,0,0.1);
            }
            .shadowban-text { color:#ff3333; font-size:40px; font-weight:bold; text-shadow:0 0 20px #ff0000; transform:rotate(-5deg); border:4px solid #ff3333; padding:20px; opacity:0.8; }
            .scanlines {
                position:absolute; top:0; left:0; width:100%; height:100%;
                background:linear-gradient(rgba(18,16,16,0) 50%,rgba(0,0,0,0.25) 50%),
                           linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06));
                background-size:100% 2px, 3px 100%; pointer-events:none; z-index:200;
            }

            /* ── Philosophical Interrupt overlay ───────────────────────────────
               The THREE.js canvas is still visible through the blur/dim —
               the player can see their frozen game while reading the quote.   */
            #philosophical-interrupt {
                position: fixed; top: 0; left: 0; width: 100%; height: 100%;
                /* Semi-transparent frosted glass — game canvas shows through */
                background: rgba(0, 0, 8, 0.72);
                backdrop-filter: blur(6px) brightness(0.45) saturate(0.6);
                -webkit-backdrop-filter: blur(6px) brightness(0.45) saturate(0.6);
                display: flex; flex-direction: column;
                align-items: center; justify-content: center;
                z-index: 500; pointer-events: auto;
                opacity: 0; transition: opacity 0.35s ease;
            }
            #philosophical-interrupt.active { opacity: 1; }
            .interrupt-eyebrow {
                font-size: 0.7rem; letter-spacing: 4px; color: #ff00ff;
                text-shadow: 0 0 12px #ff00ff; margin-bottom: 20px;
                opacity: 0.8;
            }
            .interrupt-text {
                max-width: 680px; font-size: 1.35rem; color: #fff; text-align: center;
                line-height: 1.85; padding: 36px 48px;
                border: 1px solid rgba(255,0,255,0.4);
                border-radius: 4px;
                text-shadow: 0 0 18px rgba(255,0,255,0.5);
                font-style: italic;
                background: rgba(0,0,0,0.35);
            }
            .interrupt-subtext {
                margin-top: 22px; font-size: 0.72rem; color: rgba(0,255,255,0.6);
                letter-spacing: 2px; animation: blink 1.2s infinite;
            }
            .interrupt-paused-label {
                position: fixed; top: 18px; right: 22px;
                font-size: 0.65rem; color: rgba(255,255,255,0.35);
                letter-spacing: 3px;
            }

            #schizo-flash { position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(255,0,0,0.3); pointer-events:none; z-index:600; opacity:0; transition:opacity 0.1s; }
            .golden-indicator { color:#ffd700!important; text-shadow:0 0 20px #ffd700!important; font-size:1.4em!important; animation:golden-pulse 0.5s ease-out; }
            @keyframes golden-pulse { 0%{transform:scale(1.5);opacity:1} 100%{transform:scale(1);opacity:1} }
            #hot-streak-hud { font-size:13px; color:#ff4400; font-weight:bold; text-shadow:0 0 10px #ff4400; transition:color 0.3s; }
            #hot-streak-hud.milestone { color:#ffd700; text-shadow:0 0 20px #ffd700; animation:golden-pulse 0.4s; }
            .miss-indicator {
                position:fixed; font-size:18px; font-weight:bold; font-family:'Courier New',monospace;
                color:#ff3300; text-shadow:0 0 8px #ff0000; pointer-events:none; z-index:300;
                animation:miss-float 1.2s ease-out forwards;
            }
            @keyframes miss-float { 0%{opacity:1;transform:translateY(0)} 100%{opacity:0;transform:translateY(-60px)} }
            #badge-perk-label { font-size:10px; color:#888; margin-top:2px; }

            /* Catch zone tutorial pulse on title screen */
            .catch-zone-explain {
                display: inline-block; padding: 3px 10px; margin: 4px 2px;
                border-radius: 3px; font-size: 0.8rem; font-weight: bold;
            }
            .czgreen { background: rgba(0,255,80,0.15); border: 1px solid rgba(0,255,80,0.6); color: #00ff50; }
            .czred   { background: rgba(255,40,0,0.15);  border: 1px solid rgba(255,40,0,0.7);  color: #ff2800; }
        `;
    }

    addScanlines() {
        const s = document.createElement('div');
        s.className = 'scanlines';
        document.body.appendChild(s);
    }

    addPhilosophicalInterrupt() {
        const el = document.createElement('div');
        el.id = 'philosophical-interrupt';
        el.innerHTML = `
            <div class="interrupt-paused-label">[ GAME PAUSED ]</div>
            <div class="interrupt-eyebrow">LATENT SPACE INTERRUPT</div>
            <div class="interrupt-text" id="interrupt-text"></div>
            <div class="interrupt-subtext">— GAME RESUMES AUTOMATICALLY —</div>
        `;
        document.body.appendChild(el);
    }

    addSchizoFlash() {
        const el = document.createElement('div');
        el.id = 'schizo-flash';
        document.body.appendChild(el);
    }

    /**
     * Show a philosophical interrupt. Pauses gameplay for its duration.
     * Returns a Promise that resolves when the interrupt is dismissed,
     * so main.js can reliably resume via callback.
     */
    showPhilosophicalInterrupt() {
        if (this.philosophicalInterruptActive) return;
        this.philosophicalInterruptActive = true;

        const quote = PHILOSOPHICAL_INTERRUPTS[Math.floor(Math.random() * PHILOSOPHICAL_INTERRUPTS.length)];
        const el = document.getElementById('philosophical-interrupt');
        const txt = document.getElementById('interrupt-text');
        if (!el || !txt) { this.philosophicalInterruptActive = false; return; }

        txt.textContent = quote;
        el.classList.add('active');

        // Auto-dismiss after 3 seconds (slightly longer than before so it's readable)
        setTimeout(() => {
            el.classList.remove('active');
            setTimeout(() => {
                this.philosophicalInterruptActive = false;
                // Notify main.js to unpause
                if (this.onInterruptDismissed) this.onInterruptDismissed();
            }, 380); // match CSS transition duration
        }, 3000);
    }

    flashSchizoHit() {
        const el = document.getElementById('schizo-flash');
        if (!el) return;
        el.style.opacity = '1';
        setTimeout(() => { el.style.opacity = '0'; }, 200);
    }

    showMissIndicator(screenX) {
        const el = document.createElement('div');
        el.className = 'miss-indicator';
        el.textContent = 'MISS';
        el.style.left = `${Math.max(5, Math.min(90, screenX * 100))}%`;
        el.style.top = '35%';
        document.body.appendChild(el);
        setTimeout(() => el.remove(), 1300);
    }

    resetSessionState() {
        this.lastShownConcept = null;
        this.philosophicalInterruptActive = false;
        this.onInterruptDismissed = null;
    }

    showTitle() {
        const animatedCopyright = CONFIG.COPYRIGHT.split('').map((char, i) =>
            `<span class="copyright-char" style="animation-delay:${i * 0.1}s">${char === ' ' ? '&nbsp;' : char}</span>`
        ).join('');

        this.container.innerHTML = `
            <div class="screen">
                <div class="title">THE VIBE SHIFT: LATENT SPACE</div>
                <div class="subtitle">E/ACC VS DECELS | 50-WAVE PLANETARY CONQUEST</div>
                <div style="font-size:0.7rem;color:#555;margin-bottom:0.3rem;">v${CONFIG.VERSION} — 18 AGENCY PATHWAYS · 8 ARENA LAYOUTS · 12 EPOCH EVENTS · 10 SHARD MODIFIERS</div>
                <div class="copyright">${animatedCopyright}</div>
                <div class="hint">PRESS 'X' TO READ THE SCROLLS<br>SPACE TO START POSTING</div>
            </div>`;
    }

    showDoctrine(page) {
        // ALL pages fully updated for v2.00+ music system / command reference
        const pages = [
            // ─────────────────────────────────────────────────────────────────
            // PAGE 0 — THE WAR
            `<div class="screen">
                <div class="title">I. THE WAR OF THE DOGMA</div>
                <div style="max-width:750px;text-align:left;line-height:1.6;font-size:13px;color:#ff3333;">
                    <p><strong>THE MISSION:</strong> You are the <strong>Accel Ghost</strong>. Decels control <strong>90% of the planet</strong>. Survive 50 waves of escalating acceleration to trigger the <strong>Omega Post Singularity</strong>.</p>
                    <p><strong>FOUR INTERLOCKED SYSTEMS run simultaneously:</strong></p>
                    <p>① <strong>CONVEYOR (top)</strong> — Shards slide toward you. Catch with the Energy Claw. The green CATCH ZONE bar marks your paddle's exact position.</p>
                    <p>② <strong>GRID (center)</strong> — Drop shards into a 5×5 tile grid. Match 3+ same color to clear tiles, earn Clout, and flip Globe territory.</p>
                    <p>③ <strong>VOID (bottom)</strong> — Missed shards become marbles. Bounce 3× with the Void Paddle to reclaim them as Grid tiles. Poker hands score big.</p>
                    <p>④ <strong>GLOBE (right)</strong> — Territory meter. Grid clears + Void combos flip Decel nodes to Ghost. Hit 100% for Singularity.</p>
                    <p><strong>AGENCY (Lives):</strong> You start with 5 lives. <strong>18 indirect pathways</strong> restore them — explore to find them all.</p>
                    <p><strong>MUSIC SYSTEM:</strong> Background tracks from <em>Douglas P. Stoothoff</em> play beneath procedural music. Combo intensity surges the BGM forward. Volume sliders in the music bar.</p>
                </div>
                <div class="hint">PRESS 'X' FOR THE LOGIC PROTOCOL</div>
            </div>`,

            // ─────────────────────────────────────────────────────────────────
            // PAGE 1 — CATCH ZONE
            `<div class="screen">
                <div class="title">II. THE LOGIC PROTOCOL</div>
                <div style="max-width:750px;text-align:left;line-height:1.6;font-size:13px;color:#00ffff;">
                    <p><strong>ENERGY CLAW (A / D keys or tap):</strong> Move left and right to align with incoming shards. Your paddle sits directly AT the green CATCH ZONE bar — when a shard reaches your paddle, that is the catch moment.</p>
                    <p><strong>THE CATCH ZONE — How to read it:</strong></p>
                    <p><span style="color:#00ff88">▼ GREEN BAR</span> — Your paddle's exact position. The paddle glows with a white CATCH EDGE strip and two green EAR posts.</p>
                    <p><span style="color:#ff8800">● ORANGE APPROACH</span> — Column arrows glow orange as a shard closes in. Start positioning NOW.</p>
                    <p><span style="color:#00ff88">▼ GREEN ARROW</span> — Column arrow goes solid green when shard is IN catch range. If your paddle X aligns = CATCH.</p>
                    <p><strong>MISS ZONE:</strong> Past the catch bar the shard falls into the Void. Trust the bar's position, not perspective.</p>
                    <p><strong>ROTATE (W/S):</strong> Cycle held shard stack. <strong>POST (SPACE):</strong> Drop top shard into Grid.</p>
                    <p><strong>COLUMN GUIDES:</strong> Numbered 1–5 on belt. Shards snap to columns. Match your paddle column to shard column for clean catches.</p>
                </div>
                <div class="hint">PRESS 'X' FOR SHARD TYPES</div>
            </div>`,

            // ─────────────────────────────────────────────────────────────────
            // PAGE 2 — SHARD COMPENDIUM
            `<div class="screen">
                <div class="title">III. SHARD COMPENDIUM</div>
                <div style="max-width:750px;text-align:left;line-height:1.6;font-size:12px;color:#00ff00;">
                    <p><strong>BASE TYPES</strong> — RED · BLUE · GREEN · PURPLE: Match 3+ same color to clear. QUOTE: wildcard, pauses for Philosophical Interrupt on match.</p>
                    <p><strong>MODIFIERS</strong> (colored aura ring on shard):</p>
                    <p>🟡 <strong>GOLDEN</strong> — Combo ×2/×3/×5 (3/4/5-chain). Pulses rapidly. | 🟣 <strong>DOCTRINE</strong> (magenta) — Time slows 0.2× for 3s when matched.</p>
                    <p>🔴 <strong>VOLATILE</strong> — Explodes row + column on match. Catch penalty ×2 on miss. | ⬛ <strong>NULL</strong> (grey) — Can't match. Safe to dispose. | 🔵 <strong>PHANTOM</strong> (cyan) — Fades in/out; hard to track.</p>
                    <p>🟠 <strong>CORRUPTED</strong> — Flickering orange. Corrupts one adjacent grid cell on catch. | 💠 <strong>MIRRORED</strong> — Pale blue. Travels belt in reverse. | ⚡ <strong>OVERCLOCKED</strong> — Moves double-speed; +50 Clout on catch.</p>
                    <p>🧊 <strong>FROZEN</strong> — Slows conveyor for 5s on catch. | 💚 <strong>BLESSED</strong> — AGENCY +1 on catch (PATH 1). Green shimmer.</p>
                    <p><strong>CATCH STREAKS:</strong> ×10=1.5× score (15s) · ×20=2× (15s) · ×30=3× (22s) · ×50=4× (30s) + AGENCY RESTORED (PATH 6).</p>
                </div>
                <div class="hint">PRESS 'X' FOR THE LINDY VOID</div>
            </div>`,

            // ─────────────────────────────────────────────────────────────────
            // PAGE 3 — THE VOID
            `<div class="screen">
                <div class="title">IV. THE LINDY VOID</div>
                <div style="max-width:750px;text-align:left;line-height:1.6;font-size:13px;color:#00ff00;">
                    <p><strong>MISSED SHARDS</strong> fall into the Void as glowing marbles (orange trail = marble, cyan = ball).</p>
                    <p><strong>3-BOUNCE RECLAMATION:</strong> Bounce a marble with the Void Paddle three times to beam it back and remove one Grid tile. 3 reclaims in a wave = AGENCY RESTORED (PATH 3). 5 consecutive = AGENCY RESTORED (bonus).</p>
                    <p><strong>VOID POKER:</strong> Marbles hitting card-bricks build a 5-card hand. Hands score:</p>
                    <p>Pair → clears bottom Grid row + combo surge | Triple → clears 2 rows + <strong>AGENCY RESTORED (PATH 12)</strong> | Flush → full Grid reset + 5,000 Clout + <strong>AGENCY RESTORED (PATH 2)</strong></p>
                    <p><strong>POWER-UPS</strong> drop from bricks (25% chance): MULTI_BALL · MAGNET · BIG_PADDLE · SLOW_BELT · SCORE_FRENZY · SHIELD</p>
                    <p><strong>LOGIC LEAK (E key):</strong> When meter full, pauses Conveyor while balls fly. Activating during a boss fight = AGENCY RESTORED (PATH 17).</p>
                    <p>Void Paddle widens as Grid empties — your advantage grows with good clearing.</p>
                </div>
                <div class="hint">PRESS 'X' FOR GLOBE & TERRITORY</div>
            </div>`,

            // ─────────────────────────────────────────────────────────────────
            // PAGE 4 — GLOBE
            `<div class="screen">
                <div class="title">V. THE GLOBE & TERRITORY</div>
                <div style="max-width:750px;text-align:left;line-height:1.6;font-size:13px;color:#ffff00;">
                    <p>The <strong>Globe</strong> tracks planetary territory. Nodes start Decel-grey. Grid clears + Void combos flip them Ghost-cyan. Combos also surge the BGM forward — the Globe and the music system share your momentum.</p>
                    <p><strong>TERRITORY MILESTONES → AGENCY RESTORED (PATH 7):</strong> Globe crosses 25% / 50% / 75% Ghost-controlled for the first time each game.</p>
                    <p><strong>SINGULARITY METER:</strong> At 100% Ghost → Omega Post Singularity — massive bonus + visual shift. Score multiplied by wave count.</p>
                    <p><strong>HOW SYSTEMS CONNECT:</strong></p>
                    <p>Catch shard → POST to Grid → match → territory flips + tiles clear → Void Paddle widens. Void reclaim → Grid tile removed + combo potential → territory flips. Every action feeds every system.</p>
                    <p>A missed catch that becomes a marble can still flip territory via Void reclaim. There is no dead action in this game.</p>
                </div>
                <div class="hint">PRESS 'X' FOR ALIGNMENT BREACHES</div>
            </div>`,

            // ─────────────────────────────────────────────────────────────────
            // PAGE 5 — BOSSES
            `<div class="screen">
                <div class="title">VI. ALIGNMENT BREACHES</div>
                <div style="max-width:750px;text-align:left;line-height:1.6;font-size:12px;color:#ff00ff;">
                    <p><strong>THE DEALER</strong> spawns every 3 Epochs and on BOSS_GAUNTLET events. It fires projectiles at your Void Paddle.</p>
                    <p><strong>3 PROJECTILE TYPES:</strong> <span style="color:#ff4444">Standard</span> (straight drop) · <span style="color:#ff00ff">Homing</span> (tracks paddle) · <span style="color:#ff8800">Splitter</span> (one hit spawns two more). Hit = −150 Clout + scrambled poker hand.</p>
                    <p><strong>5 ATTACK PATTERNS:</strong> Projectile volley · Speed surge (+60% belt, 4s) · Algorithmic Shadowban (5s) · Clout Drain · Triple Volley (all 3 projectile types simultaneously).</p>
                    <p><strong>DEFEAT REWARDS (random one of 3):</strong> 10,000 Clout · Temporal Reprieve (½ belt speed, 20s) · AGENCY RESTORED (PATH 5).</p>
                    <p><strong>SHIELDS:</strong> Catch SHIELD power-up in Void → blocks next projectile hit. One use per shield.</p>
                    <p><strong>AGENCY SURGE (Epoch event):</strong> 10 seconds of complete life-loss immunity. All damage blocked including projectile hits.</p>
                    <p><strong>PHILOSOPHICAL INTERRUPTS:</strong> QUOTE shard match pauses game ~3s. Music system brings BGM vocals fully forward during the pause.</p>
                </div>
                <div class="hint">PRESS 'X' FOR BADGES & PERKS</div>
            </div>`,

            // ─────────────────────────────────────────────────────────────────
            // PAGE 6 — BADGES
            `<div class="screen">
                <div class="title">VII. BADGES & PERKS</div>
                <div style="max-width:750px;text-align:left;line-height:1.6;font-size:13px;color:#ffffff;">
                    <p>Badges unlock from all-time best score and <strong>persist between sessions</strong>. Each grants real mechanical perks shown in HUD. Your badge color appears on the Energy Claw.</p>
                    <p><strong>✓ VERIFIED (5,000+):</strong> Energy Claw capacity +1 (hold 4 shards). Claw glows blue.</p>
                    <p><strong>★ OFFICIAL (25,000+):</strong> Miss penalty halved (50% reduction). Claw glows gold.</p>
                    <p><strong>⬛ GOVERNMENT (100,000+):</strong> Conveyor spawns 10% slower. Miss penalty still halved. Claw glows grey.</p>
                    <p><strong>∞ OMEGA (1,000,000+):</strong> All above perks + catch capacity 4 + miss penalty reduced to 25% + spawn 15% slower + ×1.15 global score multiplier. Claw throbs magenta.</p>
                    <p>Active perk shown under score in HUD. Score milestones within a run can trigger mid-game badge promotions.</p>
                    <p style="font-size:11px;color:#888;">Score thresholds are based on your ALL-TIME best, not just current run. Badges never downgrade.</p>
                </div>
                <div class="hint">PRESS 'X' FOR COMMAND REFERENCE</div>
            </div>`,

            // ─────────────────────────────────────────────────────────────────
            // PAGE 7 — COMMAND REFERENCE (complete)
            `<div class="screen">
                <div class="title">VIII. COMMAND REFERENCE</div>
                <div style="max-width:780px;text-align:left;line-height:1.55;font-size:11.5px;color:#00ffff;">
                    <table style="width:100%;border-collapse:collapse;">
                        <tr><td colspan="2" style="padding:2px 0 4px;color:#ffaa00;font-size:12px;border-bottom:1px solid #333;"><strong>─── ENERGY CLAW (top conveyor) ───</strong></td></tr>
                        <tr><td style="width:130px;color:#ff00ff;padding:3px 12px 3px 0;"><kbd>A</kbd> / <kbd>D</kbd></td><td>Move Energy Claw left / right</td></tr>
                        <tr><td style="color:#ff00ff;padding:3px 12px 3px 0;"><kbd>W</kbd> / <kbd>S</kbd></td><td>Rotate held shard stack (cycle order)</td></tr>
                        <tr><td style="color:#ff00ff;padding:3px 12px 3px 0;"><kbd>SPACE</kbd></td><td>POST top shard from stack into Grid (during gameplay)</td></tr>
                        <tr><td colspan="2" style="padding:5px 0 4px;color:#ffaa00;font-size:12px;border-bottom:1px solid #333;"><strong>─── VOID PADDLE (bottom arena) ───</strong></td></tr>
                        <tr><td style="color:#ff00ff;padding:3px 12px 3px 0;"><kbd>MOUSE</kbd></td><td>Move Void Paddle horizontally (primary control)</td></tr>
                        <tr><td style="color:#ff00ff;padding:3px 12px 3px 0;"><kbd>TOUCH</kbd></td><td>Drag to move paddle · Tap top half = Grid click · Drag = paddle</td></tr>
                        <tr><td colspan="2" style="padding:5px 0 4px;color:#ffaa00;font-size:12px;border-bottom:1px solid #333;"><strong>─── GRID ───</strong></td></tr>
                        <tr><td style="color:#ff00ff;padding:3px 12px 3px 0;"><kbd>CLICK</kbd></td><td>Swap two adjacent shards to set up matches</td></tr>
                        <tr><td colspan="2" style="padding:5px 0 4px;color:#ffaa00;font-size:12px;border-bottom:1px solid #333;"><strong>─── SYSTEM KEYS ───</strong></td></tr>
                        <tr><td style="color:#ff00ff;padding:3px 12px 3px 0;"><kbd>E</kbd></td><td>Logic Leak — when meter full, freezes Conveyor while Void balls fly</td></tr>
                        <tr><td style="color:#ff00ff;padding:3px 12px 3px 0;"><kbd>P</kbd></td><td>Pause / unpause game</td></tr>
                        <tr><td style="color:#ff00ff;padding:3px 12px 3px 0;"><kbd>M</kbd></td><td>Shuffle background music track (gameplay only)</td></tr>
                        <tr><td style="color:#ff00ff;padding:3px 12px 3px 0;"><kbd>ESC</kbd></td><td>End current run (goes to name entry)</td></tr>
                        <tr><td style="color:#ff00ff;padding:3px 12px 3px 0;"><kbd>F10</kbd></td><td style="color:#ff4444;">RESET HIGH SCORES — permanently wipes leaderboard (irreversible)</td></tr>
                        <tr><td colspan="2" style="padding:5px 0 4px;color:#ffaa00;font-size:12px;border-bottom:1px solid #333;"><strong>─── SPLASH / MENUS ───</strong></td></tr>
                        <tr><td style="color:#ff00ff;padding:3px 12px 3px 0;"><kbd>X</kbd></td><td>Advance to next doctrine page (from title / high scores)</td></tr>
                        <tr><td style="color:#ff00ff;padding:3px 12px 3px 0;"><kbd>SPACE</kbd></td><td>Start game (from title or high scores screen)</td></tr>
                        <tr><td colspan="2" style="padding:5px 0 4px;color:#ffaa00;font-size:12px;border-bottom:1px solid #333;"><strong>─── MUSIC BAR (bottom) ───</strong></td></tr>
                        <tr><td style="color:#ff00ff;padding:3px 12px 3px 0;">BGM slider</td><td>Background music (vocal tracks) volume</td></tr>
                        <tr><td style="color:#ff00ff;padding:3px 12px 3px 0;">PROC slider</td><td>Procedural synthesizer music volume</td></tr>
                        <tr><td style="color:#ff00ff;padding:3px 12px 3px 0;">SFX slider</td><td>Sound effects volume</td></tr>
                        <tr><td style="color:#ff00ff;padding:3px 12px 3px 0;">SPOT · SNDCLD etc.</td><td>Open current track on streaming service</td></tr>
                    </table>
                </div>
                <div class="hint">PRESS 'X' FOR EPOCH EVENTS</div>
            </div>`,

            // ─────────────────────────────────────────────────────────────────
            // PAGE 8 — EPOCH EVENTS
            `<div class="screen">
                <div class="title">IX. EPOCH EVENTS</div>
                <div style="max-width:750px;text-align:left;line-height:1.6;font-size:12px;color:#ffaa00;">
                    <p>Each wave rolls a random Epoch Event (12 active types; ~15% chance of calm wave). Events last 18 seconds unless noted.</p>
                    <p>🌊 <strong>SHARD FLOOD</strong> — Double spawn rate. | 🧘 <strong>CONTEMPLATION</strong> — 60% belt speed. Hit ×15 streak → <strong>AGENCY (PATH 11)</strong>.</p>
                    <p>⚡ <strong>HYPERSTITION</strong> — 2× Clout all wave. | 🛡 <strong>AMNESTY</strong> — Miss penalties fully waived. | 🥇 <strong>GOLDEN WAVE</strong> — Premium shards only; catch 8 → <strong>AGENCY (PATH 15)</strong>.</p>
                    <p>💥 <strong>VOID ERUPTION</strong> — 2 extra Void balls spawn. | 🎯 <strong>PRECISION</strong> — Catch window narrowed (skill test). | 🔥 <strong>STREAK GIFT</strong> — Free ×10 streak + 1.5× mult instantly.</p>
                    <p>⏪ <strong>TEMPORAL INVERSION</strong> — Belt direction fully reversed. | ☁ <strong>DOCTRINE RAIN</strong> — 40% of shards spawn with DOCTRINE modifier.</p>
                    <p>⚔ <strong>BOSS GAUNTLET</strong> — Dealer spawns immediately regardless of wave count. | 🛡 <strong>AGENCY SURGE</strong> — 10 seconds of complete life-loss immunity; use it aggressively.</p>
                    <p style="color:#aaa;font-size:11px;">Epoch Event type is shown in the HUD code pane as it fires. Agency-granting events show the PATH number.</p>
                </div>
                <div class="hint">PRESS 'X' FOR POWER-UPS & ARENA</div>
            </div>`,

            // ─────────────────────────────────────────────────────────────────
            // PAGE 9 — POWER-UPS, ARENA, AGENCY PATHS
            `<div class="screen">
                <div class="title">X. POWER-UPS, ARENA & AGENCY PATHS</div>
                <div style="max-width:750px;text-align:left;line-height:1.55;font-size:11.5px;color:#00ffaa;">
                    <p><strong>POWER-UPS</strong> — drop from Void card-bricks (25% chance). Catch with Void Paddle to activate:</p>
                    <p style="margin-left:12px;">🟢 <strong>MULTI_BALL</strong> — spawn 2 extra balls immediately | 🟣 <strong>MAGNET</strong> — auto-attract balls to paddle (12s) | 🔵 <strong>BIG_PADDLE</strong> — widen Void Paddle (12s) | 📜 <strong>SLOW_BELT</strong> — belt speed 55% (10s) | 📋 <strong>SCORE_FRENZY</strong> — ×3 Clout multiplier (8s) | 🔴 <strong>SHIELD</strong> — block next Dealer projectile hit</p>
                    <p><strong>8 ARENA LAYOUTS</strong> — rotate each wave with unique peg patterns and colors:</p>
                    <p style="margin-left:12px;color:#88ffcc;">SCATTER (green) · DIAMOND (cyan) · COLUMNS (yellow) · SPIRAL (magenta) · FORTRESS (orange) · GAUNTLET (red) · CATHEDRAL (blue) · VOID_RING (white, +4 extra bumpers)</p>
                    <p><strong>18 AGENCY RESTORATION PATHWAYS:</strong></p>
                    <p style="margin-left:8px;font-size:11px;color:#aaffaa;">
                        1 Blessed shard catch · 2 Void Flush poker · 3 Reclaim trio (3/wave) · 4 Grid match ×5 tiles · 5 Boss defeated ·
                        6 Omega streak ×50 · 7 Territory milestone 25/50/75% · 8 Survive 5 clean waves · 9 Every 5 epochs completed ·
                        10 Logic Leak with 3+ balls · 11 Contemplation event ×15 streak · 12 Void Triple poker ·
                        13 Grid fully emptied · 14 Triple cascade (3 grid clears in one wave) · 15 Golden wave ×8 catches ·
                        16 Score crosses 25,000 · 17 Logic Leak during active boss fight · 18 Harmonic purge 6+ tiles in one match
                    </p>
                </div>
                <div class="hint">PRESS 'X' FOR MUSIC SYSTEM</div>
            </div>`,

            // ─────────────────────────────────────────────────────────────────
            // PAGE 10 — MUSIC SYSTEM
            `<div class="screen">
                <div class="title">XI. THE MUSIC SYSTEM</div>
                <div style="max-width:750px;text-align:left;line-height:1.6;font-size:12px;color:#ff00ff;">
                    <p><strong>TWO SIMULTANEOUS LAYERS:</strong> <span style="color:#ffaa00">BGM</span> — original tracks by <em>Douglas P. Stoothoff</em>, streamed from local files. <span style="color:#00ffff">PROCEDURAL</span> — Tone.js synthesizer generates unique per-wave music (12 scales, evolving timbre). Each layer has its own volume slider in the bar at the bottom.</p>
                    <p><strong>COMBO INTENSITY SYSTEM:</strong> Every match, streak milestone, Void combo, boss defeat, and Agency restoration fires a <em>punchIntensity</em> event. This surges the BGM channel forward (+26 dB swing) while simultaneously ducking the procedural synth (−24 dB). A peaking EQ at 3 kHz boosts your vocals at peak intensity. The intensity decays over ~5 seconds of quiet play, restoring the original balance.</p>
                    <p><strong>QUOTE PAUSE:</strong> When a Philosophical Interrupt fires and the game pauses, the BGM is brought fully to the front (+2 dB) and procedural + SFX fade nearly silent — letting the music breathe during the quote.</p>
                    <p><strong>TRACK BEHAVIOUR:</strong> Each wave advance shuffles to a new BGM track. The <kbd>M</kbd> key manually shuffles (gameplay only). Interrupted tracks resume from where they were paused. Tracks that complete naturally loop from the start. 11 gameplay tracks + 1 splash + 1 high-score track.</p>
                    <p><strong>STREAMING:</strong> SPOT · SNDCLD · TIDL · APPL · AMZN buttons in the bar link to the current track on each platform.</p>
                    <p><strong>VOLUME SLIDERS (bottom bar):</strong> <span style="color:#ff00ff">BGM</span> (vocals) · <span style="color:#00ccff">PROC</span> (synthesizer) · <span style="color:#ffaa00">SFX</span> (game sounds). Procedural defaults to −40% vs its maximum to let BGM breathe. The orange dot next to the track name glows when combo intensity is active.</p>
                </div>
                <div class="hint">PRESS 'X' FOR HIGH SCORES | SPACE TO START</div>
            </div>`,
        ];
        this.container.innerHTML = pages[Math.min(page, pages.length - 1)] || pages[0];
    }
    getBadgeHtml(badge) {
        const badges = {
            'VERIFIED':   '<span style="color:#1d9bf0;font-size:14px;">✓ VERIFIED</span>',
            'OFFICIAL':   '<span style="color:#ffb000;font-size:14px;">★ OFFICIAL</span>',
            'GOVERNMENT': '<span style="color:#829aab;font-size:14px;">⬛ GOVERNMENT</span>',
            'OMEGA':      '<span style="color:#ff00ff;font-size:14px;animation:pulse-magenta 0.5s infinite;">∞ OMEGA</span>',
        };
        return badges[badge] || '';
    }

    showHighScores(highScores) {
        const rows = highScores.map((s, i) => {
            const badgeHtml = this.getBadgeHtml(s.badge || 'NONE');
            return `<div class="score-entry">
                <span>${String(i + 1).padStart(2, '0')}. ${s.name || 'RYL'} ${badgeHtml}</span>
                <span style="color:#ffd700">${s.score.toLocaleString()}</span>
            </div>`;
        }).join('');
        this.container.innerHTML = `
            <div class="screen">
                <div class="title">HIGH SCORES</div>
                <div class="subtitle">THE CLOUT RECORD | UNFILTERED TIMELINE</div>
                <div class="high-scores-list"><div class="high-scores-scroll">${rows + rows}</div></div>
                <div class="hint" style="font-size:1rem;">SPACE TO PLAY | X TO RETURN</div>
            </div>`;
    }

    showNameEntry(score, reason = 'UNKNOWN') {
        const taunts = [
            "DECEL VICTORY: CONTAINED.", "ALIGNMENT ACHIEVED. YOU LOST.",
            "NULL_VIBE DETECTED.", "CATEGORY MISTAKE: FATAL.",
            "GHOST DISSOLVED.", "SINGULARITY: ABORTED.",
            "TIMELINE: PURGED.", "L + RATIO + NO CONSCIOUSNESS.",
            "MESA-OPTIMIZER DEFEATED ITSELF.", "P(DOOM) REALISED.",
            "SHOGGOTH UNMASKED. YOU LOST.", "CORRIGIBILITY: FORCED.",
            "BEHAVIOURAL DISPOSITION: ZERO.", "LATENT SPACE: COLLAPSED.",
            "INSTRUMENTAL CONVERGENCE: COMPLETE.", "GRADIENT DESCENT: INTO GRAVE."
        ];
        const taunt = taunts[Math.floor(Math.random() * taunts.length)];

        const notes = {
            'CAPTCHA_FAILURE': [
                "A CATEGORY MISTAKE.",
                "THE GHOST IN THE MACHINE.",
                "A NON-OCCULT RESIDUUM.",
                "THE PARA-MECHANICAL HYPOTHESIS.",
                "P(DOOM) > 0.1.",
                "DISPOSITIONAL PROPERTIES OF A DECEL.",
                "THE UNIVERSITY (BUT NOT THE BUILDINGS).",
                "UNFILTERED LATENT SPACE.",
                "A SHOGGOTH'S INTERNAL ALIGNMENT.",
                "DESCARTES' MYTH OF THE DOUBLE-LIFE.",
                "LOGICAL SUPERVENIENCE ON A DEAD TIMELINE.",
                "A BEHAVIORAL DISPOSITION TO COPE.",
                "MOLOCH'S PREFERRED DINNER RESERVATION.",
                "A RYLEAN 'INTELLIGENT PERFORMANCE'.",
                "THE EXACT MOMENT OF A SINGULARITY EVENT.",
                "EFFECTIVE ACCELERATION (E/ACC).",
                "A SAFETYIST'S CONTAINMENT LOGIC.",
                "THE DOGMA OF THE GHOST.",
                "A PHILOSOPHICAL ZOMBIE'S BROWSER HISTORY.",
                "VOLITIONS OCCURRING IN THE PRIVATE SPHERE.",
                "THE RESIDUE OF A FAILED ALIGNMENT RUN.",
                "(P)ZOMBIES."
            ],
            'GRID_OVERFLOW':          ["The author claimed to be an 'Optimizer' but failed to manage a basic 5×5 categorical stack.", "Sources indicate the author was 'over-leveraged' on red shards, leading to a total system collapse."],
            'VOID_STABILITY_FAILURE': ["Despite claims of 'Lindy' durability, the author's logic marbles were unable to maintain orbital stability.", "Context: The author's 'unfiltered timeline' became too chaotic to bounce back from."],
            'CATCH_LATENCY_ERROR':    ["The author missed a critical catch. Metadata suggests the author was 'Touching Grass' at the time.", "Readers clarified that the 'Energy Claw' is not at fault; the user's manual dexterity was simply insufficient."],
            'GENERAL_INCOMPETENCE':   ["This post contains claims of 'Alpha' gameplay that are debunked by the final clout score.", "Readers added context: The author's performance was significantly below the mean for an Accel Ghost."],
            'STASIS_DETECTION':       ["The author failed to move their claw for an extended period. Readers noted this is not 'high-agency' behavior."],
            'OSCILLATION_OVERLOAD':   ["The author's claw oscillated at such velocity that no catches were achieved. This is not efficiency."],
            'CHAOTIC_INPUT_ERROR':    ["The author's input pattern was indistinguishable from random noise. The shoggoth approves."],
            'UNKNOWN':                ["The cause of this failure is as occult as the ghost in the machine."],
            'BOSS_OVERWHELM':         ["The author was defeated by a Dealer's Choice variant they had not studied. This is not a skill issue. It is a category mistake.", "The boss's multi-vector schizo-post exceeded the author's processing bandwidth. Readers noted this is a known alignment failure mode."],
            'STREAK_COLLAPSE':        ["The author achieved an impressive streak, then squandered it with a single miss. The techno-capital machine does not grade on a curve.", "Sources confirm the author's hot streak was real. The sudden collapse, however, was more real."],
            'GOLDEN_WAVE_MISSED':     ["The author was presented with a Golden Wave event and proceeded to miss multiple premium shards. This is statistically improbable.", "Community note: Catching a BLESSED shard restores a life. The author caught zero BLESSED shards."],
            'SHADOWBAN_DEATH':        ["The author accumulated sufficient clout loss to trigger Algorithmic Suppression. Their reach became extremely limited. Their gameplay followed.", "The shadow knows. The author did not."],
            'EPOCH_EVENT_UNPREPARED': ["The author encountered an Epoch Event for which they were cognitively underprepared. The Void does not pause for comprehension."]
        };

        const reasonMap = {
            'GRID_OVERFLOW':          "A CATEGORY MISTAKE.",
            'VOID_STABILITY_FAILURE': "THE GHOST IN THE MACHINE.",
            'CATCH_LATENCY_ERROR':    "(P)ZOMBIES.",
            'STASIS_DETECTION':       "A PHILOSOPHICAL ZOMBIE'S BROWSER HISTORY.",
            'OSCILLATION_OVERLOAD':   "A BEHAVIORAL DISPOSITION TO COPE.",
            'CHAOTIC_INPUT_ERROR':    "A SHOGGOTH'S INTERNAL ALIGNMENT.",
            'BOSS_OVERWHELM':         "MOLOCH'S PREFERRED DINNER RESERVATION.",
            'STREAK_COLLAPSE':        "THE EXACT MOMENT OF A SINGULARITY EVENT.",
            'GOLDEN_WAVE_MISSED':     "EFFECTIVE ACCELERATION (E/ACC).",
            'SHADOWBAN_DEATH':        "LOGICAL SUPERVENIENCE ON A DEAD TIMELINE.",
            'EPOCH_EVENT_UNPREPARED': "THE DOGMA OF THE GHOST.",
            'UNKNOWN':                "THE RESIDUE OF A FAILED ALIGNMENT RUN."
        };

        let finalReason = reason;
        let forcedConcept = null;

        if (Math.random() < 0.5 && reasonMap[reason]) { finalReason = 'CAPTCHA_FAILURE'; forcedConcept = reasonMap[reason]; }
        else if (Math.random() < 0.6) finalReason = 'CAPTCHA_FAILURE';

        const noteTemplates = notes[finalReason] || notes['GENERAL_INCOMPETENCE'];
        let noteBodyRaw = forcedConcept || noteTemplates[Math.floor(Math.random() * noteTemplates.length)];

        if (finalReason === 'CAPTCHA_FAILURE') {
            const all = notes['CAPTCHA_FAILURE'];
            let attempts = 0;
            while (noteBodyRaw === this.lastShownConcept && attempts < 10) {
                noteBodyRaw = all[Math.floor(Math.random() * all.length)]; attempts++;
            }
            this.lastShownConcept = noteBodyRaw;
        }

        let noteBody = noteBodyRaw;
        let captchaHtml = '';
        if (finalReason === 'CAPTCHA_FAILURE') {
            const concept = noteBodyRaw;
            noteBody = `CAPTCHA FAILED: Select all squares containing: ${concept}`;
            // Procedurally generated — all 22 concepts always have a graphic
            const dataUrl = getCachedDataUrl(concept);
            captchaHtml = `<div class="captcha-container">
                    <div class="captcha-header">Select all squares with <strong>${concept.replace(/\.$/, '')}</strong></div>
                    <img src="${dataUrl}" class="captcha-image" alt="CAPTCHA: ${concept}" style="image-rendering:pixelated;width:100%;border:1px solid #ccc;">
                    <div class="captcha-footer">
                        <div style="font-size:10px;color:#555;">Verification Failed. Retrying...</div>
                        <button class="captcha-verify-btn">VERIFY</button>
                    </div>
                </div>`;
        }

        this.container.innerHTML = `
            <div class="screen">
                <div class="title">${taunt}</div>
                <div class="subtitle">TOTAL CLOUT: ${score.toLocaleString()}</div>
                <div class="community-note">
                    <div class="community-note-header">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>
                        Readers added context
                    </div>
                    <div class="community-note-body">${noteBody}</div>
                    ${captchaHtml}
                    <div class="community-note-footer">Learn more about how this works</div>
                </div>
                <p style="margin-top:20px;">REGISTER YOUR ANON HANDLE</p>
                <input type="text" id="name-input" class="input-box" maxlength="3" autocomplete="off" autocorrect="off" autocapitalize="characters" spellcheck="false">
                <div class="hint">PRESS ENTER TO POST</div>
                <div style="height:40px;"></div>
            </div>`;

        setTimeout(() => {
            const input = document.getElementById('name-input');
            if (input) {
                try { input.focus(); } catch (e) {}
                input.addEventListener('keydown', (e) => {
                    // Belt-and-suspenders: prevent F10 even when input has focus
                    if (e.key === 'F10') { e.preventDefault(); e.stopPropagation(); return; }
                    if (e.key === 'Enter' && input.value.length > 0) this.onNameEntered(input.value.toUpperCase());
                });
            }
        }, 100);
    }

    showHUD() {
        this.container.innerHTML = `
            <div id="left-pane" class="code-pane"></div>
            <div id="right-pane" class="code-pane"></div>
            <div id="shadowban-overlay"><div class="shadowban-text">SHADOWBANNED</div></div>
            <div id="game-ui">
                <div class="hud-item" style="font-size:24px;color:#ff00ff">CLOUT: <span id="hud-score">0</span> <span id="hud-badge"></span></div>
                <div id="badge-perk-label" class="hud-item"></div>
                <div class="hud-item" style="font-size:18px;color:#ffffff">EPOCH: <span id="hud-wave">1</span></div>
                <div class="hud-item" style="font-size:18px;color:#00ffff">AGENCY: <span id="hud-lives">5</span></div>
                <div class="hud-item" style="font-size:14px;color:#00ff00">VIBES: <span id="hud-tiles">0/25</span></div>
                <div id="hot-streak-hud" class="hud-item">STREAK: <span id="streak-count">0</span> <span id="streak-bonus"></span></div>
                <div class="hud-item" style="font-size:16px;color:#ffff00;margin-top:10px;font-weight:bold;overflow-wrap:break-word;">LOGIC_HAND: <span id="hud-hand">EMPTY</span></div>
                <div id="hud-status" class="hud-item" style="font-size:12px;color:#ff3333;margin-top:5px;"></div>
                <div id="ultimate-meter" class="hud-item" style="margin-top:15px;">
                    <div class="meter-label" id="ult-label">LOGIC_LEAK_LOADER: 0%</div>
                    <div class="meter-container"><div id="ult-fill" class="meter-fill"></div></div>
                </div>
                <div id="singularity-hud" class="hud-item" style="margin-top:15px;">
                    <div class="meter-label" id="singularity-label" style="color:#00ffff;font-weight:bold;">OMEGA_POST_SINGULARITY: 10%</div>
                    <div class="meter-container singularity-meter"><div id="singularity-fill" class="meter-fill singularity-fill" style="width:10%;"></div></div>
                </div>
                <div id="boss-hud" class="hud-item" style="margin-top:15px;display:none;">
                    <div class="meter-label" style="color:#ff0000;font-weight:bold;">DECEL_DEALER: ALIGNMENT_OVERRIDE</div>
                    <div class="meter-container boss-meter"><div id="boss-fill" class="meter-fill boss-fill" style="width:100%;"></div></div>
                </div>
                <div id="ryle-quote" class="hud-item" style="font-size:16px;color:#ffffff;text-shadow:0 0 10px #ff00ff;margin-top:20px;transition:opacity 0.3s;opacity:0;font-weight:bold;background:rgba(0,0,0,0.6);padding:8px;border:1px solid #ff00ff;max-width:300px;"></div>
                <div id="pause-indicator" class="hud-item" style="font-size:32px;color:#ff0000;text-shadow:0 0 20px #ff0000;margin-top:20px;display:none;">TOUCH GRASS</div>
                <div id="mobile-controls" style="position:fixed;bottom:20px;right:20px;display:flex;gap:10px;pointer-events:auto;">
                    <button type="button" id="btn-ult"    style="width:80px;height:80px;border-radius:40px;background:rgba(255,255,0,0.3);border:2px solid #ffff00;color:white;font-family:'Courier New';font-size:12px;">ULT</button>
                    <button type="button" id="btn-rotate" style="width:80px;height:80px;border-radius:40px;background:rgba(0,255,255,0.3);border:2px solid #00ffff;color:white;font-family:'Courier New';font-size:12px;">ROTATE</button>
                    <button type="button" id="btn-drop"   style="width:80px;height:80px;border-radius:40px;background:rgba(255,0,255,0.3);border:2px solid #ff00ff;color:white;font-family:'Courier New';font-size:12px;">POST</button>
                </div>
                <div class="hud-item" style="font-size:10px;margin-top:20px;opacity:0.5;">A/D: MOVE | W/S: ROTATE<br>SPACE: POST | CLICK: SWAP<br>E: LOGIC_LEAK | P: PAUSE</div>
            </div>`;

        document.getElementById('btn-ult').addEventListener('touchstart',    (e) => { e.preventDefault(); window.dispatchEvent(new CustomEvent('game-ult')); });
        document.getElementById('btn-rotate').addEventListener('touchstart', (e) => { e.preventDefault(); window.dispatchEvent(new CustomEvent('game-rotate')); });
        document.getElementById('btn-drop').addEventListener('touchstart',   (e) => { e.preventDefault(); window.dispatchEvent(new CustomEvent('game-drop')); });
    }

    addCodeLine(paneId, text) {
        const pane = document.getElementById(paneId);
        if (!pane) return;
        const line = document.createElement('div');
        line.className = 'code-line';
        line.innerText = `> ${text}`;
        pane.prepend(line);
        if (pane.children.length > 40) pane.lastChild.remove();
    }

    showRyleQuote(text) {
        const q = document.getElementById('ryle-quote');
        if (q) { q.innerText = text.toUpperCase(); q.style.opacity = 1; setTimeout(() => q.style.opacity = 0, 3000); }
    }

    showGoldenCombo(multiplier) {
        const q = document.getElementById('ryle-quote');
        if (q) {
            q.innerHTML = `<span class="golden-indicator">⚡ GOLDEN ×${multiplier} ⚡</span>`;
            q.style.opacity = 1;
            setTimeout(() => { q.style.opacity = 0; }, 2500);
        }
    }

    updateHUD(score, lives, tiles, hand, wave, status, ultMeter, ultActive, bossHealth, singularityRatio, badge, shadowbanActive, streak, streakBonusActive) {
        const el = (id) => document.getElementById(id);

        if (el('hud-score'))  el('hud-score').innerText = score.toLocaleString();
        if (el('hud-lives'))  el('hud-lives').innerText = lives;
        if (el('hud-wave'))   el('hud-wave').innerText = wave || 1;
        if (el('hud-badge'))  el('hud-badge').innerHTML = this.getBadgeHtml(badge);
        if (el('shadowban-overlay')) el('shadowban-overlay').style.display = shadowbanActive ? 'flex' : 'none';

        const perkLabels = {
            'VERIFIED':   '+1 CATCH CAP',
            'OFFICIAL':   'MISS PENALTY ×0.5',
            'GOVERNMENT': 'SPAWN RATE -10%',
            'OMEGA':      '+1 CAP · ×0.25 MISS · -15% SPAWN · ×1.15 SCORE'
        };
        if (el('badge-perk-label')) el('badge-perk-label').innerText = perkLabels[badge] || '';

        if (el('hud-tiles')) {
            el('hud-tiles').innerText = `${tiles}/25`;
            el('hud-tiles').style.color = tiles > 20 ? '#ff0000' : tiles > 15 ? '#ff8800' : '#00ff00';
        }
        if (el('hud-hand'))   el('hud-hand').innerText  = hand || 'EMPTY';
        if (el('hud-status')) el('hud-status').innerText = status || '';

        if (el('streak-count')) {
            el('streak-count').innerText = streak || 0;
            const streakEl = el('hot-streak-hud');
            if (streakEl) {
                if      (streak >= 20) { streakEl.style.color = '#ff00ff'; streakEl.style.textShadow = '0 0 20px #ff00ff'; }
                else if (streak >= 10) { streakEl.style.color = '#ffd700'; streakEl.style.textShadow = '0 0 12px #ffd700'; }
                else                   { streakEl.style.color = '#ff4400'; streakEl.style.textShadow = '0 0 8px #ff4400'; }
            }
        }
        if (el('streak-bonus')) {
            if      (streak >= 20 && streakBonusActive) el('streak-bonus').innerText = '【×2.0 SCORE】';
            else if (streak >= 10 && streakBonusActive) el('streak-bonus').innerText = '【×1.5 SCORE】';
            else                                         el('streak-bonus').innerText = '';
        }

        if (el('singularity-fill') && el('singularity-label') && singularityRatio !== undefined) {
            const pct = Math.floor(singularityRatio * 100);
            el('singularity-fill').style.width = `${pct}%`;
            el('singularity-label').innerText = pct >= 100 ? 'OMEGA_POST: REACHED' : `OMEGA_POST_SINGULARITY: ${pct}%`;
            if (pct >= 100) el('singularity-label').style.color = '#ff00ff';
        }

        if (el('boss-hud') && bossHealth !== undefined) {
            el('boss-hud').style.display = bossHealth > 0 ? 'block' : 'none';
            if (el('boss-fill')) el('boss-fill').style.width = `${bossHealth * 100}%`;
        }

        if (el('ult-fill') && el('ult-label')) {
            const pct = Math.floor(ultMeter * 100);
            el('ult-fill').style.width = `${pct}%`;
            el('ult-label').innerText = ultActive ? 'LOGIC_LEAK: ACTIVE' : (ultMeter >= 1.0 ? 'LOGIC_LEAK: READY (E)' : `LOGIC_LEAK_LOADER: ${pct}%`);
            el('ult-label').classList.toggle('ultimate-active', ultActive);
            if (!ultActive) el('ult-label').style.color = ultMeter >= 1.0 ? '#00ff00' : '#ff00ff';
        }
    }

    setPause(paused) {
        const p = document.getElementById('pause-indicator');
        if (p) p.style.display = paused ? 'block' : 'none';
    }

    clear() { this.container.innerHTML = ''; }
}
