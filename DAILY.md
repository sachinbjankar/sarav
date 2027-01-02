# Gulal रंग — daily cinematic reel (runbook for the scheduled task)

1. Pick today's topic from `topics.json` → `ideas` (or a current-affairs topic of today), never one in `done`. Follow `rules`.
2. Research with web search; verify every fact in 2 sources. Write: title, subtitle, 3 short Marathi narration lines (≤ 14 words each, numbers as words), 2 captions, 3–4 exam lines.
3. In Chrome (profile **sachin.bjankar@gmail.com**, Google Flow project "Marathi Sahyadri Fort…"), ask the Flow agent for exactly `clipsPerReel` (3) videos with **Veo 3.1 - Lite**, 9:16, 8 s, 720p, each with a calm male narrator speaking the Marathi line; no text, no flags, no people's faces, no religious symbols. Approve (30 credits).
4. Check each clip (frames + audio). Regenerate a bad clip at most once.
5. Download each at 720p → appears in `C:\Users\DAKSH\Downloads` → stage into the session.
6. `python3 tools/build_reel.py spec.json reels/<date>-<slug>/reel.mp4` and write `meta.json` (`privacy: public`, `aiGenerated: true`, Marathi title + description ending with Subscribe + Gulal app line + "(दृश्ये AI ने तयार केलेली आहेत.)").
6b. In meta.json also set "subj" (bhugol|vidnyan|chalu|arthashastra|rajyaghatana), "appTitle", "appLine" — the Action adds the reel to the app रंग feed.
7. (After upload the Action deletes reel.mp4 and squashes the branch to one commit — always start from a fresh clone; never pull --rebase old local work.)
8. Append today to `topics.json` → `done`, commit and push the `reels` branch → the GitHub Action uploads to YouTube.

## Rules added 10 Dec 2026 (Sachin)
- Post **2 reels a day**: morning 09:00 IST (publishAt 03:30Z) and evening 19:00 IST (13:30Z). Channel is phone-verified.
- Build with `tools/build_reel2.py` (fixed Charon voice, 35–40 s). Gulal logo sits **top-left below the app/YouTube header** (cap.html `.brand`), never top-right — the top-right is covered by app and YouTube buttons.
- Never write "लवकरच / coming soon" for the app: only "Google Play Store वर उपलब्ध".
- Editing an uploaded video's text needs the youtube (not just youtube.upload) scope — the current token can't; do it in YouTube Studio (Chrome window signed in to gulal.mpsc). 10 older videos still say "लवकरच" in their description.

## Instagram + Facebook Page (added 12–13 Dec 2026)
- The same Action posts each reel to Instagram (Reels) and the Gulal Facebook Page (Reels) once it is live on YouTube — one secret `META_TOKEN` (Facebook login token; Instagram must be linked to the Page). Without it the step is skipped.
- Nothing extra per reel. `"instagram": false` / `"facebook": false` keeps a reel off that platform; `"igCaption"` overrides the caption (default = YouTube title + description with "पेज Follow करा").
- Before the Action deletes reel.mp4 it stores the git blob id as `"videoBlob"` — posting fetches the video back from that.
- Timed runs: main's `reels-clock.yml` starts this Action at 09:10 and 19:10 IST. At most 3 reels per run, oldest first.

## Rule added 19 Dec 2026 (Sachin)
- From the next new batch on, every reel must be **at least 1 minute** long: 7 narration lines (~55 s) + end card. To avoid extra Flow credits, 4 clips can be played forward-then-reverse (boomerang) to fill the time.
- Gemini TTS free tier hits its daily limit after roughly 15 lines; make voices for a few reels at a time (the limit resets at 13:30 IST).
- Download all Flow clips at once: select all (Ctrl+A in the grid) → right-click → Download → one download.zip.

## Rule added 25 Dec 2026 (Sachin)
- Every new video/post carries the direct Play Store link. `scripts/app_link.py` adds it by itself to the YouTube description and the Instagram/Facebook caption (above the hashtags, once), so nothing extra is needed in meta.json.
- The link is tappable only on Facebook; Shorts descriptions and Instagram captions show it as plain text. The tappable links there are the channel profile / Instagram bio.

## Instagram trial reels (added 1 Jan 2027)
- `trials/<date>-<slug>/` with reel.mp4 + meta.json (`igCaption`, `at` in UTC, `graduation`: MANUAL) → posted by meta_post.py as an Instagram **trial reel** on the first run after `at`. Not sent to YouTube, Facebook or the app. Failure is stored as `trialError` and is not retried or posted as a normal reel.
