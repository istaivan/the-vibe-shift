/**
 * VibeMusicManager.js  —  THE VIBE SHIFT: LATENT SPACE
 *
 * PHASES:  splash | gameplay | highscore
 *
 * GAMEPLAY SYSTEMS:
 *  • BGM sits faint (-22 dB) under Tone.js procedural music
 *  • Player combos raise intensity (0→1); intensity lifts BGM and ducks procedural
 *  • Procedural bus default is -40% linear (-4.4 dB) during gameplay
 *  • At intensity >0.75: peaking EQ at 3.0 kHz boosts vocal presence (+8 dB max)
 *  • Track-name display reacts to intensity in 4 visual tiers per track's unique palette
 *  • M key shuffles only during gameplay
 *  • Wave advance → random shuffle to different track
 *  • Tracks resume from saved offset within the session; loop when complete
 *
 * UI:
 *  • Three sliders: BGM volume / Procedural volume / SFX volume
 *  • Streaming buttons: SPOT / SNDCLD / TIDL / APPL / AMZN
 *  • Bobbing musical notes
 *  • Intensity dot glows orange when events are firing
 */

// ── Volume constants ───────────────────────────────────────────────────────
const BGM_QUIET_DB    = -22;    // BGM under procedural (dormant)
const BGM_LOUD_DB     =  +4;    // BGM at max intensity surge (tripled swing)
const PROC_GAMEPLAY_DB = -4.4;  // Procedural -40% linear during gameplay
const PROC_DUCK_DB    = -28;    // Procedural heavily ducked (tripled depth)
const FADE_SECS       =   2.0;  // Crossfade duration
const INTENSITY_RISE  =   0.35; // Per-event boost
const INTENSITY_DECAY =   0.18; // Per-second natural decay
const VOCAL_EQ_FREQ   =  3000;  // Hz — vocal presence band (2-5kHz range)
const VOCAL_EQ_Q      =   1.2;  // Q value — moderate width
const VOCAL_EQ_MAX_DB =   8.0;  // Max presence boost at full intensity

// ── Per-track visual identity ──────────────────────────────────────────────
// Each track gets a unique palette used for tiered glow animation on the title
// colorA = primary glow  colorB = secondary / pulse  colorC = eruption accent
const TRACK_PALETTES = [
    // bgm01 — The Quantum Foam  — electric blue / cyan quantum fizz
    { colorA: '#00c8ff', colorB: '#00ffff', colorC: '#ffffff', style: 'electric' },
    // bgm02 — We're Gonna Make You Do Math  — acid green / chalk
    { colorA: '#aaff00', colorB: '#ffffff', colorC: '#ffff00', style: 'math' },
    // bgm03 — Throwing Spaghetti Against A Wall  — warm tomato / cream
    { colorA: '#ff5500', colorB: '#ffcc88', colorC: '#ffe0aa', style: 'splatter' },
    // bgm04 — Yes-No Column, Come To Life!  — binary green on black
    { colorA: '#00ff44', colorB: '#44ff88', colorC: '#ccffcc', style: 'binary' },
    // bgm05 — El Que No Transa No Avanza  — hot brass / gold
    { colorA: '#ffaa00', colorB: '#ffdd44', colorC: '#ff8800', style: 'brass' },
    // bgm06 — William Tell / Chocolate-Dipped Chocolate  — burgundy / copper
    { colorA: '#cc2244', colorB: '#ff6644', colorC: '#ffbb88', style: 'richoco' },
    // bgm07 — What About Second Breakfast-Test?  — hobbit green / warm amber
    { colorA: '#88cc00', colorB: '#ffcc44', colorC: '#aaff44', style: 'hobbit' },
    // bgm08 — Embers Of A Broken Dawn  — deep ember orange / ash white
    { colorA: '#ff4400', colorB: '#ffaa44', colorC: '#ff6622', style: 'ember' },
    // bgm09 — I, The Critiquing Hero, Have Read A Paper  — cold lavender / white ink
    { colorA: '#bb88ff', colorB: '#ffffff', colorC: '#ddbbff', style: 'scholar' },
    // bgm10 — A Serious Case Of Logolobetes  — deep magenta / violet
    { colorA: '#ff00cc', colorB: '#cc00ff', colorC: '#ff88ff', style: 'logos' },
    // bgm11 — The Devil Came Down to Yamagawahamachiyogamizu  — torii red / gold mist
    { colorA: '#ff2200', colorB: '#ffcc00', colorC: '#ffeeaa', style: 'torii' },
    // bgm12 — Pause The Rocks / Echoes Of The Grind  — slate grey / electric teal
    { colorA: '#44ddcc', colorB: '#aaffee', colorC: '#ffffff', style: 'rockpause' },
    // bgm13 — Gargantuan Gentry And The Gneisenau Gavotte  — navy brass / ivory
    { colorA: '#bbaa44', colorB: '#eeddaa', colorC: '#ffffff', style: 'gavotte' },
    // bgm14 — Erudite Rodent  — warm brown / parchment
    { colorA: '#cc8833', colorB: '#ffddaa', colorC: '#ffe8cc', style: 'rodent' },
    // bgm15 — Welcome To The Struggle  — steel blue / white
    { colorA: '#4488ff', colorB: '#aaccff', colorC: '#ffffff', style: 'struggle' },
    // bgm16 — Be Attitude For Gains!  — gym gold / crimson
    { colorA: '#ffdd00', colorB: '#ff4444', colorC: '#ffeeaa', style: 'gains' },
    // bgm17 — Warm Butter  — amber / cream
    { colorA: '#ffaa33', colorB: '#ffeebb', colorC: '#fff5dd', style: 'butter' },
    // bgm18 — This Male Hypergamy Stuff Is Hard  — deep purple / silver
    { colorA: '#8844cc', colorB: '#ccaaff', colorC: '#ffffff', style: 'hypergamy' },
    // bgm19 — Every Given Moment / Chnospinci  — spring green / gold
    { colorA: '#44cc88', colorB: '#aaff88', colorC: '#ffee88', style: 'moment' },
    // bgm20 — Foul-Mouthed Parrot (Remastered)  — tropical green / scarlet
    { colorA: '#22cc44', colorB: '#ff3333', colorC: '#ffff44', style: 'parrot' },
    // bgm21 — Delicious Tacos  — warm salsa red / lime
    { colorA: '#ff5533', colorB: '#aaee22', colorC: '#ffee88', style: 'tacos' },
    // bgm22 — Not My Monkeys Not My Circus  — circus gold / royal blue
    { colorA: '#ffcc00', colorB: '#4466ff', colorC: '#ffeeaa', style: 'circus' },
    // bgm23 — Banalities Of The Peacoat-Bedecked  — navy peacoat / off-white
    { colorA: '#3355aa', colorB: '#aabbdd', colorC: '#eeeeff', style: 'peacoat' },
];

