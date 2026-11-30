#!/usr/bin/env python3
import os, zipfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LIVE = os.path.join(ROOT, "live")
SKIP_EXT = {".zip", ".pdb", ".exp", ".7z", ".pyc", ".mp4"}
SKIP_DIRS = {".git", "node_modules", "Intermediate", ".vs", "Saved", "DerivedDataCache", "__pycache__", "dist-desktop", "steam-extra", "Claude fork after 1.60"}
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
    itch = os.path.join(ROOT, "vibeshift-v3_50-itch.zip")
    with zipfile.ZipFile(itch, "w") as z: print("ITCH", pack(LIVE, z))
    full = os.path.join(ROOT, "vibeshift-v3_50_FULL.zip")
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
        for f in ("BATCH_NOTE_v3.50.md",):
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
