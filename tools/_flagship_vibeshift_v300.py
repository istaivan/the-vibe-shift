# -*- coding: utf-8 -*-
"""
The Vibe Shift: Latent Space v3.00 FLAGSHIP
Meaty-class content + UE5 magic for an already well-featured title.
"""
from pathlib import Path
import shutil, subprocess, re, json

ROOT = Path(r"D:\DPS Phaser Projects\The Vibe Shift - Latent Space Feb 2026")
LIVE = ROOT / "live"
VER = "3.00"
assert (LIVE / "main.js").is_file()
assert (LIVE / "LatentDoctrine.js").is_file()

# ── Config ────────────────────────────────────────────────────────────────
cfg = LIVE / "Config.js"
ct = cfg.read_text(encoding="utf-8", errors="replace")
ct = re.sub(r'VERSION:\s*"[^"]+"', 'VERSION: "%s"' % VER, ct, count=1)
if "YUGA_BELT_MULT" not in ct:
    ct = ct.replace(
        "    BADGE_PERKS: {",
        """    // v3.00 FLAGSHIP — yuga / latent defaults (overwritten by LatentDoctrine)
    YUGA_BELT_MULT: 1.0,
    YUGA_SCORE_MULT: 1.0,
    LATENT_EVENTS: true,
    BADGE_PERKS: {""",
        1,
    )
# new colors
if "YUGA_KALI" not in ct:
    ct = ct.replace(
        "        EMERGENT_RED: 0xff3333",
        "        EMERGENT_RED: 0xff3333,\n"
        "        YUGA_KALI: 0xff2244,\n"
        "        YUGA_DWAPARA: 0xffaa22,\n"
        "        YUGA_TRETA: 0x44ffaa,\n"
        "        YUGA_SATYA: 0x88ccff",
        1,
    )
cfg.write_text(ct, encoding="utf-8")
print("config")

# ── Shard.js: extra modifiers ─────────────────────────────────────────────
shard = LIVE / "Shard.js"
st = shard.read_text(encoding="utf-8", errors="replace")
if "ENTANGLED" not in st:
    old_mod = """        // Random Modifier — 10 types (2× variety)
        this.modifier = 'NORMAL';
        const rand = Math.random();
        if      (rand < 0.04) this.modifier = 'VOLATILE';    // penalty ×2 on miss
        else if (rand < 0.08) this.modifier = 'PHANTOM';     // pulses transparent
        else if (rand < 0.12) this.modifier = 'GOLDEN';      // score multiplier
        else if (rand < 0.14) this.modifier = 'DOCTRINE';    // wildcard, magenta
        else if (rand < 0.17) this.modifier = 'NULL';        // grey, safe to miss
        else if (rand < 0.20) this.modifier = 'CORRUPTED';   // corrupts grid cell on catch
        else if (rand < 0.22) this.modifier = 'MIRRORED';    // reverses on belt
        else if (rand < 0.24) this.modifier = 'OVERCLOCKED'; // fast, double score
        else if (rand < 0.26) this.modifier = 'FROZEN';      // slows conveyor
        else if (rand < 0.28) this.modifier = 'BLESSED';     // +1 life on catch"""
    new_mod = """        // Random Modifier — 14 types (v3.00 FLAGSHIP +4)
        this.modifier = 'NORMAL';
        // Optional doctrine force from LatentDoctrine / game flags
        if (typeof window !== 'undefined' && window.__VIBE_FORCE_MOD) {
            this.modifier = window.__VIBE_FORCE_MOD;
            window.__VIBE_FORCE_MOD = null;
        } else {
        const rand = Math.random();
        if      (rand < 0.04) this.modifier = 'VOLATILE';    // penalty ×2 on miss
        else if (rand < 0.08) this.modifier = 'PHANTOM';     // pulses transparent
        else if (rand < 0.12) this.modifier = 'GOLDEN';      // score multiplier
        else if (rand < 0.14) this.modifier = 'DOCTRINE';    // wildcard, magenta
        else if (rand < 0.17) this.modifier = 'NULL';        // grey, safe to miss
        else if (rand < 0.20) this.modifier = 'CORRUPTED';   // corrupts grid cell on catch
        else if (rand < 0.22) this.modifier = 'MIRRORED';    // reverses on belt
        else if (rand < 0.24) this.modifier = 'OVERCLOCKED'; // fast, double score
        else if (rand < 0.26) this.modifier = 'FROZEN';      // slows conveyor
        else if (rand < 0.28) this.modifier = 'BLESSED';     // +1 life on catch
        else if (rand < 0.30) this.modifier = 'ENTANGLED';   // v3 pair bonus
        else if (rand < 0.32) this.modifier = 'ECHO';        // v3 ghost twin
        else if (rand < 0.335) this.modifier = 'KARMA';      // v3 miss refund
        else if (rand < 0.355) this.modifier = 'GLITCH';     // v3 type flicker
        }"""
    if old_mod in st:
        st = st.replace(old_mod, new_mod, 1)
        print("shard mods")
    # tints
    if "ENTANGLED" not in st or "tint = 0xaa66ff" not in st:
        st = st.replace(
            "        if (this.modifier === 'BLESSED')     tint = 0x88ff88;",
            "        if (this.modifier === 'BLESSED')     tint = 0x88ff88;\n"
            "        if (this.modifier === 'ENTANGLED')   tint = 0xaa66ff;\n"
            "        if (this.modifier === 'ECHO')        tint = 0x66ffcc;\n"
            "        if (this.modifier === 'KARMA')       tint = 0xffdd66;\n"
            "        if (this.modifier === 'GLITCH')      tint = 0xff00aa;",
            1,
        )
        print("shard tints")
    shard.write_text(st, encoding="utf-8")

