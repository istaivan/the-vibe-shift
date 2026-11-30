# JEV PREPREP — the-vibe-shift

*2026-09-19 18:47 · 23 files, 11,405 lines under the web root · model claude-sonnet-5 · cap $5.00 a sweep · ZERO spent (this is analysis)*

A slice is one function, one bounded question, one JSON answer, one additive file with a deterministic
twin. Ranked by how decision-shaped the code is (branches, listed options, rolls). The PROMPT under each
is the form polyjev will put to Jev at sweep time; STATE and OPTIONS are filled from the running game then.

## The slices

### 1. `decide:StrategyMap.triggerHeroBehavior` — score 10.0 · worst $0.0140

- **where:** `live/StrategyMap.js` line 248, `triggerHeroBehavior` · 7 branches, 0 listed options, 5 rolls
- **why Jev:** the code decides for a non-player and a policy could weigh more than it does
- **the ask:** Given this state, which of the listed options should this actor take, and why in one sentence?
- **answer shape:** `{"choice": "<one of the option ids>", "confidence": 0.0, "reason": "<one sentence>"}`
- **prompt:** ~803 tokens in, 400 out max

<details><summary>the code as Jev would see it</summary>

```js

    triggerHeroBehavior(faction) {
        const factionHeroes = this.heroes.filter(h => h.faction === faction);
        if (!factionHeroes.length) return;
        const hero = factionHeroes[Math.floor(Math.random() * factionHeroes.length)];
        const roll = Math.random();

        if (roll < 0.50) {
            // Standard: advance on enemy node
            const targets = this.nodes.filter(n => n.faction !== faction);
            if (targets.length > 0) {
                const target = targets[Math.floor(Math.random() * targets.length)];
                hero.targetNodeIndex = target.id;
                hero.moveProgress = 0;
            }
        } else if (roll < 0.70) {
            // Reinforce: move to own nearest threatened node
            const own = this.nodes.filter(n => n.faction === faction);
            if (own.length > 0) {
                const target = own[Math.floor(Math.random() * own.length)];
                hero.targetNodeIndex = target.id;
                hero.moveProgress = 0;
            }
        } else if (roll < 0.85) {
            // Blitz: fast hero moves at 2× speed this trip
            const targets = this.nodes.filter(n => n.faction !== faction);
            if (targets.length > 0) {
                const target = targets[Math.floor(Math.random() * targets.length)];
                hero.targetNodeIndex = target.id;
                hero.move
  …
```

</details>

### 2. `decide:LatentDoctrine.pickModifier` — score 2.5 · worst $0.0118

- **where:** `live/LatentDoctrine.js` line 94, `pickModifier` · 0 branches, 0 listed options, 0 rolls
- **why Jev:** the code decides for a non-player and a policy could weigh more than it does
- **the ask:** Given this state, which of the listed options should this actor take, and why in one sentence?
- **answer shape:** `{"choice": "<one of the option ids>", "confidence": 0.0, "reason": "<one sentence>"}`
- **prompt:** ~350 tokens in, 400 out max

<details><summary>the code as Jev would see it</summary>

```js

export function pickModifier(gameFlags = {}
```

</details>

## Learnings for polyjev (recursive — read back before the next game)

- 2 candidate places across 23 files: decide 2
- 1 decisions are ROLLED (rng inside) — the cheapest, safest slices: Jev replaces a coin, the coin stays as the fallback. First candidates: decide:StrategyMap.triggerHeroBehavior
- worst case per question at claude-sonnet-5: $0.0118–$0.0140; a $5 sweep buys 356+ questions of the dearest shape