export class VibeMusicManager {
    constructor() {
        // ── Audio nodes ──────────────────────────────────────────────────
        this.audioContext    = null;
        this.currentSource   = null;
        this.currentGain     = null;
        this.bgmMasterGain   = null;
        this.vocalEQ         = null;   // BiquadFilterNode for presence boost
        this.isCrossfading   = false;
        this.isEnabled       = true;

        // Volume state (linear 0..1 for sliders)
        this.bgmVolume       = 0.5;
        this.procVolume      = 1.0;  // slider 1.0 = -4.4dB base (via AudioManager)
        this.sfxVolume       = 1.0;

        // ── Phase / track state ──────────────────────────────────────────
        this.currentPhase      = 'splash';
        this.currentTrackIndex = -1;
        this.isGameplayPhase   = false;

        // ── Intensity ────────────────────────────────────────────────────
        this._intensity          = 0;
        this._intensityTimer     = null;
        this._lastIntensityTick  = 0;
        this._proceduralDucked   = false;

        // ── External refs set by main.js ────────────────────────────────
        this._audioManager       = null;  // AudioManager instance

        // ── Resume-from-position cache ──────────────────────────────────
        this._trackOffsets       = {};
        this._trackStartTime     = 0;
        this._trackStartOffset   = 0;

        // ── Track database ───────────────────────────────────────────────
        this.tracks = {

            splash: [
                {
                    name:    "She's Got A Great Face For Philosophy (Gap-Fix Alpha Remaster)",
                    file:    'assets/music/titlebgm.mp3',
                    artist:  'Douglas P. Stoothoff',
                    album:   'NovemDeka',
                    release: '305A',
                    urls: {
                        spotify:    'https://open.spotify.com/track/2fq59ouoI8jHuaoGqXfBWr',
                        soundcloud: 'https://soundcloud.com/doug-stoothoff/shes-got-a-great-face-for-philosophy-gap-removal-fix-alpha',
                        tidal:      'http://www.tidal.com/track/408913649',
                        amazon:     'https://www.amazon.com/dp/B0DS2D7L7T?linkCode=osi&th=1&psc=1',
                        apple:      'https://geo.music.apple.com/us/album/shes-got-a-great-face-for-philosophy-gap-removal-fix-alpha/1788657642?i=1788657643&app=music&ls=1'
                    }
                }
            ],

            gameplay: [
                {
                    name:    'The Quantum Foam',
                    file:    'assets/music/bgm01.mp3',
                    artist:  'Douglas P. Stoothoff',
                    album:   'SepteDeka',
                    release: '279',
                    urls: {
                        spotify:    'https://open.spotify.com/track/5UYQJT2wT7JcCZrSQuSO5k',
                        soundcloud: 'https://soundcloud.com/doug-stoothoff/the-quantum-foam?in=doug-stoothoff/sets/septedeka/',
                        tidal:      'http://www.tidal.com/track/357163296',
                        amazon:     'https://www.amazon.com/dp/B0D17DQFQD?linkCode=osi&th=1&psc=1',
                        apple:      'https://geo.music.apple.com/us/album/the-quantum-foam/1740311787?i=1740311788&app=music&ls=1'
                    }
                },
                {
                    name:    "We're Gonna Make You Do Math",
                    file:    'assets/music/bgm02.mp3',
                    artist:  'Douglas P. Stoothoff',
                    album:   'OctoDeka',
                    release: '283',
                    urls: {
                        spotify:    'https://open.spotify.com/track/6dGUs1akwoe7MrS3Jfaphy',
                        soundcloud: 'https://soundcloud.com/doug-stoothoff/were-gonna-make-you-do-math',
                        tidal:      'http://www.tidal.com/track/358561589',
                        amazon:     'https://www.amazon.com/dp/B0D21ZQS4N?linkCode=osi&th=1&psc=1',
                        apple:      'https://geo.music.apple.com/us/album/were-gonna-make-you-do-math/1741965720?i=1741965721&app=music&ls=1'
                    }
                },
                {
                    name:    'Throwing Spaghetti Against A Wall',
                    file:    'assets/music/bgm03.mp3',
                    artist:  'Douglas P. Stoothoff',
                    album:   'HenDeka',
                    release: '183',
                    urls: {
                        spotify:    'https://open.spotify.com/track/72cClpyhx7ypSHHqMuPJia',
                        soundcloud: 'https://soundcloud.com/doug-stoothoff/throwing-spaghetti-against-a-wall',
                        tidal:      'http://www.tidal.com/track/330069498',
                        amazon:     'https://www.amazon.com/dp/B0CNQCZMZL?linkCode=osi&th=1&psc=1',
                        apple:      'https://geo.music.apple.com/us/album/throwing-spaghetti-against-a-wall/1717503790?i=1717503791&app=music&ls=1'
                    }
                },
                {
                    name:    'Yes-No Column, Come To Life!',
                    file:    'assets/music/bgm04.mp3',
                    artist:  'Douglas P. Stoothoff',
                    album:   'Esra',
                    release: '310',
                    urls: {
                        spotify:    'https://open.spotify.com/track/4HTCDaOUnkX5zJm8xp1FT6',
                        soundcloud: 'https://soundcloud.com/doug-stoothoff/yes-no-column-come-to-life',
                        tidal:      'http://www.tidal.com/track/376615556',
                        amazon:     'https://music.amazon.com/tracks/B0D9VK8S5M/?ref=dm_ff_amazonmusic_3p',
                        apple:      'https://geo.music.apple.com/us/album/yes-no-column-come-to-life/1758703829?i=1758703832&app=music&ls=1'
                    }
                },
                {
                    name:    'El Que No Transa No Avanza',
                    file:    'assets/music/bgm05.mp3',
                    artist:  'Douglas P. Stoothoff',
                    album:   'NovemDeka',
                    release: '295',
                    urls: {
                        spotify:    'https://open.spotify.com/track/4mz6hN5A5cfL9CWabfLklL',
                        soundcloud: 'https://soundcloud.com/doug-stoothoff/el-que-no-transa-no-avanza',
                        tidal:      'http://www.tidal.com/track/371486296',
                        amazon:     'https://www.amazon.com/dp/B0D81YM5ML?linkCode=osi&th=1&psc=1',
                        apple:      'https://geo.music.apple.com/us/album/el-que-no-transa-no-avanza/1747827848?i=1747827849&app=music&ls=1'
                    }
                },
                {
                    name:    "William Tell Should've Known Better / Chocolate-Dipped Chocolate",
                    file:    'assets/music/bgm06.mp3',
                    artist:  'Douglas P. Stoothoff',
                    album:   'Blagu',
                    release: '438',
                    urls: {
                        spotify:    'https://open.spotify.com/track/06mvkt2Uz8xfZscIzboBXa',
                        soundcloud: 'https://soundcloud.com/doug-stoothoff/william-tell-shouldve-known-better-chocolate-dipped-chocolate',
                        tidal:      'http://www.tidal.com/track/450444521',
                        amazon:     'https://music.amazon.com/albums/B0FK2V7BD4/?trackAsin=B0FK2S9L3L&do=play&ref=dm_ff_amazonmusic_3p',
                        apple:      'https://geo.music.apple.com/us/album/william-tell-shouldve-known-better-chocolate-dipped/1829246244?i=1829246247&app=music&ls=1'
                    }
                },
                {
                    name:    'What About Second Breakfast-Test?',
                    file:    'assets/music/bgm07.mp3',
                    artist:  'Douglas P. Stoothoff',
                    album:   'SebeshEsra',
                    release: '386',
                    urls: {
                        spotify:    'https://open.spotify.com/track/0bmT3R2MFuDgDEEnTKZjYe',
                        soundcloud: 'https://soundcloud.com/doug-stoothoff/what-about-second-breakfast-test',
                        tidal:      'http://www.tidal.com/track/419977498',
                        amazon:     'https://www.amazon.com/dp/B0DY8DK21W?linkCode=osi&th=1&psc=1',
                        apple:      'https://geo.music.apple.com/us/album/what-about-second-breakfast-test/1798859106?i=1798859107&app=music&ls=1'
                    }
                },
                {
                    name:    'Embers Of A Broken Dawn',
                    file:    'assets/music/bgm08.mp3',
                    artist:  'Douglas P. Stoothoff',
                    album:   'SebeshEsra',
                    release: '385',
                    urls: {
                        spotify:    'https://open.spotify.com/track/52elYdwFhUNzepdT8ftYec',
                        soundcloud: 'https://soundcloud.com/doug-stoothoff/embers-of-a-broken-dawn',
                        tidal:      'http://www.tidal.com/track/419159408',
                        amazon:     'https://www.amazon.com/dp/B0DXV5MS4V?linkCode=osi&th=1&psc=1',
                        apple:      'https://geo.music.apple.com/us/album/embers-of-a-broken-dawn/1798014245?i=1798014246&app=music&ls=1'
                    }
                },
                {
                    name:    'I, The Critiquing Hero, Have Read A Paper',
                    file:    'assets/music/bgm09.mp3',
                    artist:  'Douglas P. Stoothoff',
                    album:   'SheshEsra',
                    release: '375',
                    urls: {
                        spotify:    'https://open.spotify.com/track/1I1ZMiN8uGliHXKA4l2CsU',
                        soundcloud: 'https://soundcloud.com/doug-stoothoff/i-crit-l',
                        tidal:      'http://www.tidal.com/track/415679960',
                        amazon:     'https://www.amazon.com/dp/B0DVBKD6HS?linkCode=osi&th=1&psc=1',
                        apple:      'https://geo.music.apple.com/us/album/i-the-critiquing-hero-have-read-a-paper/1793568699?i=1793568700&app=music&ls=1'
                    }
                },
                {
                    name:    'A Serious Case Of Logolobetes',
                    file:    'assets/music/bgm10.mp3',
                    artist:  'Douglas P. Stoothoff',
                    album:   'SheshEsra',
                    release: '378',
                    urls: {
                        spotify:    'https://open.spotify.com/track/4ebgeSOAG7IM6lKP8RZ1pv',
                        soundcloud: 'https://soundcloud.com/doug-stoothoff/a-serious-case-of-logolobetes',
                        tidal:      'http://www.tidal.com/track/415679965',
                        amazon:     'https://www.amazon.com/dp/B0DVR72PMY?linkCode=osi&th=1&psc=1',
                        apple:      'https://geo.music.apple.com/us/album/a-serious-case-of/1794513460?i=1794513461&app=music&ls=1'
                    }
                },
                {
                    name:    'The Devil Came Down To Yamagawahamachiyogamizu',
                    file:    'assets/music/bgm11.mp3',
                    artist:  'Douglas P. Stoothoff',
                    album:   'Hamisesra',
                    release: '365',
                    urls: {
                        spotify:    'https://open.spotify.com/track/3uuo1QnZ9dJ2oKeR4T27Wo',
                        soundcloud: 'https://soundcloud.com/doug-stoothoff/devil-yama-l-sped',
                        tidal:      'http://www.tidal.com/track/407910921',
                        amazon:     'https://music.amazon.com/albums/B0DRFQSG7G/?trackAsin=B0DRFS24WH&do=play&ref=dm_ff_amazonmusic.3p',
                        apple:      'https://geo.music.apple.com/us/album/the-devil-came-down-to/1787689974?i=1787689975&app=music&ls=1'
                    }
                },
                {
                    name:    'Pause The Rocks / Echoes Of The Grind (v7 Synth Final)',
                    file:    'assets/music/bgm12.mp3',
                    artist:  'Douglas P. Stoothoff',
                    album:   'Kantakainen',
                    release: '541',
                    urls: {
                        spotify:    'https://open.spotify.com/track/1bHwJYj4H4LlEKUuEHGZwB',
                        soundcloud: 'https://soundcloud.com/doug-stoothoff/pause-the-rocks-v7-synth-final',
                        tidal:      'http://www.tidal.com/track/503438542',
                        amazon:     'https://music.amazon.com/tracks/B0GQSG2CSN/?ref=dm_ff_amazonmusic_3p',
                        apple:      'https://geo.music.apple.com/us/album/pause-the-rocks-echoes-of-the-grind-v7-synth-final/1881833019?i=1881833020&app=music&ls=1'
                    }
                },
                {
                    name:    'Gargantuan Gentry And The Gneisenau Gavotte',
                    file:    'assets/music/bgm13.mp3',
                    artist:  'Douglas P. Stoothoff',
                    album:   'ErbEsra',
                    release: '362',
                    urls: {
                        spotify:    'https://open.spotify.com/track/2y2dxYqh8RJJPrTMLSAxsh',
                        soundcloud: 'https://soundcloud.com/doug-stoothoff/gargantuan-gentry-and-the-gneisenau-gavotte',
                        tidal:      'http://www.tidal.com/track/404399926',
                        amazon:     'https://www.amazon.com/dp/B0DPTJBBS2?linkCode=osi&th=1&psc=1',
                        apple:      'https://geo.music.apple.com/us/album/gargantuan-gentry-and-the-gneisenau-gavotte/1784480283?i=1784480629&app=music&ls=1'
                    }
                },
                {
                    name:    'Erudite Rodent',
                    file:    'assets/music/bgm14.mp3',
                    artist:  'Douglas P. Stoothoff',
                    album:   'ErbEsra',
                    release: '360',
                    urls: {
                        spotify:    'https://open.spotify.com/track/20RcOM4GmgGkGpQCpmDPC0',
                        soundcloud: 'https://soundcloud.com/doug-stoothoff/erudite-rodent',
                        tidal:      'http://www.tidal.com/track/402878049',
                        amazon:     'https://www.amazon.com/dp/B0DPCM9K1N?linkCode=osi&th=1&psc=1',
                        apple:      'https://geo.music.apple.com/us/album/erudite-rodent/1782876771?i=1782876772&app=music&ls=1'
                    }
                },
                {
                    name:    'Welcome To The Struggle',
                    file:    'assets/music/bgm15.mp3',
                    artist:  'Douglas P. Stoothoff',
                    album:   'ErbEsra',
                    release: '356',
                    urls: {
                        spotify:    'https://open.spotify.com/track/4jRqZniPEsn5DRGs2piuV1',
                        soundcloud: 'https://soundcloud.com/doug-stoothoff/welcome-to-the-struggle',
                        tidal:      'http://www.tidal.com/track/399462357',
                        amazon:     'https://www.amazon.com/dp/B0DN1BC6M3?linkCode=osi&th=1&psc=1',
                        apple:      'https://geo.music.apple.com/us/album/welcome-to-the-struggle/1779957733?i=1779957735&app=music&ls=1'
                    }
                },
                {
                    name:    'Be Attitude For Gains!',
                    file:    'assets/music/bgm16.mp3',
                    artist:  'Douglas P. Stoothoff',
                    album:   'ErbEsra',
                    release: '359',
                    urls: {
                        spotify:    'https://open.spotify.com/track/0rF3yW0tAZ4wMPGgPbHzSV',
                        soundcloud: 'https://soundcloud.com/doug-stoothoff/be-attitude-for-gains',
                        tidal:      'http://www.tidal.com/track/401962199',
                        amazon:     'https://www.amazon.com/dp/B0DP2T9X1Z?linkCode=osi&th=1&psc=1',
                        apple:      'https://geo.music.apple.com/us/album/be-attitude-for-gains/1782272322?i=1782272323&app=music&ls=1'
                    }
                },
                {
                    name:    'Warm Butter',
                    file:    'assets/music/bgm17.mp3',
                    artist:  'Douglas P. Stoothoff',
                    album:   'Strastьnъ / Strastĭnŭ',
                    release: '510',
                    urls: {
                        spotify:    'https://open.spotify.com/track/1SIna4gFGcNmevokYzXEcL',
                        soundcloud: 'https://soundcloud.com/doug-stoothoff/warm-butter',
                        tidal:      'http://www.tidal.com/track/486362061',
                        amazon:     'https://www.amazon.com/dp/B0GDNNV4DM?linkCode=osi&th=1&psc=1',
                        apple:      'https://geo.music.apple.com/us/album/warm-butter/1865900779?i=1865900780&app=music&ls=1'
                    }
                },
                {
                    name:    'This Male Hypergamy Stuff Is Hard',
                    file:    'assets/music/bgm18.mp3',
                    artist:  'Douglas P. Stoothoff',
                    album:   'Mъdrъ / Mudru',
                    release: '446',
                    urls: {
                        spotify:    'https://open.spotify.com/track/0BqGnEIK4fbJMof9aOP3te',
                        soundcloud: 'https://soundcloud.com/doug-stoothoff/this-male-hypergamy-stuff-is-hard',
                        tidal:      'http://www.tidal.com/track/457552318',
                        amazon:     'https://www.amazon.com/dp/B0FP2CSWJJ?linkCode=osi&th=1&psc=1',
                        apple:      'https://geo.music.apple.com/us/album/this-male-hypergamy-stuff-is-hard/1837115483?i=1837115503&app=music&ls=1'
                    }
                },
                {
                    name:    'Every Given Moment / Chnospinci',
                    file:    'assets/music/bgm19.mp3',
                    artist:  'Douglas P. Stoothoff',
                    album:   'Naděžnъ / Nadezhn',
                    release: '475',
                    urls: {
                        spotify:    'https://open.spotify.com/track/5hNMIMWOmE459Zm6GvUU8G',
                        soundcloud: 'https://soundcloud.com/doug-stoothoff/every-given-moment-chnospinci',
                        tidal:      'http://www.tidal.com/track/469275465',
                        amazon:     'https://www.amazon.com/dp/B0FXRNT5RZ?linkCode=osi&th=1&psc=1',
                        apple:      'https://geo.music.apple.com/us/album/every-given-moment-chnospinci/1845425405?i=1845425406&app=music&ls=1'
                    }
                },
                {
                    name:    'Foul-Mouthed Parrot (Remastered)',
                    file:    'assets/music/bgm20.mp3',
                    artist:  'Douglas P. Stoothoff',
                    album:   'SinEsra',
                    release: '336',
                    urls: {
                        spotify:    'https://open.spotify.com/track/1K0bAYQ1D5dTD57QG1iJIw',
                        soundcloud: 'https://soundcloud.com/doug-stoothoff/foul-mouthed-parrot-remastered',
                        tidal:      'http://www.tidal.com/track/388851359',
                        amazon:     'https://www.amazon.com/dp/B0DHQXSLD9?linkCode=osi&th=1&psc=1',
                        apple:      'https://geo.music.apple.com/us/album/foul-mouthed-parrot-remastered/1773898157?i=1773898400&app=music&ls=1'
                    }
                },
                {
                    name:    'Delicious Tacos',
                    file:    'assets/music/bgm21.mp3',
                    artist:  'Douglas P. Stoothoff',
                    album:   'Směrěnъ / Smeren',
                    release: '471',
                    urls: {
                        spotify:    'https://open.spotify.com/track/2uWfQQsBiLbXBAlKoSqZgd',
                        soundcloud: 'https://soundcloud.com/doug-stoothoff/delicious-tacos',
                        tidal:      'http://www.tidal.com/track/463853437',
                        amazon:     'https://www.amazon.com/dp/B0FT8C7PRN?linkCode=osi&th=1&psc=1',
                        apple:      'https://geo.music.apple.com/us/album/delicious-tacos/1843506921?i=1843506922&app=music&ls=1'
                    }
                },
                {
                    name:    'Not My Monkeys Not My Circus',
                    file:    'assets/music/bgm22.mp3',
                    artist:  'Douglas P. Stoothoff',
                    album:   'Směrěnъ / Smeren',
                    release: '467',
                    urls: {
                        spotify:    'https://open.spotify.com/track/6XHKBXg1HRcJuPG0ASYxNp',
                        soundcloud: 'https://soundcloud.com/doug-stoothoff/not-my-monkeys-not-my-circus',
                        tidal:      'http://www.tidal.com/track/460599701',
                        amazon:     'https://www.amazon.com/dp/B0FR4HK3N6?linkCode=osi&th=1&psc=1',
                        apple:      'https://geo.music.apple.com/us/album/not-my-monkeys-not-my-circus/1840097418?i=1840097421&app=music&ls=1'
                    }
                },
                {
                    name:    'Banalities Of The Peacoat-Bedecked',
                    file:    'assets/music/bgm23.mp3',
                    artist:  'Douglas P. Stoothoff',
                    album:   'Směrěnъ / Smeren',
                    release: '470',
                    urls: {
                        spotify:    'https://open.spotify.com/track/2njWqqwI3a3zl6bTI20bOj',
                        soundcloud: 'https://soundcloud.com/doug-stoothoff/banalities-of-the-peacoat-bedecked',
                        tidal:      'http://www.tidal.com/track/463522569',
                        amazon:     'https://www.amazon.com/dp/B0FT2364P5?linkCode=osi&th=1&psc=1',
                        apple:      'https://geo.music.apple.com/us/album/banalities-of-the-peacoat-bedecked/1843132518?i=1843132519&app=music&ls=1'
                    }
                }
            ],

            highscore: [
                {
                    name:    'Word Salad',
                    file:    'assets/music/hiscorebgm.mp3',
                    artist:  'Douglas P. Stoothoff',
                    album:   'Esra',
                    release: '319',
                    urls: {
                        spotify:    'https://open.spotify.com/track/6RRU2HewDoi6KLTdCgOuSu',
                        soundcloud: 'https://soundcloud.com/doug-stoothoff/word-salad',
                        tidal:      'http://www.tidal.com/track/376525250',
                        amazon:     'https://www.amazon.com/dp/B0D9T18VGZ?linkCode=osi&th=1&psc=1',
                        apple:      'https://geo.music.apple.com/us/album/word-salad/1758613061?i=1758613062&app=music&ls=1'
                    }
                }
            ]
        };

        this._initAudioContext();
        this._buildUI();
        this._setupKeyboard();
    }