# ── main.js: import LatentDoctrine, yuga on advanceWave, extra events ─────
main = LIVE / "main.js"
mt = main.read_text(encoding="utf-8", errors="replace")

if "LatentDoctrine" not in mt:
    # find last import near top
    lines = mt.split("\n")
    last_imp = 0
    for i, ln in enumerate(lines[:40]):
        if ln.startswith("import "):
            last_imp = i
    lines.insert(
        last_imp + 1,
        "import { yugaForWave, EXTRA_EVENTS, pickModifier, applyYugaToConfig } from './LatentDoctrine.js';",
    )
    mt = "\n".join(lines)
    print("main import")

if "VIBE_VERSION" not in mt:
    mt = "const VIBE_VERSION = '%s';\n" % VER + mt
else:
    mt = re.sub(r"VIBE_VERSION\s*=\s*'[^']+'", "VIBE_VERSION = '%s'" % VER, mt, count=1)

# advanceWave: apply yuga
if "yugaForWave" in mt and "applyYugaToConfig" not in mt[mt.find("advanceWave"):mt.find("advanceWave")+800]:
    old_aw = """    advanceWave() {
        this.wave++;
        this.addClout(1000 * this.wave);"""
    new_aw = """    advanceWave() {
        this.wave++;
        // v3.00 FLAGSHIP yuga epoch
        try {
            const yuga = yugaForWave(this.wave);
            this.currentYuga = yuga;
            applyYugaToConfig(CONFIG, yuga);
            if (this.ui && this.ui.addCodeLine) {
                this.ui.addCodeLine('left-pane', `yuga.shift({id:"${yuga.id}",wave:${this.wave}});`);
            }
        } catch (e) {}
        this.addClout(1000 * this.wave);"""
    if old_aw in mt:
        mt = mt.replace(old_aw, new_aw, 1)
        print("advanceWave yuga")

# Expand _applyWaveEvent to use EXTRA_EVENTS for higher rolls
old_roll = """        const roll = Math.floor(Math.random() * 14); // 0-7=events, 8-11=new events, 12-13=calm
        switch (roll) {"""
new_roll = """        // v3.00: 0-11 classic, 12-17 EXTRA_EVENTS, 18-20 calm
        const roll = Math.floor(Math.random() * 21);
        if (roll >= 12 && roll <= 17 && typeof EXTRA_EVENTS !== 'undefined') {
            const ev = EXTRA_EVENTS[roll - 12];
            if (ev) {
                this.ui.showRyleQuote(ev.quote);
                this.ui.addCodeLine('left-pane', ev.code + ';');
                if (this.audio && this.audio.playWaveEvent) this.audio.playWaveEvent(ev.id);
                try { ev.apply(this, DURATION); } catch (e) { console.warn(e); }
                return;
            }
        }
        switch (roll) {"""
if old_roll in mt:
    mt = mt.replace(old_roll, new_roll, 1)
    print("extra events")

# addClout: yuga score mult
if "YUGA_SCORE_MULT" not in mt:
    # find addClout
    m = re.search(r"addClout\([^)]*\)\s*\{", mt)
    if m:
        # insert after function open a mult
        idx = m.end()
        inject = "\n        // v3.00 yuga score mult\n        if (CONFIG.YUGA_SCORE_MULT && CONFIG.YUGA_SCORE_MULT !== 1) amount = Math.floor(amount * CONFIG.YUGA_SCORE_MULT);\n"
        # only if amount is parameter - check signature
        sig = mt[m.start():m.end()+80]
        if "amount" in sig or "finalAmount" in mt[m.start():m.start()+200]:
            pass
    # softer: patch common pattern
    if "finalAmount = Math.floor(finalAmount * perks.scoreMult)" in mt and "YUGA_SCORE_MULT" not in mt:
        mt = mt.replace(
            "if (perks?.scoreMult) finalAmount = Math.floor(finalAmount * perks.scoreMult);",
            "if (perks?.scoreMult) finalAmount = Math.floor(finalAmount * perks.scoreMult);\n"
            "            if (CONFIG.YUGA_SCORE_MULT && CONFIG.YUGA_SCORE_MULT !== 1) finalAmount = Math.floor(finalAmount * CONFIG.YUGA_SCORE_MULT);\n"
            "            if (this._waveScoreMult && this._waveScoreMult !== 1) finalAmount = Math.floor(finalAmount * this._waveScoreMult);",
            1,
        )
        print("addClout mults")

# Conveyor spawn: force modifiers via pickModifier
# Find where new Shard is created
if "pickModifier" in mt and "__VIBE_FORCE_MOD" not in mt:
    # common patterns
    for pat in [
        "new Shard(",
        "new Shard (",
    ]:
        if pat in mt:
            # wrap one occurrence in conveyor path is hard; set global before spawn in Conveyor instead
            break
    # patch Conveyor.js instead
    pass

main.write_text(mt, encoding="utf-8")

