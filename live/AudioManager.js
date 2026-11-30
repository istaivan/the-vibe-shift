import * as THREE from 'three';
import * as Tone from 'tone';

export class AudioManager {
    constructor() {
        this.initialized = false;
        this.layerVolumes = [];

        // All Tone objects null until init() — prevents AudioContext before user gesture
        this.proceduralSynth = null;
        this.filter = null;
        this.melodySynth = null;
        this.bassSynth = null;
        this.subBassSynth = null;
        this.percSynth = null;
        this.explosionSynth = null;
        this.crusher = null;
        this.impactSynth = null;
        this.voiceSynth = null;
        this.goldenSynth = null;
        this.splashLoop = null;
        this.masterVolume = null; // Master volume node for global fade
        this.musicVolume  = null; // Procedural music bus (can be ducked)
        this.sfxVolume    = null; // SFX bus (never ducked by BGM intensity)

        this.nextVoiceTime = 0;
        this.currentSequence = null;
        this.currentBassSequence = null;
        this.currentSubBassSequence = null;
        this.currentWave = 1;
        this.seed = Math.random();
        this._fadingOut = false;
        this._musicSilent = false; // true during splash screens after death

        this.quotes = [
            "No ghost, just behavior!", "A category mistake!", "The dogma of the ghost in the machine.",
            "Mind is what the body does.", "No occult residuum!", "Syllogistic possession!",
            "Dualism is a myth.", "Descartes' myth dissolved.",
            "Ryle refutes the double life.", "Intelligence is not a hidden cause.",
            "Behavioral dispositions only.", "The para-mechanical hypothesis collapses.",
            "The ghost was never in the machine.", "Consciousness is not a substance.",
            "Performance, not cognition!", "Knowing how, not knowing that.",
            "Category errors are fatal.", "The private theatre is empty.",
            "Intelligent behavior needs no inner cause.", "Volitions are not private events.",
            "The mind is not a place.", "Efficient performance is intelligence.",
            "E slash ACC is a behavioral disposition.", "Acceleration needs no ghost."
        ];
    }

    async init() {
        if (this.initialized) return;
        await Tone.start();

        // Signal chain: musicVolume/sfxVolume → masterVolume → destination
        // -4.4dB ≈ 60% linear = procedural 40% quieter than before as gameplay default
        this.masterVolume = new Tone.Volume(0).toDestination();
        this.musicVolume  = new Tone.Volume(-4.4).connect(this.masterVolume); // procedural bus
        this.sfxVolume    = new Tone.Volume(0).connect(this.masterVolume);    // SFX bus

        this.filter = new Tone.Filter(2000, 'lowpass').connect(this.musicVolume);

        this.proceduralSynth = new Tone.PolySynth(Tone.FMSynth, {
            harmonicity: 3, modulationIndex: 10,
            oscillator: { type: 'sine' },
            envelope: { attack: 0.01, decay: 0.2, sustain: 0.1, release: 0.5 },
            modulation: { type: 'square' },
            modulationEnvelope: { attack: 0.5, decay: 0, sustain: 1, release: 0.5 }
        }).connect(this.musicVolume);
        this.proceduralSynth.connect(this.filter);

        this.melodySynth = new Tone.PolySynth(Tone.Synth, {
            oscillator: { type: 'triangle' },
            envelope: { attack: 0.05, decay: 0.2, sustain: 0.3, release: 1 }
        }).connect(this.filter);

        this.bassSynth = new Tone.MonoSynth({
            oscillator: { type: 'sawtooth' },
            envelope: { attack: 0.1, decay: 0.3, sustain: 0.4, release: 0.8 }
        }).connect(this.musicVolume);

        this.subBassSynth = new Tone.MonoSynth({
            oscillator: { type: 'sine' },
            envelope: { attack: 0.05, decay: 0.2, sustain: 0.5, release: 1.0 }
        }).connect(this.musicVolume);

        this.percSynth = new Tone.MembraneSynth().connect(this.sfxVolume);

        this.explosionSynth = new Tone.NoiseSynth({
            noise: { type: 'white' },
            envelope: { attack: 0.005, decay: 0.5, sustain: 0 }
        }).connect(this.sfxVolume);
        this.crusher = new Tone.BitCrusher(4).connect(this.sfxVolume);
        this.explosionSynth.connect(this.crusher);

        this.impactSynth = new Tone.MembraneSynth().connect(this.sfxVolume);
        this.voiceSynth = new Tone.PolySynth(Tone.AMSynth).connect(this.sfxVolume);

        this.goldenSynth = new Tone.PolySynth(Tone.Synth, {
            oscillator: { type: 'sine' },
            envelope: { attack: 0.005, decay: 0.3, sustain: 0.0, release: 0.2 }
        }).connect(this.sfxVolume);
        this.goldenSynth.volume.value = -6;

        this.setupMusic();
        this.initialized = true;
    }