    // ── Init ─────────────────────────────────────────────────────────────────

    _initAudioContext() {
        try {
            this.audioContext  = new (window.AudioContext || window.webkitAudioContext)();
            this.bgmMasterGain = this.audioContext.createGain();
            this.bgmMasterGain.gain.value = this.bgmVolume;
            this.bgmMasterGain.connect(this.audioContext.destination);
            // Vocal presence EQ — peaking filter in the 2-5kHz presence band.
            // Gain starts at 0 (bypassed). Ramped up at high intensity.
            this.vocalEQ = this.audioContext.createBiquadFilter();
            this.vocalEQ.type      = 'peaking';
            this.vocalEQ.frequency.value = VOCAL_EQ_FREQ;
            this.vocalEQ.Q.value   = VOCAL_EQ_Q;
            this.vocalEQ.gain.value = 0;
            this.vocalEQ.connect(this.bgmMasterGain);
        } catch (err) {
            console.warn('[VibeMusicManager] AudioContext unavailable.', err);
            this.isEnabled = false;
        }
    }

    // ── Public API ────────────────────────────────────────────────────────────

    /**
     * Called by main.js after audio.init() — hands us the AudioManager so we
     * can call setMusicVolume/setSfxVolume from our sliders, and getMusicVolumeNode
     * for ducking the procedural bus during intensity surges.
     */
    setAudioManager(audioManager) {
        this._audioManager = audioManager;
        // Apply initial slider positions immediately
        if (audioManager.initialized) {
            audioManager.setMusicVolume(this.procVolume);
            audioManager.setSfxVolume(this.sfxVolume);
        }
    }