# Conveyor.js force mod
conv = LIVE / "Conveyor.js"
if conv.exists():
    cv = conv.read_text(encoding="utf-8", errors="replace")
    if "pickModifier" not in cv and "new Shard" in cv:
        if "from './Shard.js'" in cv or 'from "./Shard.js"' in cv:
            cv = cv.replace(
                "import { Shard",
                "import { pickModifier } from './LatentDoctrine.js';\nimport { Shard",
                1,
            ) if "pickModifier" not in cv else cv
        # softer: before new Shard
        if "window.__VIBE_FORCE_MOD" not in cv:
            # try replace Shard construction
            cv2 = re.sub(
                r"new Shard\(([^)]*)\)",
                r"""(function(){ try { const g = window.__VIBE_GAME; const flags = g ? { latentBloom:g._latentBloom, mirrorBelt:g._mirrorBelt, doctrineRain:g._doctrineRain, goldenWave:g._goldenWave } : {}; const fm = (typeof pickModifier==='function') ? pickModifier(flags) : null; if (fm) window.__VIBE_FORCE_MOD = fm; } catch(e){} return new Shard(\1); })()""",
                cv,
                count=2,
            )
            # if that made a mess with pickModifier not imported, add simple flag set without import
            if "pickModifier" in cv2 and "from './LatentDoctrine" not in cv2:
                # use window.LATENT_DOCTRINE
                cv2 = cv
                cv2 = re.sub(
                    r"(const\s+\w+\s*=\s*)new Shard\(",
                    r"""try { const LD = window.LATENT_DOCTRINE; const g = window.__VIBE_GAME; if (LD && LD.pickModifier) { const fm = LD.pickModifier(g ? { latentBloom:g._latentBloom, mirrorBelt:g._mirrorBelt, doctrineRain:g._doctrineRain, goldenWave:g._goldenWave } : {}); if (fm) window.__VIBE_FORCE_MOD = fm; } } catch(e){}
            \1new Shard(""",
                    cv2,
                    count=2,
                )
            cv = cv2
            conv.write_text(cv, encoding="utf-8")
            print("conveyor force mod")

# Expose game on window for doctrine
if "window.__VIBE_GAME" not in mt:
    # startGame assignment
    if "this.state = STATES.PLAYING" in mt:
        mt = main.read_text(encoding="utf-8", errors="replace")  # re-read if we wrote earlier
        mt = mt.replace(
            "this.state = STATES.PLAYING",
            "this.state = STATES.PLAYING;\n        window.__VIBE_GAME = this",
            1,
        )
        main.write_text(mt, encoding="utf-8")
        print("window game")

# epoch banner show yuga name in quote path — already have yuga on advance

# ── kernel expand ─────────────────────────────────────────────────────────
(ROOT / "tools" / "wasm").mkdir(parents=True, exist_ok=True)
(ROOT / "tools" / "wasm" / "vibe_kernel.c").write_text(
    r"""/* vibe_kernel.c — Vibe Shift dual-path v3.00 FLAGSHIP */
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
""",
    encoding="utf-8",
)
(LIVE / "vibe-kernel.js").write_text(
    """// vibe-kernel.js — twin tools/wasm/vibe_kernel.c (v3.00 FLAGSHIP)
window.VIBE_KERNEL = {
  VERSION: '3.00',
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
""",
    encoding="utf-8",
)

idx = LIVE / "index.html"
it = idx.read_text(encoding="utf-8", errors="replace")
it = re.sub(
    r"<title>.*?</title>",
    "<title>THE VIBE SHIFT: LATENT SPACE v%s FLAGSHIP</title>" % VER,
    it,
    count=1,
)
if "vibe-kernel.js" not in it:
    it = it.replace(
        '<script type="module" src="main.js"></script>',
        '<script src="vibe-kernel.js"></script>\n    <script type="module" src="main.js"></script>',
    )
idx.write_text(it, encoding="utf-8")

meta = LIVE / "export-metadata.json"
if meta.exists():
    try:
        m = json.loads(meta.read_text(encoding="utf-8"))
        m["version"] = VER
        m["name"] = "The Vibe Shift : Latent Space %s FLAGSHIP" % VER
        m["revisionLabel"] = "Yuga epochs, extra events/modifiers, Meaty-class UE5 spine"
        meta.write_text(json.dumps(m, indent=2), encoding="utf-8")
    except Exception:
        pass

print("web content done")

# ── UE5 FLAGSHIP ──────────────────────────────────────────────────────────
ue = ROOT / "ue5"
gen = ROOT / "tools" / "ue5" / "new_ue_project.py"
if not (ue / "VibeShift.uproject").exists():
    subprocess.check_call(
        ["python", str(gen), "--name", "VibeShift", "--engine", "5.8", "--out", str(ue), "--modeling"]
    )
    nested = ue / "VibeShift"
    if (nested / "VibeShift.uproject").exists():
        for item in nested.iterdir():
            dest = ue / item.name
            if item.is_dir():
                shutil.copytree(item, dest, dirs_exist_ok=True)
            else:
                shutil.copy2(item, dest)
        shutil.rmtree(nested)

PRIV = ue / "Source" / "VibeShift" / "Private"
PUB = ue / "Source" / "VibeShift" / "Public"
PRIV.mkdir(parents=True, exist_ok=True)
PUB.mkdir(parents=True, exist_ok=True)
shutil.copy2(ROOT / "tools" / "wasm" / "vibe_kernel.c", PRIV / "vibe_kernel.c")

