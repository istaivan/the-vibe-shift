export const CONFIG = {
    TITLE: "THE VIBE SHIFT: LATENT SPACE",
    COPYRIGHT: "© Douglas P Stoothoff 2026",
    VERSION: "3.50",
    ASSETS: {
        BG: 'https://rosebud.ai/assets/glitch_book_bg.png.webp?oyZm',
        RED: 'https://rosebud.ai/assets/red_skull_shard.png.webp?5fub',
        BLUE: 'https://rosebud.ai/assets/blue_eye_shard.png.webp?614Z',
        GREEN: 'https://rosebud.ai/assets/green_spark_shard.png.webp?P5fn',
        PURPLE: 'https://rosebud.ai/assets/purple_essence_shard.png.webp?MQlL',
        QUOTE1: 'https://rosebud.ai/assets/quote_shard_1.png.webp?1xDE',
        QUOTE2: 'https://rosebud.ai/assets/quote_shard_2.png.webp?4Iqi',
        CARD_ACE: 'https://rosebud.ai/assets/card_ace_spades.png.webp?m3qv',
        CARD_TEMPLATE: 'https://rosebud.ai/assets/french_card_template.png.webp?JbfO',
        RYLE_KING: 'https://rosebud.ai/assets/ryle_king_ghost.png.webp?4yTJ',
        DESCARTES_QUEEN: 'https://rosebud.ai/assets/descartes_queen_myth.png.webp?Vrkb',
    },
    GRID: {
        COLS: 5,
        ROWS: 5,
        TILE_SIZE: 2.2,
    },
    CONVEYOR: {
        LENGTH: 15,
        SPEED: 0.05,
        SPAWN_RATE: 2500,
        // The Z position at which a shard is "catchable" by the paddle.
        // Catch window is CATCH_Z_START..CATCH_Z_END (local conveyor space).
        // Shard is removed at CATCH_Z_END (drops off the belt).
        CATCH_Z_START: -1.5,  // shard enters catch zone here — glows + flashes
        CATCH_Z_END:    1.2,  // shard falls off here if uncaught
    },
    GAME_HEIGHT_RATIO: 0.8,
    COLORS: {
        GHOST_NEON: 0x00ffff,
        VOID_NEON: 0xff00ff,
        GLITCH_GREEN: 0x00ff00,
        GOLD: 0xffd700,
        CARTESIAN_BLUE: 0x3333ff,
        EMERGENT_RED: 0xff3333,
        YUGA_KALI: 0xff2244,
        YUGA_DWAPARA: 0xffaa22,
        YUGA_TRETA: 0x44ffaa,
        YUGA_SATYA: 0x88ccff
    },
    LIVES: 5,
    MAX_TILES: 25,
    COMBO_MULTIPLIERS: {
        MATCH_3: 100,
        MATCH_4: 300,
        MATCH_5: 1000,
        POKER_PAIR: 500,
        POKER_FLUSH: 5000,
        PEGS_HIT: 50,
        BUMPER_HIT: 200,
        GOLDEN_MULT_3: 2,
        GOLDEN_MULT_4: 3,
        GOLDEN_MULT_5: 5,
    },
    POWERUP: {
        SLOW_BELT_MULT: 0.55,
        SLOW_BELT_DURATION: 10000,
        SCORE_FRENZY_MULT: 3.0,
        SCORE_FRENZY_DURATION: 8000,
    },
    PENALTIES: {
        MISS_CATCH: 50,
        VOID_LOSS: 200,
        GRID_OVERFLOW: 500,
        SHADOWBAN_THRESHOLD: 400,
        SHADOWBAN_DURATION: 10.0,
        SHADOWBAN_SPEED_MULT: 0.5,
        SCHIZO_POST_HIT: 150,
    },
    HOT_STREAK: {
        MILESTONE_10: 10,
        MILESTONE_20: 20,
        BONUS_DURATION: 15,
        SCORE_MULT_10: 1.5,
        SCORE_MULT_20: 2.0,
    },
    // v3.00 FLAGSHIP — yuga / latent defaults (overwritten by LatentDoctrine)
    YUGA_BELT_MULT: 1.0,
    YUGA_SCORE_MULT: 1.0,
    LATENT_EVENTS: true,
    BADGE_PERKS: {
        VERIFIED:   { catchCapacity: 4, catchPenaltyMult: 1.0 },
        OFFICIAL:   { catchCapacity: 3, catchPenaltyMult: 0.5 },
        GOVERNMENT: { catchCapacity: 3, catchPenaltyMult: 0.5, spawnRateMult: 0.9 },
        OMEGA:      { catchCapacity: 4, catchPenaltyMult: 0.25, spawnRateMult: 0.85, scoreMult: 1.15 },
    }
};