    setPhase(phase) {
        const isInitial  = this.currentTrackIndex === -1;
        const isChanging = phase !== this.currentPhase;
        if (!isInitial && !isChanging) return;

        if (this.currentPhase === 'gameplay' && this.currentSource) {
            this._saveCurrentOffset();
        }

        this.currentPhase    = phase;
        this.isGameplayPhase = (phase === 'gameplay');

        if (!this.isGameplayPhase) {
            this._setProceduralDb(PROC_GAMEPLAY_DB, 1.5);
            this._intensity = 0;
            this._setVocalEQ(0);
            if (this._intensityTimer) {
                cancelAnimationFrame(this._intensityTimer);
                this._intensityTimer = null;
            }
        }

        const list = this.tracks[phase];
        if (!list || list.length === 0) return;

        if (phase === 'gameplay') {
            this.currentTrackIndex = Math.floor(Math.random() * list.length);
            this._playTrackGameplay(list[this.currentTrackIndex]);
        } else {
            this.currentTrackIndex = 0;
            this._playTrack(list[0]);
        }
    }

    onWaveAdvance() {
        if (!this.isGameplayPhase) return;
        const list = this.tracks.gameplay;
        if (!list || list.length < 2) return;
        this._saveCurrentOffset();
        let next;
        do { next = Math.floor(Math.random() * list.length); }
        while (next === this.currentTrackIndex);
        this.currentTrackIndex = next;
        this._playTrackGameplay(list[next]);
    }

    shuffle() {
        if (!this.isGameplayPhase) return;
        const list = this.tracks.gameplay;
        if (!list || list.length === 0 || this.isCrossfading) return;
        this._saveCurrentOffset();
        let next;
        do { next = Math.floor(Math.random() * list.length); }
        while (next === this.currentTrackIndex && list.length > 1);
        this.currentTrackIndex = next;
        this._playTrackGameplay(list[next]);
        try { if (window.vibeSteam) window.vibeSteam.consider({ shuffle: true }); } catch (e) {}
    }

    punchIntensity() {
        if (!this.isGameplayPhase || !this.isEnabled) return;
        this._intensity = Math.min(1, this._intensity + INTENSITY_RISE);
        this._applyIntensity();
        if (!this._intensityTimer) {
            this._lastIntensityTick = performance.now();
            this._intensityDecayLoop();
        }
    }