(PUB / "VibeKernel.h").write_text(
    '#pragma once\nextern "C" {\n'
    "unsigned int vibe_start_lives(void);\n"
    "unsigned int vibe_mastery_stars(unsigned int, unsigned int, unsigned int);\n"
    "unsigned int vibe_hot_streak_mult_x100(unsigned int);\n"
    "unsigned int vibe_yuga_index(unsigned int);\n"
    "unsigned int vibe_yuga_belt_mult_x100(unsigned int);\n"
    "unsigned int vibe_yuga_score_mult_x100(unsigned int);\n"
    "unsigned int vibe_match_score(unsigned int);\n"
    "unsigned int vibe_epoch_event_count(void);\n"
    "unsigned int vibe_max_tiles(void);\n}\n",
    encoding="utf-8",
)

(PUB / "VibeDataRows.h").write_text(
    r'''#pragma once
#include "CoreMinimal.h"
#include "Engine/DataTable.h"
#include "VibeDataRows.generated.h"

USTRUCT(BlueprintType)
struct FVibeYugaRow : public FTableRowBase
{
	GENERATED_BODY()
	UPROPERTY(EditAnywhere, BlueprintReadWrite) FName YugaId;
	UPROPERTY(EditAnywhere, BlueprintReadWrite) FText DisplayName;
	UPROPERTY(EditAnywhere, BlueprintReadWrite) int32 WaveStart = 1;
	UPROPERTY(EditAnywhere, BlueprintReadWrite) float BeltMult = 1.f;
	UPROPERTY(EditAnywhere, BlueprintReadWrite) float ScoreMult = 1.f;
	UPROPERTY(EditAnywhere, BlueprintReadWrite) FLinearColor Hue = FLinearColor::White;
};

USTRUCT(BlueprintType)
struct FVibeEpochEventRow : public FTableRowBase
{
	GENERATED_BODY()
	UPROPERTY(EditAnywhere, BlueprintReadWrite) FName EventId;
	UPROPERTY(EditAnywhere, BlueprintReadWrite) FText Quote;
	UPROPERTY(EditAnywhere, BlueprintReadWrite) float Duration = 18.f;
	UPROPERTY(EditAnywhere, BlueprintReadWrite) float Weight = 1.f;
};

USTRUCT(BlueprintType)
struct FVibeShardModRow : public FTableRowBase
{
	GENERATED_BODY()
	UPROPERTY(EditAnywhere, BlueprintReadWrite) FName ModId;
	UPROPERTY(EditAnywhere, BlueprintReadWrite) float Weight = 0.02f;
	UPROPERTY(EditAnywhere, BlueprintReadWrite) FLinearColor Tint = FLinearColor::White;
	UPROPERTY(EditAnywhere, BlueprintReadWrite) FText Description;
};

USTRUCT(BlueprintType)
struct FVibeAchievementRow : public FTableRowBase
{
	GENERATED_BODY()
	UPROPERTY(EditAnywhere, BlueprintReadWrite) FName AchievementId;
	UPROPERTY(EditAnywhere, BlueprintReadWrite) FText Title;
	UPROPERTY(EditAnywhere, BlueprintReadWrite) int32 Threshold = 0;
};
''',
    encoding="utf-8",
)

# Belt SoA component
(PUB / "VibeBeltComponent.h").write_text(
    r'''#pragma once
#include "CoreMinimal.h"
#include "Components/ActorComponent.h"
#include "VibeBeltComponent.generated.h"

/** Structure-of-arrays conveyor shard buffer — dual-path, Steam/Play scale. */
UCLASS(ClassGroup=(Vibe), meta=(BlueprintSpawnableComponent))
class VIBESHIFT_API UVibeBeltComponent : public UActorComponent
{
	GENERATED_BODY()
public:
	UVibeBeltComponent();

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Belt") int32 MaxShards = 64;
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Belt") float BeltSpeed = 400.f;
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Belt") float CatchZStart = -150.f;
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Belt") float CatchZEnd = 120.f;

	UFUNCTION(BlueprintCallable, Category="Belt") int32 GetAliveCount() const { return AliveCount; }
	UFUNCTION(BlueprintCallable, Category="Belt") void ResetBelt();
	UFUNCTION(BlueprintCallable, Category="Belt") int32 SpawnShard(int32 TypeCode, int32 ModCode, float X);
	UFUNCTION(BlueprintCallable, Category="Belt") void TickBelt(float DeltaTime, float PaddleX, float CatchHalfWidth, int32& OutCaught, int32& OutMissed);
	UFUNCTION(BlueprintCallable, Category="Belt") void ApplyYugaSpeedMult(float Mult);

protected:
	virtual void BeginPlay() override;
	TArray<FVector> Pos;
	TArray<int32> TypeCode;
	TArray<int32> ModCode;
	TArray<uint8> Alive;
	int32 AliveCount = 0;
	float SpeedMult = 1.f;
};
''',
    encoding="utf-8",
)
(PRIV / "VibeBeltComponent.cpp").write_text(
    r'''#include "VibeBeltComponent.h"
#include "VibeKernel.h"

UVibeBeltComponent::UVibeBeltComponent()
{
	PrimaryComponentTick.bCanEverTick = false;
}

void UVibeBeltComponent::BeginPlay()
{
	Super::BeginPlay();
	ResetBelt();
}

void UVibeBeltComponent::ResetBelt()
{
	Pos.SetNum(MaxShards);
	TypeCode.SetNum(MaxShards);
	ModCode.SetNum(MaxShards);
	Alive.SetNum(MaxShards);
	for (int32 i = 0; i < MaxShards; ++i) Alive[i] = 0;
	AliveCount = 0;
	SpeedMult = 1.f;
}

void UVibeBeltComponent::ApplyYugaSpeedMult(float Mult)
{
	SpeedMult = FMath::Max(0.25f, Mult);
}

int32 UVibeBeltComponent::SpawnShard(int32 TypeCodeIn, int32 ModCodeIn, float X)
{
	for (int32 i = 0; i < MaxShards; ++i)
	{
		if (!Alive[i])
		{
			Alive[i] = 1;
			Pos[i] = FVector(X, 0.f, CatchZStart - 200.f);
			TypeCode[i] = TypeCodeIn;
			ModCode[i] = ModCodeIn;
			++AliveCount;
			return i;
		}
	}
	return INDEX_NONE;
}

void UVibeBeltComponent::TickBelt(float DeltaTime, float PaddleX, float CatchHalfWidth, int32& OutCaught, int32& OutMissed)
{
	OutCaught = 0;
	OutMissed = 0;
	const float Step = BeltSpeed * SpeedMult * DeltaTime;
	for (int32 i = 0; i < MaxShards; ++i)
	{
		if (!Alive[i]) continue;
		Pos[i].Z += Step;
		if (Pos[i].Z >= CatchZStart && Pos[i].Z <= CatchZEnd)
		{
			if (FMath::Abs(Pos[i].X - PaddleX) <= CatchHalfWidth)
			{
				Alive[i] = 0;
				--AliveCount;
				++OutCaught;
				continue;
			}
		}
		if (Pos[i].Z > CatchZEnd)
		{
			Alive[i] = 0;
			--AliveCount;
			++OutMissed;
		}
	}
}
''',
    encoding="utf-8",
)