    setupMusic() {
        this.splashLoop = new Tone.Loop(time => {
            this.bassSynth.triggerAttackRelease("C2", "8n", time);
            if (Math.random() > 0.5) this.melodySynth.triggerAttackRelease("G3", "16n", time + 0.25);
        }, "4n");

        const arpVol = new Tone.Volume(-Infinity).connect(this.musicVolume);
        this.melodySynth.connect(arpVol);
        this.layerVolumes.push(arpVol);

        new Tone.Loop(time => {
            if (this.currentWave > 1) return;
            const notes = ["C3", "E3", "G3", "B3"];
            this.melodySynth.triggerAttackRelease(notes[Math.floor(Math.random() * notes.length)], "16n", time);
        }, "8n").start(0);

        const chords = new Tone.PolySynth(Tone.AMSynth).connect(this.musicVolume);
        const chordVol = new Tone.Volume(-Infinity).connect(this.musicVolume);
        chords.connect(chordVol);
        this.layerVolumes.push(chordVol);

        new Tone.Loop(time => {
            chords.triggerAttackRelease(["C4", "G4", "D5"], "2n", time);
        }, "1n").start(0);

        Tone.Transport.bpm.value = 124;
        Tone.Transport.start();
        this.playEpochMusic(1);
    }

    // ── Volume control (called by VibeMusicManager sliders) ─────────────────
    setMusicVolume(linear) {
        // linear 0..1 — controls procedural/music bus
        if (!this.initialized || !this.musicVolume) return;
        const db = linear <= 0 ? -Infinity : 20 * Math.log10(linear) - 4.4; // keep the -4.4 offset
        this.musicVolume.volume.value = db;
    }
    setSfxVolume(linear) {
        // linear 0..1 — controls SFX bus
        if (!this.initialized || !this.sfxVolume) return;
        const db = linear <= 0 ? -Infinity : 20 * Math.log10(linear);
        this.sfxVolume.volume.value = db;
    }
    // Expose the music bus for VibeMusicManager to duck during BGM surge
    getMusicVolumeNode() { return this.musicVolume; }

    // ── Music fade-out on death ─────────────────────────────────────────────
    // Call this when the player loses. Fades out over `duration` seconds.
    fadeOutOnDeath(duration = 4.0) {
        if (!this.initialized || !this.masterVolume) return;
        if (this._fadingOut) return;
        this._fadingOut = true;
        this.masterVolume.volume.rampTo(-Infinity, duration);
        setTimeout(() => {
            this._fadingOut = false;
            this._musicSilent = true;
            // Stop transport to prevent any sequencer notes firing silently
            Tone.Transport.stop();
            this._cleanupSequences();
        }, duration * 1000 + 100);
    }

    // Call when a new game starts — restore volume and restart music
    resumeForGame() {
        if (!this.initialized || !this.masterVolume) return;
        this._musicSilent = false;
        this._fadingOut = false;
        this.masterVolume.volume.value = 0; // Instant restore (song starts fresh)
        Tone.Transport.start();
        this.playEpochMusic(1);
    }

    _cleanupSequences() {
        const cleanup = (seq) => { if (seq) { try { seq.dispose(); } catch (e) {} } return null; };
        this.currentSequence = cleanup(this.currentSequence);
        this.currentBassSequence = cleanup(this.currentBassSequence);
        this.currentSubBassSequence = cleanup(this.currentSubBassSequence);
        if (this.splashLoop) { try { this.splashLoop.stop(); } catch (e) {} }
    }

