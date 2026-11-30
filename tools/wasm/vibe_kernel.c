/* vibe_kernel.c — Vibe Shift dual-path v3.50 Steam sitting */
unsigned int vibe_start_lives(void) { return 5u; }
unsigned int vibe_mastery_stars(unsigned int score, unsigned int wave, unsigned int peak_streak) {
    if (score >= 50000u || (wave >= 20u && peak_streak >= 30u)) return 3u;
    if (score >= 12000u || wave >= 8u || peak_streak >= 15u) return 2u;
    return 1u;
}
unsigned int vibe_hot_streak_mult_x100(unsigned int streak) {
    if (streak >= 50u) return 400u;
    if (streak >= 30u) return 300u;
    if (streak >= 20u) return 200u;
    if (streak >= 10u) return 150u;
    return 100u;
}
/* 0 Kali 1 Dwapara 2 Treta 3 Satya */
unsigned int vibe_yuga_index(unsigned int wave) {
    if (wave >= 39u) return 3u;
    if (wave >= 26u) return 2u;
    if (wave >= 13u) return 1u;
    return 0u;
}
unsigned int vibe_yuga_belt_mult_x100(unsigned int yuga) {
    switch (yuga) {
        case 0: return 115u;
        case 1: return 105u;
        case 2: return 95u;
        case 3: return 85u;
        default: return 100u;
    }
}
unsigned int vibe_yuga_score_mult_x100(unsigned int yuga) {
    switch (yuga) {
        case 0: return 100u;
        case 1: return 110u;
        case 2: return 120u;
        case 3: return 135u;
        default: return 100u;
    }
}
unsigned int vibe_match_score(unsigned int n) {
    if (n >= 5u) return 1000u;
    if (n >= 4u) return 300u;
    if (n >= 3u) return 100u;
    return 0u;
}
unsigned int vibe_epoch_event_count(void) { return 18u; }
unsigned int vibe_max_tiles(void) { return 25u; }