    /**
     * Called when game pauses to display a philosophical quote.
     * Brings BGM (your vocals) fully forward; fades proc and SFX very low.
     */
    enterQuotePause() {
        if (!this.isGameplayPhase) return;
        this._quotePaused = true;
        // Freeze intensity decay so it doesn't fight us
        this._intensityFrozen = true;
        // BGM: ramp to near-full (+2 dB — louder than even max combo)
        if (this.currentGain && this.audioContext) {
            const now = this.audioContext.currentTime;
            this.currentGain.gain.cancelScheduledValues(now);
            this.currentGain.gain.linearRampToValueAtTime(this._dbToLinear(+2), now + 0.6);
        }
        // VocalEQ: max presence boost — let singing cut through completely
        this._setVocalEQ(VOCAL_EQ_MAX_DB);
        // Procedural: drop to near-silence
        this._setProceduralDb(-38, 0.6);
        // SFX: also very faint
        if (this._audioManager && this._audioManager.initialized) {
            try { this._audioManager.setSfxVolume(0.05); } catch (_) {}
        }
    }

    /**
     * Called when the quote dismisses and game unpauses.
     * Restores proc, SFX, and BGM to their pre-pause levels gracefully.
     */
    exitQuotePause() {
        if (!this._quotePaused) return;
        this._quotePaused = false;
        this._intensityFrozen = false;
        // BGM: back to intensity-driven level
        if (this.currentGain && this.audioContext) {
            const targetDb = this._intensity > 0.15 ? BGM_LOUD_DB : BGM_QUIET_DB;
            const now = this.audioContext.currentTime;
            this.currentGain.gain.cancelScheduledValues(now);
            this.currentGain.gain.linearRampToValueAtTime(this._dbToLinear(targetDb), now + 1.2);
        }
        // VocalEQ: back to intensity-driven value
        const eqGain = this._intensity > 0.75
            ? VOCAL_EQ_MAX_DB * ((this._intensity - 0.75) / 0.25)
            : 0;
        this._setVocalEQ(eqGain);
        // Procedural: restore to gameplay base (or ducked if intensity still high)
        const procDb = this._proceduralDucked ? PROC_DUCK_DB : PROC_GAMEPLAY_DB;
        this._setProceduralDb(procDb, 1.5);
        // SFX: restore to slider value
        if (this._audioManager && this._audioManager.initialized) {
            try { this._audioManager.setSfxVolume(this.sfxVolume); } catch (_) {}
        }
    }

    playNext() {
        const list = this.tracks[this.currentPhase];
        if (!list || list.length === 0 || this.isCrossfading) return;
        const next = (this.currentTrackIndex + 1) % list.length;
        this.currentTrackIndex = next;
        if (this.isGameplayPhase) {
            this._playTrackGameplay(list[next]);
        } else {
            this._playTrack(list[next]);
        }
    }

    setVolume(v) {
        this.bgmVolume = Math.max(0, Math.min(1, v));
        if (this.bgmMasterGain) this.bgmMasterGain.gain.value = this.bgmVolume;
    }

    stop() {
        if (this.currentSource) {
            try { this.currentSource.stop(); } catch (_) {}
            this.currentSource = null;
        }
    }

    pause()  { if (this.audioContext?.state === 'running')   this.audioContext.suspend(); }
    resume() { if (this.audioContext?.state === 'suspended') this.audioContext.resume();  }

    // ── Gameplay track playback ───────────────────────────────────────────────

    async _playTrackGameplay(info) {
        if (!this.isEnabled || !this.audioContext) {
            this._updateUI(info);
            return;
        }
        if (this.audioContext.state === 'suspended') {
            try { await this.audioContext.resume(); } catch (_) {}
        }

        const buffer = await this._loadBuffer(info);
        if (!buffer) { this._updateUI(info); return; }

        const savedOffset = this._trackOffsets[info.file] || 0;
        const offset      = savedOffset >= buffer.duration ? 0 : savedOffset;

        const source = this.audioContext.createBufferSource();
        const gain   = this.audioContext.createGain();
        source.buffer = buffer;
        source.connect(gain);
        // Source → gain → vocalEQ → bgmMasterGain → destination
        gain.connect(this.vocalEQ);

        source.onended = () => {
            if (this.currentSource === source && !this.isCrossfading) {
                delete this._trackOffsets[info.file];
                this.playNext();
            }
        };

        const targetDb = this._intensity > 0.15 ? BGM_LOUD_DB : BGM_QUIET_DB;
        gain.gain.value = this._dbToLinear(targetDb);

        if (this.currentSource && this.currentGain) {
            this._crossfadeGameplay(source, gain, offset);
        } else {
            source.start(0, offset);
            this._trackStartTime   = this.audioContext.currentTime;
            this._trackStartOffset = offset;
            this.currentSource     = source;
            this.currentGain       = gain;
        }

        this._updateUI(info);

        if (!this._intensityTimer) {
            this._lastIntensityTick = performance.now();
            this._intensityDecayLoop();
        }
    }

    _crossfadeGameplay(newSource, newGain, offset) {
        this.isCrossfading = true;
        const now       = this.audioContext.currentTime;
        const oldSource = this.currentSource;
        const oldGain   = this.currentGain;

        if (oldGain) {
            oldGain.gain.cancelScheduledValues(now);
            oldGain.gain.linearRampToValueAtTime(0, now + FADE_SECS);
        }

        const targetDb = this._intensity > 0.15 ? BGM_LOUD_DB : BGM_QUIET_DB;
        newGain.gain.value = 0;
        newGain.gain.linearRampToValueAtTime(this._dbToLinear(targetDb), now + FADE_SECS);

        this.currentSource     = newSource;
        this.currentGain       = newGain;
        this._trackStartTime   = now + FADE_SECS;
        this._trackStartOffset = offset;

        newSource.start(0, offset);

        setTimeout(() => {
            if (oldSource) { try { oldSource.stop(); } catch (_) {} }
            this.isCrossfading = false;
        }, (FADE_SECS + 0.15) * 1000);
    }

    // ── Non-gameplay (splash / highscore) ────────────────────────────────────

    async _playTrack(info) {
        if (!this.isEnabled || !this.audioContext) {
            this._updateUI(info);
            return;
        }
        if (this.audioContext.state === 'suspended') {
            try { await this.audioContext.resume(); } catch (_) {}
        }

        const buffer = await this._loadBuffer(info);
        if (!buffer) { this._updateUI(info); return; }

        const source = this.audioContext.createBufferSource();
        const gain   = this.audioContext.createGain();
        source.buffer = buffer;
        source.connect(gain);
        gain.connect(this.bgmMasterGain);

        source.onended = () => {
            if (this.currentSource === source && !this.isCrossfading) {
                this.playNext();
            }
        };

        if (this.currentSource && this.currentGain) {
            this._crossfade(source, gain);
        } else {
            gain.gain.value = this.bgmVolume;
            source.start(0);
            this.currentSource = source;
            this.currentGain   = gain;
        }
        this._updateUI(info);
    }

    _crossfade(newSource, newGain) {
        this.isCrossfading = true;
        const now       = this.audioContext.currentTime;
        const oldSource = this.currentSource;
        const oldGain   = this.currentGain;

        if (oldGain) {
            oldGain.gain.cancelScheduledValues(now);
            oldGain.gain.linearRampToValueAtTime(0, now + FADE_SECS);
        }
        newGain.gain.value = 0;
        newGain.gain.linearRampToValueAtTime(this.bgmVolume, now + FADE_SECS);

        this.currentSource = newSource;
        this.currentGain   = newGain;
        newSource.start(0);

        setTimeout(() => {
            if (oldSource) { try { oldSource.stop(); } catch (_) {} }
            this.isCrossfading = false;
        }, (FADE_SECS + 0.15) * 1000);
    }

    // ── Intensity system ─────────────────────────────────────────────────────

    _intensityDecayLoop() {
        const now = performance.now();
        const dt  = Math.min((now - this._lastIntensityTick) / 1000, 0.1);
        this._lastIntensityTick = now;

        if (this._intensity > 0 && !this._intensityFrozen) {
            this._intensity = Math.max(0, this._intensity - INTENSITY_DECAY * dt);
            this._applyIntensity();
            this._updateTitleGlow();
            this._updateIntensityDot();
        } else {
            if (this._proceduralDucked) {
                this._proceduralDucked = false;
                this._setProceduralDb(PROC_GAMEPLAY_DB, 2.0);
            }
            this._setVocalEQ(0);
            this._updateTitleGlow();
            this._updateIntensityDot();
        }

        if (this.isGameplayPhase) {
            this._intensityTimer = requestAnimationFrame(() => this._intensityDecayLoop());
        } else {
            this._intensityTimer = null;
        }
    }