# Game framework
for name, content in {
    "VibeGameMode.h": r'''#pragma once
#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "VibeGameMode.generated.h"
UCLASS()
class VIBESHIFT_API AVibeGameMode : public AGameModeBase
{
	GENERATED_BODY()
public:
	AVibeGameMode();
};
''',
    "VibeGameState.h": r'''#pragma once
#include "CoreMinimal.h"
#include "GameFramework/GameStateBase.h"
#include "VibeGameState.generated.h"
UCLASS()
class VIBESHIFT_API AVibeGameState : public AGameStateBase
{
	GENERATED_BODY()
public:
	UPROPERTY(BlueprintReadOnly, Category="Vibe") int32 Score = 0;
	UPROPERTY(BlueprintReadOnly, Category="Vibe") int32 Wave = 1;
	UPROPERTY(BlueprintReadOnly, Category="Vibe") int32 Lives = 5;
	UPROPERTY(BlueprintReadOnly, Category="Vibe") int32 YugaIndex = 0;
	UPROPERTY(BlueprintReadOnly, Category="Vibe") int32 PeakStreak = 0;
	UPROPERTY(BlueprintReadOnly, Category="Vibe") int32 MasteryStars = 1;
};
''',
    "VibePlayerController.h": r'''#pragma once
#include "CoreMinimal.h"
#include "GameFramework/PlayerController.h"
#include "VibePlayerController.generated.h"
UCLASS()
class VIBESHIFT_API AVibePlayerController : public APlayerController
{
	GENERATED_BODY()
public:
	AVibePlayerController();
	virtual void SetupInputComponent() override;
};
''',
    "VibePlayerPawn.h": r'''#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Pawn.h"
#include "VibePlayerPawn.generated.h"
class UCameraComponent;
class USpringArmComponent;
class UVibeBeltComponent;
UCLASS()
class VIBESHIFT_API AVibePlayerPawn : public APawn
{
	GENERATED_BODY()
public:
	AVibePlayerPawn();
	virtual void Tick(float DeltaTime) override;
	UPROPERTY(VisibleAnywhere, BlueprintReadOnly) TObjectPtr<USpringArmComponent> SpringArm;
	UPROPERTY(VisibleAnywhere, BlueprintReadOnly) TObjectPtr<UCameraComponent> Camera;
	UPROPERTY(VisibleAnywhere, BlueprintReadOnly) TObjectPtr<UVibeBeltComponent> Belt;
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Vibe") float PaddleX = 0.f;
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Vibe") float PaddleHalfWidth = 120.f;
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Vibe") float MoveSpeed = 600.f;
protected:
	virtual void SetupPlayerInputComponent(class UInputComponent* PlayerInputComponent) override;
	void MoveRight(float V);
	float MoveAxis = 0.f;
};
''',
}.items():
    (PUB / name).write_text(content, encoding="utf-8")

