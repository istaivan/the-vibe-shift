# -*- coding: utf-8 -*-
"""The Vibe Shift: Latent Space v2.70 — belt dual-path + VIBE MASTERY."""
from pathlib import Path
import shutil, subprocess, re, json

ROOT = Path(r"D:\DPS Phaser Projects\The Vibe Shift - Latent Space Feb 2026")
LIVE = ROOT / "live"
VER = "2.70"
assert (LIVE / "main.js").is_file()

cfg = LIVE / "Config.js"
ct = cfg.read_text(encoding="utf-8", errors="replace")
ct = re.sub(r'VERSION:\s*"[^"]+"', 'VERSION: "%s"' % VER, ct, count=1)
if "VERSION" not in ct[:200]:
    ct = ct.replace("export const CONFIG = {", 'export const CONFIG = {\n    VERSION: "%s",' % VER, 1)
cfg.write_text(ct, encoding="utf-8")
print("config")

main = LIVE / "main.js"
mt = main.read_text(encoding="utf-8", errors="replace")
if "VIBE_VERSION" not in mt:
    mt = "const VIBE_VERSION = '%s';\n" % VER + mt
else:
    mt = re.sub(r"VIBE_VERSION\s*=\s*'[^']+'", "VIBE_VERSION = '%s'" % VER, mt, count=1)

# loseLife -> name entry mastery
if "VIBE MASTERY" not in mt:
    old = """        if (this.lives <= 0) {
            // Fade music out linearly; it will NOT restart on splash screens
            this.audio.fadeOutAndStop(3.5);
            this.state = STATES.NAME_ENTRY;
            this._highscoreBGMActive = true;  // flag: came from game over
            this.musicManager.setPhase('highscore');  // highscore entry BGM
            this.ui.showNameEntry(this.score, this.lastLossReason);
        }"""
    new = """        if (this.lives <= 0) {
            // v2.70 VIBE MASTERY
            try {
                const K = (typeof window !== 'undefined' && window.VIBE_KERNEL) ? window.VIBE_KERNEL : null;
                const stars = K ? K.mastery_stars(this.score|0, this.wave|0, this._peakStreak|0)
                    : (this.score >= 25000 ? 3 : (this.score >= 8000 || this.wave >= 10 ? 2 : 1));
                this._vibeMastery = stars;
                this._vibeMasteryStr = stars >= 3 ? '\\u2605\\u2605\\u2605' : (stars === 2 ? '\\u2605\\u2605' : '\\u2605');
                if (this.ui && this.ui.showRyleQuote) {
                    this.ui.showRyleQuote('VIBE MASTERY ' + this._vibeMasteryStr);
                }
            } catch (e) {}
            // Fade music out linearly; it will NOT restart on splash screens
            this.audio.fadeOutAndStop(3.5);
            this.state = STATES.NAME_ENTRY;
            this._highscoreBGMActive = true;  // flag: came from game over
            this.musicManager.setPhase('highscore');  // highscore entry BGM
            this.ui.showNameEntry(this.score, this.lastLossReason);
        }"""
    if old in mt:
        mt = mt.replace(old, new, 1)
        print("loseLife mastery")
    else:
        print("loseLife SKIP")

main.write_text(mt, encoding="utf-8")

# UI name entry - soft inject if showNameEntry exists
ui = LIVE / "UI.js"
if ui.exists():
    ut = ui.read_text(encoding="utf-8", errors="replace")
    if "VIBE MASTERY" not in ut and "showNameEntry" in ut:
        # add optional mastery line after score display in name entry if we find a score template
        if "NAME ENTRY" in ut.upper() or "Enter" in ut:
            pass  # leave main.js quote path as primary
    # no force

(ROOT / "tools" / "wasm" / "vibe_kernel.c").write_text(
    """/* vibe_kernel.c — Vibe Shift dual-path v2.70 */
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
""",
    encoding="utf-8",
)
(LIVE / "vibe-kernel.js").write_text(
    """window.VIBE_KERNEL = {
  VERSION: '2.70',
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
};
""",
    encoding="utf-8",
)