    _applyIntensity() {
        if (!this.isEnabled || !this.audioContext || !this.currentGain) return;
        const i = this._intensity;

        // BGM gain
        const bgmDb  = BGM_QUIET_DB + (BGM_LOUD_DB - BGM_QUIET_DB) * i;
        const bgmLin = this._dbToLinear(bgmDb);
        const now    = this.audioContext.currentTime;
        this.currentGain.gain.cancelScheduledValues(now);
        this.currentGain.gain.linearRampToValueAtTime(bgmLin, now + 0.25);

        // Duck procedural
        if (i > 0.15 && !this._proceduralDucked) {
            this._proceduralDucked = true;
            this._setProceduralDb(PROC_DUCK_DB, 0.4);
        } else if (i <= 0.15 && this._proceduralDucked) {
            this._proceduralDucked = false;
            this._setProceduralDb(PROC_GAMEPLAY_DB, 2.0);
        }

        // Vocal presence EQ: ramps in above 0.75 intensity
        if (i > 0.75) {
            const eqGain = VOCAL_EQ_MAX_DB * ((i - 0.75) / 0.25);
            this._setVocalEQ(eqGain);
        } else {
            this._setVocalEQ(0);
        }
    }

    _setVocalEQ(gainDb) {
        if (!this.vocalEQ) return;
        try {
            const now = this.audioContext.currentTime;
            this.vocalEQ.gain.cancelScheduledValues(now);
            this.vocalEQ.gain.linearRampToValueAtTime(gainDb, now + 0.5);
        } catch (_) {}
    }

    _setProceduralDb(db, rampSecs) {
        if (!this._audioManager) return;
        try {
            const node = this._audioManager.getMusicVolumeNode();
            if (!node) return;
            // Tone.js Volume node
            if (node.volume) {
                node.volume.rampTo(db, rampSecs);
            } else if (node.gain) {
                const lin = this._dbToLinear(db);
                const now = this.audioContext ? this.audioContext.currentTime : 0;
                node.gain.cancelScheduledValues(now);
                node.gain.linearRampToValueAtTime(lin, now + rampSecs);
            }
        } catch (_) {}
    }

    // ── Vocal EQ ramp helper ──────────────────────────────────────────────────

    // ── Offset bookkeeping ────────────────────────────────────────────────────

    _saveCurrentOffset() {
        if (!this.currentSource || !this.audioContext) return;
        const list = this.tracks[this.currentPhase];
        if (!list || this.currentTrackIndex < 0) return;
        const info    = list[this.currentTrackIndex];
        const elapsed = this.audioContext.currentTime - this._trackStartTime;
        const offset  = this._trackStartOffset + elapsed;
        const dur     = this.currentSource.buffer ? this.currentSource.buffer.duration : Infinity;
        if (offset > 1 && offset < dur - 1) {
            this._trackOffsets[info.file] = offset;
        }
    }

    // ── Buffer loading ────────────────────────────────────────────────────────

    async _loadBuffer(info) {
        if (!info.file) return null;
        try {
            const res = await fetch(info.file);
            if (!res.ok) {
                this._setTrackNameDisplay(info.name + ' - AUDIO FILE PENDING');
                return null;
            }
            const ab = await res.arrayBuffer();
            return await this.audioContext.decodeAudioData(ab);
        } catch (_) {
            this._setTrackNameDisplay(info.name + ' - AUDIO UNAVAILABLE');
            return null;
        }
    }

    _setTrackNameDisplay(text) {
        const el = document.getElementById('vmp-track-name');
        if (el) el.textContent = text;
    }

    // ── Keyboard ─────────────────────────────────────────────────────────────