(PRIV / "VibeGameMode.cpp").write_text(
    '#include "VibeGameMode.h"\n#include "VibeGameState.h"\n#include "VibePlayerController.h"\n#include "VibePlayerPawn.h"\n'
    "AVibeGameMode::AVibeGameMode() {\n"
    "\tGameStateClass = AVibeGameState::StaticClass();\n"
    "\tPlayerControllerClass = AVibePlayerController::StaticClass();\n"
    "\tDefaultPawnClass = AVibePlayerPawn::StaticClass();\n}\n",
    encoding="utf-8",
)
(PRIV / "VibeGameState.cpp").write_text('#include "VibeGameState.h"\n', encoding="utf-8")
(PRIV / "VibePlayerController.cpp").write_text(
    '#include "VibePlayerController.h"\n'
    "AVibePlayerController::AVibePlayerController() { bShowMouseCursor = true; }\n"
    "void AVibePlayerController::SetupInputComponent() { Super::SetupInputComponent(); }\n",
    encoding="utf-8",
)
(PRIV / "VibePlayerPawn.cpp").write_text(
    r'''#include "VibePlayerPawn.h"
#include "VibeBeltComponent.h"
#include "VibeKernel.h"
#include "Camera/CameraComponent.h"
#include "GameFramework/SpringArmComponent.h"
#include "Components/InputComponent.h"
#include "GameFramework/FloatingPawnMovement.h"

AVibePlayerPawn::AVibePlayerPawn()
{
	PrimaryActorTick.bCanEverTick = true;
	USceneComponent* Root = CreateDefaultSubobject<USceneComponent>(TEXT("Root"));
	RootComponent = Root;
	SpringArm = CreateDefaultSubobject<USpringArmComponent>(TEXT("SpringArm"));
	SpringArm->SetupAttachment(RootComponent);
	SpringArm->TargetArmLength = 900.f;
	SpringArm->SetRelativeRotation(FRotator(-35.f, 0.f, 0.f));
	Camera = CreateDefaultSubobject<UCameraComponent>(TEXT("Camera"));
	Camera->SetupAttachment(SpringArm);
	Belt = CreateDefaultSubobject<UVibeBeltComponent>(TEXT("Belt"));
	CreateDefaultSubobject<UFloatingPawnMovement>(TEXT("Movement"));
}

void AVibePlayerPawn::Tick(float DeltaTime)
{
	Super::Tick(DeltaTime);
	PaddleX = FMath::Clamp(PaddleX + MoveAxis * MoveSpeed * DeltaTime, -500.f, 500.f);
	if (Belt)
	{
		const unsigned yuga = vibe_yuga_index(1); // authoring: bind GameState wave later
		Belt->ApplyYugaSpeedMult((float)vibe_yuga_belt_mult_x100(yuga) / 100.f);
		int32 Caught = 0, Missed = 0;
		Belt->TickBelt(DeltaTime, PaddleX, PaddleHalfWidth, Caught, Missed);
	}
}

void AVibePlayerPawn::SetupPlayerInputComponent(UInputComponent* PlayerInputComponent)
{
	Super::SetupPlayerInputComponent(PlayerInputComponent);
	PlayerInputComponent->BindAxis("MoveRight", this, &AVibePlayerPawn::MoveRight);
}

void AVibePlayerPawn::MoveRight(float V) { MoveAxis = V; }
''',
    encoding="utf-8",
)

# Platform + Bling
(PUB / "VibePlatformSubsystem.h").write_text(
    r'''#pragma once
#include "CoreMinimal.h"
#include "Subsystems/GameInstanceSubsystem.h"
#include "VibePlatformSubsystem.generated.h"
UENUM(BlueprintType)
enum class EVibeBackend : uint8 { None, Steam, GooglePlay };
UCLASS()
class VIBESHIFT_API UVibePlatformSubsystem : public UGameInstanceSubsystem
{
	GENERATED_BODY()
public:
	UPROPERTY(EditAnywhere, BlueprintReadWrite) EVibeBackend Backend = EVibeBackend::None;
	UFUNCTION(BlueprintCallable, Category="Vibe|Platform") void SetBackend(EVibeBackend InBackend) { Backend = InBackend; }
	UFUNCTION(BlueprintCallable, Category="Vibe|Platform") bool UnlockAchievement(FName AchievementId);
	UFUNCTION(BlueprintCallable, Category="Vibe|Platform") void SaveRun(int32 Score, int32 Wave, int32 Stars, int32 Yuga);
};
''',
    encoding="utf-8",
)
(PRIV / "VibePlatformSubsystem.cpp").write_text(
    r'''#include "VibePlatformSubsystem.h"
bool UVibePlatformSubsystem::UnlockAchievement(FName AchievementId)
{
	UE_LOG(LogTemp, Log, TEXT("Vibe ach unlock: %s backend=%d"), *AchievementId.ToString(), (int32)Backend);
	return true;
}
void UVibePlatformSubsystem::SaveRun(int32 Score, int32 Wave, int32 Stars, int32 Yuga)
{
	UE_LOG(LogTemp, Log, TEXT("Vibe save score=%d wave=%d stars=%d yuga=%d"), Score, Wave, Stars, Yuga);
}
''',
    encoding="utf-8",
)

(PUB / "VibeBlingSubsystem.h").write_text(
    r'''#pragma once
#include "CoreMinimal.h"
#include "Subsystems/GameInstanceSubsystem.h"
#include "VibeBlingSubsystem.generated.h"
UCLASS()
class VIBESHIFT_API UVibeBlingSubsystem : public UGameInstanceSubsystem
{
	GENERATED_BODY()
public:
	UFUNCTION(BlueprintCallable, Category="Vibe|Bling") TArray<FName> GetCueCatalog() const;
	UFUNCTION(BlueprintCallable, Category="Vibe|Bling") void PlayCue(FName CueName, FVector Location);
};
''',
    encoding="utf-8",
)
(PRIV / "VibeBlingSubsystem.cpp").write_text(
    r'''#include "VibeBlingSubsystem.h"
TArray<FName> UVibeBlingSubsystem::GetCueCatalog() const
{
	return {
		FName("GameplayCue.Vibe.Catch.Shard"),
		FName("GameplayCue.Vibe.Catch.Golden"),
		FName("GameplayCue.Vibe.Miss.Volatile"),
		FName("GameplayCue.Vibe.Streak.Milestone"),
		FName("GameplayCue.Vibe.Yuga.Shift"),
		FName("GameplayCue.Vibe.Epoch.Event"),
		FName("Niagara.Vibe.MatchBurst"),
		FName("Niagara.Vibe.VoidTide"),
		FName("Niagara.Vibe.DoctrineRain"),
	};
}
void UVibeBlingSubsystem::PlayCue(FName CueName, FVector Location)
{
	UE_LOG(LogTemp, Verbose, TEXT("Vibe bling %s @ %s"), *CueName.ToString(), *Location.ToCompactString());
}
''',
    encoding="utf-8",
)