    generateVariantDNA(wave) {
        const variantId = Math.floor((this.seed * 1000 + wave * 137) % 512);
        const scales = [
            ["C3", "D3", "Eb3", "F3", "G3", "Ab3", "Bb3"],   // Aeolian (minor)
            ["C3", "D3", "E3", "F#3", "G3", "A3", "B3"],     // Lydian (bright)
            ["C3", "Db3", "Eb3", "F3", "G3", "Ab3", "Bb3"],  // Phrygian (dark)
            ["C3", "D3", "Eb3", "F3", "G3", "A3", "Bb3"],    // Dorian (groove)
            ["C3", "D3", "E3", "F3", "G3", "A3", "Bb3"],     // Mixolydian (driving)
            ["C3", "C#3", "E3", "F#3", "G3", "A3", "Bb3"],   // Enigmatic (unsettling)
            ["C3", "D3", "Eb3", "Gb3", "G3", "Ab3", "B3"],   // Hungarian Minor (tense)
            ["C3", "D3", "F3", "G3", "Ab3", "Bb3", "B3"],    // Altered (chaotic)
            ["C3", "D3", "E3", "G3", "A3"],                   // Major Pentatonic (open)
            ["C3", "Eb3", "F3", "G3", "Bb3"],                 // Minor Pentatonic (blue)
            ["C3", "D3", "E3", "F#3", "G#3", "A#3", "B3"],   // Whole Tone (dreamlike)
            ["C3", "C#3", "D#3", "E3", "F#3", "G3", "G#3", "A#3"], // Octatonic (angular)
        ];
        return {
            id: variantId,
            scale: scales[variantId % scales.length],
            tempo: 110 + (variantId % 40),
            rhythm: (variantId % 8) + 1,
            complexity: (variantId % 5) + 2,
            bassId: (variantId * 7) % 512,
            subBassId: (variantId * 3) % 512
        };
    }

    playEpochMusic(wave) {
        if (!this.initialized || this._musicSilent) return;
        this.currentWave = wave;

        this._cleanupSequences();

        if (!this.splashLoop) return;
        try { this.splashLoop.stop(); } catch (e) {}

        if (wave === 1) {
            try { this.splashLoop.start(0); } catch (e) {}
            return;
        }

        const dna = this.generateVariantDNA(wave);
        Tone.Transport.bpm.rampTo(dna.tempo, 4);
        // Timbre rotation — melody oscillator changes every 4 waves for tonal variety
        const timbres = ['triangle', 'square', 'sawtooth', 'sine', 'triangle8', 'square4', 'sawtooth8', 'sine4'];
        const timbre = timbres[dna.id % timbres.length];
        try { this.melodySynth.set({ oscillator: { type: timbre } }); } catch(e) {}
        // Bass character also rotates
        const bassTimbres = ['sawtooth', 'square', 'triangle', 'sawtooth4'];
        try { this.bassSynth.set({ oscillator: { type: bassTimbres[(dna.bassId % 4)] } }); } catch(e) {}

        const melSeq = [];
        for (let i = 0; i < 16; i++) {
            if (((dna.id >> (i % 8)) & 1) || Math.random() < 0.2) {
                melSeq.push({ time: `0:0:${i}`, note: dna.scale[(dna.id + i) % dna.scale.length] });
            }
        }
        this.currentSequence = new Tone.Part((time, value) => {
            this.melodySynth.triggerAttackRelease(value.note, "16n", time);
            if (Math.random() > 0.8) this.percSynth.triggerAttackRelease("C1", "32n", time);
        }, melSeq).start(0);
        this.currentSequence.loop = true;
        this.currentSequence.loopEnd = "1m";

        const bassSeq = [];
        const bassScale = dna.scale.map(n => n.replace("3", "2"));
        for (let i = 0; i < 16; i++) {
            if ((dna.bassId >> (i % 9)) & 1) {
                bassSeq.push({ time: `0:0:${i}`, note: bassScale[(dna.bassId + Math.floor(i / 4)) % 3] });
            }
        }
        this.currentBassSequence = new Tone.Part((time, value) => {
            this.bassSynth.triggerAttackRelease(value.note, "8n", time, 0.6);
        }, bassSeq).start(0);
        this.currentBassSequence.loop = true;
        this.currentBassSequence.loopEnd = "1m";

        const subSeq = [];
        const subNote = dna.scale[0].replace("3", "1");
        for (let i = 0; i < 16; i += 4) {
            if ((dna.subBassId >> (i / 4)) & 1) subSeq.push({ time: `0:0:${i}`, note: subNote });
        }
        if (subSeq.length === 0) subSeq.push({ time: "0:0:0", note: subNote });
        this.currentSubBassSequence = new Tone.Part((time, value) => {
            this.subBassSynth.triggerAttackRelease(value.note, "2n", time, 0.8);
        }, subSeq).start(0);
        this.currentSubBassSequence.loop = true;
        this.currentSubBassSequence.loopEnd = "1m";
    }

