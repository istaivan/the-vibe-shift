// vibe-kernel.js — twin tools/wasm/vibe_kernel.c (v3.00 FLAGSHIP)
window.VIBE_KERNEL = {
  VERSION: '3.50',
  start_lives() { return 5; },
  mastery_stars(score, wave, peak_streak) {
    const s = score >>> 0, w = wave >>> 0, p = peak_streak >>> 0;
    if (s >= 50000 || (w >= 20 && p >= 30)) return 3;
    if (s >= 12000 || w >= 8 || p >= 15) return 2;
    return 1;
  },
  hot_streak_mult_x100(streak) {
    const st = streak >>> 0;
    if (st >= 50) return 400;
    if (st >= 30) return 300;
    if (st >= 20) return 200;
    if (st >= 10) return 150;
    return 100;
  },
  yuga_index(wave) {
    const w = wave >>> 0;
    if (w >= 39) return 3;
    if (w >= 26) return 2;
    if (w >= 13) return 1;
    return 0;
  },
  yuga_belt_mult_x100(yuga) { return [115, 105, 95, 85][yuga >>> 0] || 100; },
  yuga_score_mult_x100(yuga) { return [100, 110, 120, 135][yuga >>> 0] || 100; },
  match_score(n) {
    n >>>= 0;
    if (n >= 5) return 1000;
    if (n >= 4) return 300;
    if (n >= 3) return 100;
    return 0;
  },
  epoch_event_count() { return 18; },
  max_tiles() { return 25; },
};
