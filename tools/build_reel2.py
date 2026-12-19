"""Gulal रंग reel v2 — one fixed narrator voice (Gemini TTS) over silent/ambient Veo clips, 35–40 s.

Usage: python3 tools/build_reel2.py spec.json out.mp4
spec.json:
{
  "clips": ["c1.mp4","c2.mp4","c3.mp4","c4.mp4"],   # Veo clips (no narration; their ambient sound is kept quietly)
  "voice": "tts/<id>/voice.wav", "lines": "tts/<id>/lines.json",   # from scripts/tts.py
  "title": "...", "subtitle": "...",
  "caps": [["key","short line"], ...],              # one caption per narration line (line 1 shows the title instead)
  "exam": ["**...**", ...]
}
Video length follows the narration; clips are spread evenly and slowed slightly if needed.
"""
import asyncio, json, os, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)


def run(c): subprocess.run(c, check=True)


async def overlays(items, d):
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get("CHROME") or None); pg = await b.new_page(viewport={"width": 720, "height": 1280})
        await pg.goto("file://" + os.path.join(HERE, "cap.html")); await pg.wait_for_timeout(400)
        out = []
        for i, o in enumerate(items):
            await pg.evaluate("(o)=>show(o)", o); await pg.evaluate("document.fonts.ready"); await pg.wait_for_timeout(250)
            f = os.path.join(d, f"ov{i}.png"); await pg.screenshot(path=f, omit_background=(o["kind"] != "end")); out.append(f)
        await b.close(); return out


def main(spec_path, out):
    s = json.load(open(spec_path, encoding="utf-8")); cfg = json.load(open(os.path.join(ROOT, "config.json"), encoding="utf-8"))
    L = json.load(open(s["lines"], encoding="utf-8")); lines = L["lines"]; total = L["total"] + 0.6
    tmp = tempfile.mkdtemp(prefix="reel2-")
    items = [{"kind": "title", "title": s["title"], "subtitle": s.get("subtitle", "")}]
    for k, t in s["caps"][: len(lines) - 1]: items.append({"kind": "cap", "k": k, "t": t})
    items.append({"kind": "end", "exam": s["exam"], "appLive": bool(cfg.get("appLive"))})
    ovs = asyncio.run(overlays(items, tmp))
    # 1) picture track: clips spread over the narration length
    n = len(s["clips"]); per = total / n; parts = []
    for i, c in enumerate(s["clips"]):
        speed = min(1.0, 7.9 / per)  # slow down a little if a clip must cover more than 7.9 s
        o = os.path.join(tmp, f"v{i}.mp4")
        run(["ffmpeg", "-y", "-loglevel", "error", "-i", c, "-filter_complex",
             f"[0:v]scale=720:1280,setpts=PTS/{speed},fps=30,eq=contrast=1.05:saturation=1.08,format=yuv420p,tpad=stop_mode=clone:stop_duration=2[v];"
             f"[0:a]atempo={max(speed,0.5)},aresample=44100,volume=0.18,apad[a]",
             "-map", "[v]", "-map", "[a]", "-t", f"{per:.3f}", "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-c:a", "aac", "-ac", "2", o])
        parts.append(o)
    lst = os.path.join(tmp, "l.txt"); open(lst, "w").write("".join(f"file '{p}'\n" for p in parts))
    body = os.path.join(tmp, "body.mp4"); run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", body])
    # 2) captions timed to narration lines
    ins = ["-i", body, "-i", s["voice"]]; f = ["[0:v]null[v0]"]; last = "[v0]"
    for i, ln in enumerate(lines):
        st = ln["start"]; en = lines[i + 1]["start"] if i + 1 < len(lines) else total
        ins += ["-loop", "1", "-t", f"{total:.2f}", "-i", ovs[i]]; k = i + 2
        f.append(f"[{k}:v]format=rgba,fade=t=in:st={st:.2f}:d=0.35:alpha=1,fade=t=out:st={max(st+0.4,en-0.3):.2f}:d=0.3:alpha=1[o{i}]")
        f.append(f"{last}[o{i}]overlay=0:0:shortest=1[v{i+1}]"); last = f"[v{i+1}]"
    f.append(f"[1:a]aresample=44100,aformat=channel_layouts=stereo,loudnorm=I=-15:TP=-1.5:LRA=9,apad[nar];[0:a][nar]amix=inputs=2:duration=first:normalize=0[a]")
    main_mp4 = os.path.join(tmp, "main.mp4")
    run(["ffmpeg", "-y", "-loglevel", "error", *ins, "-filter_complex", ";".join(f), "-map", last, "-map", "[a]", "-t", f"{total:.2f}",
         "-c:v", "libx264", "-preset", "veryfast", "-crf", "19", "-c:a", "aac", "-ar", "44100", main_mp4])
    # 3) end card + join
    end = os.path.join(tmp, "end.mp4")
    run(["ffmpeg", "-y", "-loglevel", "error", "-loop", "1", "-t", "5", "-i", ovs[-1], "-f", "lavfi", "-t", "5", "-i", "anullsrc=r=44100:cl=stereo",
         "-vf", "scale=720:1280,fps=30,format=yuv420p", "-c:v", "libx264", "-preset", "veryfast", "-crf", "19", "-c:a", "aac", "-shortest", end])
    run(["ffmpeg", "-y", "-loglevel", "error", "-i", main_mp4, "-i", end, "-filter_complex",
         f"[0:v][1:v]xfade=transition=fade:duration=0.5:offset={total-0.5:.2f}[v];[0:a][1:a]acrossfade=d=0.5[a]",
         "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", out])
    print("built", out, round(total + 4.5, 1), "s")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
