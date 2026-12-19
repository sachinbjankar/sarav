"""Build one Gulal रंग reel from Veo clips.

Usage: python3 tools/build_reel.py spec.json out.mp4
spec.json:
{
  "clips": ["/path/clip1.mp4", "/path/clip2.mp4", "/path/clip3.mp4"],   # 9:16 Veo clips (with narration audio)
  "title": "लोणार सरोवर", "subtitle": "बुलढाणा जिल्हा, महाराष्ट्र",          # shown on clip 1
  "captions": [["key", "line"], ...],      # one per clip AFTER the first (clip 1 shows the title)
  "exam": ["**लोणार सरोवर** — बुलढाणा जिल्हा", "..."],                     # end card lines (**bold**)
}
App status (appLive) is read from config.json at the repo root.
Needs: ffmpeg, python playwright + chromium.
"""
import asyncio
import json
import os
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)


def run(cmd):
    subprocess.run(cmd, check=True)


async def overlays(items, out_dir):
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={"width": 720, "height": 1280})
        await pg.goto("file://" + os.path.join(HERE, "cap.html"))
        await pg.wait_for_timeout(400)
        paths = []
        for i, o in enumerate(items):
            await pg.evaluate("(o)=>show(o)", o)
            await pg.evaluate("document.fonts.ready")
            await pg.wait_for_timeout(250)
            path = os.path.join(out_dir, f"ov{i}.png")
            await pg.screenshot(path=path, omit_background=(o["kind"] != "end"))
            paths.append(path)
        await b.close()
        return paths


def main(spec_path, out_path):
    spec = json.load(open(spec_path, encoding="utf-8"))
    cfg = json.load(open(os.path.join(ROOT, "config.json"), encoding="utf-8"))
    clips = spec["clips"]
    items = [{"kind": "title", "title": spec["title"], "subtitle": spec.get("subtitle", "")}]
    for k, t in spec["captions"][: len(clips) - 1]:
        items.append({"kind": "cap", "k": k, "t": t})
    items.append({"kind": "end", "exam": spec["exam"], "appLive": bool(cfg.get("appLive"))})

    tmp = tempfile.mkdtemp(prefix="reel-")
    ovs = asyncio.run(overlays(items, tmp))
    segs = []
    for i, clip in enumerate(clips):
        seg = os.path.join(tmp, f"seg{i}.mp4")
        run(["ffmpeg", "-y", "-loglevel", "error", "-i", clip, "-loop", "1", "-t", "7.9", "-i", ovs[i],
             "-filter_complex",
             "[0:v]scale=720:1280,eq=contrast=1.05:saturation=1.08,fps=30,format=yuv420p[v];"
             "[1:v]format=rgba,fade=t=in:st=0.4:d=0.6:alpha=1[o];[v][o]overlay=0:0:shortest=1,format=yuv420p[vo];"
             "[0:a]aresample=44100,loudnorm=I=-15:TP=-1.5:LRA=9[a]",
             "-map", "[vo]", "-map", "[a]", "-t", "7.9", "-c:v", "libx264", "-preset", "veryfast", "-crf", "19",
             "-c:a", "aac", "-ar", "44100", "-ac", "2", seg])
        segs.append(seg)
    end = os.path.join(tmp, "end.mp4")
    run(["ffmpeg", "-y", "-loglevel", "error", "-loop", "1", "-t", "5.5", "-i", ovs[-1], "-f", "lavfi", "-t", "5.5",
         "-i", "anullsrc=r=44100:cl=stereo", "-vf", "scale=720:1280,fps=30,format=yuv420p,fade=t=in:st=0:d=0.4",
         "-c:v", "libx264", "-preset", "veryfast", "-crf", "19", "-c:a", "aac", "-ac", "2", "-shortest", end])
    segs.append(end)

    inputs, vf, af = [], [], []
    for s in segs:
        inputs += ["-i", s]
    dur = 7.9
    v_prev, a_prev, off = "[0:v]", "[0:a]", 0.0
    for i in range(1, len(segs)):
        d = 0.6 if i == len(segs) - 1 else 0.3
        off += dur - d if i == 1 else dur - d
        off = round(off, 2)
        vo, ao = f"[v{i}]", f"[a{i}]"
        vf.append(f"{v_prev}[{i}:v]xfade=transition=fade:duration={d}:offset={off}{vo}")
        af.append(f"{a_prev}[{i}:a]acrossfade=d={d}{ao}")
        v_prev, a_prev = vo, ao
    run(["ffmpeg", "-y", "-loglevel", "error", *inputs, "-filter_complex", ";".join(vf + af),
         "-map", v_prev, "-map", a_prev, "-c:v", "libx264", "-preset", "veryfast", "-crf", "20",
         "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", out_path])
    print("built", out_path)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