    playProceduralSfx(direction, context = {}) {
        if (!this.initialized) return;
        const { color = 0x00ffff, wave = 1, ghostPct = 0.5 } = context;
        const now = Tone.now();
        const time = Math.max(now, this.nextVoiceTime + 0.01);
        const colorHue = new THREE.Color(color).getHSL({}).h;
        const baseFreq = 100 + (colorHue * 400);

        if (direction === 'DOWN') {
            this.proceduralSynth.set({ modulationIndex: 20 * (1 + ghostPct), envelope: { attack: 0.05, decay: 0.4 } });
            this.proceduralSynth.triggerAttackRelease(baseFreq, "4n", time);
            this.proceduralSynth.triggerAttackRelease(baseFreq * 0.5, "4n", time + 0.1);
            this.explosionSynth.triggerAttackRelease("16n", time);
        } else {
            this.proceduralSynth.set({ modulationIndex: 2 * (1 + ghostPct), envelope: { attack: 0.005, decay: 0.2 } });
            const riseFreq = baseFreq * 2;
            this.proceduralSynth.triggerAttackRelease(riseFreq, "8n", time);
            this.proceduralSynth.triggerAttackRelease(riseFreq * 1.5, "8n", time + 0.05);
            this.impactSynth.triggerAttackRelease(riseFreq * 0.1, "16n", time);
        }
        this.nextVoiceTime = time + 0.2;
    }

    playGoldenMatch(multiplier) {
        if (!this.initialized || !this.goldenSynth) return;
        const now = Tone.now();
        const chords = [["C5","E5","G5"],["C5","E5","G5","B5"],["C5","E5","G5","B5","D6"]];
        const chord = chords[Math.min(multiplier - 2, 2)] || chords[0];
        chord.forEach((note, i) => this.goldenSynth.triggerAttackRelease(note, "8n", now + i * 0.04));
    }

    updateMusicLayers(ghostPercentage) {
        if (!this.initialized) return;
        if (this.layerVolumes[0]) this.layerVolumes[0].volume.rampTo(ghostPercentage > 0.3 ? -15 : -Infinity, 2);
        if (this.layerVolumes[1]) this.layerVolumes[1].volume.rampTo(ghostPercentage > 0.6 ? -18 : -Infinity, 2);
    }

    playExplosion() {
        if (!this.initialized) return;
        const now = Tone.now();
        const time = Math.max(now, this.nextVoiceTime + 0.01);
        this.explosionSynth.triggerAttackRelease("16n", time);
        this.impactSynth.triggerAttackRelease("C1", "8n", time);
        this.nextVoiceTime = time;
    }

    playCatch() {
        if (!this.initialized) return;
        const now = Tone.now();
        const time = Math.max(now, this.nextVoiceTime + 0.005);
        this.voiceSynth.triggerAttackRelease("C4", "32n", time, 0.3);
        this.nextVoiceTime = time;
    }

    playRyleVoiceover(onQuote) {
        if (!this.initialized) return;
        const quote = this.quotes[Math.floor(Math.random() * this.quotes.length)];
        const now = Tone.now();
        let startTime = Math.max(now, this.nextVoiceTime + 0.05);
        quote.split(' ').forEach((word, i) => {
            const time = startTime + i * 0.15;
            this.voiceSynth.triggerAttackRelease(100 + Math.random() * 200, "16n", time);
            this.nextVoiceTime = time;
        });
        if (onQuote) onQuote(quote);
    }

    playBumper() {
        if (!this.initialized) return;
        const now = Tone.now();
        const time = Math.max(now, this.nextVoiceTime + 0.005);
        this.impactSynth.triggerAttackRelease("G2", "16n", time);
        this.nextVoiceTime = time;
    }

    // Smoothly fade out all music over `durationSecs` seconds then stop Transport.
    // Call on game over. Will not restart until playEpochMusic() is called again.
    fadeOutAndStop(durationSecs = 4.0) {
        if (!this.initialized) return;
        const masterVol = Tone.getDestination();
        // Ramp master volume to -Infinity then stop everything
        masterVol.volume.rampTo(-60, durationSecs);
        setTimeout(() => {
            try {
                Tone.Transport.stop();
                // Stop all sequences so music truly halts
                [this.currentSequence, this.currentBassSequence, this.currentSubBassSequence, this.splashLoop].forEach(s => {
                    if (s) { try { s.stop(); } catch(e) {} }
                });
                this._musicFadedOut = true;
            } catch(e) {}
        }, durationSecs * 1000);
    }