# Expand raid subsystem
(PUB / "VibeRaidSubsystem.h").write_text(
    r'''#pragma once
#include "CoreMinimal.h"
#include "Subsystems/GameInstanceSubsystem.h"
#include "VibeRaidSubsystem.generated.h"
UCLASS()
class VIBESHIFT_API UVibeRaidSubsystem : public UGameInstanceSubsystem
{
	GENERATED_BODY()
public:
	UFUNCTION(BlueprintCallable, Category="Vibe") int32 StartLives() const;
	UFUNCTION(BlueprintCallable, Category="Vibe") int32 MasteryStars(int32 Score, int32 Wave, int32 PeakStreak) const;
	UFUNCTION(BlueprintCallable, Category="Vibe") int32 HotStreakMultX100(int32 Streak) const;
	UFUNCTION(BlueprintCallable, Category="Vibe") int32 YugaIndex(int32 Wave) const;
	UFUNCTION(BlueprintCallable, Category="Vibe") int32 YugaBeltMultX100(int32 Yuga) const;
	UFUNCTION(BlueprintCallable, Category="Vibe") int32 YugaScoreMultX100(int32 Yuga) const;
	UFUNCTION(BlueprintCallable, Category="Vibe") int32 MatchScore(int32 N) const;
	UFUNCTION(BlueprintCallable, Category="Vibe") int32 EpochEventCount() const;
};
''',
    encoding="utf-8",
)
(PRIV / "VibeRaidSubsystem.cpp").write_text(
    r'''#include "VibeRaidSubsystem.h"
#include "VibeKernel.h"
int32 UVibeRaidSubsystem::StartLives() const { return (int32)vibe_start_lives(); }
int32 UVibeRaidSubsystem::MasteryStars(int32 Score, int32 Wave, int32 PeakStreak) const {
	return (int32)vibe_mastery_stars((unsigned)FMath::Max(0,Score),(unsigned)FMath::Max(0,Wave),(unsigned)FMath::Max(0,PeakStreak)); }
int32 UVibeRaidSubsystem::HotStreakMultX100(int32 Streak) const {
	return (int32)vibe_hot_streak_mult_x100((unsigned)FMath::Max(0,Streak)); }
int32 UVibeRaidSubsystem::YugaIndex(int32 Wave) const {
	return (int32)vibe_yuga_index((unsigned)FMath::Max(0,Wave)); }
int32 UVibeRaidSubsystem::YugaBeltMultX100(int32 Yuga) const {
	return (int32)vibe_yuga_belt_mult_x100((unsigned)FMath::Max(0,Yuga)); }
int32 UVibeRaidSubsystem::YugaScoreMultX100(int32 Yuga) const {
	return (int32)vibe_yuga_score_mult_x100((unsigned)FMath::Max(0,Yuga)); }
int32 UVibeRaidSubsystem::MatchScore(int32 N) const {
	return (int32)vibe_match_score((unsigned)FMath::Max(0,N)); }
int32 UVibeRaidSubsystem::EpochEventCount() const { return (int32)vibe_epoch_event_count(); }
''',
    encoding="utf-8",
)

build = ue / "Source" / "VibeShift" / "VibeShift.Build.cs"
if build.exists():
    bt = build.read_text(encoding="utf-8")
    if "CStandard" not in bt:
        bt = bt.replace(
            "PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;",
            "PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;\n\t\tCStandard = CStandardVersion.C99;\n\t\tCppStandard = CppStandardVersion.Cpp20;",
        )
    if "Niagara" not in bt:
        bt = bt.replace(
            'PublicDependencyModuleNames.AddRange(new string[] { "Core", "CoreUObject", "Engine", "InputCore", "EnhancedInput" });',
            'PublicDependencyModuleNames.AddRange(new string[] { "Core", "CoreUObject", "Engine", "InputCore", "EnhancedInput", "Niagara", "GameplayTags" });',
        )
        if "Niagara" not in bt:
            bt = bt.replace(
                'PublicDependencyModuleNames.AddRange(new string[] { "Core", "CoreUObject", "Engine", "InputCore" });',
                'PublicDependencyModuleNames.AddRange(new string[] { "Core", "CoreUObject", "Engine", "InputCore", "EnhancedInput", "Niagara", "GameplayTags" });',
            )
    build.write_text(bt, encoding="utf-8")