idx = LIVE / "index.html"
it = idx.read_text(encoding="utf-8", errors="replace")
if "vibe-kernel.js" not in it:
    it = it.replace(
        '<script type="module" src="main.js"></script>',
        '<script src="vibe-kernel.js"></script>\n    <script type="module" src="main.js"></script>',
    )
it = re.sub(
    r"<title>.*?</title>",
    "<title>THE VIBE SHIFT: LATENT SPACE v%s</title>" % VER,
    it,
    count=1,
)
idx.write_text(it, encoding="utf-8")

meta = LIVE / "export-metadata.json"
if meta.exists():
    try:
        m = json.loads(meta.read_text(encoding="utf-8"))
        m["version"] = VER
        m["name"] = "The Vibe Shift : Latent Space %s" % VER
        m["revisionLabel"] = "Belt dual-path VIBE MASTERY"
        meta.write_text(json.dumps(m, indent=2), encoding="utf-8")
    except Exception:
        pass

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

priv = ue / "Source" / "VibeShift" / "Private"
pub = ue / "Source" / "VibeShift" / "Public"
priv.mkdir(parents=True, exist_ok=True)
pub.mkdir(parents=True, exist_ok=True)
shutil.copy2(ROOT / "tools" / "wasm" / "vibe_kernel.c", priv / "vibe_kernel.c")
(pub / "VibeKernel.h").write_text(
    '#pragma once\nextern "C" {\n'
    "unsigned int vibe_start_lives(void);\n"
    "unsigned int vibe_mastery_stars(unsigned int, unsigned int, unsigned int);\n"
    "unsigned int vibe_hot_streak_mult_x100(unsigned int);\n}\n",
    encoding="utf-8",
)
(pub / "VibeRaidSubsystem.h").write_text(
    "#pragma once\n#include \"CoreMinimal.h\"\n#include \"Subsystems/GameInstanceSubsystem.h\"\n"
    "#include \"VibeRaidSubsystem.generated.h\"\nUCLASS()\n"
    "class VIBESHIFT_API UVibeRaidSubsystem : public UGameInstanceSubsystem {\n"
    "GENERATED_BODY()\npublic:\n"
    "UFUNCTION(BlueprintCallable, Category=\"Vibe\") int32 StartLives() const;\n"
    "UFUNCTION(BlueprintCallable, Category=\"Vibe\") int32 MasteryStars(int32 Score, int32 Wave, int32 PeakStreak) const;\n"
    "UFUNCTION(BlueprintCallable, Category=\"Vibe\") int32 HotStreakMultX100(int32 Streak) const;\n};\n",
    encoding="utf-8",
)
(priv / "VibeRaidSubsystem.cpp").write_text(
    '#include "VibeRaidSubsystem.h"\n#include "VibeKernel.h"\n'
    "int32 UVibeRaidSubsystem::StartLives() const { return (int32)vibe_start_lives(); }\n"
    "int32 UVibeRaidSubsystem::MasteryStars(int32 Score, int32 Wave, int32 PeakStreak) const {\n"
    "return (int32)vibe_mastery_stars((unsigned)FMath::Max(0,Score),(unsigned)FMath::Max(0,Wave),(unsigned)FMath::Max(0,PeakStreak)); }\n"
    "int32 UVibeRaidSubsystem::HotStreakMultX100(int32 Streak) const {\n"
    "return (int32)vibe_hot_streak_mult_x100((unsigned)FMath::Max(0,Streak)); }\n",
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
        build.write_text(bt, encoding="utf-8")

(ROOT / "BATCH_NOTE_v2.70.md").write_text(
    """# The Vibe Shift: Latent Space — v2.70 belt (2026-07-22)
**Prior:** 2.65 → **2.70**
- **VIBE MASTERY ★★★** on game over (name entry path)
- `vibe_kernel` dual-path (lives, mastery, hot-streak mult)
- UE L3 `VibeShift` + `UVibeRaidSubsystem`
- live/ from 2.65 further bugfix
""",
    encoding="utf-8",
)

(ROOT / "tools" / "package_vibeshift_zips.py").write_text(
    r'''#!/usr/bin/env python3
import os, zipfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LIVE = os.path.join(ROOT, "live")
SKIP_EXT = {".zip", ".pdb", ".exp", ".7z", ".pyc", ".mp4"}
SKIP_DIRS = {".git", "node_modules", "Intermediate", ".vs", "Saved", "DerivedDataCache", "__pycache__", "Binaries", "Claude fork after 1.60"}
def add(zf, ap, arc):
    zi = zipfile.ZipInfo(arc.replace("\\", "/")); zi.compress_type = zipfile.ZIP_DEFLATED; zi.external_attr = 0o644 << 16
    with open(ap, "rb") as f: zf.writestr(zi, f.read())
def pack(base, z, prefix=""):
    n = 0
    for root, dirs, files in os.walk(base):
        dirs[:] = [d for d in dirs if d not in SKIP_DIRS and not d.startswith(".") and not d.startswith("_") and "The Vibe Shift" not in d]
        for fn in files:
            if os.path.splitext(fn)[1].lower() in SKIP_EXT: continue
            ap = os.path.join(root, fn)
            add(z, ap, (prefix + os.path.relpath(ap, base)).replace("\\", "/")); n += 1
    return n
if __name__ == "__main__":
    itch = os.path.join(ROOT, "vibeshift-v2_70-itch.zip")
    with zipfile.ZipFile(itch, "w") as z: print("ITCH", pack(LIVE, z))
    full = os.path.join(ROOT, "vibeshift-v2_70_FULL.zip")
    n = 0
    with zipfile.ZipFile(full, "w") as z:
        n += pack(LIVE, z, "live/")
        for d in ("tools",):
            base = os.path.join(ROOT, d)
            if not os.path.isdir(base): continue
            for root, dirs, files in os.walk(base):
                dirs[:] = [x for x in dirs if x not in SKIP_DIRS and not x.startswith("_")]
                for fn in files:
                    if fn.startswith("_") or os.path.splitext(fn)[1].lower() in SKIP_EXT: continue
                    ap = os.path.join(root, fn); add(z, ap, os.path.relpath(ap, ROOT).replace("\\", "/")); n += 1
        for f in ("BATCH_NOTE_v2.70.md",):
            p = os.path.join(ROOT, f)
            if os.path.isfile(p): add(z, p, f); n += 1
        ue = os.path.join(ROOT, "ue5")
        for root, dirs, files in os.walk(ue):
            rel = os.path.relpath(root, ue).replace("\\", "/")
            parts = [] if rel == "." else rel.split("/")
            if parts and parts[0] == "Binaries":
                for fn in files:
                    if "VibeShift" in fn and (fn.endswith(".dll") or fn.endswith(".modules") or fn.endswith(".target")):
                        ap = os.path.join(root, fn); add(z, ap, os.path.relpath(ap, ROOT).replace("\\", "/")); n += 1
                dirs[:] = [d for d in dirs if d == "Win64"]
                continue
            if any(p in SKIP_DIRS for p in parts): dirs.clear(); continue
            for fn in files:
                if os.path.splitext(fn)[1].lower() in SKIP_EXT: continue
                if fn.endswith((".sln", ".slnx")): continue
                ap = os.path.join(root, fn); add(z, ap, os.path.relpath(ap, ROOT).replace("\\", "/")); n += 1
        receipt = os.path.join(ue, "BUILD_RECEIPT_L3.txt")
        if os.path.isfile(receipt):
            add(z, receipt, "ue5/BUILD_RECEIPT_L3.txt"); n += 1
    print("FULL", n)
''',
    encoding="utf-8",
)
print("DONE Vibe Shift v2.70")