    _setupKeyboard() {
        document.addEventListener('keydown', e => {
            if (e.key.toLowerCase() === 'm' && this.isGameplayPhase) {
                this.shuffle();
            }
        });
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    _dbToLinear(db) {
        return Math.pow(10, db / 20);
    }

    // ── Get current palette (for gameplay tracks) ────────────────────────────

    _getCurrentPalette() {
        if (!this.isGameplayPhase) return null;
        const idx = this.currentTrackIndex;
        return TRACK_PALETTES[idx % TRACK_PALETTES.length] || TRACK_PALETTES[0];
    }

    // ── Title glow — 4 tiers based on intensity ───────────────────────────────
    // Tier 0 (i<0.15): base color, no glow
    // Tier 1 (i<0.40): soft outer glow, colorA
    // Tier 2 (i<0.70): pulsing double-halo, colorA + colorB
    // Tier 3 (i<0.90): dancing triple-shadow, all three colors
    // Tier 4 (i>=0.90): eruption — full chromatic bloom + text skew + letter-spacing

    _updateTitleGlow() {
        const el = document.getElementById('vmp-track-name');
        if (!el) return;
        const i = this._intensity;

        if (!this.isGameplayPhase || i < 0.05) {
            // Reset to base
            el.style.textShadow = 'none';
            el.style.color = '#ff00ff';
            el.style.letterSpacing = '0em';
            el.style.transform = '';
            el.style.animation = '';
            el.classList.remove(
                'vmp-glow-t1','vmp-glow-t2','vmp-glow-t3','vmp-glow-t4'
            );
            this._setAlphaTier(0);
            return;
        }

        const pal = this._getCurrentPalette();
        if (!pal) return;
        const { colorA, colorB, colorC } = pal;

        // Remove all tier classes first
        el.classList.remove('vmp-glow-t1','vmp-glow-t2','vmp-glow-t3','vmp-glow-t4');

        if (i < 0.40) {
            // Tier 1 — single soft halo
            el.style.color = colorA;
            el.style.textShadow = `0 0 6px ${colorA}, 0 0 12px ${colorA}80`;
            el.style.letterSpacing = '0em';
            el.style.transform = '';
            el.classList.add('vmp-glow-t1');
            this._setAlphaTier(1);
        } else if (i < 0.70) {
            // Tier 2 — double halo, slight pulse via class animation
            el.style.color = colorA;
            el.style.textShadow =
                `0 0 4px ${colorA}, 0 0 14px ${colorA}, 0 0 28px ${colorB}99`;
            el.style.letterSpacing = '0.02em';
            el.style.transform = '';
            el.classList.add('vmp-glow-t2');
            this._setAlphaTier(2);
        } else if (i < 0.90) {
            // Tier 3 — triple-shadow, vibrate class
            el.style.color = colorB;
            el.style.textShadow =
                `0 0 2px #fff,` +
                `0 0 8px ${colorA}, 0 0 18px ${colorA},` +
                `0 0 35px ${colorB}, 0 0 50px ${colorB}66,` +
                `-2px 0 6px ${colorC}99, 2px 0 6px ${colorC}99`;
            el.style.letterSpacing = '0.04em';
            el.style.transform = '';
            el.classList.add('vmp-glow-t3');
            this._setAlphaTier(3);
        } else {
            // Tier 4 ERUPTION — max bloom, skew, letter-spread
            el.style.color = '#ffffff';
            el.style.textShadow =
                `0 0 1px #fff,` +
                `0 0 4px ${colorA}, 0 0 10px ${colorA}, 0 0 20px ${colorA},` +
                `0 0 40px ${colorB}, 0 0 70px ${colorB},` +
                `-3px 0 10px ${colorC}, 3px 0 10px ${colorC},` +
                `0 -2px 8px ${colorC}cc, 0 2px 8px ${colorC}cc`;
            el.style.letterSpacing = '0.07em';
            el.classList.add('vmp-glow-t4');
            this._setAlphaTier(4);
        }
    }

    _updateIntensityDot() {
        const dot = document.getElementById('vmp-intensity-dot');
        if (!dot) return;
        if (this.isGameplayPhase && this._intensity > 0.3) {
            dot.classList.add('hot');
        } else {
            dot.classList.remove('hot');
        }
    }

    // ── UI ────────────────────────────────────────────────────────────────────

    _buildUI() {
        if (!document.getElementById('vibe-music-fonts')) {
            const link = document.createElement('link');
            link.id   = 'vibe-music-fonts';
            link.rel  = 'stylesheet';
            link.href = 'https://fonts.googleapis.com/css2?family=Share+Tech+Mono&family=Noto+Music&display=swap';
            document.head.appendChild(link);
        }

        const style = document.createElement('style');
        style.id = 'vibe-music-styles';
        style.textContent = `
            @keyframes vibeBob1 {
                0%,100% { transform: translateY(0px); }
                50%      { transform: translateY(-4px); }
            }
            @keyframes vibeBob2 {
                0%,100% { transform: translateY(-2px); }
                50%      { transform: translateY(-6px); }
            }
            @keyframes vibeFadeNotif {
                0%   { opacity:0; transform:translateX(-50%) translateY(20px);  }
                10%  { opacity:1; transform:translateX(-50%) translateY(0);     }
                90%  { opacity:1; transform:translateX(-50%) translateY(0);     }
                100% { opacity:0; transform:translateX(-50%) translateY(-20px); }
            }
            @keyframes vmpPulse {
                0%,100% { opacity:1; }
                50%      { opacity:0.65; }
            }
            @keyframes vmpVibrate {
                0%,100% { transform:translateX(0); }
                20%     { transform:translateX(-1px) skewX(-1deg); }
                40%     { transform:translateX(1px)  skewX(1deg);  }
                60%     { transform:translateX(-1px); }
                80%     { transform:translateX(1px);  }
            }
            @keyframes vmpEruption {
                0%   { transform:scaleX(1)   skewX(0deg);    }
                25%  { transform:scaleX(1.02) skewX(-0.5deg); }
                50%  { transform:scaleX(0.98) skewX(0.5deg);  }
                75%  { transform:scaleX(1.01) skewX(-0.3deg); }
                100% { transform:scaleX(1)   skewX(0deg);    }
            }

            #vibe-music-panel * { box-sizing:border-box; }

            #vibe-music-panel .vmp-note {
                font-family:'Noto Music','Share Tech Mono',monospace;
                font-size:18px; color:#ff00ff; display:inline-block;
            }
            #vibe-music-panel .vmp-note-1 { animation:vibeBob1 1.5s ease-in-out infinite; }
            #vibe-music-panel .vmp-note-2 { animation:vibeBob2 1.5s ease-in-out infinite; }

            #vmp-track-name { transition: color 0.4s; }
            #vmp-track-name.vmp-glow-t1 { animation: vmpPulse 2s ease-in-out infinite; }
            #vmp-track-name.vmp-glow-t2 { animation: vmpPulse 1.2s ease-in-out infinite; }
            #vmp-track-name.vmp-glow-t3 { animation: vmpVibrate 0.3s linear infinite; }
            #vmp-track-name.vmp-glow-t4 { animation: vmpEruption 0.18s linear infinite; }

            #vibe-music-panel .vmp-stream-btn {
                padding:5px 9px;
                border:1px solid rgba(255,255,255,0.35);
                border-radius:3px;
                color:#fff;
                font-family:'Share Tech Mono',monospace;
                font-size:7px;
                cursor:pointer;
                opacity:0.8;
                min-width:54px;
                text-align:center;
                transition:opacity .15s, transform .15s, box-shadow .15s;
                letter-spacing:0.04em;
            }
            #vibe-music-panel .vmp-stream-btn:not(:disabled):hover {
                opacity:1; transform:scale(1.06);
            }
            #vibe-music-panel .vmp-stream-btn:disabled {
                opacity:0.28; cursor:not-allowed;
            }

            /* Volume sliders */
            .vmp-slider-row {
                display:flex;
                align-items:center;
                gap:6px;
                justify-content:center;
                font-family:'Share Tech Mono',monospace;
                font-size:7px;
                color:#666;
                margin-bottom:4px;
            }
            .vmp-slider-label {
                width:28px;
                text-align:right;
                letter-spacing:0.04em;
                flex-shrink:0;
            }
            .vmp-slider-group {
                display:flex;
                align-items:center;
                gap:8px;
            }
            .vmp-vol-label {
                font-family:'Share Tech Mono',monospace;
                font-size:7px;
                letter-spacing:0.05em;
                min-width:34px;
                text-align:center;
            }
            input[type=range].vmp-slider {
                -webkit-appearance:none;
                appearance:none;
                width:72px;
                height:3px;
                outline:none;
                border-radius:2px;
                cursor:pointer;
                background:linear-gradient(to right, currentColor var(--val, 50%), #333 var(--val, 50%));
                border:none;
            }
            input[type=range].vmp-slider::-webkit-slider-thumb {
                -webkit-appearance:none;
                width:9px; height:9px;
                border-radius:50%;
                background:currentColor;
                box-shadow:0 0 4px currentColor;
                cursor:pointer;
            }
            input[type=range].vmp-slider::-moz-range-thumb {
                width:9px; height:9px;
                border-radius:50%;
                background:currentColor;
                box-shadow:0 0 4px currentColor;
                cursor:pointer;
                border:none;
            }
            .vmp-slider-bgm  { color:#ff00ff; }
            .vmp-slider-proc { color:#00ccff; }
            .vmp-slider-sfx  { color:#ffaa00; }

            /* Greek alpha release suffix — white glow that tracks combo intensity */
            .vmp-alpha {
                color:#ffffff;
                transition:text-shadow 0.4s, color 0.4s;
            }
            .vmp-glow-t1 ~ * .vmp-alpha, .vmp-alpha.vmp-alpha-t1 {
                text-shadow:0 0 5px #ffffff, 0 0 12px rgba(255,255,255,0.7);
            }
            .vmp-alpha.vmp-alpha-t2 {
                text-shadow:0 0 5px #ffffff, 0 0 16px rgba(255,255,255,0.85),
                            0 0 28px rgba(255,255,255,0.4);
            }
            .vmp-alpha.vmp-alpha-t3 {
                text-shadow:0 0 3px #ffffff, 0 0 10px #ffffff,
                            0 0 22px rgba(255,255,255,0.9),
                            0 0 40px rgba(255,255,255,0.5);
            }
            .vmp-alpha.vmp-alpha-t4 {
                text-shadow:0 0 2px #ffffff, 0 0 6px #ffffff,
                            0 0 14px #ffffff, 0 0 30px rgba(255,255,255,0.95),
                            0 0 55px rgba(255,255,255,0.6);
            }
            #vmp-intensity-dot {
                display:inline-block;
                width:6px; height:6px;
                border-radius:50%;
                background:#2a2a2a;
                margin-left:5px;
                vertical-align:middle;
                transition:background 0.35s, box-shadow 0.35s;
            }
            #vmp-intensity-dot.hot {
                background:#ff4400;
                box-shadow:0 0 7px #ff4400;
            }
        `;
        document.head.appendChild(style);

        const panel = document.createElement('div');
        panel.id = 'vibe-music-panel';
        panel.style.cssText = [
            'position:fixed','bottom:0','left:0','width:100%',
            'background:linear-gradient(180deg,rgba(0,0,0,0.88) 0%,rgba(0,0,0,0.97) 100%)',
            'padding:6px 0 5px',
            'z-index:99999',
            'border-top:2px solid #ff00ff',
            'box-shadow:0 -4px 22px rgba(255,0,255,0.45)',
            'pointer-events:auto',
            'font-family:"Share Tech Mono",monospace'
        ].join(';');

        // Row 1: notes + NOW PLAYING + intensity dot
        const row1 = document.createElement('div');
        row1.style.cssText = 'display:flex;align-items:center;justify-content:center;gap:8px;font-size:10px;color:#ffaa00;margin-bottom:2px;line-height:15px;';
        row1.innerHTML = `
            <span class="vmp-note vmp-note-1">&#9834;</span>
            <span style="color:#888;font-size:9px;letter-spacing:.08em;">NOW PLAYING:</span>
            <span id="vmp-track-name" style="color:#ff00ff;max-width:360px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;">---</span>
            <span id="vmp-intensity-dot" title="Combo intensity"></span>
            <span class="vmp-note vmp-note-2">&#9834;</span>
        `;

        // Row 2: artist
        const row2 = document.createElement('div');
        row2.style.cssText = 'text-align:center;font-size:8px;color:#666;margin-bottom:2px;';
        row2.textContent = 'by Douglas P. Stoothoff';

        // Row 3: release | album | [M] hint
        const row3 = document.createElement('div');
        row3.style.cssText = 'display:flex;align-items:center;justify-content:center;gap:14px;font-size:8px;color:#aaa;margin-bottom:3px;';
        row3.innerHTML = `
            <span>
                <span style="color:#555;letter-spacing:.06em;">RELEASE #:</span>
                <span id="vmp-release" style="color:#00ffff;margin-left:4px;">---</span>
            </span>
            <span style="color:#444;">|</span>
            <span>
                <span style="color:#555;letter-spacing:.06em;">ALBUM:</span>
                <span id="vmp-album" style="color:#00ff88;margin-left:4px;">---</span>
            </span>
            <span style="color:#444;">|</span>
            <span id="vmp-m-hint" style="color:#555;font-size:7px;letter-spacing:.05em;display:none;">[M] SHUFFLE</span>
        `;

        // Row 4: Three volume sliders
        const row4 = document.createElement('div');
        row4.style.cssText = 'display:flex;align-items:center;justify-content:center;gap:16px;margin-bottom:4px;';

        const sliders = [
            { id: 'bgm',  label: 'BGM',  cls: 'vmp-slider-bgm',  val: this.bgmVolume,  color: '#ff00ff' },
            { id: 'proc', label: 'PROC', cls: 'vmp-slider-proc', val: this.procVolume, color: '#00ccff' },
            { id: 'sfx',  label: 'SFX',  cls: 'vmp-slider-sfx',  val: this.sfxVolume,  color: '#ffaa00' }
        ];

        sliders.forEach(s => {
            const wrap = document.createElement('div');
            wrap.style.cssText = 'display:flex;align-items:center;gap:5px;';

            const lbl = document.createElement('span');
            lbl.className = 'vmp-vol-label';
            lbl.style.color = s.color;
            lbl.textContent = s.label;

            const input = document.createElement('input');
            input.type      = 'range';
            input.className = `vmp-slider ${s.cls}`;
            input.id        = `vmp-vol-${s.id}`;
            input.min       = '0';
            input.max       = '1';
            input.step      = '0.02';
            input.value     = s.val;
            input.style.setProperty('--val', (s.val * 100) + '%');

            input.addEventListener('input', () => {
                const v = parseFloat(input.value);
                input.style.setProperty('--val', (v * 100) + '%');
                this._onSliderChange(s.id, v);
            });

            wrap.appendChild(lbl);
            wrap.appendChild(input);
            row4.appendChild(wrap);
        });

        // Row 5: streaming buttons
        const row5 = document.createElement('div');
        row5.style.cssText = 'display:flex;gap:7px;justify-content:center;align-items:center;';

        const services = [
            { id: 'spotify',    label: 'SPOT',   bg: '#1DB954' },
            { id: 'soundcloud', label: 'SNDCLD', bg: '#FF5500' },
            { id: 'tidal',      label: 'TIDL',   bg: '#1a1a2e' },
            { id: 'apple',      label: 'APPL',   bg: '#FC3C44' },
            { id: 'amazon',     label: 'AMZN',   bg: '#FF9900' }
        ];

        this._streamBtns = {};
        services.forEach(svc => {
            const btn = document.createElement('button');
            btn.className   = 'vmp-stream-btn';
            btn.id          = 'vmp-btn-' + svc.id;
            btn.textContent = svc.label;
            btn.style.background = svc.bg;
            btn.addEventListener('mouseenter', () => { if (!btn.disabled) btn.style.boxShadow = '0 0 10px ' + svc.bg; });
            btn.addEventListener('mouseleave', () => { btn.style.boxShadow = 'none'; });
            btn.addEventListener('click', () => this._openService(svc.id));
            row5.appendChild(btn);
            this._streamBtns[svc.id] = btn;
        });

        panel.appendChild(row1);
        panel.appendChild(row2);
        panel.appendChild(row3);
        panel.appendChild(row4);
        panel.appendChild(row5);
        document.body.appendChild(panel);
        this._panel = panel;
    }

    _onSliderChange(id, v) {
        if (id === 'bgm') {
            this.bgmVolume = v;
            if (this.bgmMasterGain) this.bgmMasterGain.gain.value = v;
        } else if (id === 'proc') {
            this.procVolume = v;
            if (this._audioManager && this._audioManager.initialized) {
                // Map 0..1 slider to dB relative to the -4.4dB gameplay base
                // slider 1.0 = -4.4dB, slider 0.0 = -Infinity
                const db = v <= 0 ? -Infinity : PROC_GAMEPLAY_DB + 20 * Math.log10(v);
                try {
                    const node = this._audioManager.getMusicVolumeNode();
                    if (node && node.volume) node.volume.rampTo(db, 0.1);
                } catch (_) {}
            }
        } else if (id === 'sfx') {
            this.sfxVolume = v;
            if (this._audioManager && this._audioManager.initialized) {
                this._audioManager.setSfxVolume(v);
            }
        }
    }

    _updateUI(info) {
        const nameEl    = document.getElementById('vmp-track-name');
        const releaseEl = document.getElementById('vmp-release');
        const albumEl   = document.getElementById('vmp-album');
        const mHint     = document.getElementById('vmp-m-hint');

        if (nameEl)    nameEl.textContent    = info.name    || '---';
        if (releaseEl) releaseEl.innerHTML = info.release ? this._toRoman(info.release) : '---';
        if (albumEl)   albumEl.textContent   = info.album   || '---';
        if (mHint)     mHint.style.display   = this.isGameplayPhase ? 'inline' : 'none';

        const svcs = ['spotify', 'soundcloud', 'tidal', 'apple', 'amazon'];
        svcs.forEach(svc => {
            const btn = this._streamBtns[svc];
            if (!btn) return;
            btn.disabled = !(info.urls && info.urls[svc] && info.urls[svc].trim());
            btn.style.boxShadow = 'none';
        });

        // Reset glow on track change
        this._updateTitleGlow();
    }

    _setAlphaTier(tier) {
        const el = document.getElementById('vmp-alpha-suffix');
        if (!el) return;
        el.classList.remove('vmp-alpha-t1','vmp-alpha-t2','vmp-alpha-t3','vmp-alpha-t4');
        if (tier > 0) el.classList.add(`vmp-alpha-t${tier}`);
    }

    _openService(svcId) {
        const list = this.tracks[this.currentPhase];
        if (!list || this.currentTrackIndex < 0) return;
        const info = list[this.currentTrackIndex];
        const url  = info && info.urls && info.urls[svcId];
        if (url && url.trim()) {
            const desk = window.vibeDesktop;
            if (desk && desk.openListen) desk.openListen(url, svcId);
            else window.open(url, '_blank');
        } else {
            this._showNotification('STREAMING URL COMING SOON');
        }
    }

    _showNotification(text) {
        const el = document.createElement('div');
        el.style.cssText = 'position:fixed;bottom:100px;left:50%;transform:translateX(-50%);background:rgba(30,0,60,0.97);color:#ff00ff;padding:10px 22px;border:1px solid #ff00ff;border-radius:4px;font-family:"Share Tech Mono",monospace;font-size:9px;z-index:100001;box-shadow:0 0 18px rgba(255,0,255,0.5);animation:vibeFadeNotif 3s ease-in-out forwards;pointer-events:none;text-align:center;';
        el.textContent = text;
        document.body.appendChild(el);
        setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 3100);
    }

    _toRoman(str) {
        if (!str) return '---';
        // Suffix: trailing letters. An 'A' suffix → Greek alpha glyph with special styling
        const suffix  = (str.match(/[A-Za-z]+$/) || [''])[0];
        const numPart = str.replace(/[A-Za-z]+$/, '');
        const n       = parseInt(numPart, 10);
        if (isNaN(n)) return str;
        const MAP = [[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],
                     [50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']];
        let result = '', rem = n;
        for (const [val, sym] of MAP) {
            while (rem >= val) { result += sym; rem -= val; }
        }
        if (!suffix) return result;
        // 'A' → alpha glyph: white, 20% larger, glowing span that tracks intensity
        if (suffix.toUpperCase() === 'A') {
            return result + '<span id="vmp-alpha-suffix" class="vmp-alpha" style="' +
                'color:#ffffff;font-size:1.2em;vertical-align:baseline;' +
                'text-shadow:0 0 5px #ffffff,0 0 10px rgba(255,255,255,0.6);' +
                'display:inline-block;line-height:1;">α</span>';
        }
        return result + suffix;
    }
}