    // Restore master volume and restart transport — called when a new game begins
    resumeMusic() {
        if (!this.initialized) return;
        const masterVol = Tone.getDestination();
        masterVol.volume.cancelScheduledValues(Tone.now());
        masterVol.volume.rampTo(0, 0.5);
        if (this._musicFadedOut) {
            try { Tone.Transport.start(); } catch(e) {}
            this._musicFadedOut = false;
        }
    }

    playReclaim() {
        if (!this.initialized) return;
        const now = Tone.now();
        ["C4","E4","G4","C5"].forEach((note, i) => {
            this.melodySynth.triggerAttackRelease(note, "16n", now + i * 0.06);
        });
    }

    playPowerUp(type) {
        if (!this.initialized) return;
        const now = Tone.now();
        const time = Math.max(now, this.nextVoiceTime + 0.01);
        if (type === 'SLOW_CONVEYOR') {
            // Descending arpeggio — time slowing down
            ["G4","E4","C4","G3"].forEach((n,i) => this.melodySynth.triggerAttackRelease(n, "16n", time + i*0.08));
        } else if (type === 'SCORE_FRENZY') {
            // Ascending fast cascade
            ["C4","E4","G4","B4","E5"].forEach((n,i) => this.goldenSynth.triggerAttackRelease(n, "32n", time + i*0.05));
        } else if (type === 'SHIELD') {
            // Single low resonant hit
            this.impactSynth.triggerAttackRelease("E2", "4n", time);
        } else {
            // Generic: two-note chime
            this.goldenSynth.triggerAttackRelease("G4", "16n", time);
            this.goldenSynth.triggerAttackRelease("C5", "16n", time + 0.1);
        }
        this.nextVoiceTime = time + 0.3;
    }

    playWaveEvent(eventType) {
        if (!this.initialized) return;
        const now = Tone.now();
        if (eventType === 'SHARD_FLOOD') {
            for (let i = 0; i < 4; i++) this.percSynth.triggerAttackRelease('C2', '32n', now + i*0.08);
        } else if (eventType === 'GOLDEN_WAVE') {
            this.playGoldenMatch(3);
        } else if (eventType === 'VOID_ERUPTION') {
            this.playExplosion();
            setTimeout(() => this.playExplosion(), 200);
        } else if (eventType === 'AMNESTY') {
            ['C5','G5','E5'].forEach((n,i) => this.melodySynth.triggerAttackRelease(n, '8n', now + i*0.1));
        } else if (eventType === 'STREAK_GIFT') {
            this.playStreakMilestone(10);
        } else if (eventType === 'TEMPORAL_INVERSION') {
            // Descending dissonant triplet — feels backward
            ['B4','F4','C3'].forEach((n,i) => this.proceduralSynth.triggerAttackRelease(n, '8n', now + i*0.12));
        } else if (eventType === 'DOCTRINE_RAIN') {
            // Slow, dreamlike chord
            this.melodySynth.triggerAttackRelease(['Eb4','Ab4','Db5'], '2n', now);
        } else if (eventType === 'BOSS_GAUNTLET') {
            this.playExplosion();
            setTimeout(() => { this.proceduralSynth.triggerAttackRelease(60, '4n', Tone.now()); }, 300);
        } else if (eventType === 'AGENCY_SURGE') {
            // Rising arpeggiated cascade — life energy
            ['C4','E4','G4','C5','E5','G5'].forEach((n,i) =>
                this.goldenSynth.triggerAttackRelease(n, '16n', now + i*0.06)
            );
        }
    }

    playStreakMilestone(streakCount) {
        if (!this.initialized) return;
        const now = Tone.now();
        const freq = 300 + streakCount * 20;
        this.proceduralSynth.triggerAttackRelease(freq, "8n", now);
        this.proceduralSynth.triggerAttackRelease(freq * 1.25, "8n", now + 0.1);
        this.proceduralSynth.triggerAttackRelease(freq * 1.5, "8n", now + 0.2);
    }
}