dt = ue / "datatables"
dt.mkdir(parents=True, exist_ok=True)
(dt / "VibeYugas.csv").write_text(
    "Name,YugaId,DisplayName,WaveStart,BeltMult,ScoreMult,Hue\n"
    "Kali,KALI,Kali Yuga,1,1.15,1.0,\"(R=1.0,G=0.13,B=0.27,A=1.0)\"\n"
    "Dwapara,DWAPARA,Dwapara Yuga,13,1.05,1.1,\"(R=1.0,G=0.67,B=0.13,A=1.0)\"\n"
    "Treta,TRETA,Treta Yuga,26,0.95,1.2,\"(R=0.27,G=1.0,B=0.67,A=1.0)\"\n"
    "Satya,SATYA,Satya Yuga,39,0.85,1.35,\"(R=0.53,G=0.8,B=1.0,A=1.0)\"\n",
    encoding="utf-8",
)
(dt / "VibeEpochEvents.csv").write_text(
    "Name,EventId,Quote,Duration,Weight\n"
    "Flood,SHARD_FLOOD,SHARD FLOOD,18,1\n"
    "Contemplation,CONTEMPLATION,CONTEMPLATION,18,1\n"
    "Hyperstition,HYPERSTITION,HYPERSTITION,18,1\n"
    "YugaSurge,YUGA_SURGE,YUGA SURGE,18,1\n"
    "LatentBloom,LATENT_BLOOM,LATENT BLOOM,18,1\n"
    "VoidTide,VOID_TIDE,VOID TIDE,18,1\n"
    "MirrorBelt,MIRROR_BELT,MIRROR BELT,18,1\n"
    "CloutCascade,CLOUT_CASCADE,CLOUT CASCADE,18,1\n"
    "SchizoCalm,SCHIZO_CALM,SCHIZO CALM,12,1\n",
    encoding="utf-8",
)
(dt / "VibeShardMods.csv").write_text(
    "Name,ModId,Weight,Tint,Description\n"
    "Golden,GOLDEN,0.04,\"(R=1,G=1,B=0,A=1)\",Score mult\n"
    "Doctrine,DOCTRINE,0.02,\"(R=1,G=0,B=1,A=1)\",Wildcard\n"
    "Entangled,ENTANGLED,0.02,\"(R=0.67,G=0.4,B=1,A=1)\",Pair bonus\n"
    "Echo,ECHO,0.02,\"(R=0.4,G=1,B=0.8,A=1)\",Ghost twin\n"
    "Karma,KARMA,0.015,\"(R=1,G=0.87,B=0.4,A=1)\",Miss refund\n"
    "Glitch,GLITCH,0.02,\"(R=1,G=0,B=0.67,A=1)\",Type flicker\n",
    encoding="utf-8",
)
(dt / "VibeAchievements.csv").write_text(
    "Name,AchievementId,Title,Threshold\n"
    "Clout25k,ACH_CLOUT_25K,25K Clout,25000\n"
    "Streak50,ACH_STREAK_50,Omega Streak,50\n"
    "Satya,ACH_SATYA,Reach Satya Yuga,39\n"
    "Mastery,ACH_MASTERY,Vibe Mastery,3\n",
    encoding="utf-8",
)

(ue / "STEAM_PLAY_REMASTER.md").write_text(
    """# Vibe Shift UE5 FLAGSHIP remaster spine (v3.00)

Meaty-class store path for THE VIBE SHIFT: LATENT SPACE.

## Framework
- `AVibeGameMode` / `AVibeGameState` / `AVibePlayerController` / `AVibePlayerPawn`
- `UVibeBeltComponent` — SoA conveyor (64 shards), yuga speed mult, catch/miss
- `UVibeRaidSubsystem` — dual-path kernel (yuga, match, streak, mastery)
- `UVibePlatformSubsystem` — Steam / Google Play stubs
- `UVibeBlingSubsystem` — Niagara / GameplayCue catalog

## DataTables (`ue5/datatables/`)
- VibeYugas.csv — Kali → Satya
- VibeEpochEvents.csv — classic + v3 events
- VibeShardMods.csv — modifiers incl. ENTANGLED/ECHO/KARMA/GLITCH
- VibeAchievements.csv

## Web twin
`LatentDoctrine.js` — yuga epochs + EXTRA_EVENTS + modifier picks
""",
    encoding="utf-8",
)

(ROOT / "BATCH_NOTE_v3.00.md").write_text(
    """# The Vibe Shift: Latent Space — v3.00 FLAGSHIP (2026-07-22)

**Prior:** 2.70 → **3.00** Meaty-class expansion

## Web
- **Yuga epochs** (Kali → Dwāpara → Tretā → Satya) drive belt/score mults by wave
- **+6 epoch events** (Yuga Surge, Latent Bloom, Void Tide, Mirror Belt, Clout Cascade, Schizo Calm)
- **+4 shard modifiers** (ENTANGLED, ECHO, KARMA, GLITCH)
- LatentDoctrine-aware conveyor force-mods
- Expanded `vibe_kernel` dual-path

## UE5 FLAGSHIP
GameMode/State/PC/Pawn · Belt SoA · Platform · Bling · DataTables · STEAM_PLAY_REMASTER.md

## Ship
`vibeshift-v3_00-itch.zip` / `_FULL.zip` · L3 `UnrealEditor-VibeShift.dll`
""",
    encoding="utf-8",
)

pkg = ROOT / "tools" / "package_vibeshift_zips.py"
if pkg.exists():
    pt = pkg.read_text(encoding="utf-8")
    pt = pt.replace("vibeshift-v2_70-itch.zip", "vibeshift-v3_00-itch.zip")
    pt = pt.replace("vibeshift-v2_70_FULL.zip", "vibeshift-v3_00_FULL.zip")
    pt = pt.replace("BATCH_NOTE_v2.70.md", "BATCH_NOTE_v3.00.md")
    pkg.write_text(pt, encoding="utf-8")

print("DONE Vibe Shift v3.00 FLAGSHIP")
