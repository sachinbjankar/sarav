"""Gemini TTS — one fixed Marathi narrator voice for every reel.
Reads tts/<id>/text.txt (one sentence per line), writes tts/<id>/voice.wav and tts/<id>/lines.json
(per-line wav durations, so captions can be timed). Env: GEMINI_API_KEY. Voice from config.json "ttsVoice".
"""
import base64, json, os, sys, time, urllib.request, wave

KEY = os.environ["GEMINI_API_KEY"]
CFG = json.load(open("config.json", encoding="utf-8"))
VOICE = CFG.get("ttsVoice", "Charon")
MODEL = CFG.get("ttsModel", "gemini-2.5-flash-preview-tts")
STYLE = CFG.get("ttsStyle", "Read in clear, warm, documentary-style Marathi (Maharashtra accent), calm and confident, natural pace:")


def say(text, model=MODEL, voice=VOICE, style=STYLE):
    body = {"contents": [{"parts": [{"text": f"{style} {text}"}]}],
            "generationConfig": {"responseModalities": ["AUDIO"],
                                 "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": voice}}}}}
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={KEY}"
    for attempt in range(4):
        try:
            req = urllib.request.Request(url, data=json.dumps(body).encode(), headers={"Content-Type": "application/json"})
            with urllib.request.urlopen(req, timeout=120) as r:
                d = json.load(r)
            pcm = base64.b64decode(d["candidates"][0]["content"]["parts"][0]["inlineData"]["data"])
            return pcm[pcm.index(b"data") + 8:] if pcm[:4] == b"RIFF" else pcm  # newer models return WAV
        except Exception as e:  # rate limits on the free tier
            print("retry", attempt, type(e).__name__); time.sleep(20 * (attempt + 1))
    raise SystemExit("TTS failed")


for folder in sys.argv[1:]:
    lines = [l.strip() for l in open(os.path.join(folder, "text.txt"), encoding="utf-8") if l.strip()]
    pcm_all, info = b"", []
    mf = os.path.join(folder, "model.txt")  # optional: another TTS model for this folder only
    model = open(mf).read().strip() if os.path.exists(mf) else MODEL
    opt = lambda name, default: open(os.path.join(folder, name), encoding="utf-8").read().strip() if os.path.exists(os.path.join(folder, name)) else default
    voice, style = opt("voice.txt", VOICE), opt("style.txt", STYLE)  # optional: another voice / delivery for this folder only
    try:
        pcms = [say(l, model, voice, style) for l in lines]
    except SystemExit:
        # daily limit hit: keep the voices already finished, leave the rest for the next run
        print("TTS limit reached, stopping before", folder)
        break
    for l, pcm in zip(lines, pcms):
        gap = b"\x00\x00" * int(24000 * 0.35)  # short pause between sentences
        info.append({"line": l, "start": len(pcm_all) / 48000, "dur": len(pcm) / 48000})
        pcm_all += pcm + gap
    with wave.open(os.path.join(folder, "voice.wav"), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(24000); w.writeframes(pcm_all)
    json.dump({"voice": voice, "total": len(pcm_all) / 48000, "lines": info},
              open(os.path.join(folder, "lines.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print("voice ready", folder, round(len(pcm_all) / 48000, 1), "s")
