// LatentDoctrine.js — Vibe Shift v3.00 FLAGSHIP
// Yuga epochs, expanded epoch events, dual-path scoring helpers.
// Inspiration: classical yuga cycle as planetary progression (original system).

export const YUGAS = [
  { id: 'KALI', name: 'Kali Yuga', hue: 0xff2244, beltMult: 1.15, scoreMult: 1.0, fog: 0x220011, desc: 'Discord epoch — belt runs hot' },
  { id: 'DWAPARA', name: 'Dwāpara Yuga', hue: 0xffaa22, beltMult: 1.05, scoreMult: 1.1, fog: 0x221100, desc: 'Flux epoch — golden chance rises' },
  { id: 'TRETA', name: 'Tretā Yuga', hue: 0x44ffaa, beltMult: 0.95, scoreMult: 1.2, fog: 0x002211, desc: 'Harmony epoch — catch window generous' },
  { id: 'SATYA', name: 'Satya Yuga', hue: 0x88ccff, beltMult: 0.85, scoreMult: 1.35, fog: 0x001122, desc: 'Clarity epoch — doctrine rain favored' },
];

export function yugaForWave(wave) {
  const w = Math.max(1, wave | 0);
  // 50-wave marathon: 1-12 Kali, 13-25 Dwapara, 26-38 Treta, 39+ Satya
  if (w >= 39) return YUGAS[3];
  if (w >= 26) return YUGAS[2];
  if (w >= 13) return YUGAS[1];
  return YUGAS[0];
}

/** Extra epoch events beyond the original 12 (cases 0-11) + calm */
export const EXTRA_EVENTS = [
  {
    id: 'YUGA_SURGE',
    quote: 'EPOCH EVENT: YUGA SURGE — EPOCH SCORE ×1.5',
    code: 'epoch.event({type:"YUGA_SURGE",score_mult:1.5})',
    apply(g, duration) {
      g._yugaSurge = true;
      g._waveScoreMult = (g._waveScoreMult || 1) * 1.5;
      g._waveEventTimeout = setTimeout(() => {
        g._waveScoreMult = (g._waveScoreMult || 1.5) / 1.5;
        g._yugaSurge = false;
      }, duration);
    },
  },
  {
    id: 'LATENT_BLOOM',
    quote: 'EPOCH EVENT: LATENT BLOOM — BLESSED/FROZEN SHARDS',
    code: 'epoch.event({type:"LATENT_BLOOM",modifiers:["BLESSED","FROZEN"]})',
    apply(g, duration) {
      g._latentBloom = true;
      g._waveEventTimeout = setTimeout(() => { g._latentBloom = false; }, duration);
    },
  },
  {
    id: 'VOID_TIDE',
    quote: 'EPOCH EVENT: VOID TIDE — PEGS OVERDRIVE',
    code: 'epoch.event({type:"VOID_TIDE",pegs:"OVERDRIVE"})',
    apply(g, duration) {
      g._voidTide = true;
      if (g.voidZone) g.voidZone._tideMult = 1.5;
      g._waveEventTimeout = setTimeout(() => {
        g._voidTide = false;
        if (g.voidZone) g.voidZone._tideMult = 1;
      }, duration);
    },
  },
  {
    id: 'MIRROR_BELT',
    quote: 'EPOCH EVENT: MIRROR BELT — MIRRORED SHARDS FLOOD',
    code: 'epoch.event({type:"MIRROR_BELT",modifier_bias:"MIRRORED"})',
    apply(g, duration) {
      g._mirrorBelt = true;
      g._waveEventTimeout = setTimeout(() => { g._mirrorBelt = false; }, duration);
    },
  },
  {
    id: 'CLOUT_CASCADE',
    quote: 'EPOCH EVENT: CLOUT CASCADE — STREAK TIERS HALVED',
    code: 'epoch.event({type:"CLOUT_CASCADE",streak_milestone_half:true})',
    apply(g, duration) {
      g._cloutCascade = true;
      g._waveEventTimeout = setTimeout(() => { g._cloutCascade = false; }, duration);
    },
  },
  {
    id: 'SCHIZO_CALM',
    quote: 'EPOCH EVENT: SCHIZO CALM — NO SHADOWBAN 12s',
    code: 'epoch.event({type:"SCHIZO_CALM",shadowban:"SUPPRESSED"})',
    apply(g, duration) {
      g._schizoCalm = true;
      g._waveEventTimeout = setTimeout(() => { g._schizoCalm = false; }, Math.min(duration, 12000));
    },
  },
];

/** New shard modifiers for v3.00 */
export const EXTRA_MODIFIERS = [
  { id: 'ENTANGLED', weight: 0.02, tint: 0xaa66ff, desc: 'Catch pairs with next same-type for ×2' },
  { id: 'ECHO', weight: 0.02, tint: 0x66ffcc, desc: 'Spawns a ghost twin behind it' },
  { id: 'KARMA', weight: 0.015, tint: 0xffdd66, desc: 'Miss refunds half; catch +agency path' },
  { id: 'GLITCH', weight: 0.02, tint: 0xff00aa, desc: 'Random type every 0.5s on belt' },
];

export function pickModifier(gameFlags = {}) {
  // Returns modifier id or null to use default Shard roll
  const roll = Math.random();
  if (gameFlags.latentBloom && roll < 0.35) {
    return Math.random() < 0.5 ? 'BLESSED' : 'FROZEN';
  }
  if (gameFlags.mirrorBelt && roll < 0.4) return 'MIRRORED';
  if (gameFlags.doctrineRain && roll < 0.4) return 'DOCTRINE';
  if (gameFlags.goldenWave && roll < 0.25) return 'GOLDEN';
  // Extra modifiers
  let acc = 0;
  for (const m of EXTRA_MODIFIERS) {
    acc += m.weight;
    if (roll < acc) return m.id;
  }
  return null; // fall through to Shard constructor defaults
}

export function applyYugaToConfig(CONFIG, yuga) {
  if (!CONFIG || !yuga) return;
  CONFIG._yuga = yuga;
  CONFIG._baseBeltSpeed = CONFIG._baseBeltSpeed || CONFIG.CONVEYOR.SPEED;
  // Don't stomp every frame — only set baseline multiplier field
  CONFIG.YUGA_BELT_MULT = yuga.beltMult;
  CONFIG.YUGA_SCORE_MULT = yuga.scoreMult;
}

if (typeof window !== 'undefined') {
  window.LATENT_DOCTRINE = { VERSION: '3.50', YUGAS, yugaForWave, EXTRA_EVENTS, EXTRA_MODIFIERS, pickModifier };
}
